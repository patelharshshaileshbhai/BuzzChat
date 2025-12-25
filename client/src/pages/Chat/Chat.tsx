import React, { useEffect, useRef, useCallback, useState } from 'react';
import { Search, Plus, Sun, Moon, Sparkles, LogOut, MessageSquare } from 'lucide-react';
import { useAppDispatch, useAppSelector, useSocket, useTheme, useAuth } from '../../hooks';
import { fetchConversations, fetchMessages, setActiveConversation, sendMessage, clearUnreadCount } from '../../store';
import { ConversationItem, MessageBubble, MessageInput, NewConversationModal } from '../../components/chat';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { messageService } from '../../services/message.service';
import './Chat.css';

export const Chat: React.FC = () => {
    const dispatch = useAppDispatch();
    const { user } = useAppSelector((state) => state.auth);
    const { conversations, activeConversation, messages, typingUsers } = useAppSelector((state) => state.chat);
    const { theme, setTheme } = useTheme();
    const { logout } = useAuth();
    const { startTyping, stopTyping, markAsRead } = useSocket();

    const [searchQuery, setSearchQuery] = useState('');
    const [showNewChatModal, setShowNewChatModal] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const typingTimeoutRef = useRef<ReturnType<typeof setTimeout>>();

    // Fetch conversations on mount
    useEffect(() => {
        dispatch(fetchConversations());
    }, [dispatch]);

    // Fetch messages when active conversation changes
    useEffect(() => {
        if (activeConversation) {
            dispatch(fetchMessages({ conversationId: activeConversation.id }));
            dispatch(clearUnreadCount(activeConversation.id));
            markAsRead(activeConversation.id);
        }
    }, [activeConversation?.id, dispatch, markAsRead]);

    // Scroll to bottom when new messages arrive
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages[activeConversation?.id || '']]);

    const handleSendMessage = useCallback(
        async (content: string) => {
            if (!activeConversation) return;
            dispatch(sendMessage({ conversationId: activeConversation.id, content }));
        },
        [activeConversation, dispatch]
    );

    const handleSendWithFiles = useCallback(
        async (content: string, files: File[]) => {
            if (!activeConversation) return;

            const fileType = files[0]?.type.startsWith('image/') ? 'IMAGE' :
                files[0]?.type.startsWith('video/') ? 'VIDEO' :
                    files[0]?.type.startsWith('audio/') ? 'AUDIO' : 'FILE';

            await messageService.sendWithAttachments(
                activeConversation.id,
                { content, type: fileType },
                files
            );

            dispatch(fetchMessages({ conversationId: activeConversation.id }));
        },
        [activeConversation, dispatch]
    );

    const handleTyping = useCallback(() => {
        if (!activeConversation) return;

        startTyping(activeConversation.id);

        if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
        }

        typingTimeoutRef.current = setTimeout(() => {
            stopTyping(activeConversation.id);
        }, 2000);
    }, [activeConversation, startTyping, stopTyping]);

    const getOtherUser = () => {
        if (!activeConversation || activeConversation.isGroup) return null;
        return activeConversation.members.find((m) => m.id !== user?.id);
    };

    const filteredConversations = conversations.filter((conv) => {
        if (!searchQuery) return true;
        const searchLower = searchQuery.toLowerCase();

        if (conv.name?.toLowerCase().includes(searchLower)) return true;

        return conv.members.some(
            (m) =>
                m.username.toLowerCase().includes(searchLower) ||
                m.displayName?.toLowerCase().includes(searchLower)
        );
    });

    const currentMessages = activeConversation ? messages[activeConversation.id] || [] : [];
    const currentTypingUsers = activeConversation ? typingUsers[activeConversation.id] || [] : [];

    const getThemeIcon = () => {
        switch (theme) {
            case 'light': return <Sun size={20} />;
            case 'dark': return <Moon size={20} />;
            case 'neon-blue': return <Sparkles size={20} />;
            case 'neon-best': return <Sparkles size={20} className="text-neon-cyan" />;
            default: return <Moon size={20} />;
        }
    };

    const cycleTheme = () => {
        const themes: ('light' | 'dark' | 'neon-blue' | 'neon-best')[] = ['light', 'dark', 'neon-blue', 'neon-best'];
        const currentIndex = themes.indexOf(theme);
        setTheme(themes[(currentIndex + 1) % themes.length]);
    };

    const handleConversationCreated = (conversationId: string) => {
        dispatch(fetchConversations());
        setShowNewChatModal(false);
    };

    return (
        <>
            <div className="chat-layout">
                {/* Sidebar */}
                <aside className="chat-sidebar">
                    <div className="sidebar-header">
                        <h1 className="app-title">ChatApp</h1>
                        <div className="sidebar-actions">
                            <button className="icon-btn new-chat-btn" onClick={() => setShowNewChatModal(true)} title="New Chat">
                                <Plus size={20} />
                            </button>
                            <button className="icon-btn" onClick={cycleTheme} title="Change theme">
                                {getThemeIcon()}
                            </button>
                            <button className="icon-btn" onClick={logout} title="Logout">
                                <LogOut size={20} />
                            </button>
                        </div>
                    </div>

                    <div className="sidebar-search">
                        <Input
                            type="text"
                            placeholder="Search conversations..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            leftIcon={<Search size={18} />}
                            fullWidth
                        />
                    </div>

                    <div className="conversations-list">
                        {filteredConversations.length === 0 ? (
                            <div className="empty-state">
                                <MessageSquare size={48} />
                                <p>No conversations yet</p>
                            </div>
                        ) : (
                            filteredConversations.map((conv) => (
                                <ConversationItem
                                    key={conv.id}
                                    conversation={conv}
                                    currentUser={user!}
                                    isActive={activeConversation?.id === conv.id}
                                    onClick={() => dispatch(setActiveConversation(conv))}
                                />
                            ))
                        )}
                    </div>

                    <div className="sidebar-footer">
                        <Avatar
                            src={user?.avatar}
                            name={user?.displayName || user?.username || ''}
                            size="md"
                            isOnline
                            showStatus
                        />
                        <div className="user-info">
                            <span className="user-name">{user?.displayName || user?.username}</span>
                            <span className="user-status">Online</span>
                        </div>
                    </div>
                </aside>

                {/* Chat Area */}
                <main className="chat-main">
                    {activeConversation ? (
                        <>
                            {/* Chat Header */}
                            <div className="chat-header">
                                <Avatar
                                    src={activeConversation.isGroup ? activeConversation.avatar : getOtherUser()?.avatar}
                                    name={activeConversation.isGroup ? activeConversation.name || 'Group' : getOtherUser()?.displayName || getOtherUser()?.username || ''}
                                    size="md"
                                    isOnline={!activeConversation.isGroup && getOtherUser()?.isOnline}
                                    showStatus={!activeConversation.isGroup}
                                />
                                <div className="chat-header-info">
                                    <span className="chat-header-name">
                                        {activeConversation.isGroup
                                            ? activeConversation.name || 'Group Chat'
                                            : getOtherUser()?.displayName || getOtherUser()?.username}
                                    </span>
                                    <span className="chat-header-status">
                                        {currentTypingUsers.length > 0
                                            ? 'Typing...'
                                            : !activeConversation.isGroup && getOtherUser()?.isOnline
                                                ? 'Online'
                                                : 'Offline'}
                                    </span>
                                </div>
                            </div>

                            {/* Messages */}
                            <div className="chat-messages">
                                {currentMessages.map((msg, index) => (
                                    <MessageBubble
                                        key={msg.id}
                                        message={msg}
                                        isOwn={msg.senderId === user?.id}
                                        showAvatar={
                                            index === 0 ||
                                            currentMessages[index - 1]?.senderId !== msg.senderId
                                        }
                                    />
                                ))}
                                <div ref={messagesEndRef} />
                            </div>

                            {/* Message Input */}
                            <MessageInput
                                onSend={handleSendMessage}
                                onSendWithFiles={handleSendWithFiles}
                                onTyping={handleTyping}
                            />
                        </>
                    ) : (
                        <div className="chat-empty">
                            <div className="chat-empty-content">
                                <MessageSquare size={64} />
                                <h2>Welcome to ChatApp</h2>
                                <p>Select a conversation to start messaging</p>
                                <Button
                                    variant="primary"
                                    leftIcon={<Plus size={18} />}
                                    onClick={() => setShowNewChatModal(true)}
                                >
                                    Start New Chat
                                </Button>
                            </div>
                        </div>
                    )}
                </main>
            </div>

            <NewConversationModal
                isOpen={showNewChatModal}
                onClose={() => setShowNewChatModal(false)}
                onConversationCreated={handleConversationCreated}
            />
        </>
    );
};

export default Chat;
