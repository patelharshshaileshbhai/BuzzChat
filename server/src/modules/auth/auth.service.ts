import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../../config/database';
import { env } from '../../config/env';
import { getRedisClient } from '../../config/redis';
import { AppError } from '../../middleware/error.middleware';
import { TokenPair, UserPayload, SafeUser } from '../../types';
import { RegisterInput, LoginInput, UpdateProfileInput } from './auth.schema';

export class AuthService {
    private static SALT_ROUNDS = 12;

    /**
     * Register a new user
     */
    static async register(input: RegisterInput): Promise<{ user: SafeUser; tokens: TokenPair }> {
        const { email, username, password, displayName } = input;

        // Check if email already exists
        const existingEmail = await prisma.user.findUnique({
            where: { email },
        });

        if (existingEmail) {
            throw new AppError('Email already registered', 400);
        }

        // Check if username already exists
        const existingUsername = await prisma.user.findUnique({
            where: { username },
        });

        if (existingUsername) {
            throw new AppError('Username already taken', 400);
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, this.SALT_ROUNDS);

        // Create user
        const user = await prisma.user.create({
            data: {
                email,
                username,
                password: hashedPassword,
                displayName: displayName || username,
            },
        });

        // Generate tokens
        const tokens = await this.generateTokens(user);

        // Return user without sensitive data
        const safeUser = this.sanitizeUser(user);

        return { user: safeUser, tokens };
    }

    /**
     * Login with email and password
     */
    static async login(input: LoginInput): Promise<{ user: SafeUser; tokens: TokenPair }> {
        const { email, password } = input;

        // Find user
        const user = await prisma.user.findUnique({
            where: { email },
        });

        if (!user) {
            throw new AppError('Invalid email or password', 401);
        }

        if (!user.password) {
            throw new AppError('Please login with Google', 401);
        }

        // Verify password
        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            throw new AppError('Invalid email or password', 401);
        }

        // Update user online status
        await prisma.user.update({
            where: { id: user.id },
            data: { isOnline: true, lastSeen: new Date() },
        });

        // Generate tokens
        const tokens = await this.generateTokens(user);

        // Return user without sensitive data
        const safeUser = this.sanitizeUser(user);

        return { user: safeUser, tokens };
    }

    /**
     * Generate access and refresh tokens
     */
    static async generateTokens(user: { id: string; email: string; username: string; displayName?: string | null; avatar?: string | null }): Promise<TokenPair> {
        const payload: UserPayload = {
            id: user.id,
            email: user.email,
            username: user.username,
            displayName: user.displayName || undefined,
            avatar: user.avatar || undefined,
        };

        const accessToken = jwt.sign(payload, env.jwt.accessSecret, {
            expiresIn: env.jwt.accessExpiresIn as string,
        } as jwt.SignOptions);

        const refreshToken = jwt.sign({ id: user.id }, env.jwt.refreshSecret, {
            expiresIn: env.jwt.refreshExpiresIn as string,
        } as jwt.SignOptions);

        // Calculate expiry date (7 days from now)
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7);

        // Store refresh token in database
        await prisma.refreshToken.create({
            data: {
                token: refreshToken,
                userId: user.id,
                expiresAt,
            },
        });

        return { accessToken, refreshToken };
    }

    /**
     * Refresh access token using refresh token
     */
    static async refreshToken(refreshToken: string): Promise<TokenPair> {
        try {
            // Verify refresh token
            const decoded = jwt.verify(refreshToken, env.jwt.refreshSecret) as { id: string };

            // Check if refresh token exists in database
            const storedToken = await prisma.refreshToken.findUnique({
                where: { token: refreshToken },
                include: { user: true },
            });

            if (!storedToken) {
                throw new AppError('Invalid refresh token', 401);
            }

            if (storedToken.expiresAt < new Date()) {
                // Delete expired token
                await prisma.refreshToken.delete({
                    where: { id: storedToken.id },
                });
                throw new AppError('Refresh token expired', 401);
            }

            // Delete old refresh token
            await prisma.refreshToken.delete({
                where: { id: storedToken.id },
            });

            // Generate new tokens
            return this.generateTokens(storedToken.user);
        } catch (error) {
            if (error instanceof AppError) {
                throw error;
            }
            throw new AppError('Invalid refresh token', 401);
        }
    }

    /**
     * Logout user
     */
    static async logout(userId: string, refreshToken?: string): Promise<void> {
        // Update user online status
        await prisma.user.update({
            where: { id: userId },
            data: { isOnline: false, lastSeen: new Date() },
        });

        // Delete specific refresh token or all user's refresh tokens
        if (refreshToken) {
            await prisma.refreshToken.deleteMany({
                where: { token: refreshToken },
            });
        } else {
            await prisma.refreshToken.deleteMany({
                where: { userId },
            });
        }

        // Clear Redis session
        const redis = getRedisClient();
        await redis.del(`session:${userId}`);
        await redis.srem('online_users', userId);
    }

    /**
     * Get user by ID
     */
    static async getUserById(userId: string): Promise<SafeUser | null> {
        const user = await prisma.user.findUnique({
            where: { id: userId },
        });

        return user ? this.sanitizeUser(user) : null;
    }

    /**
     * Update user profile
     */
    static async updateProfile(userId: string, input: UpdateProfileInput): Promise<SafeUser> {
        // Check if username is taken (if updating username)
        if (input.username) {
            const existingUser = await prisma.user.findFirst({
                where: {
                    username: input.username,
                    NOT: { id: userId },
                },
            });

            if (existingUser) {
                throw new AppError('Username already taken', 400);
            }
        }

        const user = await prisma.user.update({
            where: { id: userId },
            data: input,
        });

        return this.sanitizeUser(user);
    }

    /**
     * Handle Google OAuth callback
     */
    static async handleGoogleAuth(googleUser: any): Promise<{ user: SafeUser; tokens: TokenPair }> {
        const tokens = await this.generateTokens(googleUser);
        const safeUser = this.sanitizeUser(googleUser);
        return { user: safeUser, tokens };
    }

    /**
     * Verify access token
     */
    static verifyAccessToken(token: string): UserPayload {
        try {
            return jwt.verify(token, env.jwt.accessSecret) as UserPayload;
        } catch (error) {
            throw new AppError('Invalid or expired token', 401);
        }
    }

    /**
     * Remove sensitive data from user object
     */
    private static sanitizeUser(user: any): SafeUser {
        const { password, googleId, ...safeUser } = user;
        return safeUser;
    }
}

export default AuthService;
