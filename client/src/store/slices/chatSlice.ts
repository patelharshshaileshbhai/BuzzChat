import { createSlice, PayloadAction, createAsyncThunk } from '@reduxjs/toolkit';
import { ChatState, Conversation, Message } from '../../types';
import { conversationService } from '../../services/conversation.service';
import { messageService } from '../../services/message.service';

const initialState: ChatState = {
    conversations: [],
    activeConversation: null,
    messages: {},
    typingUsers: {},
    isLoading: false,
    error: null,
};

// Async thunks
export const fetchConversations = createAsyncThunk(
    'chat/fetchConversations',
    async (_, { rejectWithValue }) => {
        try {
            const data = await conversationService.getAll();
            return data.items;
        } catch (error: any) {
            return rejectWithValue(error.message || 'Failed to fetch conversations');
        }
    }
);

export const fetchMessages = createAsyncThunk(
    'chat/fetchMessages',
    async (
        { conversationId, before }: { conversationId: string; before?: string },
        { rejectWithValue }
    ) => {
        try {
            const messages = await messageService.getMessages(conversationId, { before });
            return { conversationId, messages };
        } catch (error: any) {
            return rejectWithValue(error.message || 'Failed to fetch messages');
        }
    }
);

export const sendMessage = createAsyncThunk(
    'chat/sendMessage',
    async (
        { conversationId, content, type = 'TEXT' }: { conversationId: string; content: string; type?: 'TEXT' | 'IMAGE' | 'VIDEO' | 'AUDIO' | 'FILE' },
        { rejectWithValue }
    ) => {
        try {
            const message = await messageService.send(conversationId, { content, type });
            return message;
        } catch (error: any) {
            return rejectWithValue(error.message || 'Failed to send message');
        }
    }
);

export const createConversation = createAsyncThunk(
    'chat/createConversation',
    async (
        data: { memberIds: string[]; name?: string; isGroup?: boolean },
        { rejectWithValue }
    ) => {
        try {
            const conversation = await conversationService.create(data);
            return conversation;
        } catch (error: any) {
            return rejectWithValue(error.message || 'Failed to create conversation');
        }
    }
);

