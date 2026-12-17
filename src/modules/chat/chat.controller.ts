import type { Request, Response } from 'express';
import type { ChatService } from './chat.service';
import { createChatBodySchema, userIdParamSchema } from './chat.validation';

export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  createOrGet = async (req: Request, res: Response): Promise<void> => {
    const { userAId, userBId } = createChatBodySchema.parse(req.body);
    const { chatId, created } = await this.chatService.createOrGetChat(userAId, userBId);
    res.status(created ? 201 : 200).json({ data: { chatId } });
  };

  listUserChats = async (req: Request, res: Response): Promise<void> => {
    const { userId } = userIdParamSchema.parse(req.params);
    const chats = await this.chatService.listUserChats(userId);
    res.json({ data: chats });
  };
}
