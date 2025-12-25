import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src'),
            '@components': path.resolve(__dirname, './src/components'),
            '@pages': path.resolve(__dirname, './src/pages'),
            '@hooks': path.resolve(__dirname, './src/hooks'),
            '@services': path.resolve(__dirname, './src/services'),
            '@store': path.resolve(__dirname, './src/store'),
            '@styles': path.resolve(__dirname, './src/styles'),
            '@types': path.resolve(__dirname, './src/types'),
            '@utils': path.resolve(__dirname, './src/utils'),
        },
    },
    server: {
        port: 5173,
        proxy: {
            '/api': {
                target: 'http://127.0.0.1:3001',
                changeOrigin: true,
            },
            '/uploads': {
                target: 'http://127.0.0.1:3001',
                changeOrigin: true,
            },
            '/socket.io': {
                target: 'http://127.0.0.1:3001',
                changeOrigin: true,
                ws: true,
                configure: (proxy) => {
                    proxy.on('error', () => {
                        // Suppress WebSocket proxy errors (expected when not authenticated)
                    });
                },
            },
        },
    },
});
