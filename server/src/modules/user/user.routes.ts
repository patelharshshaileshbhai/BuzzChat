import { Router } from 'express';
import { UserController } from './user.controller';
import { authenticate } from '../auth/auth.middleware';

const router = Router();

// All routes require authentication
router.use(authenticate);

router.get('/search', UserController.searchUsers);
router.get('/online-status', UserController.getOnlineStatus);
router.get('/username/:username', UserController.getUserByUsername);
router.get('/:id', UserController.getUserById);

export default router;
