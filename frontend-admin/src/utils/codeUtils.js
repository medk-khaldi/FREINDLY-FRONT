/**
 * Utilitaires génériques pour la génération des codes
 * Utilisé pour: Produit, Voyage, Commande, Livraison, Chauffeur, Camion, Stock
 * 
 * NOUVEAU SYSTÈME: IDs séquentiels avec numéros liés
 * - Utilise numero_xxx du backend si disponible
 * - Fallback sur l'ancien système ObjectId si nécessaire
 */

/**
 * Génère un code à 4 chiffres à partir d'un ObjectId MongoDB (ancien système)
 * @param {string} objectId - L'ObjectId MongoDB (24 caractères hex)
 * @returns {string} Code à 4 chiffres (ex: "6881")
 */
export const generateCode = (objectId) => {
  if (!objectId || typeof objectId !== 'string') {
    return '----';
  }

  try {
    // Extraire les 4 derniers caractères hexadécimaux
    const last4Hex = objectId.slice(-4);
    
    // Convertir en décimal
    const decimalValue = parseInt(last4Hex, 16);
    
    // Vérifier que la conversion est valide
    if (isNaN(decimalValue)) {
      return '----';
    }
    
    // Prendre les 4 derniers chiffres et padding
    const decimalStr = decimalValue.toString();
    const code = decimalStr.slice(-4).padStart(4, '0');
    
    return code;
  } catch (error) {
    console.error('Erreur lors de la génération du code:', error);
    return '----';
  }
};

/**
 * Obtient le code d'un objet avec _id (ancien système)
 * @param {Object} item - L'objet avec _id
 * @returns {string} Code à 4 chiffres
 */
export const getCode = (item) => {
  if (!item) {
    return '----';
  }

  const objectId = item._id || item.id;
  return generateCode(objectId);
};

/**
 * Formate le code avec un préfixe
 * @param {string} code - Le code à 4 chiffres
 * @param {string} prefix - Le préfixe (PRD, VOY, CMD, LIV, CHF, CAM, STK)
 * @returns {string} Code formaté (ex: "PRD-6881")
 */
export const formatCode = (code, prefix = 'PRD') => {
  if (!code || code === '----') {
    return `${prefix}-????`;
  }
  
  const paddedCode = code.padStart(4, '0');
  return `${prefix}-${paddedCode}`;
};

/**
 * Obtient le code formaté d'un objet (ancien système)
 * @param {Object} item - L'objet avec _id
 * @param {string} prefix - Le préfixe
 * @returns {string} Code formaté
 */
export const getFormattedCode = (item, prefix = 'PRD') => {
  const code = getCode(item);
  return formatCode(code, prefix);
};

/**
 * Obtient le numéro séquentiel d'un objet (nouveau système)
 * Gère automatiquement les nombres au-delà de 9999
 * @param {Object} item - L'objet avec numero_xxx
 * @param {string} numeroField - Le nom du champ (ex: 'numero_produit')
 * @returns {string} Numéro formaté ou null
 */
export const getSequentialNumber = (item, numeroField) => {
  if (!item || !item[numeroField]) {
    return null;
  }
  
  const numero = item[numeroField];
  const numeroStr = numero.toString();
  
  // Si le numéro a moins de 4 chiffres, ajouter des zéros
  if (numeroStr.length < 4) {
    return numeroStr.padStart(4, '0');
  }
  
  // Sinon, retourner le numéro tel quel (pour les nombres >= 10000)
  return numeroStr;
};

// ============================================
// PRODUIT
// ============================================

export const getProductCode = (produit) => {
  if (!produit) return '----';
  
  // Nouveau système: utiliser numero_produit si disponible
  const seqNum = getSequentialNumber(produit, 'numero_produit');
  if (seqNum) return seqNum;
  
  // Fallback: ancien système
  return getCode(produit);
};

export const generateProductCode = (objectId) => generateCode(objectId);
export const formatProductCode = (code) => formatCode(code, 'PRD');
export const getFormattedProductCode = (produit) => {
  const code = getProductCode(produit);
  return formatCode(code, 'PRD');
};

// ============================================
// VOYAGE
// ============================================

export const getVoyageCode = (voyage) => {
  if (!voyage) return '----';
  
  // Nouveau système: utiliser numero_voyage si disponible
  const seqNum = getSequentialNumber(voyage, 'numero_voyage');
  if (seqNum) return seqNum;
  
  // Fallback: ancien système
  return getCode(voyage);
};

export const generateVoyageCode = (objectId) => generateCode(objectId);
export const formatVoyageCode = (code) => formatCode(code, 'VOY');
export const getFormattedVoyageCode = (voyage) => {
  const code = getVoyageCode(voyage);
  return formatCode(code, 'VOY');
};

// ============================================
// COMMANDE
// ============================================

export const getCommandeCode = (commande) => {
  if (!commande) return '----';
  
  // Nouveau système: utiliser numero_commande si disponible
  const seqNum = getSequentialNumber(commande, 'numero_commande');
  if (seqNum) return seqNum;
  
  // Fallback: ancien système
  return getCode(commande);
};

export const generateCommandeCode = (objectId) => generateCode(objectId);
export const formatCommandeCode = (code) => formatCode(code, 'CMD');
export const getFormattedCommandeCode = (commande) => {
  const code = getCommandeCode(commande);
  return formatCode(code, 'CMD');
};

// ============================================
// LIVRAISON (avec lien vers commande)
// ============================================

