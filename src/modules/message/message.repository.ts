import {
  FieldPath,
  FieldValue,
  Timestamp,
  type DocumentReference,
  type DocumentSnapshot,
  type Firestore,
} from 'firebase-admin/firestore';
import type { LastSeen, Message } from './message.types';

/**
 * Firestore layout
 *   chats/{chatId}/messages/{messageId}  -> MessageDoc (read receipts live in `readBy`)
 *   chats/{chatId}/members/{userId}      -> LastSeenDoc
 */
interface MessageDoc {
  senderId: string;
  text: string;
  createdAt: Timestamp;
  editedAt: Timestamp | null;
  deletedAt: Timestamp | null;
  readBy: Record<string, Timestamp>;
}

interface LastSeenDoc {
  lastSeenMessageId: string;
  lastSeenMessageAt: Timestamp;
}

function toMessage(chatId: string, snap: DocumentSnapshot): Message {
  const data = snap.data() as MessageDoc | undefined;
  if (!data) throw new Error(`Message ${snap.id} has no data`);

  const isDeleted = data.deletedAt != null;
  return {
    id: snap.id,
    chatId,
    senderId: data.senderId,
    text: isDeleted ? null : data.text,
    createdAt: data.createdAt.toDate(),
    editedAt: data.editedAt ? data.editedAt.toDate() : null,
    isDeleted,
    readBy: Object.fromEntries(
      Object.entries(data.readBy ?? {}).map(([userId, ts]) => [userId, ts.toDate()]),
    ),
  };
}

export class MessageRepository {
  constructor(private readonly db: Firestore) {}

  private messages(chatId: string) {
    return this.db.collection('chats').doc(chatId).collection('messages');
  }

  private messageRef(chatId: string, messageId: string): DocumentReference {
    return this.messages(chatId).doc(messageId);
  }

  private memberRef(chatId: string, userId: string): DocumentReference {
    return this.db.collection('chats').doc(chatId).collection('members').doc(userId);
  }

  async create(chatId: string, senderId: string, text: string): Promise<Message> {
    const ref = this.messages(chatId).doc();
    await ref.set({
      senderId,
      text,
      createdAt: FieldValue.serverTimestamp(), // server-side time => consistent ordering across instances
      editedAt: null,
      deletedAt: null,
      readBy: {},
    });
    return toMessage(chatId, await ref.get());
  }

  async findById(chatId: string, messageId: string): Promise<Message | null> {
    const snap = await this.messageRef(chatId, messageId).get();
    return snap.exists ? toMessage(chatId, snap) : null;
  }

  /** Returns the latest `limit` messages (optionally older than `before`), oldest first. */
  async findLatest(chatId: string, limit: number, before?: Date): Promise<Message[]> {
    let query = this.messages(chatId).orderBy('createdAt', 'desc');
    if (before) query = query.startAfter(Timestamp.fromDate(before));

    const snap = await query.limit(limit).get();
    return snap.docs.map((doc) => toMessage(chatId, doc)).reverse();
  }

  async updateText(chatId: string, messageId: string, text: string): Promise<void> {
    await this.messageRef(chatId, messageId).update({
      text,
      editedAt: FieldValue.serverTimestamp(),
    });
  }

  /** Soft delete: keeps the document so ordering and read receipts stay intact. */
  async softDelete(chatId: string, messageId: string): Promise<void> {
    await this.messageRef(chatId, messageId).update({
      text: '',
      deletedAt: FieldValue.serverTimestamp(),
    });
  }

  /** Idempotent: the first read time wins. Returns the time the user read the message. */
  async markRead(chatId: string, messageId: string, userId: string): Promise<Date> {
    const ref = this.messageRef(chatId, messageId);

    await this.db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const data = snap.data() as MessageDoc | undefined;
      if (!data || data.readBy?.[userId]) return;
      tx.update(ref, new FieldPath('readBy', userId), FieldValue.serverTimestamp());
    });

    const message = await this.findById(chatId, messageId);
    const readAt = message?.readBy[userId];
    if (!readAt) throw new Error('Read receipt was not persisted');
    return readAt;
  }

  /** Only moves the pointer forward, so out-of-order requests cannot regress last seen. */
  async advanceLastSeen(chatId: string, userId: string, message: Message): Promise<LastSeen> {
    const ref = this.memberRef(chatId, userId);

    return this.db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const current = snap.data() as LastSeenDoc | undefined;

      if (current && current.lastSeenMessageAt.toMillis() > message.createdAt.getTime()) {
        return {
          chatId,
          userId,
          messageId: current.lastSeenMessageId,
          messageCreatedAt: current.lastSeenMessageAt.toDate(),
        };
      }

      tx.set(
        ref,
        {
          lastSeenMessageId: message.id,
          lastSeenMessageAt: Timestamp.fromDate(message.createdAt),
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true },
      );
      return { chatId, userId, messageId: message.id, messageCreatedAt: message.createdAt };
    });
  }
}
