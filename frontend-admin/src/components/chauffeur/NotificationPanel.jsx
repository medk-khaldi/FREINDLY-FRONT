import { useState, useEffect } from 'react';
import { TruckIcon } from '@heroicons/react/24/outline';
import { getUserNotifications, markNotificationAsRead, markAllNotificationsAsRead } from '../../services/notificationService';
import { useAuth } from '../../contexts/AuthContext';

export default function NotificationPanel({ isOpen, onClose, onNavigateToVoyage }) {
    const { user: currentUser } = useAuth();
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);

    useEffect(() => {
        if (isOpen) {
            loadNotifications();
        }
    }, [isOpen]);

    const loadNotifications = async () => {
        setLoading(true);
        try {
            if (currentUser?.id) {
                const response = await getUserNotifications(currentUser.id);
                setNotifications(response.notifications || []);
                setUnreadCount(response.unreadCount || 0);
            }
        } catch (err) {
            console.error('Erreur chargement notifications:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleMarkAsRead = async (notificationId) => {
        try {
            await markNotificationAsRead(notificationId);
            setNotifications(prev => 
                prev.map(n => n._id === notificationId ? { ...n, read: true } : n)
            );
            setUnreadCount(prev => Math.max(0, prev - 1));
        } catch (err) {
            console.error('Erreur marquage notification:', err);
        }
    };
    const handleNotificationClick = async (notification) => {
        // Marquer comme lu si pas encore lu
        if (!notification.read) {
            await handleMarkAsRead(notification._id);
        }

        // Si c'est une notification de voyage, naviguer vers le voyage
        if (notification.data?.voyageId && (notification.type === 'VOYAGE_ASSIGNED' || notification.type === 'NEW_DELIVERY' || notification.type === 'ADDRESS_CHANGE')) {
            onNavigateToVoyage?.(notification.data.voyageId);
            onClose();
        }
    };

    const handleMarkAllAsRead = async () => {
        try {
            if (currentUser?.id) {
                await markAllNotificationsAsRead(currentUser.id);
                setNotifications(prev => prev.map(n => ({ ...n, read: true })));
                setUnreadCount(0);
            }
        } catch (err) {
            console.error('Erreur marquage toutes notifications:', err);
        }
    };

    const getNotificationIcon = (type) => {
        switch (type) {
            case 'NEW_DELIVERY':
                return (
                    <div className="h-10 w-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                        </svg>
                    </div>
                );
            case 'ADDRESS_CHANGE':
                return (
                    <div className="h-10 w-10 bg-amber-100 rounded-full flex items-center justify-center">
                        <svg className="w-6 h-6 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                    </div>
                );
            case 'DELIVERY_CANCELLED':
                return (
                    <div className="h-10 w-10 bg-red-100 rounded-full flex items-center justify-center">
                        <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                    </div>
                );
            case 'VOYAGE_ASSIGNED':
                return (
                    <div className="h-10 w-10 bg-green-100 rounded-full flex items-center justify-center">
                        <TruckIcon className="w-6 h-6 text-green-600" />
                    </div>
                );
            case 'VOYAGE_CANCELLED':
                return (
                    <div className="h-10 w-10 bg-red-100 rounded-full flex items-center justify-center">
                        <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </div>
                );
            default:
                return (
                    <div className="h-10 w-10 bg-gray-100 rounded-full flex items-center justify-center">
                        <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-5 5v-5zM4 19h5v-5H4v5zM13 13h5L13 8v5zM4 13h5V8H4v5z" />
                        </svg>
                    </div>
                );
        }
    };

    const formatTime = (date) => {
        const now = new Date();
        const notifDate = new Date(date);
        const diffInMinutes = Math.floor((now - notifDate) / (1000 * 60));

        if (diffInMinutes < 1) return 'À l\'instant';
        if (diffInMinutes < 60) return `Il y a ${diffInMinutes} min`;
        
        const diffInHours = Math.floor(diffInMinutes / 60);
        if (diffInHours < 24) return `Il y a ${diffInHours}h`;
        
        const diffInDays = Math.floor(diffInHours / 24);
        if (diffInDays < 7) return `Il y a ${diffInDays}j`;
        
        return notifDate.toLocaleDateString('fr-FR');
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 overflow-hidden">
            <div className="absolute inset-0 bg-black bg-opacity-25" onClick={onClose}></div>
            
            <div className="absolute right-0 top-0 h-full w-full max-w-md bg-white dark:bg-slate-900 shadow-xl dark:text-white">
                <div className="flex flex-col h-full">
                    {/* Header */}
                    <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-slate-700 flex-shrink-0">
                        <div className="flex items-center">
                            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Notifications</h2>
                            {unreadCount > 0 && (
                                <span className="ml-2 px-2 py-1 text-xs font-semibold text-white bg-red-500 rounded-full">
                                    {unreadCount}
                                </span>
                            )}
                        </div>
                        <div className="flex items-center space-x-2">
                            {unreadCount > 0 && (
                                <button
                                    onClick={handleMarkAllAsRead}
                                    className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 font-medium"
                                >
                                    Tout marquer lu
                                </button>
                            )}
                            <button
                                onClick={onClose}
                                className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-white rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                    </div>

                    {/* Content */}
                    <div className="flex-1 overflow-y-auto">
                        {loading ? (
                            <div className="flex items-center justify-center py-12">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                            </div>
                        ) : notifications.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-12 px-6">
                                <div className="h-16 w-16 bg-gray-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-4">
                                    <svg className="w-8 h-8 text-gray-400 dark:text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-5 5v-5zM4 19h5v-5H4v5zM13 13h5L13 8v5zM4 13h5V8H4v5z" />
                                    </svg>
                                </div>
                                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Aucune notification</h3>
                                <p className="text-gray-500 dark:text-slate-400 text-center">Vous n'avez pas encore de notifications</p>
                            </div>
                        ) : (
                            <div className="divide-y divide-gray-200 dark:divide-slate-700">
                                {notifications.map((notification) => (
                                    <div
                                        key={notification._id}
                                        className={`p-4 hover:bg-gray-50 dark:hover:bg-slate-800 cursor-pointer transition-colors ${
                                            !notification.read ? 'bg-blue-50 dark:bg-blue-900/30 border-l-4 border-blue-500' : ''
                                        }`}
                                        onClick={() => handleNotificationClick(notification)}
                                    >
                                        <div className="flex items-start space-x-3">
                                            {getNotificationIcon(notification.type)}
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center justify-between">
                                                    <p className={`text-sm font-medium ${
                                                        !notification.read ? 'text-gray-900 dark:text-white' : 'text-gray-700 dark:text-slate-300'
                                                    }`}>
                                                        {notification.title}
                                                    </p>
                                                    <p className="text-xs text-gray-500 dark:text-slate-400 flex-shrink-0 ml-2">
                                                        {formatTime(notification.createdAt)}
                                                    </p>
                                                </div>
                                                <p className={`text-sm mt-1 ${
                                                    !notification.read ? 'text-gray-700 dark:text-slate-300' : 'text-gray-500 dark:text-slate-400'
                                                }`}>
                                                    {notification.message}
                                                </p>
                                                {!notification.read && (
                                                    <div className="flex items-center mt-2">
                                                        <div className="h-2 w-2 bg-blue-500 rounded-full"></div>
                                                        <span className="ml-2 text-xs text-blue-600 font-medium">Nouveau</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}