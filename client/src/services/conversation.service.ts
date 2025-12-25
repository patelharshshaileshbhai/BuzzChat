import api from './api';
import { ApiResponse, Conversation, PaginatedResponse } from '../types';

interface CreateConversationData {
    name?: string;
    isGroup?: boolean;
    memberIds: string[];
}

export const conversationService = {
    async getAll(page = 1, pageSize = 20): Promise<PaginatedResponse<Conversation>> {
        const response = await api.get<ApiResponse<PaginatedResponse<Conversation>>>(
            `/conversations?page=${page}&pageSize=${pageSize}`
        );
        if (!response.data.success || !response.data.data) {
            throw new Error(response.data.error || 'Failed to get conversations');
        }
        return response.data.data;
    },

    async getById(id: string): Promise<Conversation> {
        const response = await api.get<ApiResponse<{ conversation: Conversation }>>(
            `/conversations/${id}`
        );
        if (!response.data.success || !response.data.data) {
            throw new Error(response.data.error || 'Failed to get conversation');
        }
        return response.data.data.conversation;
    },

    async create(data: CreateConversationData): Promise<Conversation> {
        const response = await api.post<ApiResponse<{ conversation: Conversation }>>(
            '/conversations',
            data
        );
        if (!response.data.success || !response.data.data) {
            throw new Error(response.data.error || 'Failed to create conversation');
        }
        return response.data.data.conversation;
    },

    async markAsRead(conversationId: string): Promise<void> {
        await api.post(`/conversations/${conversationId}/read`);
    },

    async leave(conversationId: string): Promise<void> {
        await api.delete(`/conversations/${conversationId}/leave`);
    },
};

export default conversationService;
