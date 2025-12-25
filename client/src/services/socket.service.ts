import { io, Socket } from 'socket.io-client';
import { Message, TypingEvent, UserStatusEvent, MessageReadEvent } from '../types';

class SocketService {
    private socket: Socket | null = null;
    private isConnecting = false;

    connect(token: string): Socket {
        if (this.socket?.connected) {
            // If already connected, check if token is the same (optional, but good practice). 
            // For now, just return.
            return this.socket;
        }

        if (this.socket) {
            // If socket exists but disconnected, connect it
            this.socket.auth = { token };
            this.socket.connect();
            return this.socket;
        }

        if (this.isConnecting) {
            return this.socket!; // Should verify if this is actually safe, but typically we want to avoid double init
        }

        this.isConnecting = true;

        const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3001';
        console.log(`[SocketService] Connecting to ${socketUrl}`);

        this.socket = io(socketUrl, {
            auth: { token },
            transports: ['websocket', 'polling'],
            reconnection: true,
            reconnectionAttempts: 10,
            reconnectionDelay: 1000,
            autoConnect: true,
        });

        this.socket.on('connect', () => {
            console.log('Socket connected');
            this.isConnecting = false;
        });

        this.socket.on('disconnect', (reason) => {
            console.log('Socket disconnected:', reason);
        });

        this.socket.on('connect_error', (error) => {
            console.error('Socket connection error:', error);
            this.isConnecting = false;
        });

        return this.socket;
    }

    disconnect(): void {
        if (this.socket) {
            this.socket.disconnect();
            this.socket = null;
        }
    }

    getSocket(): Socket | null {
        return this.socket;
    }

    isConnected(): boolean {
        return this.socket?.connected ?? false;
    }

    // Message events
    sendMessage(data: { conversationId: string; content?: string; type: string }): void {
        this.socket?.emit('message:send', data);
    }

    sendDeliveryReceipt(data: { conversationId: string; messageId: string }): void {
        this.socket?.emit('message:delivered', data);
    }

    onNewMessage(callback: (message: Message) => void): void {
        this.socket?.on('message:new', callback);
    }

    onMessageUpdated(callback: (message: Message) => void): void {
        this.socket?.on('message:updated', callback);
    }

    onMessageDeleted(callback: (data: { messageId: string; conversationId: string }) => void): void {
        this.socket?.on('message:deleted', callback);
    }

    // Typing events
    startTyping(conversationId: string): void {
        this.socket?.emit('typing:start', { conversationId });
    }

    stopTyping(conversationId: string): void {
        this.socket?.emit('typing:stop', { conversationId });
    }

    onTypingUpdate(callback: (data: TypingEvent) => void): void {
        this.socket?.on('typing:update', callback);
    }

    // Read events
    markAsRead(conversationId: string): void {
        this.socket?.emit('messages:read', { conversationId });
    }

    onMessagesRead(callback: (data: MessageReadEvent) => void): void {
        this.socket?.on('messages:read', callback);
    }

    // User status events
    onUserStatus(callback: (data: UserStatusEvent) => void): void {
        this.socket?.on('user:status', callback);
    }

    // Conversation events
    onConversationNew(callback: (conversation: any) => void): void {
        this.socket?.on('conversation:new', callback);
    }

    joinConversation(conversationId: string): void {
        this.socket?.emit('conversation:join', { conversationId });
    }

    leaveConversation(conversationId: string): void {
        this.socket?.emit('conversation:leave', { conversationId });
    }

    // Clean up listeners
    removeAllListeners(): void {
        if (this.socket) {
            this.socket.removeAllListeners();
        }
    }
}

export const socketService = new SocketService();
export default socketService;
