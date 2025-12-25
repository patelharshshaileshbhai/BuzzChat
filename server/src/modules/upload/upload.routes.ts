import { Router } from 'express';
import { UploadController } from './upload.controller';
import { authenticate } from '../auth/auth.middleware';
import { uploadLimiter } from '../../middleware/rate-limit.middleware';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Apply upload rate limiting
router.use(uploadLimiter);

router.post('/', ...UploadController.uploadFiles);
router.post('/single', ...UploadController.uploadSingle);
router.delete('/', UploadController.deleteFile);

export default router;
