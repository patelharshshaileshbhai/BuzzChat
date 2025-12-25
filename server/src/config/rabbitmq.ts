import amqp, { Channel, ConsumeMessage } from 'amqplib';
import { env } from './env';

let connection: Awaited<ReturnType<typeof amqp.connect>> | null = null;
let channel: Channel | null = null;

// Queue names
export const QUEUES = {
    MESSAGES: 'chat_messages',
    NOTIFICATIONS: 'chat_notifications',
    FILE_PROCESSING: 'file_processing',
} as const;

// Exchange names
export const EXCHANGES = {
    CHAT: 'chat_exchange',
    NOTIFICATIONS: 'notifications_exchange',
} as const;

export const connectRabbitMQ = async (): Promise<void> => {
    try {
        connection = await amqp.connect(env.rabbitmqUrl);
        channel = await connection.createChannel();

        // Set up exchanges
        await channel.assertExchange(EXCHANGES.CHAT, 'direct', { durable: true });
        await channel.assertExchange(EXCHANGES.NOTIFICATIONS, 'fanout', { durable: true });

        // Set up queues
        await channel.assertQueue(QUEUES.MESSAGES, { durable: true });
        await channel.assertQueue(QUEUES.NOTIFICATIONS, { durable: true });
        await channel.assertQueue(QUEUES.FILE_PROCESSING, { durable: true });

        // Bind queues to exchanges
        await channel.bindQueue(QUEUES.MESSAGES, EXCHANGES.CHAT, 'message');
        await channel.bindQueue(QUEUES.NOTIFICATIONS, EXCHANGES.NOTIFICATIONS, '');

        // Handle connection errors
        connection.on('error', (error) => {
            console.error('❌ RabbitMQ connection error:', error);
        });

        connection.on('close', () => {
            console.log('RabbitMQ connection closed');
        });

        console.log('✅ RabbitMQ connected successfully');
    } catch (error) {
        console.error('❌ RabbitMQ connection failed:', error);
        throw error;
    }
};

export const getChannel = (): Channel => {
    if (!channel) {
        throw new Error('RabbitMQ channel not initialized');
    }
    return channel;
};

export const disconnectRabbitMQ = async (): Promise<void> => {
    try {
        if (channel) {
            await channel.close();
            channel = null;
        }
        if (connection) {
            await connection.close();
            connection = null;
        }
        console.log('RabbitMQ disconnected');
    } catch (error) {
        console.error('Error disconnecting RabbitMQ:', error);
    }
};

// Publisher functions
export const publishMessage = async (
    queue: string,
    message: object
): Promise<boolean> => {
    try {
        const ch = getChannel();
        return ch.sendToQueue(queue, Buffer.from(JSON.stringify(message)), {
            persistent: true,
        });
    } catch (error) {
        console.error('Error publishing message:', error);
        return false;
    }
};

export const publishToExchange = async (
    exchange: string,
    routingKey: string,
    message: object
): Promise<boolean> => {
    try {
        const ch = getChannel();
        return ch.publish(
            exchange,
            routingKey,
            Buffer.from(JSON.stringify(message)),
            { persistent: true }
        );
    } catch (error) {
        console.error('Error publishing to exchange:', error);
        return false;
    }
};

// Consumer functions
export const consumeMessages = async (
    queue: string,
    handler: (message: ConsumeMessage | null) => Promise<void>,
    options: { noAck?: boolean; prefetch?: number } = {}
): Promise<void> => {
    const ch = getChannel();

    if (options.prefetch) {
        await ch.prefetch(options.prefetch);
    }

    await ch.consume(queue, async (msg) => {
        try {
            await handler(msg);
            if (msg && !options.noAck) {
                ch.ack(msg);
            }
        } catch (error) {
            console.error('Error processing message:', error);
            if (msg && !options.noAck) {
                ch.nack(msg, false, true); // Requeue the message
            }
        }
    }, { noAck: options.noAck });
};

// Helper to parse message content
export const parseMessageContent = <T>(msg: ConsumeMessage | null): T | null => {
    if (!msg) return null;
    try {
        return JSON.parse(msg.content.toString()) as T;
    } catch {
        return null;
    }
};
