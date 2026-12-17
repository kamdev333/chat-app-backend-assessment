import { Router } from 'express';
import { asyncHandler } from '../../common/asyncHandler';
import type { MessageController } from './message.controller';

export function createMessageRouter(controller: MessageController): Router {
  const router = Router();

  router.post('/chat/:chatId/message/send', asyncHandler(controller.send));
  router.get('/chat/:chatId/messages', asyncHandler(controller.list));
  router.post('/chat/:chatId/message/:messageId/read', asyncHandler(controller.markRead));
  router.post('/chat/:chatId/lastseen', asyncHandler(controller.updateLastSeen));

  // Bonus: edit / delete
  router.patch('/chat/:chatId/message/:messageId', asyncHandler(controller.edit));
  router.delete('/chat/:chatId/message/:messageId', asyncHandler(controller.remove));

  return router;
}
