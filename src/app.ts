import express, { type Express } from 'express';
import { errorHandler, notFoundHandler } from './common/middlewares/errorHandler';
import type { Container } from './container';
import { createChatRouter } from './modules/chat/chat.routes';
import { createMessageRouter } from './modules/message/message.routes';
import { createUserRouter } from './modules/user/user.routes';

export function createApp(container: Container): Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use(createUserRouter(container.userController));
  app.use(createChatRouter(container.chatController));
  app.use(createMessageRouter(container.messageController));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
