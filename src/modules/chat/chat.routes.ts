import { Router } from 'express';
import { asyncHandler } from '../../common/asyncHandler';
import type { ChatController } from './chat.controller';

export function createChatRouter(controller: ChatController): Router {
  const router = Router();

  router.post('/chat/create', asyncHandler(controller.createOrGet));
  router.get('/user/:userId/chats', asyncHandler(controller.listUserChats));

  return router;
}
