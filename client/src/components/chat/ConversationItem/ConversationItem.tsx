import React from 'react';
import { formatDistanceToNow } from 'date-fns';
import { Avatar } from '../../ui/Avatar';
import { Conversation, User } from '../../../types';
import './ConversationItem.css';

interface ConversationItemProps {
    conversation: Conversation;
    currentUser: User;
    isActive: boolean;
    onClick: () => void;
}

export const ConversationItem: React.FC<ConversationItemProps> = ({
    conversation,
    currentUser,
    isActive,
    onClick,
}) => {
    // Get the other user in a direct message
    const otherUser = conversation.isGroup
        ? null
        : conversation.members.find((m) => m.id !== currentUser.id);

    const displayName = conversation.isGroup
        ? conversation.name || 'Group Chat'
        : otherUser?.displayName || otherUser?.username || 'Unknown';

    const avatar = conversation.isGroup
        ? conversation.avatar
        : otherUser?.avatar;

    const isOnline = !conversation.isGroup && otherUser?.isOnline;

    const lastMessage = conversation.lastMessage;
    const lastMessageText = lastMessage
        ? lastMessage.type === 'TEXT'
            ? lastMessage.content || ''
            : `📎 ${lastMessage.type.toLowerCase()}`
        : 'No messages yet';

    const timeAgo = lastMessage
        ? formatDistanceToNow(new Date(lastMessage.createdAt), { addSuffix: false })
        : '';

    return (
        <div
            className={`conversation-item ${isActive ? 'active' : ''}`}
            onClick={onClick}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && onClick()}
        >
            <Avatar
                src={avatar}
                name={displayName}
                size="lg"
                isOnline={isOnline}
                showStatus={!conversation.isGroup}
            />

            <div className="conversation-content">
                <div className="conversation-header">
                    <span className="conversation-name">{displayName}</span>
                    {timeAgo && <span className="conversation-time">{timeAgo}</span>}
                </div>
                <div className="conversation-preview">
                    <span className="conversation-message">{lastMessageText}</span>
                    {(conversation.unreadCount || 0) > 0 && (
                        <span className="conversation-unread">{conversation.unreadCount}</span>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ConversationItem;
