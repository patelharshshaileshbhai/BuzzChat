import { z } from 'zod';

export const sendMessageSchema = z.object({
    content: z.string().max(10000).optional(),
    type: z.enum(['TEXT', 'IMAGE', 'VIDEO', 'AUDIO', 'FILE']).default('TEXT'),
    replyToId: z.string().uuid().optional(),
});

export const updateMessageSchema = z.object({
    content: z.string().min(1).max(10000),
});

export const getMessagesSchema = z.object({
    before: z.string().uuid().optional(),
    after: z.string().uuid().optional(),
    limit: z.coerce.number().min(1).max(100).default(50),
});

export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type UpdateMessageInput = z.infer<typeof updateMessageSchema>;
export type GetMessagesQuery = z.infer<typeof getMessagesSchema>;
