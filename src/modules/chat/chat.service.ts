import { BadRequestError, ForbiddenError, NotFoundError } from '../../common/errors';
import type { UserService } from '../user/user.service';
import type { ChatRepository } from './chat.repository';
import type { Chat } from './chat.types';

export class ChatService {
  constructor(
    private readonly chatRepository: ChatRepository,
    private readonly userService: UserService,
  ) {}

  async createOrGetChat(
    userAId: string,
    userBId: string,
  ): Promise<{ chatId: string; created: boolean }> {
    const [a, b] = [userAId.toLowerCase(), userBId.toLowerCase()].sort() as [string, string];
    if (a === b) throw new BadRequestError('Cannot create a chat with yourself');

    await this.userService.assertUsersExist([a, b]);
    return this.chatRepository.findOrCreateDirectChat(`${a}:${b}`, a, b);
  }

  async listUserChats(userId: string): Promise<Chat[]> {
    await this.userService.assertUsersExist([userId]);
    return this.chatRepository.findByUserId(userId);
  }

  async assertChatExists(chatId: string): Promise<Chat> {
    const chat = await this.chatRepository.findById(chatId);
    if (!chat) throw new NotFoundError('Chat not found');
    return chat;
  }

  async assertMember(chatId: string, userId: string): Promise<Chat> {
    const chat = await this.assertChatExists(chatId);
    if (!chat.memberIds.includes(userId.toLowerCase())) {
      throw new ForbiddenError('User is not a member of this chat');
    }
    return chat;
  }
}
