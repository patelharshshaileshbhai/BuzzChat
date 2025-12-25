import React, { useState, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';
import { Avatar } from '../../ui/Avatar';
import { User } from '../../../types';
import api from '../../../services/api';
import './NewConversationModal.css';

interface NewConversationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConversationCreated: (conversationId: string) => void;
}

export const NewConversationModal: React.FC<NewConversationModalProps> = ({
    isOpen,
    onClose,
    onConversationCreated,
}) => {
    const [searchQuery, setSearchQuery] = useState('');
    const [users, setUsers] = useState<User[]>([]);
    const [selectedUsers, setSelectedUsers] = useState<User[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isCreating, setIsCreating] = useState(false);

    // Search users when query changes
    useEffect(() => {
        const searchUsers = async () => {
            if (searchQuery.length < 2) {
                setUsers([]);
                return;
            }

            setIsLoading(true);
            try {
                const response = await api.get(`/users/search?q=${encodeURIComponent(searchQuery)}`);
                if (response.data.success) {
                    // Backend returns 'items' from PaginatedResponse
                    setUsers(response.data.data.items || response.data.data.users || []);
                }
            } catch (error) {
                console.error('Search error:', error);
            } finally {
                setIsLoading(false);
            }
        };

        const debounce = setTimeout(searchUsers, 300);
        return () => clearTimeout(debounce);
    }, [searchQuery]);

    const handleSelectUser = (user: User) => {
        if (!selectedUsers.find((u) => u.id === user.id)) {
            setSelectedUsers([...selectedUsers, user]);
        }
        setSearchQuery('');
        setUsers([]);
    };

    const handleRemoveUser = (userId: string) => {
        setSelectedUsers(selectedUsers.filter((u) => u.id !== userId));
    };

    const handleCreateConversation = async () => {
        if (selectedUsers.length === 0) return;

        setIsCreating(true);
        try {
            const response = await api.post('/conversations', {
                memberIds: selectedUsers.map((u) => u.id),
                isGroup: selectedUsers.length > 1,
            });

            if (response.data.success) {
                onConversationCreated(response.data.data.conversation.id);
                onClose();
                setSelectedUsers([]);
            }
        } catch (error) {
            console.error('Create conversation error:', error);
        } finally {
            setIsCreating(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>New Conversation</h2>
                    <button className="modal-close" onClick={onClose}>
                        <X size={20} />
                    </button>
                </div>

                <div className="modal-body">
                    {/* Selected Users */}
                    {selectedUsers.length > 0 && (
                        <div className="selected-users">
                            {selectedUsers.map((user) => (
                                <div key={user.id} className="selected-user-chip">
                                    <Avatar src={user.avatar} name={user.displayName || user.username} size="sm" />
                                    <span>{user.displayName || user.username}</span>
                                    <button onClick={() => handleRemoveUser(user.id)}>
                                        <X size={14} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Search Input */}
                    <Input
                        type="text"
                        placeholder="Search users by username..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        leftIcon={<Search size={18} />}
                        fullWidth
                    />

                    {/* Search Results */}
                    <div className="user-results">
                        {isLoading ? (
                            <div className="loading-text">Searching...</div>
                        ) : users.length > 0 ? (
                            users.map((user) => (
                                <div
                                    key={user.id}
                                    className="user-result-item"
                                    onClick={() => handleSelectUser(user)}
                                >
                                    <Avatar
                                        src={user.avatar}
                                        name={user.displayName || user.username}
                                        size="md"
                                        isOnline={user.isOnline}
                                        showStatus
                                    />
                                    <div className="user-info">
                                        <span className="user-name">{user.displayName || user.username}</span>
                                        <span className="user-username">@{user.username}</span>
                                    </div>
                                </div>
                            ))
                        ) : searchQuery.length >= 2 ? (
                            <div className="no-results">No users found</div>
                        ) : (
                            <div className="search-hint">Type at least 2 characters to search</div>
                        )}
                    </div>
                </div>

                <div className="modal-footer">
                    <Button variant="secondary" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button
                        variant="primary"
                        onClick={handleCreateConversation}
                        disabled={selectedUsers.length === 0}
                        isLoading={isCreating}
                    >
                        Start Chat
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default NewConversationModal;
