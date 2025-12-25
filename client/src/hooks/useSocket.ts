import { useEffect, useCallback } from 'react';
import { socketService } from '../services/socket.service';
import { useAppDispatch, useAppSelector } from './useStore';
import {
    addMessage,
    updateMessage,
    deleteMessage,
    setTypingUser,
    updateUserOnlineStatus,
    markMessagesAsRead,
    addConversation,
} from '../store/slices/chatSlice';

export const useSocket = () => {
    const dispatch = useAppDispatch();
    const { accessToken } = useAppSelector((state) => state.auth);
    const { activeConversation } = useAppSelector((state) => state.chat);

    // Connect socket when authenticated
    useEffect(() => {
        if (accessToken) {
            socketService.connect(accessToken);

            // Set up event listeners
            console.log('Setting up socket listeners');
            socketService.onNewMessage((message) => {
                console.log('Socket: New message received', message);
                dispatch(addMessage(message));

                // Send delivery receipt
                socketService.sendDeliveryReceipt({
                    conversationId: message.conversationId,
                    messageId: message.id
                });
            });

            socketService.onMessageUpdated((message) => {
                dispatch(updateMessage(message));
            });

            socketService.onMessageDeleted((data) => {
                dispatch(deleteMessage(data));
            });

            socketService.onTypingUpdate((data) => {
                dispatch(setTypingUser(data));
            });

            socketService.onMessagesRead((data) => {
                console.log('Socket: Messages read', data);
                dispatch(markMessagesAsRead(data));
            });

            socketService.onUserStatus((data) => {
                console.log('Socket: User status update', data);
                dispatch(updateUserOnlineStatus(data));
            });

            socketService.onConversationNew((conversation) => {
                console.log('Socket: New conversation received', conversation);
                dispatch(addConversation(conversation));

                // Automatically join the new conversation room
                socketService.joinConversation(conversation.id);
            });

            return () => {
                console.log('Cleaning up socket listeners - SKIPPED to persist connection');
                // socketService.removeAllListeners();
                // socketService.disconnect();
            };
        }
    }, [accessToken, dispatch]);

    // Join/leave conversation room
    useEffect(() => {
        if (activeConversation) {
            socketService.joinConversation(activeConversation.id);

            return () => {
                socketService.leaveConversation(activeConversation.id);
            };
        }
    }, [activeConversation?.id]);

    const sendMessage = useCallback(
        (data: { conversationId: string; content?: string; type: string }) => {
            socketService.sendMessage(data);
        },
        []
    );

    const startTyping = useCallback((conversationId: string) => {
        socketService.startTyping(conversationId);
    }, []);

    const stopTyping = useCallback((conversationId: string) => {
        socketService.stopTyping(conversationId);
    }, []);

    const markAsRead = useCallback((conversationId: string) => {
        socketService.markAsRead(conversationId);
    }, []);

    return {
        isConnected: socketService.isConnected(),
        sendMessage,
        startTyping,
        stopTyping,
        markAsRead,
    };
};

export default useSocket;
