import type { Pool } from 'pg';
import type { Chat } from './chat.types';

interface ChatRow {
  id: string;
  created_at: Date;
  member_ids: string[];
}

const toChat = (row: ChatRow): Chat => ({
  id: row.id,
  memberIds: row.member_ids,
  createdAt: row.created_at,
});

const CHAT_WITH_MEMBERS = `
  SELECT c.id, c.created_at, array_agg(cm.user_id::text ORDER BY cm.joined_at, cm.user_id) AS member_ids
  FROM chats c
  JOIN chat_members cm ON cm.chat_id = c.id`;

export class ChatRepository {
  constructor(private readonly db: Pool) {}

  /**
   * Idempotent and race-safe: the UNIQUE(direct_key) constraint means two concurrent
   * requests for the same pair can never create two chats.
   */
  async findOrCreateDirectChat(
    directKey: string,
    userAId: string,
    userBId: string,
  ): Promise<{ chatId: string; created: boolean }> {
    const client = await this.db.connect();
    try {
      await client.query('BEGIN');

      const inserted = await client.query<{ id: string }>(
        `INSERT INTO chats (direct_key) VALUES ($1)
         ON CONFLICT (direct_key) DO NOTHING
         RETURNING id`,
        [directKey],
      );

      const newChat = inserted.rows[0];
      if (newChat) {
        await client.query(
          `INSERT INTO chat_members (chat_id, user_id) VALUES ($1, $2), ($1, $3)`,
          [newChat.id, userAId, userBId],
        );
        await client.query('COMMIT');
        return { chatId: newChat.id, created: true };
      }

      const existing = await client.query<{ id: string }>(
        `SELECT id FROM chats WHERE direct_key = $1`,
        [directKey],
      );
      await client.query('COMMIT');

      const row = existing.rows[0];
      if (!row) throw new Error('Direct chat not found after conflict');
      return { chatId: row.id, created: false };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async findById(chatId: string): Promise<Chat | null> {
    const { rows } = await this.db.query<ChatRow>(
      `${CHAT_WITH_MEMBERS} WHERE c.id = $1 GROUP BY c.id`,
      [chatId],
    );
    const row = rows[0];
    return row ? toChat(row) : null;
  }

  async findByUserId(userId: string): Promise<Chat[]> {
    const { rows } = await this.db.query<ChatRow>(
      `${CHAT_WITH_MEMBERS}
       WHERE c.id IN (SELECT chat_id FROM chat_members WHERE user_id = $1)
       GROUP BY c.id
       ORDER BY c.created_at DESC`,
      [userId],
    );
    return rows.map(toChat);
  }
}
