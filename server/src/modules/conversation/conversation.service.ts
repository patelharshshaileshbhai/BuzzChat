import { prisma } from '../../config/database';
import { AppError } from '../../middleware/error.middleware';
import { ConversationWithMembers, PaginationQuery, PaginatedResponse, SafeUser } from '../../types';
import { CreateConversationInput, UpdateConversationInput } from './conversation.schema';
import { socketManager } from '../../socket/socket.manager';

export class ConversationService {
    /**
     * Create a new conversation
     */
    static async create(
        creatorId: string,
        input: CreateConversationInput
    ): Promise<ConversationWithMembers> {
        const { name, isGroup, memberIds } = input;

        // Add creator to members if not already included
        const allMemberIds = [...new Set([creatorId, ...memberIds])];

        // For direct messages (1-on-1), check if conversation already exists
        if (!isGroup && allMemberIds.length === 2) {
            const existingConversation = await this.findDirectConversation(
                allMemberIds[0],
                allMemberIds[1]
            );

            if (existingConversation) {
                return existingConversation;
            }
        }

        // Create conversation with members
        const conversation = await prisma.conversation.create({
            data: {
                name: isGroup ? name : null,
                isGroup,
                conversationUsers: {
                    create: allMemberIds.map((userId, index) => ({
                        userId,
                        role: userId === creatorId && isGroup ? 'admin' : 'member',
                    })),
                },
            },
            include: {
                conversationUsers: {
                    include: {
                        user: {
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
                    },
                },
            },
        });

        const formattedConversation = this.formatConversation(conversation);

        // Emit socket event to all members
        console.log(`[ConversationService] Conversation created: ${conversation.id}. Emitting to members: ${allMemberIds.join(', ')}`);

        allMemberIds.forEach((memberId) => {
            console.log(`[ConversationService] Emitting conversation:new to member ${memberId}`);
            socketManager.emitToUser(memberId, 'conversation:new', formattedConversation);
        });

        return formattedConversation;
    }

    /**
     * Get conversation by ID
     */
    static async getById(
        conversationId: string,
        userId: string
    ): Promise<ConversationWithMembers | null> {
        const conversation = await prisma.conversation.findFirst({
            where: {
                id: conversationId,
                conversationUsers: {
                    some: { userId },
                },
            },
            include: {
                conversationUsers: {
                    include: {
                        user: {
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
                    },
                },
                messages: {
                    orderBy: { createdAt: 'desc' },
                    take: 1,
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
                },
            },
        });

        if (!conversation) {
            return null;
        }

        return this.formatConversation(conversation);
    }

    /**
     * Get user's conversations
     */
    static async getUserConversations(
        userId: string,
        pagination: PaginationQuery = {}
    ): Promise<PaginatedResponse<ConversationWithMembers>> {
        const { page = 1, pageSize = 20 } = pagination;
        const skip = (page - 1) * pageSize;

        const where = {
            conversationUsers: {
                some: { userId },
            },
        };

        const [conversations, total] = await Promise.all([
            prisma.conversation.findMany({
                where,
                include: {
                    conversationUsers: {
                        include: {
                            user: {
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
                        },
                    },
                    messages: {
                        orderBy: { createdAt: 'desc' },
                        take: 1,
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
                    },
                },
                orderBy: { updatedAt: 'desc' },
                skip,
                take: pageSize,
            }),
            prisma.conversation.count({ where }),
        ]);

        // Get unread counts
        const conversationsWithUnread = await Promise.all(
            conversations.map(async (conv) => {
                const conversationUser = conv.conversationUsers.find(
                    (cu) => cu.userId === userId
                );
                const lastReadAt = conversationUser?.lastReadAt || new Date(0);

                const unreadCount = await prisma.message.count({
                    where: {
                        conversationId: conv.id,
                        createdAt: { gt: lastReadAt },
                        senderId: { not: userId },
                    },
                });

                return {
                    ...this.formatConversation(conv),
                    unreadCount,
                };
            })
        );

        const totalPages = Math.ceil(total / pageSize);

        return {
            items: conversationsWithUnread,
            total,
            page,
            pageSize,
            totalPages,
            hasNext: page < totalPages,
            hasPrev: page > 1,
        };
    }

    /**
     * Update conversation
     */
    static async update(
        conversationId: string,
        userId: string,
        input: UpdateConversationInput
    ): Promise<ConversationWithMembers> {
        // Check if user is admin (for group chats)
        const conversationUser = await prisma.conversationUser.findFirst({
            where: {
                conversationId,
                userId,
            },
            include: {
                conversation: true,
            },
        });

        if (!conversationUser) {
            throw new AppError('Conversation not found', 404);
        }

        if (conversationUser.conversation.isGroup && conversationUser.role !== 'admin') {
            throw new AppError('Only admins can update group conversations', 403);
        }

        const conversation = await prisma.conversation.update({
            where: { id: conversationId },
            data: input,
            include: {
                conversationUsers: {
                    include: {
                        user: {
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
                    },
                },
            },
        });

        return this.formatConversation(conversation);
    }

    /**
     * Add members to conversation
     */
    static async addMembers(
        conversationId: string,
        userId: string,
        memberIds: string[]
    ): Promise<ConversationWithMembers> {
        // Check permissions
        const conversationUser = await prisma.conversationUser.findFirst({
            where: { conversationId, userId },
            include: { conversation: true },
        });

        if (!conversationUser) {
            throw new AppError('Conversation not found', 404);
        }

        if (!conversationUser.conversation.isGroup) {
            throw new AppError('Cannot add members to direct message', 400);
        }

        if (conversationUser.role !== 'admin') {
            throw new AppError('Only admins can add members', 403);
        }

        // Add new members
        await prisma.conversationUser.createMany({
            data: memberIds.map((memberId) => ({
                conversationId,
                userId: memberId,
                role: 'member',
            })),
            skipDuplicates: true,
        });

        const conversation = await prisma.conversation.findUnique({
            where: { id: conversationId },
            include: {
                conversationUsers: {
                    include: {
                        user: {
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
                    },
                },
            },
        });

        return this.formatConversation(conversation!);
    }

    /**
     * Leave conversation
     */
    static async leave(conversationId: string, userId: string): Promise<void> {
        const conversationUser = await prisma.conversationUser.findFirst({
            where: { conversationId, userId },
            include: {
                conversation: {
                    include: { conversationUsers: true },
                },
            },
        });

        if (!conversationUser) {
            throw new AppError('Conversation not found', 404);
        }

        // Delete membership
        await prisma.conversationUser.delete({
            where: { id: conversationUser.id },
        });

        // If group and only one member left, delete conversation
        const remainingMembers = conversationUser.conversation.conversationUsers.length - 1;
        if (conversationUser.conversation.isGroup && remainingMembers === 0) {
            await prisma.conversation.delete({
                where: { id: conversationId },
            });
        }
    }

    /**
     * Mark conversation as read
     */
    static async markAsRead(conversationId: string, userId: string): Promise<void> {
        await prisma.conversationUser.updateMany({
            where: { conversationId, userId },
            data: { lastReadAt: new Date() },
        });
    }

    /**
     * Find existing direct conversation between two users
     */
    private static async findDirectConversation(
        userId1: string,
        userId2: string
    ): Promise<ConversationWithMembers | null> {
        const conversation = await prisma.conversation.findFirst({
            where: {
                isGroup: false,
                AND: [
                    { conversationUsers: { some: { userId: userId1 } } },
                    { conversationUsers: { some: { userId: userId2 } } },
                ],
                conversationUsers: { every: { userId: { in: [userId1, userId2] } } },
            },
            include: {
                conversationUsers: {
                    include: {
                        user: {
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
                    },
                },
            },
        });

        return conversation ? this.formatConversation(conversation) : null;
    }

    /**
     * Format conversation for response
     */
    private static formatConversation(conversation: any): ConversationWithMembers {
        const { conversationUsers, messages, ...rest } = conversation;

        return {
            ...rest,
            members: conversationUsers.map((cu: any) => cu.user),
            lastMessage: messages?.[0] || undefined,
        };
    }
}

export default ConversationService;
