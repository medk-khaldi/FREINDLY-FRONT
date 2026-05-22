import axios from "axios";

const API_URL = `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/commandes`;

// Récupérer toutes les commandes
export const getAllOrders = async () => {
    const response = await axios.get(API_URL);
    return response.data;
};

// Créer une commande
export const createOrder = async (orderData) => {
    console.log('🚨🚨🚨 SERVICE FRONTEND: createOrder appelé 🚨🚨🚨');
    console.log('📤 URL:', API_URL);
    console.log('📦 Données envoyées:', JSON.stringify(orderData, null, 2));
    
    const response = await axios.post(API_URL, orderData);
    
    console.log('📥 Réponse reçue:', response.status, response.data);
    return response.data;
};

// Modifier une commande
export const updateOrder = async (commandeId, orderData) => {
    const response = await axios.put(`${API_URL}/${commandeId}`, orderData);
    return response.data;
};

// Récupérer une commande par ID
export const getOrderById = async (id) => {
    const response = await axios.get(`${API_URL}/${id}`);
    return response.data;
};

// Préparer une commande
export const prepareOrder = async (commandeId) => {
    const response = await axios.patch(`${API_URL}/${commandeId}/preparer`);
    return response.data;
};

// Annuler une commande
export const cancelOrder = async (commandeId) => {
    const response = await axios.patch(`${API_URL}/${commandeId}/annuler`);
    return response.data;
};
