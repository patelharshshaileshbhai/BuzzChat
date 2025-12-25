import { Server as HTTPServer } from 'http';
import { Server, Socket } from 'socket.io';
import { AuthService } from '../modules/auth/auth.service';
import { MessageService } from '../modules/message/message.service';
import { UserService } from '../modules/user/user.service';
import { ConversationService } from '../modules/conversation/conversation.service';
import { redisHelpers } from '../config/redis';
import { prisma } from '../config/database';
import { SOCKET_EVENTS } from './events';
import { env } from '../config/env';
import { logger } from '../utils/logger';
import { UserPayload, SendMessageRequest } from '../types';
import { socketManager } from './socket.manager';
import jwt from 'jsonwebtoken';

interface AuthenticatedSocket extends Socket {
    user?: UserPayload;
}

export const initializeSocket = (httpServer: HTTPServer): Server => {
    const io = new Server(httpServer, {
        cors: {
            origin: env.clientUrl,
            methods: ['GET', 'POST'],
            credentials: true,
        },
        pingTimeout: 60000,
        pingInterval: 25000,
    });

    socketManager.initialize(io);

    // Authentication middleware
    io.use(async (socket: AuthenticatedSocket, next) => {
        try {
            const token = socket.handshake.auth.token || socket.handshake.query.token;

            if (!token) {
                return next(new Error('Authentication required'));
            }

            const user = AuthService.verifyAccessToken(token as string);
            socket.user = user;

            next();
        } catch (error) {
            logger.error('Socket authentication error:', error);
            next(new Error('Authentication failed'));
        }
    });

    io.on(SOCKET_EVENTS.CONNECTION, async (socket: AuthenticatedSocket) => {
        const userId = socket.user!.id;
        logger.info(`User ${userId} connected via socket ${socket.id}`);

        // Track socket connection
        socketManager.addUserSocket(userId, socket.id);

        // Set user online
        await UserService.setOnlineStatus(userId, true);

        // Join user's conversation rooms
        const conversations = await prisma.conversationUser.findMany({
            where: { userId },
            select: { conversationId: true },
        });

        conversations.forEach(({ conversationId }) => {
            socket.join(`conversation:${conversationId}`);
        });

        // Broadcast online status to relevant users
        broadcastUserStatus(userId, true);

        // Handle new message
        socket.on(SOCKET_EVENTS.MESSAGE_SEND, async (data: SendMessageRequest) => {
            logger.info(`Received message from user ${userId} for conversation ${data.conversationId}`);
            try {
                const message = await MessageService.send(userId, data.conversationId, {
                    content: data.content,
                    type: data.type,
                    replyToId: data.replyToId,
                }, data.attachments);

                logger.info(`Message saved with ID ${message.id}. Broadcasting to conversation ${data.conversationId}`);

                // Emit to all users in the conversation
                socketManager.emitToRoom(`conversation:${data.conversationId}`, SOCKET_EVENTS.MESSAGE_NEW, message);
            } catch (error: any) {
                logger.error('Error sending message:', error);
                socket.emit(SOCKET_EVENTS.ERROR, { message: error.message });
            }
        });

        // Handle typing start
        socket.on(SOCKET_EVENTS.TYPING_START, async (data: { conversationId: string }) => {
            await redisHelpers.setTyping(userId, data.conversationId);

            socket.to(`conversation:${data.conversationId}`).emit(
                SOCKET_EVENTS.TYPING_UPDATE,
                {
                    conversationId: data.conversationId,
                    userId,
                    isTyping: true,
                }
            );
        });

        // Handle typing stop
        socket.on(SOCKET_EVENTS.TYPING_STOP, async (data: { conversationId: string }) => {
            socket.to(`conversation:${data.conversationId}`).emit(
                SOCKET_EVENTS.TYPING_UPDATE,
                {
                    conversationId: data.conversationId,
                    userId,
                    isTyping: false,
                }
            );
        });

        // Handle message delivered
        socket.on(SOCKET_EVENTS.MESSAGE_DELIVERED, async (data: { conversationId: string; messageId: string }) => {
            try {
                // Update message status in database
                const message = await MessageService.updateStatus(data.messageId, 'DELIVERED');

                // Notify everyone in conversation (so sender sees the update)
                socketManager.emitToRoom(`conversation:${data.conversationId}`, SOCKET_EVENTS.MESSAGE_UPDATED, message);
            } catch (error) {
                logger.error('Error handling message delivery:', error);
            }
        });

        // Handle message read
        socket.on(SOCKET_EVENTS.MESSAGES_READ, async (data: { conversationId: string }) => {
            await MessageService.markAsRead(data.conversationId, userId);
            await ConversationService.markAsRead(data.conversationId, userId);

            socket.to(`conversation:${data.conversationId}`).emit(
                SOCKET_EVENTS.MESSAGES_READ,
                {
                    conversationId: data.conversationId,
                    userId,
                }
            );
        });

        // Handle joining a conversation room
        socket.on(SOCKET_EVENTS.CONVERSATION_JOIN, (data: { conversationId: string }) => {
            socket.join(`conversation:${data.conversationId}`);
        });

        // Handle leaving a conversation room
        socket.on(SOCKET_EVENTS.CONVERSATION_LEAVE, (data: { conversationId: string }) => {
            socket.leave(`conversation:${data.conversationId}`);
        });

        // Handle disconnect
        socket.on(SOCKET_EVENTS.DISCONNECT, async () => {
            logger.info(`User ${userId} disconnected from socket ${socket.id}`);

            // Remove socket from tracking
            socketManager.removeUserSocket(userId, socket.id);

            // If no more sockets for this user, set offline
            if (!socketManager.isUserOnline(userId)) {
                await UserService.setOnlineStatus(userId, false);
                broadcastUserStatus(userId, false);
            }
        });
    });

    return io;
};

// Helper to broadcast user status
const broadcastUserStatus = async (userId: string, isOnline: boolean) => {
    // Get all conversations the user is part of
    const conversations = await prisma.conversationUser.findMany({
        where: { userId },
        select: { conversationId: true },
    });

    // Broadcast to each conversation
    conversations.forEach(({ conversationId }) => {
        socketManager.emitToRoom(`conversation:${conversationId}`, SOCKET_EVENTS.USER_STATUS, {
            userId,
            isOnline,
        });
    });
};

