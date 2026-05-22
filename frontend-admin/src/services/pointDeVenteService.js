import axios from "axios";

const API_URL = `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/points-vente`;

// Récupérer tous les points de vente
export const getAllPointsDeVente = async () => {
    const response = await axios.get(API_URL, { withCredentials: true });
    return response.data;
};

// Récupérer un point de vente par ID
export const getPointDeVenteById = async (id) => {
    const response = await axios.get(`${API_URL}/${id}`, { withCredentials: true });
    return response.data;
};

// Créer un point de vente
export const createPointDeVente = async (data) => {
    const response = await axios.post(API_URL, data, { withCredentials: true });
    return response.data;
};

// Modifier un point de vente
export const updatePointDeVente = async (id, data) => {
    const response = await axios.put(`${API_URL}/${id}`, data, { withCredentials: true });
    return response.data;
};

// Désactiver un point de vente (au lieu de supprimer)
export const deletePointDeVente = async (id) => {
    const response = await axios.delete(`${API_URL}/${id}`, { withCredentials: true });
    return response.data;
};

// Réactiver un point de vente
export const reactivatePointDeVente = async (id) => {
    const response = await axios.patch(`${API_URL}/${id}/reactivate`, {}, { withCredentials: true });
    return response.data;
};

// Récupérer les inscriptions PDV en attente
export const getPendingPDVs = async () => {
    const response = await axios.get(`${API_URL}/inscriptions/en-attente`, { withCredentials: true });
    return response.data;
};

// Approuver une inscription PDV
export const approvePDV = async (id) => {
    const response = await axios.patch(`${API_URL}/${id}/approuver`, {}, { withCredentials: true });
    return response.data;
};

// Rejeter une inscription PDV
export const rejectPDV = async (id) => {
    const response = await axios.patch(`${API_URL}/${id}/rejeter`, {}, { withCredentials: true });
    return response.data;
};
