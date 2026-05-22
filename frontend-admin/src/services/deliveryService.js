import axios from "axios";

const API_URL = `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/livraisons`;

// Récupérer toutes les livraisons
export const getAllDeliveries = async () => {
    const response = await axios.get(API_URL);
    return response.data;
};

// Récupérer une livraison par ID
export const getDeliveryById = async (id) => {
    const response = await axios.get(`${API_URL}/${id}`);
    return response.data;
};

// Créer une livraison pour une commande
export const createDelivery = async (commandeId, deliveryData) => {
    const response = await axios.post(`${API_URL}/${commandeId}`, deliveryData);
    return response.data;
};

// Créer une livraison avec sélection de produits
export const createDeliveryWithSelection = async (commandeId, lignesLivraison, camion_assigne) => {
    const response = await axios.post(`${API_URL}/avec-selection/${commandeId}`, { lignesLivraison, camion_assigne });
    return response.data;
};

// Récupérer les commandes préparées disponibles
export const getPreparedOrders = async () => {
    const response = await axios.get(`${API_URL}/commandes-preparees`);
    return response.data;
};

// Fonction de diagnostic pour déboguer
export const getDiagnostic = async () => {
    const response = await axios.get(`${API_URL}/diagnostic`);
    return response.data;
};

// Initialiser les quantités restantes manquantes
export const initializeQuantiteRestante = async () => {
    const response = await axios.post(`${API_URL}/initialiser-quantites`);
    return response.data;
};

// Changer le statut d'une livraison
export const updateDeliveryStatus = async (livraisonId, statut, raisonEchec = null, extraData = {}) => {
    const payload = { 
        statut,
        ...extraData 
    };
    
    if (statut === 'ECHEC' && raisonEchec) {
        payload.raison_echec = raisonEchec;
    }
    
    const response = await axios.put(`${API_URL}/${livraisonId}/statut`, payload, {
        withCredentials: true // Assurer l'envoi des cookies d'authentification
    });
    return response.data;
};

// Supprimer une livraison
export const deleteDelivery = async (id) => {
    const response = await axios.delete(`${API_URL}/${id}`);
    return response.data;
};



// Diviser une livraison (split)
export const splitLivraison = async (id, targetWeight, manualLignes = null) => {
    const response = await axios.post(`${API_URL}/${id}/split`, { targetWeight, manualLignes });
    return response.data;
};

// Signaler un échec sur un produit spécifique
export const reportProductFailure = async (livraisonId, failureData) => {
    const response = await axios.post(`${API_URL}/${livraisonId}/produit-echec`, failureData, {
        withCredentials: true
    });
    return response.data;
};

