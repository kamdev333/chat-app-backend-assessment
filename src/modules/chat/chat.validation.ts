import { z } from 'zod';

export const createChatBodySchema = z.object({
  userAId: z.string().uuid(),
  userBId: z.string().uuid(),
});

export const userIdParamSchema = z.object({
  userId: z.string().uuid(),
});
