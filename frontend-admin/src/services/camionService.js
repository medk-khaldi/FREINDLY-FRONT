import axios from "axios";

const API_URL = `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/camions`;

// Récupérer tous les camions
export const getAllCamions = async () => {
    const response = await axios.get(API_URL);
    return response.data;
};

// Récupérer un camion par ID
export const getCamionById = async (id) => {
    const response = await axios.get(`${API_URL}/${id}`);
    return response.data;
};

// Créer un camion
export const createCamion = async (camionData) => {
    const response = await axios.post(API_URL, camionData);
    return response.data;
};

// Mettre à jour un camion
export const updateCamion = async (id, camionData) => {
    const response = await axios.put(`${API_URL}/${id}`, camionData);
    return response.data;
};

// Supprimer un camion
export const deleteCamion = async (id) => {
    const response = await axios.delete(`${API_URL}/${id}`);
    return response.data;
};

// Récupérer les camions disponibles (non assignés)
export const getAvailableCamions = async () => {
    const response = await axios.get(`${API_URL}/available`);
    return response.data;
};
