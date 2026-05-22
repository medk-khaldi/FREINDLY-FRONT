/**
 * Utilitaire de formatage professionnel des IDs
 * Génère des identifiants cohérents et lisibles pour toutes les entités
 * 
 * NOUVEAU: Utilise les IDs séquentiels de codeUtils.js si disponibles
 */

import {
  getFormattedProductCode,
  getFormattedCommandeCode,
  getFormattedLivraisonCode,
  getFormattedVoyageCode,
  getFormattedChauffeurCode,
  getFormattedCamionCode,
  getFormattedStockCode
} from './codeUtils';

// Préfixes pour chaque type d'entité
const ID_PREFIXES = {
  commande: 'CMD',
  livraison: 'LIV',
  voyage: 'VOY',
  chauffeur: 'CHF',
  camion: 'CAM',
  stock: 'STK',
  produit: 'PRD',
  pointDeVente: 'PDV',
  entrepot: 'ENT',
  lot: 'LOT',
  facture: 'FAC',
  retour: 'RET',
  user: 'USR'
};

/**
 * Convertit un ID MongoDB en numéro simple (ancien système)
 * Utilise les 4 derniers caractères hex comme nombre
 * @param {string} id - L'ID MongoDB complet
 * @returns {number} - Un numéro entre 0 et 9999
 */
const mongoIdToNumber = (id) => {
  if (!id) return 0;
  const idStr = id.toString();
  // Prendre les 4 derniers caractères hex
  const hex = idStr.slice(-4);
  // Convertir hex en décimal
  const num = parseInt(hex, 16);
  // Prendre les 4 derniers chiffres
  const decimalStr = num.toString();
  const code = parseInt(decimalStr.slice(-4));
  return code;
};

/**
 * Formate un ID MongoDB en identifiant professionnel simple
 * NOUVEAU: Utilise les IDs séquentiels si l'objet est fourni
 * @param {string|object} idOrItem - L'ID MongoDB ou l'objet complet
 * @param {string} type - Le type d'entité (commande, livraison, etc.)
 * @returns {string} - L'ID formaté (ex: "CMD-1234")
 */
export const formatId = (idOrItem, type = 'commande') => {
  if (!idOrItem) return 'N/A';
  
  // Si c'est un objet, utiliser les nouvelles fonctions
  if (typeof idOrItem === 'object' && idOrItem !== null) {
    switch (type) {
      case 'produit':
        return getFormattedProductCode(idOrItem).replace('#', '');
      case 'commande':
        return getFormattedCommandeCode(idOrItem).replace('#', '');
      case 'livraison':
        return getFormattedLivraisonCode(idOrItem).replace('#', '');
      case 'voyage':
        return getFormattedVoyageCode(idOrItem).replace('#', '');
      case 'chauffeur':
        return getFormattedChauffeurCode(idOrItem).replace('#', '');
      case 'camion':
        return getFormattedCamionCode(idOrItem).replace('#', '');
      case 'stock':
        return getFormattedStockCode(idOrItem).replace('#', '');
      default:
        // Fallback sur ancien système
        break;
    }
  }
  
  // Ancien système (si c'est juste un ID string)
  const id = typeof idOrItem === 'object' ? idOrItem._id : idOrItem;
  const prefix = ID_PREFIXES[type] || 'ID';
  const num = mongoIdToNumber(id);
  const paddedNum = num.toString().padStart(4, '0');
  
  return `${prefix}-${paddedNum}`;
};

/**
 * Formate un ID pour l'affichage dans un badge/chip (version courte)
 * NOUVEAU: Utilise les IDs séquentiels si l'objet est fourni
 * @param {string|object} idOrItem - L'ID MongoDB ou l'objet complet
 * @param {string} type - Le type d'entité
 * @returns {string} - L'ID formaté court avec # (ex: "#CMD-1234")
 */
