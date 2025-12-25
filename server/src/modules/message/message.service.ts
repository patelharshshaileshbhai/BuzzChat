import { prisma } from '../../config/database';
import { redisHelpers } from '../../config/redis';
import { publishMessage, QUEUES } from '../../config/rabbitmq';
import { AppError } from '../../middleware/error.middleware';
import { MessageWithSender, UploadedFile } from '../../types';
import { SendMessageInput, UpdateMessageInput } from './message.schema';

export class MessageService {
    /**
     * Send a message
     */
    static async send(
        senderId: string,
        conversationId: string,
        input: SendMessageInput,
        attachments: UploadedFile[] = []
    ): Promise<MessageWithSender> {
        // Verify user is part of the conversation
        const conversationUser = await prisma.conversationUser.findFirst({
            where: { conversationId, userId: senderId },
        });

        if (!conversationUser) {
            throw new AppError('You are not a member of this conversation', 403);
        }

        // For text messages, content is required
        if (input.type === 'TEXT' && !input.content?.trim()) {
            throw new AppError('Message content is required', 400);
        }

        // For media messages, attachments are required
        if (input.type !== 'TEXT' && attachments.length === 0 && !input.content) {
            throw new AppError('Attachment or content is required', 400);
        }

        // Create message with attachments
        const message = await prisma.message.create({
            data: {
                content: input.content?.trim(),
                type: input.type,
                senderId,
                conversationId,
                replyToId: input.replyToId,
                attachments: {
                    create: attachments.map((att) => ({
                        url: att.url,
                        type: att.type,
                        name: att.name,
                        size: att.size,
                        mimeType: att.mimeType,
                    })),
                },
            },
            include: {
                sender: {
                    select: {
                        id: true,
                        email: true,
                        username: true,
                        displayName: true,
                        avatar: true,
                        isOnline: true,
                        lastSeen: true,
                        createdAt: true,
                        updatedAt: true,
                    },
                },
                attachments: true,
                replyTo: {
                    include: {
                        sender: {
                            select: {
                                id: true,
                                username: true,
                                displayName: true,
                            },
                        },
                    },
                },
            },
        });

        // Update conversation updatedAt
        await prisma.conversation.update({
            where: { id: conversationId },
            data: { updatedAt: new Date() },
        });

        // Cache message in Redis
        await redisHelpers.cacheMessage(message.id, message);

        // Queue message for processing (notifications, etc.)
        await publishMessage(QUEUES.MESSAGES, {
            type: 'NEW_MESSAGE',
            payload: {
                messageId: message.id,
                conversationId,
                senderId,
            },
            timestamp: new Date(),
        });

        return message as MessageWithSender;
    }

