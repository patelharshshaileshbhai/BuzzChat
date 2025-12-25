import { prisma } from '../../config/database';
import { redisHelpers } from '../../config/redis';
import { SafeUser, PaginationQuery, PaginatedResponse } from '../../types';

export class UserService {
    /**
     * Get user by ID
     */
    static async getById(userId: string): Promise<SafeUser | null> {
        const user = await prisma.user.findUnique({
            where: { id: userId },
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
        });

        return user;
    }

    /**
     * Get user by username
     */
    static async getByUsername(username: string): Promise<SafeUser | null> {
        const user = await prisma.user.findUnique({
            where: { username },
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
        });

        return user;
    }

    /**
     * Search users by username or display name
     */
    static async searchUsers(
        query: string,
        currentUserId: string,
        pagination: PaginationQuery = {}
    ): Promise<PaginatedResponse<SafeUser>> {
        const { page = 1, pageSize = 20 } = pagination;
        const skip = (page - 1) * pageSize;

        const where = {
            AND: [
                { id: { not: currentUserId } },
                {
                    OR: [
                        { username: { contains: query, mode: 'insensitive' as const } },
                        { displayName: { contains: query, mode: 'insensitive' as const } },
                        { email: { contains: query, mode: 'insensitive' as const } },
                    ],
                },
            ],
        };

        const [users, total] = await Promise.all([
            prisma.user.findMany({
                where,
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
                skip,
                take: pageSize,
                orderBy: { username: 'asc' },
            }),
            prisma.user.count({ where }),
        ]);

        const totalPages = Math.ceil(total / pageSize);

        return {
            items: users,
            total,
            page,
            pageSize,
            totalPages,
            hasNext: page < totalPages,
            hasPrev: page > 1,
        };
    }

    /**
     * Update user online status
     */
    static async setOnlineStatus(userId: string, isOnline: boolean): Promise<void> {
        await prisma.user.update({
            where: { id: userId },
            data: {
                isOnline,
                lastSeen: new Date(),
            },
        });

        // Update Redis for real-time tracking
        if (isOnline) {
            await redisHelpers.setUserOnline(userId);
        } else {
            await redisHelpers.setUserOffline(userId);
        }
    }

    /**
     * Get online users from a list of user IDs
     */
    static async getOnlineStatusBatch(userIds: string[]): Promise<Record<string, boolean>> {
        const result: Record<string, boolean> = {};

        await Promise.all(
            userIds.map(async (userId) => {
                result[userId] = await redisHelpers.isUserOnline(userId);
            })
        );

        return result;
    }

    /**
     * Update user avatar
     */
    static async updateAvatar(userId: string, avatarUrl: string): Promise<SafeUser> {
        const user = await prisma.user.update({
            where: { id: userId },
            data: { avatar: avatarUrl },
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
        });

        return user;
    }
}

export default UserService;
