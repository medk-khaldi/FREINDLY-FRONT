import axios from "axios";

const API_URL = `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/unites`;

// Récupérer toutes les unités
export const getAllUnites = async () => {
    const response = await axios.get(API_URL);
    return response.data;
};

// Récupérer une unité par ID
export const getUniteById = async (id) => {
    const response = await axios.get(`${API_URL}/${id}`);
    return response.data;
};

// Créer une nouvelle unité
export const createUnite = async (uniteData) => {
    const response = await axios.post(API_URL, uniteData, { withCredentials: true });
    return response.data;
};

// Mettre à jour une unité
export const updateUnite = async (id, uniteData) => {
    const response = await axios.put(`${API_URL}/${id}`, uniteData, { withCredentials: true });
    return response.data;
};

// Supprimer une unité
export const deleteUnite = async (id) => {
    const response = await axios.delete(`${API_URL}/${id}`, { withCredentials: true });
    return response.data;
};
