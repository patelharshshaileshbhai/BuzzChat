import { Request } from 'express';
import { User, Message, Conversation, Attachment } from '@prisma/client';

// Extend Express Request to include user
export interface AuthenticatedRequest extends Request {
    user?: UserPayload;
}

// JWT Payload
export interface UserPayload {
    id: string;
    email: string;
    username: string;
    displayName?: string;
    avatar?: string;
}

// Token Types
export interface TokenPair {
    accessToken: string;
    refreshToken: string;
}

// API Response Types
export interface ApiResponse<T = any> {
    success: boolean;
    data?: T;
    message?: string;
    error?: string;
    errors?: ValidationError[];
}

export interface ValidationError {
    field: string;
    message: string;
}

export interface PaginatedResponse<T> {
    items: T[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
}

// Pagination Query
export interface PaginationQuery {
    page?: number;
    pageSize?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
}

// User Types
export type SafeUser = Omit<User, 'password' | 'googleId'>;

export interface UserWithConversations extends SafeUser {
    conversations: ConversationWithMembers[];
}

// Message Types
export interface MessageWithSender extends Message {
    sender: SafeUser;
    attachments: Attachment[];
}

export interface SendMessageRequest {
    content?: string;
    type: 'TEXT' | 'IMAGE' | 'VIDEO' | 'AUDIO' | 'FILE';
    conversationId: string;
    replyToId?: string;
}

// Conversation Types
export interface ConversationWithMembers extends Conversation {
    members: SafeUser[];
    lastMessage?: MessageWithSender;
    unreadCount?: number;
}

export interface CreateConversationRequest {
    name?: string;
    isGroup?: boolean;
    memberIds: string[];
}

// Socket Events
export interface SocketEvents {
    // Client to Server
    'message:send': (data: SendMessageRequest) => void;
    'message:read': (data: { conversationId: string; messageId: string }) => void;
    'typing:start': (data: { conversationId: string }) => void;
    'typing:stop': (data: { conversationId: string }) => void;
    'user:online': () => void;
    'user:offline': () => void;

    // Server to Client
    'message:new': (message: MessageWithSender) => void;
    'message:updated': (message: MessageWithSender) => void;
    'message:deleted': (data: { messageId: string; conversationId: string }) => void;
    'message:delivered': (data: { messageId: string }) => void;
    'messages:read': (data: { conversationId: string; userId: string }) => void;
    'typing:update': (data: { conversationId: string; userId: string; isTyping: boolean }) => void;
    'user:status': (data: { userId: string; isOnline: boolean }) => void;
    'conversation:new': (conversation: ConversationWithMembers) => void;
    'conversation:updated': (conversation: ConversationWithMembers) => void;
    error: (error: { message: string }) => void;
}

// Queue Message Types
export interface QueueMessage {
    type: 'NEW_MESSAGE' | 'MESSAGE_READ' | 'MESSAGE_DELETED' | 'USER_STATUS';
    payload: any;
    timestamp: Date;
}

// File Upload Types
export interface UploadedFile {
    url: string;
    name: string;
    type: string;
    size: number;
    mimeType: string;
}

// WebSocket authenticated user
export interface SocketUser {
    id: string;
    username: string;
    socketId: string;
}
