import { Request, Response, NextFunction, RequestHandler } from 'express';
import { AuthService } from './auth.service';
import { AuthenticatedRequest, ApiResponse } from '../../types';

/**
 * Authentication middleware - Verifies JWT access token
 */
export const authenticate: RequestHandler = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        // Get token from header
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            const response: ApiResponse = {
                success: false,
                error: 'Access token required',
            };
            res.status(401).json(response);
            return;
        }

        const token = authHeader.split(' ')[1];

        // Verify token
        const decoded = AuthService.verifyAccessToken(token);

        // Attach user to request
        (req as AuthenticatedRequest).user = decoded;

        next();
    } catch (error: any) {
        const response: ApiResponse = {
            success: false,
            error: error.message || 'Authentication failed',
        };
        res.status(401).json(response);
    }
};

/**
 * Optional authentication middleware - Does not fail if no token
 */
export const optionalAuth: RequestHandler = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const authHeader = req.headers.authorization;

        if (authHeader && authHeader.startsWith('Bearer ')) {
            const token = authHeader.split(' ')[1];
            const decoded = AuthService.verifyAccessToken(token);
            (req as AuthenticatedRequest).user = decoded;
        }

        next();
    } catch (error) {
        // Continue without user - optional auth
        next();
    }
};