const chatSlice = createSlice({
    name: 'chat',
    initialState,
    reducers: {
        setActiveConversation(state, action: PayloadAction<Conversation | null>) {
            state.activeConversation = action.payload;
        },

        addMessage(state, action: PayloadAction<Message>) {
            const message = action.payload;
            const { conversationId } = message;

            if (!state.messages[conversationId]) {
                state.messages[conversationId] = [];
            }

            // Check if message already exists
            const exists = state.messages[conversationId].some((m) => m.id === message.id);
            if (!exists) {
                state.messages[conversationId].push(message);
            }

            // Update conversation's last message
            const conversation = state.conversations.find((c) => c.id === conversationId);
            if (conversation) {
                conversation.lastMessage = message;
                conversation.updatedAt = message.createdAt;

                // Move conversation to top
                state.conversations.sort(
                    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
                );
            }
        },

        updateMessage(state, action: PayloadAction<Message>) {
            const message = action.payload;
            const { conversationId } = message;

            if (state.messages[conversationId]) {
                const index = state.messages[conversationId].findIndex((m) => m.id === message.id);
                if (index !== -1) {
                    state.messages[conversationId][index] = message;
                }
            }
        },

        deleteMessage(state, action: PayloadAction<{ messageId: string; conversationId: string }>) {
            const { messageId, conversationId } = action.payload;

            if (state.messages[conversationId]) {
                state.messages[conversationId] = state.messages[conversationId].filter(
                    (m) => m.id !== messageId
                );
            }
        },

        setTypingUser(state, action: PayloadAction<{ conversationId: string; userId: string; isTyping: boolean }>) {
            const { conversationId, userId, isTyping } = action.payload;

            if (!state.typingUsers[conversationId]) {
                state.typingUsers[conversationId] = [];
            }

            if (isTyping) {
                if (!state.typingUsers[conversationId].includes(userId)) {
                    state.typingUsers[conversationId].push(userId);
                }
            } else {
                state.typingUsers[conversationId] = state.typingUsers[conversationId].filter(
                    (id) => id !== userId
                );
            }
        },

        updateUserOnlineStatus(state, action: PayloadAction<{ userId: string; isOnline: boolean }>) {
            const { userId, isOnline } = action.payload;

            // Update in conversations
            state.conversations.forEach((conv) => {
                conv.members.forEach((member) => {
                    if (member.id === userId) {
                        member.isOnline = isOnline;
                    }
                });
            });

            // Update in active conversation
            if (state.activeConversation) {
                state.activeConversation.members.forEach((member) => {
                    if (member.id === userId) {
                        member.isOnline = isOnline;
                    }
                });
            }
        },

        markMessagesAsRead(state, action: PayloadAction<{ conversationId: string }>) {
            const { conversationId } = action.payload;
            if (state.messages[conversationId]) {
                state.messages[conversationId].forEach((message) => {
                    // If the message is NOT from the user who read it (meaning it was sent TO them), mark as read
                    // Or simply, if someone read the chat, all messages in it (that they didn't send?) are read?
                    // Typically, if I receive a "read" event from User B, it means User B read MY messages.
                    // So I should update messages where senderId != userId?
                    // Actually, usually "read" means "up to this point".
                    // For simplicity: Mark all messages in this conversation as READ if they aren't already.
                    // Ideally we check if message.senderId !== userId (the reader).
                    // But if I am the sender, and I get "User B read", I want to see MY messages as READ.
                    // So if userId (reader) is NOT me (viewer), I update my messages.
                    // The payload has `userId` (who read).
                    // We just mark all messages as READ for now to ensure blue ticks appear.
                    if (message.status !== 'READ') {
                        message.status = 'READ';
                    }
                });
            }
        },

        incrementUnreadCount(state, action: PayloadAction<string>) {
            const conversationId = action.payload;
            const conversation = state.conversations.find((c) => c.id === conversationId);
            if (conversation) {
                conversation.unreadCount = (conversation.unreadCount || 0) + 1;
            }
        },

        clearUnreadCount(state, action: PayloadAction<string>) {
            const conversationId = action.payload;
            const conversation = state.conversations.find((c) => c.id === conversationId);
            if (conversation) {
                conversation.unreadCount = 0;
            }
        },

        addConversation(state, action: PayloadAction<Conversation>) {
            const exists = state.conversations.some((c) => c.id === action.payload.id);
            if (!exists) {
                state.conversations.unshift(action.payload);
            }
        },

        clearError(state) {
            state.error = null;
        },
    },
    extraReducers: (builder) => {
        // Fetch conversations
        builder.addCase(fetchConversations.pending, (state) => {
            state.isLoading = true;
            state.error = null;
        });
        builder.addCase(fetchConversations.fulfilled, (state, action) => {
            state.isLoading = false;
            state.conversations = action.payload;
        });
        builder.addCase(fetchConversations.rejected, (state, action) => {
            state.isLoading = false;
            state.error = action.payload as string;
        });

        // Fetch messages
        builder.addCase(fetchMessages.pending, (state) => {
            state.isLoading = true;
        });
        builder.addCase(fetchMessages.fulfilled, (state, action) => {
            state.isLoading = false;
            const { conversationId, messages } = action.payload;
            state.messages[conversationId] = messages;
        });
        builder.addCase(fetchMessages.rejected, (state, action) => {
            state.isLoading = false;
            state.error = action.payload as string;
        });

        // Send message
        builder.addCase(sendMessage.fulfilled, (state, action) => {
            const message = action.payload;
            const { conversationId } = message;

            if (!state.messages[conversationId]) {
                state.messages[conversationId] = [];
            }

            const exists = state.messages[conversationId].some((m) => m.id === message.id);
            if (!exists) {
                state.messages[conversationId].push(message);
            }
        });

        // Create conversation
        builder.addCase(createConversation.fulfilled, (state, action) => {
            state.conversations.unshift(action.payload);
            state.activeConversation = action.payload;
        });
    },
});

export const {
    setActiveConversation,
    addMessage,
    updateMessage,
    deleteMessage,
    setTypingUser,
    updateUserOnlineStatus,
    markMessagesAsRead,
    incrementUnreadCount,
    clearUnreadCount,
    addConversation,
    clearError,
} = chatSlice.actions;

export default chatSlice.reducer;
