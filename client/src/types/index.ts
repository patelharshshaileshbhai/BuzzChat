// User types
export interface User {
    id: string;
    email: string;
    username: string;
    displayName?: string;
    avatar?: string;
    isOnline: boolean;
    lastSeen?: string;
    createdAt: string;
    updatedAt: string;
}

// Auth types
export interface AuthState {
    user: User | null;
    accessToken: string | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    error: string | null;
}

export interface LoginCredentials {
    email: string;
    password: string;
}

export interface RegisterCredentials {
    email: string;
    username: string;
    password: string;
    displayName?: string;
}

// Message types
export type MessageType = 'TEXT' | 'IMAGE' | 'VIDEO' | 'AUDIO' | 'FILE';
export type MessageStatus = 'SENDING' | 'SENT' | 'DELIVERED' | 'READ' | 'FAILED';

export interface Attachment {
    id: string;
    url: string;
    type: string;
    name: string;
    size: number;
    mimeType?: string;
}

export interface Message {
    id: string;
    content?: string;
    type: MessageType;
    senderId: string;
    conversationId: string;
    status: MessageStatus;
    isEdited: boolean;
    isDeleted: boolean;
    createdAt: string;
    updatedAt: string;
    sender: User;
    attachments: Attachment[];
    replyTo?: {
        id: string;
        content?: string;
        sender: {
            id: string;
            username: string;
            displayName?: string;
        };
    };
}

// Conversation types
export interface Conversation {
    id: string;
    name?: string;
    isGroup: boolean;
    avatar?: string;
    createdAt: string;
    updatedAt: string;
    members: User[];
    lastMessage?: Message;
    unreadCount?: number;
}

// Chat state
export interface ChatState {
    conversations: Conversation[];
    activeConversation: Conversation | null;
    messages: Record<string, Message[]>;
    typingUsers: Record<string, string[]>;
    isLoading: boolean;
    error: string | null;
}

// Theme types
export type ThemeType = 'light' | 'dark' | 'neon-blue' | 'neon-best';

export interface ThemeState {
    current: ThemeType;
}

// API Response types
export interface ApiResponse<T = unknown> {
    success: boolean;
    data?: T;
    message?: string;
    error?: string;
    errors?: { field: string; message: string }[];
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

// Socket event types
export interface TypingEvent {
    conversationId: string;
    userId: string;
    isTyping: boolean;
}

export interface UserStatusEvent {
    userId: string;
    isOnline: boolean;
}

export interface MessageReadEvent {
    conversationId: string;
    userId: string;
}
