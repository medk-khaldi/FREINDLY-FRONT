import axios from "axios";

const API_URL = `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/categories`;

// Récupérer toutes les catégories
export const getAllCategories = async () => {
    const response = await axios.get(API_URL);
    return response.data;
};

let categoryTreePromise = null;

// Récupérer l'arborescence des catégories (avec cache mémoire pour éviter les requêtes multiples)
export const getCategoryTree = async () => {
    if (!categoryTreePromise) {
        categoryTreePromise = axios.get(`${API_URL}/tree`)
            .then(res => res.data)
            .catch(err => {
                categoryTreePromise = null; // Réinitialiser en cas d'erreur
                throw err;
            });
    }
    return categoryTreePromise;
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
