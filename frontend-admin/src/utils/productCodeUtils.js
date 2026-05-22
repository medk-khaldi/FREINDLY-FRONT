/**
 * Utilitaires pour les codes produits
 * Wrapper autour de codeUtils.js pour compatibilité
 */

import {
  getProductCode as getProductCodeFromUtils,
  getFormattedProductCode as getFormattedProductCodeFromUtils,
  generateProductCode as generateProductCodeFromUtils,
  formatProductCode as formatProductCodeFromUtils,
  isValidCode
} from './codeUtils';

// Export des fonctions spécifiques aux produits
export const generateProductCode = generateProductCodeFromUtils;
export const getProductCode = getProductCodeFromUtils;
export const formatProductCode = formatProductCodeFromUtils;
export const getFormattedProductCode = getFormattedProductCodeFromUtils;
export const isValidProductCode = (code) => isValidCode(code);