export const getLivraisonCode = (livraison) => {
  if (!livraison) return '----';
  
  // Nouveau système: ID lié à la commande (LIV-1234-01 ou LIV-10000-01)
  if (livraison.numero_livraison && livraison.commande) {
    const cmdNum = livraison.commande.numero_commande 
      ? (() => {
          const num = livraison.commande.numero_commande.toString();
          return num.length < 4 ? num.padStart(4, '0') : num;
        })()
      : '????';
    const livNum = (() => {
      const num = livraison.numero_livraison.toString();
      return num.length < 2 ? num.padStart(2, '0') : num;
    })();
    return `${cmdNum}-${livNum}`;
  }
  
  // Fallback: ancien système
  return getCode(livraison);
};

export const generateLivraisonCode = (objectId) => generateCode(objectId);
export const formatLivraisonCode = (code) => {
  // Si le code contient déjà le format lié (1234-01)
  if (code && code.includes('-')) {
    return `LIV-${code}`;
  }
  return formatCode(code, 'LIV');
};

export const getFormattedLivraisonCode = (livraison) => {
  const code = getLivraisonCode(livraison);
  return formatLivraisonCode(code);
};

// ============================================
// VALIDATION
// ============================================

/**
 * Valide un code
 * @param {string} code - Le code à valider
 * @returns {boolean} True si le code est valide
 */
export const isValidCode = (code) => {
  if (!code || typeof code !== 'string') {
    return false;
  }
  
  // Le code doit faire exactement 4 caractères et contenir uniquement des chiffres
  return /^\d{4}$/.test(code);
};

/**
 * Exemples d'utilisation:
 * 
 * // Produit
 * const code = getProductCode(produit);           // "6881"
 * const formatted = getFormattedProductCode(produit); // "PRD-6881"
 * 
 * // Voyage
 * const code = getVoyageCode(voyage);             // "1234"
 * const formatted = getFormattedVoyageCode(voyage);   // "VOY-1234"
 * 
 * // Commande
 * const code = getCommandeCode(commande);         // "5678"
 * const formatted = getFormattedCommandeCode(commande); // "CMD-5678"
 * 
 * // Livraison
 * const code = getLivraisonCode(livraison);       // "9012"
 * const formatted = getFormattedLivraisonCode(livraison); // "LIV-9012"
 */

// ============================================
// CHAUFFEUR
// ============================================

export const getChauffeurCode = (chauffeur) => {
  if (!chauffeur) return '----';
  
  // Nouveau système: utiliser numero_chauffeur si disponible
  const seqNum = getSequentialNumber(chauffeur, 'numero_chauffeur');
  if (seqNum) return seqNum;
  
  // Fallback: ancien système
  return getCode(chauffeur);
};

export const getFormattedChauffeurCode = (chauffeur) => {
  const code = getChauffeurCode(chauffeur);
  return formatCode(code, 'CHF');
};

// ============================================
// CAMION
// ============================================

export const getCamionCode = (camion) => {
  if (!camion) return '----';
  
  // Nouveau système: utiliser numero_camion si disponible
  const seqNum = getSequentialNumber(camion, 'numero_camion');
  if (seqNum) return seqNum;
  
  // Fallback: ancien système
  return getCode(camion);
};

export const getFormattedCamionCode = (camion) => {
  const code = getCamionCode(camion);
  return formatCode(code, 'CAM');
};

// ============================================
// STOCK
// ============================================

export const getStockCode = (stock) => {
  if (!stock) return '----';
  
  // Nouveau système: utiliser numero_stock si disponible
  const seqNum = getSequentialNumber(stock, 'numero_stock');
  if (seqNum) return seqNum;
  
  // Fallback: ancien système
  return getCode(stock);
};

export const getFormattedStockCode = (stock) => {
  const code = getStockCode(stock);
  return formatCode(code, 'STK');
};

/**
 * Extrait le numéro de commande depuis un ID de livraison
 * @param {string} livraisonId - ID formaté de la livraison (ex: "LIV-1234-01")
 * @returns {string|null} Numéro de commande (ex: "CMD-1234") ou null
 */
export const extractCommandeFromLivraison = (livraisonId) => {
  if (!livraisonId) return null;
  
  // Format: LIV-1234-01
  const match = livraisonId.match(/LIV-(\d{4})-\d{2}/);
  if (match) {
    return `CMD-${match[1]}`;
  }
  return null;
};

// ===== RETOURS =====

/**
 * Extrait le code numérique d'un retour
 * @param {Object} retour - Objet retour
 * @returns {string} Code numérique (ex: "1234")
 */
export const getRetourCode = (retour) => {
  if (!retour) return '0000';
  
  // Priorité 1: numero_retour si disponible
  if (retour.numero_retour) {
    return String(retour.numero_retour).padStart(4, '0');
  }
  
  // Priorité 2: id_formate si disponible (extraire le numéro)
  if (retour.id_formate) {
    const match = retour.id_formate.match(/RET-(\d+)/);
    if (match) {
      return String(match[1]).padStart(4, '0');
    }
  }
  
  // Fallback: utiliser l'ID MongoDB
  return getCode(retour);
};

/**
 * Génère un code retour à partir d'un ObjectId
 * @param {string} objectId - ObjectId MongoDB
 * @returns {string} Code numérique (ex: "1234")
 */
export const generateRetourCode = (objectId) => generateCode(objectId);

/**
 * Formate un code retour avec le préfixe RET
 * @param {string} code - Code numérique (ex: "1234")
 * @returns {string} Code formaté (ex: "RET-1234")
 */
export const formatRetourCode = (code) => formatCode(code, 'RET');

/**
 * Obtient le code retour formaté complet
 * @param {Object} retour - Objet retour
 * @returns {string} Code formaté (ex: "RET-1234")
 */
export const getFormattedRetourCode = (retour) => {
  const code = getRetourCode(retour);
  return formatCode(code, 'RET');
};
