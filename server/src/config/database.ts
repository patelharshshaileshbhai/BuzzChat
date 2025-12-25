import { PrismaClient } from '@prisma/client';
import { env } from './env';

declare global {
    var prisma: PrismaClient | undefined;
}

const prismaClientSingleton = () => {
    return new PrismaClient({
        log: env.isDev ? ['error', 'warn'] : ['error'],
    });
};

export const prisma = globalThis.prisma ?? prismaClientSingleton();

if (env.isDev) {
    globalThis.prisma = prisma;
}

export const connectDatabase = async (): Promise<void> => {
    try {
        await prisma.$connect();
        console.log('✅ Database connected successfully');
    } catch (error) {
        console.error('❌ Database connection failed:', error);
        process.exit(1);
    }
};

export const disconnectDatabase = async (): Promise<void> => {
    await prisma.$disconnect();
    console.log('Database disconnected');
};
