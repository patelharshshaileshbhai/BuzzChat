import { Response } from 'express';
import { MessageService } from './message.service';
import { asyncHandler } from '../../middleware/error.middleware';
import { AuthenticatedRequest, ApiResponse } from '../../types';

export class MessageController {
    /**
     * POST /api/conversations/:conversationId/messages
     * Send a message
     */
    static send = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
        const userId = req.user!.id;
        const { conversationId } = req.params;
        const attachments = (req as any).uploadedFiles || [];

        const message = await MessageService.send(userId, conversationId, req.body, attachments);

        const response: ApiResponse = {
            success: true,
            data: { message },
        };

        res.status(201).json(response);
    });

    /**
     * GET /api/conversations/:conversationId/messages
     * Get messages for a conversation
     */
    static getMessages = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
        const userId = req.user!.id;
        const { conversationId } = req.params;
        const { before, after, limit } = req.query;

        const messages = await MessageService.getMessages(conversationId, userId, {
            before: before as string | undefined,
            after: after as string | undefined,
            limit: limit ? parseInt(limit as string, 10) : 50,
        });

        const response: ApiResponse = {
            success: true,
            data: { messages },
        };

        res.status(200).json(response);
    });

    /**
     * GET /api/messages/:id
     * Get message by ID
     */
    static getById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
        const userId = req.user!.id;
        const { id } = req.params;

        const message = await MessageService.getById(id, userId);

        if (!message) {
            const response: ApiResponse = {
                success: false,
                error: 'Message not found',
            };
            res.status(404).json(response);
            return;
        }

        const response: ApiResponse = {
            success: true,
            data: { message },
        };

        res.status(200).json(response);
    });

    /**
     * PUT /api/messages/:id
     * Update (edit) a message
     */
    static update = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
        const userId = req.user!.id;
        const { id } = req.params;

        const message = await MessageService.update(id, userId, req.body);

        const response: ApiResponse = {
            success: true,
            data: { message },
            message: 'Message updated successfully',
        };

        res.status(200).json(response);
    });

    /**
     * DELETE /api/messages/:id
     * Delete a message
     */
    static delete = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
        const userId = req.user!.id;
        const { id } = req.params;

        await MessageService.delete(id, userId);

        const response: ApiResponse = {
            success: true,
            message: 'Message deleted successfully',
        };

        res.status(200).json(response);
    });

    /**
     * POST /api/conversations/:conversationId/messages/read
     * Mark messages as read
     */
    static markAsRead = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
        const userId = req.user!.id;
        const { conversationId } = req.params;

        await MessageService.markAsRead(conversationId, userId);

        const response: ApiResponse = {
            success: true,
            message: 'Messages marked as read',
        };

        res.status(200).json(response);
    });
}

export default MessageController;
