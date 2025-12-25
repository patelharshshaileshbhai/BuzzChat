import { Request, Response } from 'express';
import { UserService } from './user.service';
import { asyncHandler } from '../../middleware/error.middleware';
import { AuthenticatedRequest, ApiResponse } from '../../types';

export class UserController {
    /**
     * GET /api/users/search
     * Search users by username or display name
     */
    static searchUsers = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
        const { q, page, pageSize } = req.query;
        const currentUserId = req.user!.id;

        if (!q || typeof q !== 'string') {
            const response: ApiResponse = {
                success: false,
                error: 'Search query is required',
            };
            res.status(400).json(response);
            return;
        }

        const result = await UserService.searchUsers(q, currentUserId, {
            page: page ? parseInt(page as string, 10) : 1,
            pageSize: pageSize ? parseInt(pageSize as string, 10) : 20,
        });

        const response: ApiResponse = {
            success: true,
            data: result,
        };

        res.status(200).json(response);
    });

    /**
     * GET /api/users/:id
     * Get user by ID
     */
    static getUserById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
        const { id } = req.params;

        const user = await UserService.getById(id);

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
     * GET /api/users/username/:username
     * Get user by username
     */
    static getUserByUsername = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
        const { username } = req.params;

        const user = await UserService.getByUsername(username);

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
     * GET /api/users/online-status
     * Get online status for multiple users
     */
    static getOnlineStatus = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
        const { userIds } = req.query;

        if (!userIds || typeof userIds !== 'string') {
            const response: ApiResponse = {
                success: false,
                error: 'User IDs are required',
            };
            res.status(400).json(response);
            return;
        }

        const ids = userIds.split(',');
        const statuses = await UserService.getOnlineStatusBatch(ids);

        const response: ApiResponse = {
            success: true,
            data: { statuses },
        };

        res.status(200).json(response);
    });
}

export default UserController;
