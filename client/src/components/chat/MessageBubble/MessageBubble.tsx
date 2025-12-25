import React from 'react';
import { formatDistanceToNow } from 'date-fns';
import { Avatar } from '../../ui/Avatar';
import { Message } from '../../../types';
import { Check, CheckCheck, Image, Video, FileAudio, File } from 'lucide-react';
import './MessageBubble.css';

interface MessageBubbleProps {
    message: Message;
    isOwn: boolean;
    showAvatar?: boolean;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({
    message,
    isOwn,
    showAvatar = true,
}) => {
    const renderContent = () => {
        if (message.isDeleted) {
            return <span className="message-deleted">This message was deleted</span>;
        }

        switch (message.type) {
            case 'IMAGE':
                return (
                    <div className="message-media">
                        {message.attachments.map((att) => (
                            <img
                                key={att.id}
                                src={att.url}
                                alt={att.name}
                                className="message-image"
                                onClick={() => window.open(att.url, '_blank')}
                            />
                        ))}
                        {message.content && <p className="message-text">{message.content}</p>}
                    </div>
                );

            case 'VIDEO':
                return (
                    <div className="message-media">
                        {message.attachments.map((att) => (
                            <video
                                key={att.id}
                                src={att.url}
                                controls
                                className="message-video"
                            />
                        ))}
                        {message.content && <p className="message-text">{message.content}</p>}
                    </div>
                );

            case 'AUDIO':
                return (
                    <div className="message-audio">
                        {message.attachments.map((att) => (
                            <audio key={att.id} src={att.url} controls />
                        ))}
                        {message.content && <p className="message-text">{message.content}</p>}
                    </div>
                );

            case 'FILE':
                return (
                    <div className="message-files">
                        {message.attachments.map((att) => (
                            <a
                                key={att.id}
                                href={att.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="message-file"
                            >
                                <File size={20} />
                                <span className="file-name">{att.name}</span>
                                <span className="file-size">
                                    {(att.size / 1024).toFixed(1)} KB
                                </span>
                            </a>
                        ))}
                        {message.content && <p className="message-text">{message.content}</p>}
                    </div>
                );

            default:
                return <p className="message-text">{message.content}</p>;
        }
    };

    const getStatusIcon = () => {
        switch (message.status) {
            case 'SENT':
                return <Check size={14} />;
            case 'DELIVERED':
                return <CheckCheck size={14} />;
            case 'READ':
                return <CheckCheck size={14} className="status-read" />;
            default:
                return null;
        }
    };

    return (
        <div className={`message-bubble-container ${isOwn ? 'own' : 'other'}`}>
            {!isOwn && showAvatar && (
                <Avatar
                    src={message.sender.avatar}
                    name={message.sender.displayName || message.sender.username}
                    size="sm"
                />
            )}

            <div className={`message-bubble ${isOwn ? 'own' : 'other'}`}>
                {!isOwn && (
                    <span className="message-sender">
                        {message.sender.displayName || message.sender.username}
                    </span>
                )}

                {message.replyTo && (
                    <div className="message-reply">
                        <span className="reply-sender">
                            {message.replyTo.sender.displayName || message.replyTo.sender.username}
                        </span>
                        <span className="reply-content">
                            {message.replyTo.content?.slice(0, 50) || 'Media'}
                        </span>
                    </div>
                )}

                {renderContent()}

                <div className="message-meta">
                    <span className="message-time">
                        {formatDistanceToNow(new Date(message.createdAt), { addSuffix: false })}
                    </span>
                    {message.isEdited && <span className="message-edited">edited</span>}
                    {isOwn && <span className="message-status">{getStatusIcon()}</span>}
                </div>
            </div>
        </div>
    );
};

export default MessageBubble;
