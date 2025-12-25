import http from 'http';
import createApp from './app';
import { env } from './config/env';
import { connectDatabase, disconnectDatabase } from './config/database';
import { createRedisClient, disconnectRedis } from './config/redis';
import { connectRabbitMQ, disconnectRabbitMQ } from './config/rabbitmq';
import { initializeSocket } from './socket/socket.handler';
import { logger } from './utils/logger';

const startServer = async () => {
    try {
        // Connect to database (required)
        await connectDatabase();

        // Connect to Redis (optional - log warning if fails)
        try {
            createRedisClient();
        } catch (redisError) {
            logger.warn('⚠️ Redis connection failed - continuing without Redis:', redisError);
        }

        // Connect to RabbitMQ (optional - log warning if fails)
        try {
            await connectRabbitMQ();
        } catch (rabbitError) {
            logger.warn('⚠️ RabbitMQ connection failed - continuing without RabbitMQ:', rabbitError);
        }

        // Create Express app
        const app = createApp();

        // Create HTTP server
        const httpServer = http.createServer(app);

        // Initialize Socket.IO
        const io = initializeSocket(httpServer);

        // Start server
        httpServer.listen(env.port, () => {
            logger.info(`🚀 Server running on port ${env.port}`);
            logger.info(`📝 Environment: ${env.nodeEnv}`);
            logger.info(`🔗 API URL: http://localhost:${env.port}`);
            logger.info(`🔌 WebSocket ready`);
        });

        // Graceful shutdown
        const shutdown = async (signal: string) => {
            logger.info(`${signal} received, shutting down gracefully...`);

            httpServer.close(async () => {
                logger.info('HTTP server closed');

                await disconnectDatabase();
                await disconnectRedis();
                await disconnectRabbitMQ();

                logger.info('All connections closed');
                process.exit(0);
            });

            // Force shutdown after 10 seconds
            setTimeout(() => {
                logger.error('Forced shutdown after timeout');
                process.exit(1);
            }, 10000);
        };

        process.on('SIGTERM', () => shutdown('SIGTERM'));
        process.on('SIGINT', () => shutdown('SIGINT'));

    } catch (error) {
        logger.error('Failed to start server:', error);
        process.exit(1);
    }
};

startServer();
