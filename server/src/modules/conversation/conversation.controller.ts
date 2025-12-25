import { Response } from 'express';
import { ConversationService } from './conversation.service';
import { asyncHandler } from '../../middleware/error.middleware';
import { AuthenticatedRequest, ApiResponse } from '../../types';

export class ConversationController {
    /**
     * POST /api/conversations
     * Create a new conversation
     */
    static create = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
        const userId = req.user!.id;
        const conversation = await ConversationService.create(userId, req.body);

        const response: ApiResponse = {
            success: true,
            data: { conversation },
            message: 'Conversation created successfully',
        };

        res.status(201).json(response);
    });

    /**
     * GET /api/conversations
     * Get user's conversations
     */
    static getAll = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
        const userId = req.user!.id;
        const { page, pageSize } = req.query;

        const result = await ConversationService.getUserConversations(userId, {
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
     * GET /api/conversations/:id
     * Get conversation by ID
     */
    static getById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
        const userId = req.user!.id;
        const { id } = req.params;

        const conversation = await ConversationService.getById(id, userId);

        if (!conversation) {
            const response: ApiResponse = {
                success: false,
                error: 'Conversation not found',
            };
            res.status(404).json(response);
            return;
        }

        const response: ApiResponse = {
            success: true,
            data: { conversation },
        };

        res.status(200).json(response);
    });

    /**
     * PUT /api/conversations/:id
     * Update conversation
     */
    static update = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
        const userId = req.user!.id;
        const { id } = req.params;

        const conversation = await ConversationService.update(id, userId, req.body);

        const response: ApiResponse = {
            success: true,
            data: { conversation },
            message: 'Conversation updated successfully',
        };

        res.status(200).json(response);
    });

    /**
     * POST /api/conversations/:id/members
     * Add members to conversation
     */
    static addMembers = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
        const userId = req.user!.id;
        const { id } = req.params;
        const { memberIds } = req.body;

        const conversation = await ConversationService.addMembers(id, userId, memberIds);

        const response: ApiResponse = {
            success: true,
            data: { conversation },
            message: 'Members added successfully',
        };

        res.status(200).json(response);
    });

    /**
     * DELETE /api/conversations/:id/leave
     * Leave conversation
     */
    static leave = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
        const userId = req.user!.id;
        const { id } = req.params;

        await ConversationService.leave(id, userId);

        const response: ApiResponse = {
            success: true,
            message: 'Left conversation successfully',
        };

        res.status(200).json(response);
    });

    /**
     * POST /api/conversations/:id/read
     * Mark conversation as read
     */
    static markAsRead = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
        const userId = req.user!.id;
        const { id } = req.params;

        await ConversationService.markAsRead(id, userId);

        const response: ApiResponse = {
            success: true,
            message: 'Marked as read',
        };

        res.status(200).json(response);
    });
}

export default ConversationController;
