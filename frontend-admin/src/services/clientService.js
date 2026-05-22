import axios from 'axios';

const API_URL = `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/client/auth/admin`;

// 🔹 Obtenir tous les clients
export const getAllClients = async () => {
    try {
        const response = await axios.get(`${API_URL}/all`, { withCredentials: true });
        return response.data;
    } catch (error) {
        console.error("Erreur getAllClients:", error);
        throw error;
    }
};

// 🔹 Obtenir un client par ID
export const getClientById = async (id) => {
    try {
        const response = await axios.get(`${API_URL}/${id}`, { withCredentials: true });
        return response.data;
    } catch (error) {
        console.error("Erreur getClientById:", error);
        throw error;
    }
};

// 🔹 Mettre à jour un client
export const updateClient = async (id, data) => {
    try {
        const response = await axios.put(`${API_URL}/${id}`, data, { withCredentials: true });
        return response.data;
    } catch (error) {
        console.error("Erreur updateClient:", error);
        throw error;
    }
};

// 🔹 Changer le statut (Activer/Désactiver)
export const toggleClientStatus = async (id) => {
    try {
        const response = await axios.patch(`${API_URL}/${id}/toggle-status`, {}, { withCredentials: true });
        return response.data;
    } catch (error) {
        console.error("Erreur toggleClientStatus:", error);
        throw error;
    }
};
