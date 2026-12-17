import { BadRequestError, ForbiddenError, NotFoundError } from '../../common/errors';
import type { ChatService } from '../chat/chat.service';
import type { MessageRepository } from './message.repository';
import type { LastSeen, Message, ReadReceipt } from './message.types';

export class MessageService {
  constructor(
    private readonly messageRepository: MessageRepository,
    private readonly chatService: ChatService,
  ) {}

  async sendMessage(input: { chatId: string; senderId: string; text: string }): Promise<Message> {
    await this.chatService.assertMember(input.chatId, input.senderId);
    return this.messageRepository.create(input.chatId, input.senderId, input.text);
  }

  async getMessages(input: {
    chatId: string;
    limit: number;
    before?: Date | undefined;
  }): Promise<{ messages: Message[]; nextBefore: string | null }> {
    await this.chatService.assertChatExists(input.chatId);

    const messages = await this.messageRepository.findLatest(input.chatId, input.limit, input.before);
    const oldest = messages[0];
    const nextBefore = messages.length === input.limit && oldest ? oldest.createdAt.toISOString() : null;

    return { messages, nextBefore };
  }

  async markRead(input: { chatId: string; messageId: string; userId: string }): Promise<ReadReceipt> {
    await this.chatService.assertMember(input.chatId, input.userId);
    const message = await this.getMessageOrThrow(input.chatId, input.messageId);

    if (message.senderId === input.userId) {
      throw new BadRequestError('You cannot mark your own message as read');
    }

    const readAt = await this.messageRepository.markRead(input.chatId, input.messageId, input.userId);
    return { chatId: input.chatId, messageId: input.messageId, userId: input.userId, readAt };
  }

  async updateLastSeen(input: { chatId: string; userId: string; messageId: string }): Promise<LastSeen> {
    await this.chatService.assertMember(input.chatId, input.userId);
    const message = await this.getMessageOrThrow(input.chatId, input.messageId);
    return this.messageRepository.advanceLastSeen(input.chatId, input.userId, message);
  }

  async editMessage(input: {
    chatId: string;
    messageId: string;
    senderId: string;
    text: string;
  }): Promise<Message> {
    const message = await this.getOwnedMessage(input.chatId, input.messageId, input.senderId);
    if (message.isDeleted) throw new BadRequestError('Deleted messages cannot be edited');

    await this.messageRepository.updateText(input.chatId, input.messageId, input.text);
    return this.getMessageOrThrow(input.chatId, input.messageId);
  }

  async deleteMessage(input: { chatId: string; messageId: string; senderId: string }): Promise<void> {
    const message = await this.getOwnedMessage(input.chatId, input.messageId, input.senderId);
    if (message.isDeleted) return; // already deleted -> idempotent

    await this.messageRepository.softDelete(input.chatId, input.messageId);
  }

  private async getMessageOrThrow(chatId: string, messageId: string): Promise<Message> {
    const message = await this.messageRepository.findById(chatId, messageId);
    if (!message) throw new NotFoundError('Message not found');
    return message;
  }

  private async getOwnedMessage(chatId: string, messageId: string, senderId: string): Promise<Message> {
    await this.chatService.assertMember(chatId, senderId);
    const message = await this.getMessageOrThrow(chatId, messageId);
    if (message.senderId !== senderId) {
      throw new ForbiddenError('Only the sender can modify this message');
    }
    return message;
  }
}
