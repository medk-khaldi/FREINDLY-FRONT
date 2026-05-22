import axios from "axios";

const API_URL = `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/chauffeurs`;
const USER_API_URL = `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/users`;

// Récupérer tous les chauffeurs
export const getAllChauffeurs = async (withDeleted = false) => {
    const response = await axios.get(`${API_URL}${withDeleted ? '?withDeleted=true' : ''}`, { withCredentials: true });
    return response.data;
};

// Restaurer un chauffeur
export const restoreChauffeur = async (id) => {
    const response = await axios.patch(`${API_URL}/${id}/restore`, {}, { withCredentials: true });
    return response.data;
};

// Récupérer un chauffeur par ID
export const getChauffeurById = async (id) => {
    const response = await axios.get(`${API_URL}/${id}`);
    return response.data;
};

// Créer un chauffeur
export const createChauffeur = async (chauffeurData) => {
    const response = await axios.post(API_URL, chauffeurData);
    return response.data;
};

// Mettre à jour un chauffeur
export const updateChauffeur = async (id, chauffeurData) => {
    const response = await axios.put(`${API_URL}/${id}`, chauffeurData);
    return response.data;
};

// Supprimer un chauffeur
export const deleteChauffeur = async (id) => {
    const response = await axios.delete(`${API_URL}/${id}`);
    return response.data;
};

// Activer/Désactiver un compte chauffeur (via assignation de rôle)
export const activateChauffeur = async (userId) => {
    const response = await axios.patch(`${USER_API_URL}/${userId}/assign-role`, { role: 'chauffeur' });
    return response.data;
};

// Créer un utilisateur chauffeur
export const createChauffeurUser = async (username, email, password) => {
    const response = await axios.post(`${USER_API_URL}/create`, { 
        username, 
        email, 
        password, 
        role: 'chauffeur' 
    });
    return response.data;
};

// Assigner un camion à un chauffeur
export const assignCamion = async (chauffeurId, camionId) => {
    const response = await axios.patch(`${API_URL}/${chauffeurId}`, { camion_assigne: camionId });
    return response.data;
};


// Créer une entrée chauffeur pour un utilisateur existant
export const createChauffeurForUser = async (userId, camionId = null) => {
    const response = await axios.post(`${API_URL}/user/${userId}`, { camion_assigne: camionId });
    return response.data;
};
