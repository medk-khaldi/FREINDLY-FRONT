import axios from 'axios';

const API_URL = `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/stock-consolide`;

/**
 * Service pour gérer le stock consolidé
 */

// Obtenir tous les stocks consolidés
export const getStocksConsolides = async () => {
  try {
    const response = await axios.get(API_URL);
    return response.data;
  } catch (error) {
    console.error('Erreur lors de la récupération des stocks consolidés:', error);
    throw error;
  }
};

// Obtenir le stock consolidé d'un produit spécifique
export const getStockConsolideProduit = async (produitId) => {
  try {
    const response = await axios.get(`${API_URL}/produit/${produitId}`);
    return response.data;
  } catch (error) {
    console.error('Erreur lors de la récupération du stock consolidé du produit:', error);
    throw error;
  }
};

// Ajouter une quantité au stock consolidé
export const ajouterQuantiteStockConsolide = async (produitId, quantite) => {
  try {
    const response = await axios.post(`${API_URL}/produit/${produitId}/ajouter`, {
      quantite
    });
    return response.data;
  } catch (error) {
    console.error('Erreur lors de l\'ajout de quantité au stock consolidé:', error);
    throw error;
  }
};

// Retirer une quantité du stock consolidé
export const retirerQuantiteStockConsolide = async (produitId, quantite) => {
  try {
    const response = await axios.post(`${API_URL}/produit/${produitId}/retirer`, {
      quantite
    });
    return response.data;
  } catch (error) {
    console.error('Erreur lors du retrait de quantité du stock consolidé:', error);
    throw error;
  }
};

// Définir la quantité du stock consolidé
export const definirQuantiteStockConsolide = async (produitId, quantite) => {
  try {
    const response = await axios.put(`${API_URL}/produit/${produitId}`, {
      quantite
    });
    return response.data;
  } catch (error) {
    console.error('Erreur lors de la définition de quantité du stock consolidé:', error);
    throw error;
  }
};