export const formatIdBadge = (idOrItem, type = 'commande') => {
  if (!idOrItem) return 'N/A';
  
  // Si c'est un objet, utiliser les nouvelles fonctions
  if (typeof idOrItem === 'object' && idOrItem !== null) {
    switch (type) {
      case 'produit':
        return getFormattedProductCode(idOrItem);
      case 'commande':
        return getFormattedCommandeCode(idOrItem);
      case 'livraison':
        return getFormattedLivraisonCode(idOrItem);
      case 'voyage':
        return getFormattedVoyageCode(idOrItem);
      case 'chauffeur':
        return getFormattedChauffeurCode(idOrItem);
      case 'camion':
        return getFormattedCamionCode(idOrItem);
      case 'stock':
        return getFormattedStockCode(idOrItem);
      default:
        // Fallback sur ancien système
        break;
    }
  }
  
  // Ancien système (si c'est juste un ID string)
  const id = typeof idOrItem === 'object' ? idOrItem._id : idOrItem;
  const prefix = ID_PREFIXES[type] || 'ID';
  const num = mongoIdToNumber(id);
  const paddedNum = num.toString().padStart(4, '0');
  
  return `#${prefix}-${paddedNum}`;
};

/**
 * Formate un ID pour l'affichage complet
 * @param {string} id - L'ID MongoDB complet
 * @param {string} type - Le type d'entité
 * @returns {string} - L'ID formaté complet (ex: "CMD-123456")
 */
export const formatIdFull = (id, type = 'commande') => {
  return formatId(id, type);
};

/**
 * Extrait le type d'ID depuis un ID formaté
 * @param {string} formattedId - L'ID formaté (ex: "CMD-123456")
 * @returns {string|null} - Le type d'entité ou null
 */
export const extractIdType = (formattedId) => {
  if (!formattedId || typeof formattedId !== 'string') return null;
  
  const prefix = formattedId.split('-')[0].replace('#', '');
  const entry = Object.entries(ID_PREFIXES).find(([_, value]) => value === prefix);
  
  return entry ? entry[0] : null;
};

/**
 * Génère un objet avec toutes les variantes de formatage
 * @param {string} id - L'ID MongoDB complet
 * @param {string} type - Le type d'entité
 * @returns {object} - Objet avec short, full, badge
 */
export const getIdVariants = (id, type = 'commande') => {
  if (!id) {
    return {
      short: 'N/A',
      full: 'N/A',
      badge: 'N/A',
      number: 0,
      raw: null
    };
  }
  
  const num = mongoIdToNumber(id);
  
  return {
    short: formatIdBadge(id, type),       // #CMD-1234
    full: formatId(id, type),             // CMD-1234
    badge: formatIdBadge(id, type),       // #CMD-1234
    number: num,                          // 1234
    raw: id.toString()                    // 507f1f77bcf86cd799439011
  };
};

/**
 * Formate un numéro séquentiel (pour les factures, etc.)
 * @param {number} sequence - Le numéro de séquence
 * @param {string} type - Le type d'entité
 * @param {number} padding - Nombre de zéros à ajouter
 * @returns {string} - Le numéro formaté (ex: "FAC-2024-00123")
 */
export const formatSequentialId = (sequence, type = 'facture', padding = 5) => {
  const prefix = ID_PREFIXES[type] || 'ID';
  const year = new Date().getFullYear();
  const paddedSequence = sequence.toString().padStart(padding, '0');
  
  return `${prefix}-${year}-${paddedSequence}`;
};

/**
 * Formate un ID simple sans préfixe (juste le numéro)
 * @param {string} id - L'ID MongoDB complet
 * @returns {string} - Le numéro formaté (ex: "1234")
 */
export const formatIdNumber = (id) => {
  if (!id) return 'N/A';
  const num = mongoIdToNumber(id);
  return num.toString().padStart(4, '0');
};

const idFormatter = {
  formatId,
  formatIdBadge,
  formatIdFull,
  extractIdType,
  getIdVariants,
  formatSequentialId,
  formatIdNumber,
  ID_PREFIXES
};

export default idFormatter;