    /**
     * Get messages for a conversation
     */
    static async getMessages(
        conversationId: string,
        userId: string,
        options: { before?: string; after?: string; limit?: number } = {}
    ): Promise<MessageWithSender[]> {
        const { before, after, limit = 50 } = options;

        // Verify user is part of the conversation
        const conversationUser = await prisma.conversationUser.findFirst({
            where: { conversationId, userId },
        });

        if (!conversationUser) {
            throw new AppError('You are not a member of this conversation', 403);
        }

        // Build cursor-based query
        const where: any = {
            conversationId,
            isDeleted: false,
        };

        if (before) {
            const beforeMessage = await prisma.message.findUnique({
                where: { id: before },
                select: { createdAt: true },
            });
            if (beforeMessage) {
                where.createdAt = { lt: beforeMessage.createdAt };
            }
        }

        if (after) {
            const afterMessage = await prisma.message.findUnique({
                where: { id: after },
                select: { createdAt: true },
            });
            if (afterMessage) {
                where.createdAt = { gt: afterMessage.createdAt };
            }
        }

        const messages = await prisma.message.findMany({
            where,
            include: {
                sender: {
                    select: {
                        id: true,
                        email: true,
                        username: true,
                        displayName: true,
                        avatar: true,
                        isOnline: true,
                        lastSeen: true,
                        createdAt: true,
                        updatedAt: true,
                    },
                },
                attachments: true,
                replyTo: {
                    include: {
                        sender: {
                            select: {
                                id: true,
                                username: true,
                                displayName: true,
                            },
                        },
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
            take: limit,
        });

        // Reverse to get chronological order
        return messages.reverse() as MessageWithSender[];
    }

    /**
     * Get message by ID
     */
    static async getById(
        messageId: string,
        userId: string
    ): Promise<MessageWithSender | null> {
        // Check cache first
        const cached = await redisHelpers.getCachedMessage(messageId);
        if (cached) {
            return cached as MessageWithSender;
        }

        const message = await prisma.message.findFirst({
            where: {
                id: messageId,
                conversation: {
                    conversationUsers: {
                        some: { userId },
                    },
                },
            },
            include: {
                sender: {
                    select: {
                        id: true,
                        email: true,
                        username: true,
                        displayName: true,
                        avatar: true,
                        isOnline: true,
                        lastSeen: true,
                        createdAt: true,
                        updatedAt: true,
                    },
                },
                attachments: true,
            },
        });

        if (message) {
            await redisHelpers.cacheMessage(messageId, message);
        }

        return message as MessageWithSender | null;
    }

    /**
     * Update message (edit)
     */
    static async update(
        messageId: string,
        userId: string,
        input: UpdateMessageInput
    ): Promise<MessageWithSender> {
        const message = await prisma.message.findUnique({
            where: { id: messageId },
        });

        if (!message) {
            throw new AppError('Message not found', 404);
        }

        if (message.senderId !== userId) {
            throw new AppError('You can only edit your own messages', 403);
        }

        if (message.type !== 'TEXT') {
            throw new AppError('Only text messages can be edited', 400);
        }

        const updatedMessage = await prisma.message.update({
            where: { id: messageId },
            data: {
                content: input.content.trim(),
                isEdited: true,
            },
            include: {
                sender: {
                    select: {
                        id: true,
                        email: true,
                        username: true,
                        displayName: true,
                        avatar: true,
                        isOnline: true,
                        lastSeen: true,
                        createdAt: true,
                        updatedAt: true,
                    },
                },
                attachments: true,
            },
        });

        return updatedMessage as MessageWithSender;
    }

    /**
     * Delete message (soft delete)
     */
    static async delete(messageId: string, userId: string): Promise<void> {
        const message = await prisma.message.findUnique({
            where: { id: messageId },
        });

        if (!message) {
            throw new AppError('Message not found', 404);
        }

        if (message.senderId !== userId) {
            throw new AppError('You can only delete your own messages', 403);
        }

        await prisma.message.update({
            where: { id: messageId },
            data: { isDeleted: true, content: null },
        });

        // Queue deletion event
        await publishMessage(QUEUES.MESSAGES, {
            type: 'MESSAGE_DELETED',
            payload: {
                messageId,
                conversationId: message.conversationId,
            },
            timestamp: new Date(),
        });
    }

    /**
     * Mark messages as delivered
     */
    static async markAsDelivered(
        messageIds: string[],
        userId: string
    ): Promise<void> {
        await prisma.message.updateMany({
            where: {
                id: { in: messageIds },
                senderId: { not: userId },
                status: 'SENT',
            },
            data: { status: 'DELIVERED' },
        });
    }

    /**
     * Mark messages as read 
     */
    static async markAsRead(
        conversationId: string,
        userId: string
    ): Promise<void> {
        await prisma.message.updateMany({
            where: {
                conversationId,
                senderId: { not: userId },
                status: { in: ['SENT', 'DELIVERED'] },
            },
            data: { status: 'READ' },
        });

        // Queue read event
        await publishMessage(QUEUES.MESSAGES, {
            type: 'MESSAGE_READ',
            payload: {
                conversationId,
                userId,
            },
            timestamp: new Date(),
        });
    }

    /**
     * Update status of a single message
     */
    static async updateStatus(
        messageId: string,
        status: 'DELIVERED' | 'READ'
    ): Promise<MessageWithSender> {
        return (await prisma.message.update({
            where: { id: messageId },
            data: { status },
            include: {
                sender: {
                    select: {
                        id: true,
                        email: true,
                        username: true,
                        displayName: true,
                        avatar: true,
                        isOnline: true,
                        lastSeen: true,
                        createdAt: true,
                        updatedAt: true,
                    },
                },
                attachments: true,
                replyTo: {
                    include: {
                        sender: {
                            select: {
                                id: true,
                                username: true,
                                displayName: true,
                            },
                        },
                    },
                },
            },
        })) as MessageWithSender;
    }
}

export default MessageService;
