import { Server, Socket } from 'socket.io';
import { DefaultEventsMap } from 'socket.io/dist/typed-events';
import { logger } from '../utils/logger';

export class SocketManager {
    private static instance: SocketManager;
    private io: Server | null = null;
    private userSockets: Map<string, string[]> = new Map();

    private constructor() { }

    static getInstance(): SocketManager {
        if (!SocketManager.instance) {
            SocketManager.instance = new SocketManager();
        }
        return SocketManager.instance;
    }

    initialize(io: Server) {
        this.io = io;
    }

    addUserSocket(userId: string, socketId: string) {
        if (!this.userSockets.has(userId)) {
            this.userSockets.set(userId, []);
        }
        this.userSockets.get(userId)?.push(socketId);
        logger.info(`[SocketManager] Added socket ${socketId} for user ${userId}. Total sockets for user: ${this.userSockets.get(userId)?.length}`);
    }

    removeUserSocket(userId: string, socketId: string) {
        if (this.userSockets.has(userId)) {
            const sockets = this.userSockets.get(userId)?.filter((id) => id !== socketId) || [];
            if (sockets.length === 0) {
                this.userSockets.delete(userId);
            } else {
                this.userSockets.set(userId, sockets);
            }
            logger.info(`[SocketManager] Removed socket ${socketId} for user ${userId}. Remaining sockets: ${sockets.length}`);
        }
    }

    getUserSockets(userId: string): string[] {
        const sockets = this.userSockets.get(userId) || [];
        logger.info(`[SocketManager] Getting sockets for user ${userId}: ${sockets.length} found`);
        return sockets;
    }

    isUserOnline(userId: string): boolean {
        return this.userSockets.has(userId);
    }

    emitToUser(userId: string, event: string, data: any) {
        const sockets = this.getUserSockets(userId);
        logger.info(`[SocketManager] Attempting to emit ${event} to user ${userId}. Sockets found: ${sockets.length}`);

        if (sockets.length > 0 && this.io) {
            sockets.forEach((socketId) => {
                this.io?.to(socketId).emit(event, data);
            });
            logger.info(`[SocketManager] Successfully emitted ${event} to user ${userId} on ${sockets.length} sockets`);
        } else {
            logger.warn(`[SocketManager] Failed to emit ${event} to user ${userId}: No active sockets or IO instance null`);
        }
    }

    emitToRoom(roomId: string, event: string, data: any) {
        if (this.io) {
            this.io.to(roomId).emit(event, data);
            logger.info(`Emitted ${event} to room ${roomId}`);
        }
    }

    getIO(): Server | null {
        return this.io;
    }
}

export const socketManager = SocketManager.getInstance();
