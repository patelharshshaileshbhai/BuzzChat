import Redis from 'ioredis';
import { env } from './env';

let redisClient: Redis | null = null;

export const createRedisClient = (): Redis => {
    if (redisClient) {
        return redisClient;
    }

    redisClient = new Redis({
        host: env.redis.host,
        port: env.redis.port,
        password: env.redis.password || undefined,
        retryStrategy: (times) => {
            const delay = Math.min(times * 50, 2000);
            return delay;
        },
        maxRetriesPerRequest: 3,
    });

    redisClient.on('connect', () => {
        console.log('✅ Redis connected successfully');
    });

    redisClient.on('error', (error) => {
        console.error('❌ Redis connection error:', error);
    });

    redisClient.on('close', () => {
        console.log('Redis connection closed');
    });

    return redisClient;
};

export const getRedisClient = (): Redis => {
    if (!redisClient) {
        return createRedisClient();
    }
    return redisClient;
};

export const disconnectRedis = async (): Promise<void> => {
    if (redisClient) {
        await redisClient.quit();
        redisClient = null;
        console.log('Redis disconnected');
    }
};

// Redis helper functions
export const redisHelpers = {
    // Session management
    async setSession(userId: string, sessionData: object, ttl: number = 86400): Promise<void> {
        const redis = getRedisClient();
        await redis.setex(`session:${userId}`, ttl, JSON.stringify(sessionData));
    },

    async getSession(userId: string): Promise<object | null> {
        const redis = getRedisClient();
        const data = await redis.get(`session:${userId}`);
        return data ? JSON.parse(data) : null;
    },

    async deleteSession(userId: string): Promise<void> {
        const redis = getRedisClient();
        await redis.del(`session:${userId}`);
    },

    // User online status
    async setUserOnline(userId: string): Promise<void> {
        const redis = getRedisClient();
        await redis.sadd('online_users', userId);
        await redis.setex(`user:${userId}:status`, 300, 'online'); // 5 min TTL
    },

    async setUserOffline(userId: string): Promise<void> {
        const redis = getRedisClient();
        await redis.srem('online_users', userId);
        await redis.del(`user:${userId}:status`);
    },

    async getOnlineUsers(): Promise<string[]> {
        const redis = getRedisClient();
        return redis.smembers('online_users');
    },

    async isUserOnline(userId: string): Promise<boolean> {
        const redis = getRedisClient();
        return (await redis.sismember('online_users', userId)) === 1;
    },

    // Typing indicators
    async setTyping(userId: string, conversationId: string): Promise<void> {
        const redis = getRedisClient();
        await redis.setex(`typing:${conversationId}:${userId}`, 5, '1'); // 5 second TTL
    },

    async getTypingUsers(conversationId: string): Promise<string[]> {
        const redis = getRedisClient();
        const keys = await redis.keys(`typing:${conversationId}:*`);
        return keys.map(key => key.split(':')[2]);
    },

    // Message caching
    async cacheMessage(messageId: string, messageData: object, ttl: number = 3600): Promise<void> {
        const redis = getRedisClient();
        await redis.setex(`message:${messageId}`, ttl, JSON.stringify(messageData));
    },

    async getCachedMessage(messageId: string): Promise<object | null> {
        const redis = getRedisClient();
        const data = await redis.get(`message:${messageId}`);
        return data ? JSON.parse(data) : null;
    },

    // Rate limiting
    async checkRateLimit(key: string, limit: number, windowSeconds: number): Promise<boolean> {
        const redis = getRedisClient();
        const current = await redis.incr(`ratelimit:${key}`);
        if (current === 1) {
            await redis.expire(`ratelimit:${key}`, windowSeconds);
        }
        return current <= limit;
    },
};
