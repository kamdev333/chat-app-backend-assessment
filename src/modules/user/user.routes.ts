import { Router } from 'express';
import { asyncHandler } from '../../common/asyncHandler';
import type { UserController } from './user.controller';

export function createUserRouter(controller: UserController): Router {
  const router = Router();

  // Helper endpoint so you can create users to chat with (the task assumes users already exist).
  router.post('/users', asyncHandler(controller.create));

  return router;
}
