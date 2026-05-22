import axios from "axios";

const API_URL = `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/stocks`;

// Récupérer tous les stocks
export const getAllStocks = async () => {
    const response = await axios.get(API_URL);
    return response.data;
};

// Créer un stock
export const createStock = async (stockData) => {
    const response = await axios.post(API_URL, stockData);
    return response.data;
};

// Créer plusieurs stocks (bulk)
export const createStocksBulk = async (stocksArray) => {
    const response = await axios.post(`${API_URL}/bulk`, stocksArray);
    return response.data;
};

// Récupérer un stock par ID
export const getStockById = async (id) => {
    const response = await axios.get(`${API_URL}/${id}`);
    return response.data;
};

// Mettre à jour un stock
export const updateStock = async (id, stockData) => {
    const response = await axios.put(`${API_URL}/${id}`, stockData);
    return response.data;
};

// Supprimer un stock
export const deleteStock = async (id) => {
    const response = await axios.delete(`${API_URL}/${id}`);
    return response.data;
};

// Récupérer le stock consolidé avec mouvements par période
export const getConsolidatedStockWithMovements = async (dateDebut = null, dateFin = null) => {
    const params = new URLSearchParams();
    if (dateDebut) params.append('dateDebut', dateDebut);
    if (dateFin) params.append('dateFin', dateFin);
    
    const apiBase = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
    const url = `${apiBase}/mouvements/consolidated-stock${params.toString() ? '?' + params.toString() : ''}`;
    const response = await axios.get(url);
    return response.data;
};

// Analyse détaillée par produit (tableau analytique + courbes)
export const getStockAnalysis = async (dateDebut = null, dateFin = null, categorie = 'all') => {
    const params = new URLSearchParams();
    if (dateDebut) params.append('dateDebut', dateDebut);
    if (dateFin) params.append('dateFin', dateFin);
    if (categorie && categorie !== 'all') params.append('categorie', categorie);
    
    const response = await axios.get(`${API_URL}/analysis?${params.toString()}`);
    return response.data;
};