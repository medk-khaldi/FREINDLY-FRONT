import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Create notification
export const createNotification = async (notificationData) => {
    const response = await axios.post(`${API_URL}/notifications`, notificationData);
    return response.data;
};

// Get notifications for a user
export const getUserNotifications = async (userId, params = {}) => {
    const queryParams = new URLSearchParams(params).toString();
    const response = await axios.get(`${API_URL}/notifications/user/${userId}${queryParams ? `?${queryParams}` : ''}`);
    return response.data;
};

// Mark notification as read
export const markNotificationAsRead = async (notificationId) => {
    const response = await axios.put(`${API_URL}/notifications/${notificationId}/read`);
    return response.data;
};

// Mark all notifications as read for a user
export const markAllNotificationsAsRead = async (userId) => {
    const response = await axios.put(`${API_URL}/notifications/user/${userId}/read-all`);
    return response.data;
};

// Delete notification
export const deleteNotification = async (notificationId) => {
    const response = await axios.delete(`${API_URL}/notifications/${notificationId}`);
    return response.data;
};

// Notification types for chauffeurs
export const NOTIFICATION_TYPES = {
    NEW_DELIVERY: 'NEW_DELIVERY',
    ADDRESS_CHANGE: 'ADDRESS_CHANGE',
    DELIVERY_CANCELLED: 'DELIVERY_CANCELLED',
    VOYAGE_ASSIGNED: 'VOYAGE_ASSIGNED',
    VOYAGE_CANCELLED: 'VOYAGE_CANCELLED'
};

// Helper functions to create specific notification types
export const createDeliveryNotification = async (chauffeurId, delivery, type) => {
    const notificationData = {
        userId: chauffeurId,
        type,
        title: getNotificationTitle(type),
        message: getNotificationMessage(type, delivery),
        data: {
            deliveryId: delivery._id,
            commandeId: delivery.commande?._id,
            pointDeVente: delivery.commande?.pointDeVente?.nom
        }
    };

    return await createNotification(notificationData);
};

const getNotificationTitle = (type) => {
    switch (type) {
        case NOTIFICATION_TYPES.NEW_DELIVERY:
            return 'Nouvelle livraison assignée';
        case NOTIFICATION_TYPES.ADDRESS_CHANGE:
            return 'Adresse modifiée';
        case NOTIFICATION_TYPES.DELIVERY_CANCELLED:
            return 'Livraison annulée';
        case NOTIFICATION_TYPES.VOYAGE_ASSIGNED:
            return 'Nouveau voyage assigné';
        case NOTIFICATION_TYPES.VOYAGE_CANCELLED:
            return 'Voyage annulé';
        default:
            return 'Notification';
    }
};

const getNotificationMessage = (type, delivery) => {
    const clientName = delivery.commande?.pointDeVente?.nom || 'Client';
    const address = delivery.commande?.pointDeVente?.adresse || '';

    switch (type) {
        case NOTIFICATION_TYPES.NEW_DELIVERY:
            return `Nouvelle livraison pour ${clientName}${address ? ` - ${address}` : ''}`;
        case NOTIFICATION_TYPES.ADDRESS_CHANGE:
            return `L'adresse de livraison pour ${clientName} a été modifiée : ${address}`;
        case NOTIFICATION_TYPES.DELIVERY_CANCELLED:
            return `La livraison pour ${clientName} a été annulée`;
        case NOTIFICATION_TYPES.VOYAGE_ASSIGNED:
            return `Un nouveau voyage vous a été assigné`;
        case NOTIFICATION_TYPES.VOYAGE_CANCELLED:
            return `Votre voyage a été annulé`;
        default:
            return 'Vous avez une nouvelle notification';
    }
};