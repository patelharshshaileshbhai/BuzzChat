import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import path from 'path';
import passport from 'passport';

import { env } from './config/env';
import { configurePassport } from './config/passport';
import { notFoundHandler, errorHandler } from './middleware/error.middleware';
import { apiLimiter } from './middleware/rate-limit.middleware';

// Import routes
import { authRoutes } from './modules/auth';
import { userRoutes } from './modules/user';
import { conversationRoutes } from './modules/conversation';
import { messageRoutes } from './modules/message';
import { uploadRoutes } from './modules/upload';

const createApp = (): Application => {
    const app = express();

    // Security middleware
    app.use(helmet({
        crossOriginResourcePolicy: { policy: 'cross-origin' },
    }));

    // CORS
    app.use(cors({
        origin: env.clientUrl,
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
    }));

    // Body parsing
    app.use(express.json({ limit: '10mb' }));
    app.use(express.urlencoded({ extended: true, limit: '10mb' }));

    // Cookie parsing
    app.use(cookieParser());

    // Passport initialization
    configurePassport();
    app.use(passport.initialize());

    // Static files (uploads)
    app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

    // Rate limiting for API routes
    app.use('/api', apiLimiter);

    // Health check
    app.get('/health', (req, res) => {
        res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
    });

    // API routes
    app.use('/api/auth', authRoutes);
    app.use('/api/users', userRoutes);
    app.use('/api/conversations', conversationRoutes);
    app.use('/api', messageRoutes);
    app.use('/api/upload', uploadRoutes);

    // 404 handler
    app.use(notFoundHandler);

    // Error handler
    app.use(errorHandler);

    return app;
};

export default createApp;
