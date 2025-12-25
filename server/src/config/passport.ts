import passport from 'passport';
import { Strategy as LocalStrategy } from 'passport-local';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import bcrypt from 'bcryptjs';
import { prisma } from './database';
import { env } from './env';

export const configurePassport = (): void => {
    // Local Strategy (username/password)
    passport.use(
        new LocalStrategy(
            {
                usernameField: 'email',
                passwordField: 'password',
            },
            async (email, password, done) => {
                try {
                    const user = await prisma.user.findUnique({
                        where: { email: email.toLowerCase() },
                    });

                    if (!user) {
                        return done(null, false, { message: 'Invalid email or password' });
                    }

                    if (!user.password) {
                        return done(null, false, { message: 'Please login with Google' });
                    }

                    const isMatch = await bcrypt.compare(password, user.password);

                    if (!isMatch) {
                        return done(null, false, { message: 'Invalid email or password' });
                    }

                    return done(null, user);
                } catch (error) {
                    return done(error);
                }
            }
        )
    );

    // Google OAuth Strategy
    if (env.google.clientId && env.google.clientSecret) {
        passport.use(
            new GoogleStrategy(
                {
                    clientID: env.google.clientId,
                    clientSecret: env.google.clientSecret,
                    callbackURL: env.google.callbackUrl,
                    scope: ['profile', 'email'],
                },
                async (_accessToken, _refreshToken, profile, done) => {
                    try {
                        const email = profile.emails?.[0]?.value;

                        if (!email) {
                            return done(null, false, { message: 'No email found in Google profile' });
                        }

                        // Check if user exists by Google ID
                        let user = await prisma.user.findUnique({
                            where: { googleId: profile.id },
                        });

                        if (!user) {
                            // Check if user exists by email
                            user = await prisma.user.findUnique({
                                where: { email: email.toLowerCase() },
                            });

                            if (user) {
                                // Link Google account to existing user
                                user = await prisma.user.update({
                                    where: { id: user.id },
                                    data: {
                                        googleId: profile.id,
                                        avatar: user.avatar || profile.photos?.[0]?.value,
                                        displayName: user.displayName || profile.displayName,
                                    },
                                });
                            } else {
                                // Create new user
                                const username = email.split('@')[0] + '_' + Date.now().toString(36);
                                user = await prisma.user.create({
                                    data: {
                                        email: email.toLowerCase(),
                                        username,
                                        googleId: profile.id,
                                        displayName: profile.displayName,
                                        avatar: profile.photos?.[0]?.value,
                                    },
                                });
                            }
                        }

                        return done(null, user);
                    } catch (error) {
                        return done(error as Error);
                    }
                }
            )
        );
    }

    // Serialize user for session
    passport.serializeUser((user: any, done) => {
        done(null, user.id);
    });

    // Deserialize user from session
    passport.deserializeUser(async (id: string, done) => {
        try {
            const user = await prisma.user.findUnique({
                where: { id },
                select: {
                    id: true,
                    email: true,
                    username: true,
                    displayName: true,
                    avatar: true,
                    isOnline: true,
                    lastSeen: true,
                    createdAt: true,
                },
            });
            done(null, user);
        } catch (error) {
            done(error);
        }
    });
};

export default passport;
