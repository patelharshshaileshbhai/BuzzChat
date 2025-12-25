import api from './api';
import { ApiResponse, Message } from '../types';

interface SendMessageData {
    content?: string;
    type: 'TEXT' | 'IMAGE' | 'VIDEO' | 'AUDIO' | 'FILE';
    replyToId?: string;
}

export const messageService = {
    async getMessages(
        conversationId: string,
        options: { before?: string; after?: string; limit?: number } = {}
    ): Promise<Message[]> {
        const params = new URLSearchParams();
        if (options.before) params.append('before', options.before);
        if (options.after) params.append('after', options.after);
        if (options.limit) params.append('limit', options.limit.toString());

        const response = await api.get<ApiResponse<{ messages: Message[] }>>(
            `/conversations/${conversationId}/messages?${params.toString()}`
        );
        if (!response.data.success || !response.data.data) {
            throw new Error(response.data.error || 'Failed to get messages');
        }
        return response.data.data.messages;
    },

    async send(conversationId: string, data: SendMessageData): Promise<Message> {
        const response = await api.post<ApiResponse<{ message: Message }>>(
            `/conversations/${conversationId}/messages`,
            data
        );
        if (!response.data.success || !response.data.data) {
            throw new Error(response.data.error || 'Failed to send message');
        }
        return response.data.data.message;
    },

    async sendWithAttachments(
        conversationId: string,
        data: SendMessageData,
        files: File[]
    ): Promise<Message> {
        const formData = new FormData();
        if (data.content) formData.append('content', data.content);
        formData.append('type', data.type);
        if (data.replyToId) formData.append('replyToId', data.replyToId);
        files.forEach((file) => formData.append('files', file));

        const response = await api.post<ApiResponse<{ message: Message }>>(
            `/conversations/${conversationId}/messages`,
            formData,
            {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            }
        );
        if (!response.data.success || !response.data.data) {
            throw new Error(response.data.error || 'Failed to send message');
        }
        return response.data.data.message;
    },

    async update(messageId: string, content: string): Promise<Message> {
        const response = await api.put<ApiResponse<{ message: Message }>>(
            `/messages/${messageId}`,
            { content }
        );
        if (!response.data.success || !response.data.data) {
            throw new Error(response.data.error || 'Failed to update message');
        }
        return response.data.data.message;
    },

    async delete(messageId: string): Promise<void> {
        await api.delete(`/messages/${messageId}`);
    },

    async markAsRead(conversationId: string): Promise<void> {
        await api.post(`/conversations/${conversationId}/messages/read`);
    },
};

export default messageService;
