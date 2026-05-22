import React from 'react';
import { useNotifications } from '../../contexts/NotificationContext';
import Notification from './Notification';

const GlobalNotificationRenderer = () => {
    const { notifications, removeNotification } = useNotifications();

    if (notifications.length === 0) return null;

    return (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[9999] flex flex-col gap-3 w-full max-w-md pointer-events-none">
            {notifications.map((notif) => (
                <div key={notif.id} className="pointer-events-auto">
                    <Notification
                        message={notif.message}
                        type={notif.type}
                        duration={notif.duration}
                        onClose={() => removeNotification(notif.id)}
                    />
                </div>
            ))}
        </div>
    );
};

export default GlobalNotificationRenderer;
