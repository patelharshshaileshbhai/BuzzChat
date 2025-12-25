import { z } from 'zod';

export const createConversationSchema = z.object({
    name: z.string().min(1).max(100).optional(),
    isGroup: z.boolean().default(false),
    memberIds: z.array(z.string().uuid()).min(1, 'At least one member is required'),
});

export const updateConversationSchema = z.object({
    name: z.string().min(1).max(100).optional(),
    avatar: z.string().url().optional(),
});

export const addMembersSchema = z.object({
    memberIds: z.array(z.string().uuid()).min(1, 'At least one member is required'),
});

export type CreateConversationInput = z.infer<typeof createConversationSchema>;
export type UpdateConversationInput = z.infer<typeof updateConversationSchema>;
export type AddMembersInput = z.infer<typeof addMembersSchema>;
