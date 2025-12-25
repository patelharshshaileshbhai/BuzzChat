import React, { useState, useRef, useCallback } from 'react';
import { Send, Paperclip, Image, Smile, X, Mic } from 'lucide-react';
import { Button } from '../../ui/Button';
import './MessageInput.css';

interface MessageInputProps {
    onSend: (content: string) => void;
    onSendWithFiles: (content: string, files: File[]) => void;
    onTyping: () => void;
    disabled?: boolean;
}

export const MessageInput: React.FC<MessageInputProps> = ({
    onSend,
    onSendWithFiles,
    onTyping,
    disabled = false,
}) => {
    const [message, setMessage] = useState('');
    const [files, setFiles] = useState<File[]>([]);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const handleSubmit = useCallback(
        (e?: React.FormEvent) => {
            e?.preventDefault();

            const trimmedMessage = message.trim();
            if (!trimmedMessage && files.length === 0) return;

            if (files.length > 0) {
                onSendWithFiles(trimmedMessage, files);
                setFiles([]);
            } else {
                onSend(trimmedMessage);
            }

            setMessage('');

            // Reset textarea height
            if (textareaRef.current) {
                textareaRef.current.style.height = 'auto';
            }
        },
        [message, files, onSend, onSendWithFiles]
    );

    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
            }
        },
        [handleSubmit]
    );

    const handleChange = useCallback(
        (e: React.ChangeEvent<HTMLTextAreaElement>) => {
            setMessage(e.target.value);
            onTyping();

            // Auto-resize textarea
            const textarea = e.target;
            textarea.style.height = 'auto';
            textarea.style.height = `${Math.min(textarea.scrollHeight, 150)}px`;
        },
        [onTyping]
    );

    const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFiles = Array.from(e.target.files || []);
        setFiles((prev) => [...prev, ...selectedFiles].slice(0, 10)); // Max 10 files
        e.target.value = ''; // Reset input
    }, []);

    const removeFile = useCallback((index: number) => {
        setFiles((prev) => prev.filter((_, i) => i !== index));
    }, []);

    const getFileIcon = (file: File) => {
        if (file.type.startsWith('image/')) return '🖼️';
        if (file.type.startsWith('video/')) return '🎥';
        if (file.type.startsWith('audio/')) return '🎵';
        return '📄';
    };

    return (
        <form className="message-input-container" onSubmit={handleSubmit}>
            {files.length > 0 && (
                <div className="file-previews">
                    {files.map((file, index) => (
                        <div key={index} className="file-preview">
                            <span className="file-icon">{getFileIcon(file)}</span>
                            <span className="file-name">{file.name}</span>
                            <button
                                type="button"
                                className="file-remove"
                                onClick={() => removeFile(index)}
                            >
                                <X size={14} />
                            </button>
                        </div>
                    ))}
                </div>
            )}

            <div className="message-input-row">
                <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileSelect}
                    multiple
                    hidden
                    accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip,.rar"
                />

                <button
                    type="button"
                    className="input-action-btn"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={disabled}
                >
                    <Paperclip size={20} />
                </button>

                <textarea
                    ref={textareaRef}
                    className="message-textarea"
                    placeholder="Type a message..."
                    value={message}
                    onChange={handleChange}
                    onKeyDown={handleKeyDown}
                    disabled={disabled}
                    rows={1}
                />

                <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    disabled={disabled || (!message.trim() && files.length === 0)}
                    className="send-btn"
                >
                    <Send size={20} />
                </Button>
            </div>
        </form>
    );
};

export default MessageInput;
