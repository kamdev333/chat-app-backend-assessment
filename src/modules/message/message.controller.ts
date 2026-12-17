import type { Request, Response } from 'express';
import type { MessageService } from './message.service';
import {
  chatParamSchema,
  deleteMessageBodySchema,
  editMessageBodySchema,
  lastSeenBodySchema,
  listMessagesQuerySchema,
  markReadBodySchema,
  messageParamSchema,
  sendMessageBodySchema,
} from './message.validation';

export class MessageController {
  constructor(private readonly messageService: MessageService) {}

  send = async (req: Request, res: Response): Promise<void> => {
    const { chatId } = chatParamSchema.parse(req.params);
    const { senderId, text } = sendMessageBodySchema.parse(req.body);

    const message = await this.messageService.sendMessage({ chatId, senderId, text });
    res.status(201).json({ data: message });
  };

  list = async (req: Request, res: Response): Promise<void> => {
    const { chatId } = chatParamSchema.parse(req.params);
    const { limit, before } = listMessagesQuerySchema.parse(req.query);

    const result = await this.messageService.getMessages({ chatId, limit, before });
    res.json({ data: result.messages, pagination: { limit, nextBefore: result.nextBefore } });
  };

  markRead = async (req: Request, res: Response): Promise<void> => {
    const { chatId, messageId } = messageParamSchema.parse(req.params);
    const { userId } = markReadBodySchema.parse(req.body);

    const receipt = await this.messageService.markRead({ chatId, messageId, userId });
    res.json({ data: receipt });
  };

  updateLastSeen = async (req: Request, res: Response): Promise<void> => {
    const { chatId } = chatParamSchema.parse(req.params);
    const { userId, messageId } = lastSeenBodySchema.parse(req.body);

    const lastSeen = await this.messageService.updateLastSeen({ chatId, userId, messageId });
    res.json({ data: lastSeen });
  };

  edit = async (req: Request, res: Response): Promise<void> => {
    const { chatId, messageId } = messageParamSchema.parse(req.params);
    const { senderId, text } = editMessageBodySchema.parse(req.body);

    const message = await this.messageService.editMessage({ chatId, messageId, senderId, text });
    res.json({ data: message });
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    const { chatId, messageId } = messageParamSchema.parse(req.params);
    const { senderId } = deleteMessageBodySchema.parse(req.body);

    await this.messageService.deleteMessage({ chatId, messageId, senderId });
    res.status(204).send();
  };
}
