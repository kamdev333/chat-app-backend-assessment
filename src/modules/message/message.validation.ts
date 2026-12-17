import { z } from 'zod';

const chatId = z.string().uuid();
// Firestore auto-IDs are 20 alphanumeric chars; restricting the charset also keeps odd paths out.
const messageId = z.string().regex(/^[A-Za-z0-9]{1,64}$/, 'Invalid message id');
const userId = z.string().uuid();
const text = z.string().trim().min(1).max(4000);

export const chatParamSchema = z.object({ chatId });
export const messageParamSchema = z.object({ chatId, messageId });

export const sendMessageBodySchema = z.object({ senderId: userId, text });
export const editMessageBodySchema = z.object({ senderId: userId, text });
export const deleteMessageBodySchema = z.object({ senderId: userId });
export const markReadBodySchema = z.object({ userId });
export const lastSeenBodySchema = z.object({ userId, messageId });

export const listMessagesQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  // Pagination cursor: return messages created strictly before this ISO timestamp
  before: z.coerce.date().optional(),
});
