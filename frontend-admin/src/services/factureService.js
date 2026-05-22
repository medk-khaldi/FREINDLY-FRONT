import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000/api";

class FactureService {
  // Générer une facture pour une livraison
  async generateFacture(livraisonId) {
    try {
      const response = await axios.post(`${API_URL}/factures`, 
        { livraisonId }
      );
      return response.data;
    } catch (error) {
      console.error('Erreur génération facture:', error);
      throw error;
    }
  }

  // Récupérer toutes les factures avec filtres
  async getAllFactures(params = {}) {
    try {
      const response = await axios.get(`${API_URL}/factures`, { 
        params
      });
      return response.data;
    } catch (error) {
      console.error('Erreur récupération factures:', error);
      throw error;
    }
  }

  // Récupérer une facture par ID
  async getFactureById(id) {
    try {
      const response = await axios.get(`${API_URL}/factures/${id}`);
      return response.data;
    } catch (error) {
      console.error('Erreur récupération facture:', error);
      throw error;
    }
  }

  // Récupérer la facture d'une livraison
  async getFactureLivraison(livraisonId) {
    try {
      const response = await axios.get(`${API_URL}/livraisons/${livraisonId}/facture`);
      return response.data;
    } catch (error) {
      console.error('Erreur récupération facture livraison:', error);
      throw error;
    }
  }

  // Mettre à jour le statut d'une facture
  async updateStatut(id, statut) {
    try {
      const response = await axios.put(`${API_URL}/factures/${id}/statut`, 
        { statut }
      );
      return response.data;
    } catch (error) {
      console.error('Erreur mise à jour statut facture:', error);
      throw error;
    }
  }

  // Générer les données PDF d'une facture
  async generatePDF(id) {
    try {
      const response = await axios.get(`${API_URL}/factures/${id}/pdf`);
      return response.data;
    } catch (error) {
      console.error('Erreur génération PDF facture:', error);
      throw error;
    }
  }

  // Compléter un paiement manuellement
  async completerPaiement(livraisonId, data) {
    try {
      const response = await axios.post(`${API_URL}/factures/${livraisonId}/completer`, data);
      return response.data;
    } catch (error) {
      console.error('Erreur complément paiement:', error);
      throw error;
    }
  }

  // Modifier un paiement existant
  async modifierPaiement(livraisonId, paiementId, data) {
    try {
      const response = await axios.put(`${API_URL}/factures/${livraisonId}/paiements/${paiementId}`, data);
      return response.data;
    } catch (error) {
      console.error('Erreur modification paiement:', error);
      throw error;
    }
  }

  // Formater le statut pour l'affichage
  formatStatut(statut) {
    const statuts = {
      'PROFORMA': { label: 'Proforma', color: 'blue', icon: '📄', bg: 'bg-blue-50 dark:bg-blue-900/20', text: 'text-blue-700 dark:text-blue-400' },
      'EN_ATTENTE': { label: 'Paiement en attente', color: 'indigo', icon: '⏳', bg: 'bg-indigo-50 dark:bg-indigo-900/20', text: 'text-indigo-700 dark:text-indigo-400' },
      'PAYEE': { label: 'Payée', color: 'green', icon: '✅', bg: 'bg-emerald-50 dark:bg-emerald-900/20', text: 'text-emerald-700 dark:text-emerald-400' },
      'PARTIELLEMENT_PAYEE': { label: 'Partiel', color: 'amber', icon: '🌗', bg: 'bg-amber-50 dark:bg-amber-900/20', text: 'text-amber-700 dark:text-amber-400' },
      'NON_PAYEE': { label: 'Non Payée', color: 'rose', icon: '⭕', bg: 'bg-rose-50 dark:bg-rose-900/20', text: 'text-rose-700 dark:text-rose-400' },
      'ANNULEE': { label: 'Annulée', color: 'red', icon: '❌', bg: 'bg-slate-50 dark:bg-slate-900/20', text: 'text-slate-700 dark:text-slate-400' },
      'ECHEC': { label: 'Échec livraison', color: 'red', icon: '⚠️', bg: 'bg-red-50 dark:bg-red-900/20', text: 'text-red-700 dark:text-red-400' }
    };
    return statuts[statut] || { label: statut, color: 'gray', icon: '❓', bg: 'bg-slate-50', text: 'text-slate-700' };
  }

  // Formater le montant
  formatMontant(montant) {
    if (montant === undefined || montant === null) return "0,000 DT";
    return new Intl.NumberFormat('fr-FR', {
      minimumFractionDigits: 3,
      maximumFractionDigits: 3
    }).format(montant) + " DT";
  }
}

const factureServiceInstance = new FactureService();
export default factureServiceInstance;