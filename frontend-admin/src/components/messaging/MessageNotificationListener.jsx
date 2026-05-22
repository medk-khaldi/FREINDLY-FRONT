import { useEffect } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../contexts/NotificationContext';

const MessageNotificationListener = () => {
    const { user } = useAuth();
    const { addNotification } = useNotifications();

    useEffect(() => {
        if (!user) return;

        const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
        const socketUrl = apiUrl.replace(/\/api\/?$/, '');
        const socket = io(`${socketUrl}/messaging`, {
            withCredentials: true,
            transports: ['websocket'],
            query: { tokenType: 'staff' }
        });

        socket.on('connect', () => {
            console.log('📡 [MSG_LISTENER] Connected to notification socket');
        });

        // Real-time toast for regular direct messages (not support — filtered by backend)
        socket.on('message_notification', (data) => {
            const { message: msg } = data;
            if (msg.senderId !== (user.id || user._id)) {
                addNotification({
                    message: `💬 ${msg.senderName || 'Nouveau message'}: ${msg.content.substring(0, 50)}${msg.content.length > 50 ? '...' : ''}`,
                    type: 'message',
                    duration: 5000
                });

                try {
                    const audio = new Audio('/notification-sound.mp3');
                    audio.play().catch(() => {});
                } catch (e) {}
            }
        });

        // 🚩 Real-time toast for escalation requests (client/PDV needs human help)
        socket.on('escalation_needed', ({ conversationId, topic }) => {
            addNotification({
                message: `🚩 Aide requise — Sujet: ${topic || 'Support'}. Cliquez sur la cloche.`,
                type: 'escalation',
                duration: 0 // persistent until dismissed
            });

            try {
                const audio = new Audio('/notification-sound.mp3');
                audio.play().catch(() => {});
            } catch (e) {}

            // Broadcast globally so any dashboard can refresh its badge
            window.dispatchEvent(new CustomEvent('escalation_notification'));
        });

        // 🔔 Instantly refresh badge counter when a new DB notification is pushed
        socket.on('new_notification', () => {
            window.dispatchEvent(new CustomEvent('escalation_notification'));
        });

        return () => {
            socket.disconnect();
        };
    }, [user, addNotification]);

    return null;
};

export default MessageNotificationListener;
