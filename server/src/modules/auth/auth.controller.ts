import { Request, Response, NextFunction } from 'express';
import { AuthService } from './auth.service';
import { asyncHandler } from '../../middleware/error.middleware';
import { AuthenticatedRequest, ApiResponse } from '../../types';
import { env } from '../../config/env';

export class AuthController {
    /**
     * POST /api/auth/register
     * Register a new user
     */
    static register = asyncHandler(async (req: Request, res: Response) => {
        const { user, tokens } = await AuthService.register(req.body);

        // Set refresh token as HTTP-only cookie
        res.cookie('refreshToken', tokens.refreshToken, {
            httpOnly: true,
            secure: env.isProd,
            sameSite: 'lax',
            maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        });

        const response: ApiResponse = {
            success: true,
            data: {
                user,
                accessToken: tokens.accessToken,
            },
            message: 'Registration successful',
        };

        res.status(201).json(response);
    });

    /**
     * POST /api/auth/login
     * Login with email and password
     */
    static login = asyncHandler(async (req: Request, res: Response) => {
        const { user, tokens } = await AuthService.login(req.body);

        // Set refresh token as HTTP-only cookie
        res.cookie('refreshToken', tokens.refreshToken, {
            httpOnly: true,
            secure: env.isProd,
            sameSite: 'lax',
            maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        });

        const response: ApiResponse = {
            success: true,
            data: {
                user,
                accessToken: tokens.accessToken,
            },
            message: 'Login successful',
        };

        res.status(200).json(response);
    });

    /**
     * POST /api/auth/refresh
     * Refresh access token
     */
    static refreshToken = asyncHandler(async (req: Request, res: Response) => {
        const refreshToken = req.cookies.refreshToken || req.body.refreshToken;

        if (!refreshToken) {
            const response: ApiResponse = {
                success: false,
                error: 'Refresh token not provided',
            };
            res.status(401).json(response);
            return;
        }

        const tokens = await AuthService.refreshToken(refreshToken);

        // Update refresh token cookie
        res.cookie('refreshToken', tokens.refreshToken, {
            httpOnly: true,
            secure: env.isProd,
            sameSite: 'lax',
            maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        });

        const response: ApiResponse = {
            success: true,
            data: {
                accessToken: tokens.accessToken,
            },
        };

        res.status(200).json(response);
    });

    /**
     * POST /api/auth/logout
     * Logout user
     */
    static logout = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
        const userId = req.user?.id;
        const refreshToken = req.cookies.refreshToken;

        if (userId) {
            await AuthService.logout(userId, refreshToken);
        }

        // Clear refresh token cookie
        res.clearCookie('refreshToken');

        const response: ApiResponse = {
            success: true,
            message: 'Logout successful',
        };

        res.status(200).json(response);
    });

    /**
     * GET /api/auth/me
     * Get current user
     */
    static getMe = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
        const userId = req.user?.id;

        if (!userId) {
            const response: ApiResponse = {
                success: false,
                error: 'Unauthorized',
            };
            res.status(401).json(response);
            return;
        }

        const user = await AuthService.getUserById(userId);

        if (!user) {
            const response: ApiResponse = {
                success: false,
                error: 'User not found',
            };
            res.status(404).json(response);
            return;
        }

        const response: ApiResponse = {
            success: true,
            data: { user },
        };

        res.status(200).json(response);
    });

    /**
     * PUT /api/auth/profile
     * Update user profile
     */
    static updateProfile = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
        const userId = req.user?.id;

        if (!userId) {
            const response: ApiResponse = {
                success: false,
                error: 'Unauthorized',
            };
            res.status(401).json(response);
            return;
        }

        const user = await AuthService.updateProfile(userId, req.body);

        const response: ApiResponse = {
            success: true,
            data: { user },
            message: 'Profile updated successfully',
        };

        res.status(200).json(response);
    });

    /**
     * GET /api/auth/google
     * Redirect to Google OAuth
     */
    static googleAuth = (req: Request, res: Response, next: NextFunction) => {
        // Handled by passport.authenticate('google')
        next();
    };

    /**
     * GET /api/auth/google/callback
     * Handle Google OAuth callback
     */
    static googleCallback = asyncHandler(async (req: Request, res: Response) => {
        const user = req.user as any;

        if (!user) {
            res.redirect(`${env.clientUrl}/login?error=auth_failed`);
            return;
        }

        const { tokens } = await AuthService.handleGoogleAuth(user);

        // Set refresh token as HTTP-only cookie
        res.cookie('refreshToken', tokens.refreshToken, {
            httpOnly: true,
            secure: env.isProd,
            sameSite: 'lax',
            maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        });

        // Redirect to frontend with access token
        res.redirect(`${env.clientUrl}/auth/callback?token=${tokens.accessToken}`);
    });
}

export default AuthController;
