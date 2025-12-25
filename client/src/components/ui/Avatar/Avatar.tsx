import React from 'react';
import './Avatar.css';

interface AvatarProps {
    src?: string;
    name?: string;
    size?: 'sm' | 'md' | 'lg' | 'xl';
    isOnline?: boolean;
    showStatus?: boolean;
    className?: string;
}

export const Avatar: React.FC<AvatarProps> = ({
    src,
    name = '',
    size = 'md',
    isOnline,
    showStatus = false,
    className = '',
}) => {
    const getInitials = (name: string): string => {
        return name
            .split(' ')
            .map((n) => n[0])
            .join('')
            .toUpperCase()
            .slice(0, 2);
    };

    const getColorFromName = (name: string): string => {
        const colors = [
            '#f87171', '#fb923c', '#fbbf24', '#a3e635', '#4ade80',
            '#34d399', '#22d3ee', '#38bdf8', '#818cf8', '#a78bfa',
            '#e879f9', '#f472b6',
        ];
        const index = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
        return colors[index % colors.length];
    };

    return (
        <div className={`avatar avatar-${size} ${className}`}>
            {src ? (
                <img
                    src={src}
                    alt={name}
                    className="avatar-image"
                    onError={(e) => {
                        e.currentTarget.style.display = 'none';
                        // Show fallback sibling
                        e.currentTarget.parentElement?.querySelector('.avatar-fallback')?.removeAttribute('style');
                    }}
                />
            ) : (
                <div
                    className="avatar-fallback"
                    style={{ backgroundColor: getColorFromName(name) }}
                >
                    {getInitials(name) || '?'}
                </div>
            )}
            {/* Fallback for when error occurs (hidden by default if src exists) */}
            {src && (
                <div
                    className="avatar-fallback"
                    style={{ display: 'none', backgroundColor: getColorFromName(name) }}
                >
                    {getInitials(name) || '?'}
                </div>
            )}
            {showStatus && (
                <span className={`avatar-status ${isOnline ? 'online' : 'offline'}`} />
            )}
        </div>
    );
};

export default Avatar;
