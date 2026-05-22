import axios from "axios";

const API_URL = `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/produits`;

// Récupérer tous les produits
export const getAllProducts = async () => {
    const response = await axios.get(API_URL);
    return response.data;
};

// Récupérer les meilleures ventes
export const getTopSellers = async () => {
    const response = await axios.get(`${API_URL}/top-sellers`);
    return response.data;
};

// Créer un produit
export const createProduct = async (productData) => {
    // Si productData est un FormData, envoyer avec le bon content-type
    const config = productData instanceof FormData ? {
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    } : {};
    
    const response = await axios.post(API_URL, productData, config);
    return response.data;
};

// Récupérer un produit par ID
export const getProductById = async (id) => {
    const response = await axios.get(`${API_URL}/${id}`);
    return response.data;
};

// Mettre à jour un produit
export const updateProduct = async (id, productData) => {
    // Si productData est un FormData, envoyer avec le bon content-type
    const config = productData instanceof FormData ? {
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    } : {};
    
    const response = await axios.put(`${API_URL}/${id}`, productData, config);
    return response.data;
};

// Supprimer un produit
export const deleteProduct = async (id) => {
    const response = await axios.delete(`${API_URL}/${id}`);
    return response.data;
};
// Mettre à jour la catégorie de plusieurs produits en vrac
export const bulkUpdateProductsCategory = async (productIds, categoryId) => {
    const response = await axios.put(`${API_URL}/bulk-category`, { productIds, categoryId });
    return response.data;
};

// Mettre à jour la visibilité sur le marketplace de plusieurs produits en vrac
export const bulkUpdateMarketplaceVisibility = async (productIds, visible) => {
    const response = await axios.put(`${API_URL}/bulk-marketplace-visibility`, { productIds, visible });
    return response.data;
};

// Supprimer plusieurs produits en vrac
export const bulkDeleteProducts = async (productIds) => {
    const response = await axios.delete(`${API_URL}/bulk-delete`, { data: { productIds } });
    return response.data;
};

// Mettre à jour plusieurs produits en vrac
export const bulkUpdateProducts = async (productIds, updates) => {
    const response = await axios.put(`${API_URL}/bulk-update`, { productIds, updates });
    return response.data;
};
