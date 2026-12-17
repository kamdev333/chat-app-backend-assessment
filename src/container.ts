import { firestore } from './config/firebase';
import { pool } from './config/postgres';
import { ChatController } from './modules/chat/chat.controller';
import { ChatRepository } from './modules/chat/chat.repository';
import { ChatService } from './modules/chat/chat.service';
import { MessageController } from './modules/message/message.controller';
import { MessageRepository } from './modules/message/message.repository';
import { MessageService } from './modules/message/message.service';
import { UserController } from './modules/user/user.controller';
import { UserRepository } from './modules/user/user.repository';
import { UserService } from './modules/user/user.service';

export interface Container {
  userController: UserController;
  chatController: ChatController;
  messageController: MessageController;
}

/** Composition root: the only place where concrete classes are wired together. */
export function buildContainer(): Container {
  const userRepository = new UserRepository(pool);
  const chatRepository = new ChatRepository(pool);
  const messageRepository = new MessageRepository(firestore);

  const userService = new UserService(userRepository);
  const chatService = new ChatService(chatRepository, userService);
  const messageService = new MessageService(messageRepository, chatService);

  return {
    userController: new UserController(userService),
    chatController: new ChatController(chatService),
    messageController: new MessageController(messageService),
  };
}
