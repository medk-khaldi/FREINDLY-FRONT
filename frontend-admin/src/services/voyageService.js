import axios from "axios";

const API_URL = `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/voyages`;

// Récupérer tous les voyages
export const getAllVoyages = async () => {
    const response = await axios.get(API_URL);
    return response.data;
};

// Récupérer uniquement les voyages d'un chauffeur donné (filtrage côté serveur)
export const getVoyagesByChauffeur = async (userId) => {
    const response = await axios.get(API_URL, { params: { chauffeurId: userId } });
    return response.data;
};


// Récupérer un voyage par ID
export const getVoyageById = async (id) => {
    const response = await axios.get(`${API_URL}/${id}`);
    return response.data;
};

// Créer un voyage
export const createVoyage = async (voyageData) => {
    const response = await axios.post(API_URL, voyageData);
    return response.data;
};

// Mettre à jour un voyage
export const updateVoyage = async (id, voyageData) => {
    const response = await axios.put(`${API_URL}/${id}`, voyageData);
    return response.data;
};

// Supprimer un voyage
export const deleteVoyage = async (id) => {
    const response = await axios.delete(`${API_URL}/${id}`);
    return response.data;
};

// Associer une livraison à un voyage
export const associerLivraison = async (voyageId, livraisonId) => {
    const response = await axios.patch(`${API_URL}/${voyageId}/livraisons/${livraisonId}`);
    return response.data;
};

// Démarrer un voyage
export const demarrerVoyage = async (voyageId) => {
    const response = await axios.patch(`${API_URL}/${voyageId}/demarrer`);
    return response.data;
};

// Terminer un voyage
export const terminerVoyage = async (voyageId) => {
    const response = await axios.patch(`${API_URL}/${voyageId}/terminer`);
    return response.data;
};

// Récupérer les livraisons disponibles (EN_ATTENTE et non assignées)
export const getLivraisonsDisponibles = async (voyageId = null) => {
    const params = voyageId ? { voyageId } : {};
    const response = await axios.get(`${API_URL}/livraisons/disponibles`, { params });
    return response.data;
};

// Déclarer la sortie d'un voyage (Planifier)
export const declarerSortie = async (id, data) => {
    const response = await axios.patch(`${API_URL}/${id}/declarer-sortie`, data);
    return response.data;
};

// Obtenir la disponibilité des camions pour un créneau
export const getCamionsDisponibilite = async (date_depart, date_arrivee_prevue) => {
    const response = await axios.get(`${API_URL}/camions/disponibilite`, {
        params: { date_depart, date_arrivee_prevue }
    });
    return response.data;
};

// Reordonner les escales d'un voyage
export const reordonnerStops = async (id, stopsData) => {
    const response = await axios.patch(`${API_URL}/${id}/reordonner-stops`, { sortedStops: stopsData });
    return response.data;
};

// Obtenir l'ETA réelle en temps de trajet pour une prévisualisation de voyage
export const getPreviewETA = async (date_depart, livraisons) => {
    const response = await axios.post(`${API_URL}/preview-eta`, { date_depart, livraisons });
    return response.data;
};
