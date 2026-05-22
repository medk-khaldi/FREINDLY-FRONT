import axios from "axios";

const API_URL = `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/marques`;

// Récupérer toutes les marques
export const getAllMarques = async () => {
    const response = await axios.get(API_URL);
    return response.data;
};

// Récupérer une marque par ID
export const getMarqueById = async (id) => {
    const response = await axios.get(`${API_URL}/${id}`);
    return response.data;
};

// Créer une nouvelle marque
export const createMarque = async (marqueData) => {
    const response = await axios.post(API_URL, marqueData, { withCredentials: true });
    return response.data;
};

// Mettre à jour une marque
export const updateMarque = async (id, marqueData) => {
    const response = await axios.put(`${API_URL}/${id}`, marqueData, { withCredentials: true });
    return response.data;
};

// Supprimer une marque
export const deleteMarque = async (id) => {
    const response = await axios.delete(`${API_URL}/${id}`, { withCredentials: true });
    return response.data;
};
