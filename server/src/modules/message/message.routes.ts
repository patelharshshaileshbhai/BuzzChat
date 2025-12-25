import { Router } from 'express';
import { MessageController } from './message.controller';
import { authenticate } from '../auth/auth.middleware';
import { validate } from '../../middleware/validation.middleware';
import { messageLimiter } from '../../middleware/rate-limit.middleware';
import { sendMessageSchema, updateMessageSchema } from './message.schema';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Conversation-scoped message routes
router.post(
    '/conversations/:conversationId/messages',
    messageLimiter,
    validate(sendMessageSchema),
    MessageController.send
);

router.get(
    '/conversations/:conversationId/messages',
    MessageController.getMessages
);

router.post(
    '/conversations/:conversationId/messages/read',
    MessageController.markAsRead
);

// Individual message routes
router.get('/messages/:id', MessageController.getById);

router.put(
    '/messages/:id',
    validate(updateMessageSchema),
    MessageController.update
);

router.delete('/messages/:id', MessageController.delete);

export default router;
