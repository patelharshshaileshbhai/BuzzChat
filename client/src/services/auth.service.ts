import api from './api';
import { ApiResponse, User, LoginCredentials, RegisterCredentials } from '../types';

interface AuthResponse {
    user: User;
    accessToken: string;
}

export const authService = {
    async register(credentials: RegisterCredentials): Promise<AuthResponse> {
        const response = await api.post<ApiResponse<AuthResponse>>('/auth/register', credentials);
        if (!response.data.success || !response.data.data) {
            throw new Error(response.data.error || 'Registration failed');
        }
        return response.data.data;
    },

    async login(credentials: LoginCredentials): Promise<AuthResponse> {
        const response = await api.post<ApiResponse<AuthResponse>>('/auth/login', credentials);
        if (!response.data.success || !response.data.data) {
            throw new Error(response.data.error || 'Login failed');
        }
        return response.data.data;
    },

    async logout(): Promise<void> {
        await api.post('/auth/logout');
        localStorage.removeItem('accessToken');
    },

    async getMe(): Promise<User> {
        const response = await api.get<ApiResponse<{ user: User }>>('/auth/me');
        if (!response.data.success || !response.data.data) {
            throw new Error(response.data.error || 'Failed to get user');
        }
        return response.data.data.user;
    },

    async refreshToken(): Promise<string> {
        const response = await api.post<ApiResponse<{ accessToken: string }>>('/auth/refresh');
        if (!response.data.success || !response.data.data) {
            throw new Error(response.data.error || 'Token refresh failed');
        }
        return response.data.data.accessToken;
    },

    getGoogleAuthUrl(): string {
        return '/api/auth/google';
    },
};

export default authService;
