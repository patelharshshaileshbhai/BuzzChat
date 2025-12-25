import { Router } from 'express';
import passport from 'passport';
import { AuthController } from './auth.controller';
import { authenticate } from './auth.middleware';
import { validate } from '../../middleware/validation.middleware';
import { authLimiter } from '../../middleware/rate-limit.middleware';
import { registerSchema, loginSchema, updateProfileSchema } from './auth.schema';
import { env } from '../../config/env';

const router = Router();

// Public routes (with rate limiting)
router.post(
    '/register',
    authLimiter,
    validate(registerSchema),
    AuthController.register
);

router.post(
    '/login',
    authLimiter,
    validate(loginSchema),
    AuthController.login
);

router.post('/refresh', AuthController.refreshToken);

// Protected routes
router.post('/logout', authenticate, AuthController.logout);
router.get('/me', authenticate, AuthController.getMe);
router.put(
    '/profile',
    authenticate,
    validate(updateProfileSchema),
    AuthController.updateProfile
);

// Google OAuth routes (only if configured)
if (env.google.clientId && env.google.clientSecret) {
    router.get(
        '/google',
        passport.authenticate('google', { scope: ['profile', 'email'] })
    );

    router.get(
        '/google/callback',
        passport.authenticate('google', {
            session: false,
            failureRedirect: `${env.clientUrl}/login?error=google_auth_failed`,
        }),
        AuthController.googleCallback
    );
}

export default router;
