import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { getUserNotifications, markNotificationAsRead, markAllNotificationsAsRead } from '../../services/notificationService';
import { useAuth } from '../../contexts/AuthContext';

/**
 * Panel de notifications partagé pour les Responsables et les Admins.
 */
export default function ResponsableNotificationPanel({ isOpen, onClose, onNavigateAction, onCountUpdate }) {
    const { user: currentUser } = useAuth();
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);
    
    // Pagination states
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    
    // Synchroniser le compteur avec le parent
    useEffect(() => {
        if (onCountUpdate) {
            onCountUpdate(unreadCount);
        }
    }, [unreadCount, onCountUpdate]);

    const loadNotifications = useCallback(async () => {
        setLoading(true);
        try {
            if (currentUser?.id) {
                const response = await getUserNotifications(currentUser.id, { page: 1, limit: 50 });
                const loadedNotifs = response.notifications || [];
                setNotifications(loadedNotifs);
                setUnreadCount(response.unreadCount || 0);
                setPage(1);
                
                const total = response.pagination?.total || 0;
                setHasMore(loadedNotifs.length < total);
            }
        } catch (err) {
            console.error('Erreur chargement notifications:', err);
        } finally {
            setLoading(false);
        }
    }, [currentUser?.id]);

    const loadMoreNotifications = async () => {
        if (loadingMore || !hasMore || !currentUser?.id) return;
        setLoadingMore(true);
        try {
            const nextPage = page + 1;
            const response = await getUserNotifications(currentUser.id, { page: nextPage, limit: 50 });
            const newNotifs = response.notifications || [];
            
            setNotifications(prev => [...prev, ...newNotifs]);
            setPage(nextPage);
            
            const total = response.pagination?.total || 0;
            setHasMore((notifications.length + newNotifs.length) < total);
        } catch (err) {
            console.error('Erreur chargement notifications supplémentaires:', err);
        } finally {
            setLoadingMore(false);
        }
    };

    // Fetch unread count only (lightweight, for badge)
    const fetchUnreadCount = useCallback(async () => {
        try {
            if (currentUser?.id) {
                const response = await getUserNotifications(currentUser.id, { unreadOnly: true, limit: 1 });
                setUnreadCount(response.unreadCount || 0);
            }
        } catch (err) { /* silent */ }
    }, [currentUser?.id]);

    // Load initial badge count on mount
    useEffect(() => {
        fetchUnreadCount();
    }, [fetchUnreadCount]);

    // Full reload when panel opens
    useEffect(() => {
        if (isOpen) {
            loadNotifications();
        }
    }, [isOpen, loadNotifications]);

    // 🔔 Listen for real-time escalation events to instantly refresh badge (bonus)
    useEffect(() => {
        const handler = () => fetchUnreadCount();
        window.addEventListener('escalation_notification', handler);
        return () => window.removeEventListener('escalation_notification', handler);
    }, [fetchUnreadCount]);

    // ✅ Poll unread count periodically (every 60s to avoid rate limiting)
    useEffect(() => {
        const interval = setInterval(fetchUnreadCount, 60_000);
        return () => clearInterval(interval);
    }, [fetchUnreadCount]);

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
        if (!notification.read) {
            await handleMarkAsRead(notification._id);
        }
        if (onNavigateAction) {
            onNavigateAction(notification);
        }
        if (onClose) {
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
            case 'VOYAGE_STARTED':
                return (
                    <div className="h-10 w-10 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                        <svg className="w-6 h-6 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
                        </svg>
                    </div>
                );
            case 'VOYAGE_FINISHED':
                return (
                    <div className="h-10 w-10 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                        <svg className="w-6 h-6 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                    </div>
                );
            case 'LIVRAISON_LIVREE':
                return (
                    <div className="h-10 w-10 bg-emerald-100 dark:bg-emerald-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                        <svg className="w-6 h-6 text-emerald-600 dark:text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                        </svg>
                    </div>
                );
            case 'LIVRAISON_ECHEC':
                return (
                    <div className="h-10 w-10 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                        <svg className="w-6 h-6 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                    </div>
                );
            case 'LIVRAISON_REMBOURSEMENT':
                return (
                    <div className="h-10 w-10 bg-amber-100 dark:bg-amber-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                        <svg className="w-6 h-6 text-amber-600 dark:text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.407 2.67 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.407-2.67-1M12 16c-1.321 0-2.467-.484-3-1.242m1.242 4.242L21 12l-8.758-8.758" />
                        </svg>
                    </div>
                );
            case 'PRODUIT_ECHEC':
                return (
                    <div className="h-10 w-10 bg-orange-100 dark:bg-orange-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                        <svg className="w-6 h-6 text-orange-600 dark:text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                    </div>
                );
            case 'RETOUR_CREE':
                return (
                    <div className="h-10 w-10 bg-orange-100 dark:bg-orange-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                        <svg className="w-6 h-6 text-orange-600 dark:text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 15v-1a4 4 0 00-4-4H8m0 0l3 3m-3-3l3-3m9 14V5a2 2 0 00-2-2H6a2 2 0 00-2 2v16l4-2 4 2 4-2 4 2z" />
                        </svg>
                    </div>
                );
            case 'STOCK_AJOUTE':
                return (
                    <div className="h-10 w-10 bg-indigo-100 dark:bg-indigo-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                        <svg className="w-6 h-6 text-indigo-600 dark:text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
                        </svg>
                    </div>
                );
            case 'LIVRAISON_CREEE':
                return (
                    <div className="h-10 w-10 bg-teal-100 dark:bg-teal-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                        <svg className="w-6 h-6 text-teal-600 dark:text-teal-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                        </svg>
                    </div>
                );
            case 'STOCK_DEPASSE_SEUIL':
                return (
                    <div className="h-10 w-10 bg-orange-100 dark:bg-orange-900/30 rounded-full flex items-center justify-center flex-shrink-0 animate-pulse">
                        <svg className="w-6 h-6 text-orange-600 dark:text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                    </div>
                );
            case 'REMISE_STOCK':
                return (
                    <div className="h-10 w-10 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                        <svg className="w-6 h-6 text-purple-600 dark:text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                    </div>
                );
            case 'NEW_MESSAGE':
                return (
                    <div className="h-10 w-10 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                        <svg className="w-6 h-6 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                        </svg>
                    </div>
                );
            default:
                return (
                    <div className="h-10 w-10 bg-gray-100 dark:bg-slate-700 rounded-full flex items-center justify-center flex-shrink-0">
                        <svg className="w-6 h-6 text-gray-500 dark:text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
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

    return createPortal(
        <div className="fixed inset-0 z-[9999] overflow-hidden">
            <div className="absolute inset-0 bg-black bg-opacity-25 backdrop-blur-sm" onClick={onClose}></div>

            <div className="absolute right-0 top-0 h-full w-full max-w-md bg-white dark:bg-slate-800 shadow-xl flex flex-col animate-slide-in-right">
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
                        <button
                            onClick={onClose}
                            className="p-2.5 text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-xl hover:bg-gray-100 dark:hover:bg-slate-700 transition-all active:scale-95"
                            aria-label="Fermer"
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto custom-scrollbar">
                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600"></div>
                        </div>
                    ) : notifications.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 px-6">
                            <div className="h-16 w-16 bg-gray-100 dark:bg-slate-700 rounded-full flex items-center justify-center mb-4">
                                <svg className="w-8 h-8 text-gray-400 dark:text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                                </svg>
                            </div>
                            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Aucune notification</h3>
                            <p className="text-gray-500 dark:text-slate-400 text-center">Vous n'avez pas encore de notifications</p>
                        </div>
                    ) : (
                        <div className="divide-y divide-gray-100 dark:divide-slate-700">
                            {notifications.map((notification) => (
                                <div
                                    key={notification._id}
                                    className={`p-4 hover:bg-gray-50 dark:hover:bg-slate-700/50 cursor-pointer transition-colors ${
                                        !notification.read 
                                            ? (notification.type === 'STOCK_DEPASSE_SEUIL' ? 'bg-orange-50 dark:bg-orange-900/20 border-l-4 border-orange-500' : 'bg-brand-50 dark:bg-brand-900/20 border-l-4 border-brand-500') 
                                            : ''
                                    }`}
                                    onClick={() => handleNotificationClick(notification)}
                                >
                                    <div className="flex items-start space-x-3">
                                        {getNotificationIcon(notification.type)}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center justify-between">
                                                <p className={`text-sm font-semibold ${
                                                    !notification.read ? 'text-gray-900 dark:text-white' : 'text-gray-700 dark:text-slate-300'
                                                }`}>
                                                    {notification.title}
                                                </p>
                                                <p className="text-xs text-gray-400 flex-shrink-0 ml-2">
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
                                                    <div className="h-2 w-2 bg-brand-500 rounded-full animate-pulse"></div>
                                                    <span className="ml-2 text-xs text-brand-600 font-medium">Nouveau</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                            {hasMore && (
                                <div className="p-4 text-center">
                                    <button
                                        onClick={loadMoreNotifications}
                                        disabled={loadingMore}
                                        className="text-sm font-bold text-brand-600 hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300 disabled:opacity-50 transition-all py-2 px-4 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-700/50"
                                    >
                                        {loadingMore ? 'Chargement...' : 'Afficher plus'}
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Footer Sticky */}
                {unreadCount > 0 && (
                    <div className="p-4 sm:p-6 border-t border-gray-100 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 backdrop-blur-md flex-shrink-0 pb-8 sm:pb-6 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
                        <button
                            onClick={handleMarkAllAsRead}
                            className="w-full flex items-center justify-center space-x-3 py-4 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-2xl transition-all shadow-lg shadow-brand-200 dark:shadow-brand-900/20 active:scale-[0.98] active:shadow-inner"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                            </svg>
                            <span className="text-base">Tout marquer comme lu</span>
                        </button>
                    </div>
                )}
            </div>
        </div>,
        document.body
    );
}
