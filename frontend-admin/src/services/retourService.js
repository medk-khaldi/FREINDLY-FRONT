import axios from 'axios';

const API_URL = `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/retours`;

// Récupérer tous les retours avec filtres optionnels
export const getAllRetours = async (filters = {}) => {
  try {
    const params = new URLSearchParams();
    if (filters.commande) params.append('commande', filters.commande);
    if (filters.produit) params.append('produit', filters.produit);
    if (filters.dateDebut) params.append('dateDebut', filters.dateDebut);
    if (filters.dateFin) params.append('dateFin', filters.dateFin);

    const response = await axios.get(`${API_URL}?${params.toString()}`);
    return response.data;
  } catch (error) {
    console.error('Erreur lors de la récupération des retours:', error);
    throw error;
  }
};

// Créer un nouveau retour
export const createRetour = async (retourData) => {
  try {
    const response = await axios.post(API_URL, retourData);
    return response.data;
  } catch (error) {
    console.error('Erreur lors de la création du retour:', error);
    throw error;
  }
};

// Récupérer les statistiques des retours
export const getRetoursStats = async (filters = {}) => {
  try {
    const params = new URLSearchParams();
    if (filters.dateDebut) params.append('dateDebut', filters.dateDebut);
    if (filters.dateFin) params.append('dateFin', filters.dateFin);

    const response = await axios.get(`${API_URL}/stats?${params.toString()}`);
    return response.data;
  } catch (error) {
    console.error('Erreur lors de la récupération des statistiques:', error);
    throw error;
  }
};

// Récupérer les retours par commande
export const getRetoursByCommande = async (commandeId) => {
  return getAllRetours({ commande: commandeId });
};

// Récupérer les retours par produit
export const getRetoursByProduit = async (produitId) => {
  return getAllRetours({ produit: produitId });
};

// Remettre une quantité du retour en stock
export const remettreRetourEnStock = async (retourId, quantite, commentaire = '') => {
  try {
    const response = await axios.post(`${API_URL}/${retourId}/remettre-stock`, {
      quantite,
      commentaire
    });
    return response.data;
  } catch (error) {
    console.error('Erreur lors de la remise en stock:', error);
    throw error;
  }
};
