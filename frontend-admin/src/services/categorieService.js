import axios from "axios";

const API_URL = `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/categories`;

// Récupérer toutes les catégories
export const getAllCategories = async () => {
    const response = await axios.get(API_URL);
    return response.data;
};

// Récupérer l'arborescence des catégories
export const getCategoryTree = async () => {
    const response = await axios.get(`${API_URL}/tree`);
    return response.data;
};


// Récupérer une catégorie par ID
export const getCategoryById = async (id) => {
    const response = await axios.get(`${API_URL}/${id}`);
    return response.data;
};

// Créer une nouvelle catégorie
export const createCategorie = async (categorieData) => {
    const response = await axios.post(API_URL, categorieData, { withCredentials: true });
    return response.data;
};

// Mettre à jour une catégorie
export const updateCategorie = async (id, categorieData) => {
    const response = await axios.put(`${API_URL}/${id}`, categorieData, { withCredentials: true });
    return response.data;
};

// Supprimer une catégorie
export const deleteCategorie = async (id) => {
    const response = await axios.delete(`${API_URL}/${id}`, { withCredentials: true });
    return response.data;
};
