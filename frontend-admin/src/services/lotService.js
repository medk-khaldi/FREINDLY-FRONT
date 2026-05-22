import axios from "axios";

const API_URL = `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/lots`;

// Récupérer tous les lots
export const getAllLots = async () => {
    const response = await axios.get(API_URL, { withCredentials: true });
    return response.data;
};

// Récupérer un lot par ID
export const getLotById = async (id) => {
    const response = await axios.get(`${API_URL}/${id}`, { withCredentials: true });
    return response.data;
};

// Créer un nouveau lot
export const createLot = async (lotData) => {
    const response = await axios.post(API_URL, lotData, { withCredentials: true });
    return response.data;
};

// Mettre à jour un lot
export const updateLot = async (id, lotData) => {
    const response = await axios.put(`${API_URL}/${id}`, lotData, { withCredentials: true });
    return response.data;
};

// Supprimer un lot
export const deleteLot = async (id) => {
    const response = await axios.delete(`${API_URL}/${id}`, { withCredentials: true });
    return response.data;
};
