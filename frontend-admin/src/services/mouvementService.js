import axios from "axios";

const API_URL = `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/mouvements`;

// Lister tous les mouvements (avec filtres optionnels)
export const getAllMouvements = async (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.stock) params.append("stock", filters.stock);
    if (filters.type) params.append("type", filters.type);
    if (filters.dateDebut) params.append("dateDebut", filters.dateDebut);
    if (filters.dateFin) params.append("dateFin", filters.dateFin);
    if (filters.reference) params.append("reference", filters.reference);
    if (filters.utilisateur) params.append("utilisateur", filters.utilisateur);
    if (filters.page) params.append("page", filters.page);
    if (filters.limit) params.append("limit", filters.limit);

    const response = await axios.get(`${API_URL}?${params.toString()}`);
    return response.data;
};

// Historique d'un stock spécifique
export const getHistoriqueStock = async (stockId) => {
    const response = await axios.get(`${API_URL}/stock/${stockId}`);
    return response.data;
};

// Statistiques agrégées
export const getMouvementStats = async (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.dateDebut) params.append("dateDebut", filters.dateDebut);
    if (filters.dateFin) params.append("dateFin", filters.dateFin);
    if (filters.utilisateur) params.append("utilisateur", filters.utilisateur);

    const response = await axios.get(`${API_URL}/stats?${params.toString()}`);
    return response.data;
};

// Créer un mouvement manuellement
export const createMouvement = async (mouvementData) => {
    const response = await axios.post(API_URL, mouvementData);
    return response.data;
};
