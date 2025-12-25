import { Router } from 'express';
import { ConversationController } from './conversation.controller';
import { authenticate } from '../auth/auth.middleware';
import { validate } from '../../middleware/validation.middleware';
import {
    createConversationSchema,
    updateConversationSchema,
    addMembersSchema,
} from './conversation.schema';

const router = Router();

// All routes require authentication
router.use(authenticate);

router.post(
    '/',
    validate(createConversationSchema),
    ConversationController.create
);

router.get('/', ConversationController.getAll);
router.get('/:id', ConversationController.getById);

router.put(
    '/:id',
    validate(updateConversationSchema),
    ConversationController.update
);

router.post(
    '/:id/members',
    validate(addMembersSchema),
    ConversationController.addMembers
);

router.delete('/:id/leave', ConversationController.leave);
router.post('/:id/read', ConversationController.markAsRead);

export default router;
