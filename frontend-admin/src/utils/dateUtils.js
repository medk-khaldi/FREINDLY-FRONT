/**
 * Utilitaires pour la gestion des dates
 * Évite les problèmes de fuseau horaire lors du parsing des dates
 */

/**
 * Parse une date de manière sécurisée en évitant les problèmes de fuseau horaire
 * @param {string|Date} dateValue - La date à parser
 * @returns {Date|null} - L'objet Date ou null si invalide
 */
export const parseDate = (dateValue) => {
  if (!dateValue) return null;
  
  // Si c'est déjà un objet Date valide
  if (dateValue instanceof Date && !isNaN(dateValue.getTime())) {
    return dateValue;
  }
  
  // Parser la date
  const date = new Date(dateValue);
  
  // Vérifier si la date est valide
  if (isNaN(date.getTime())) {
    return null;
  }
  
  return date;
};

/**
 * Formate une date au format français (JJ/MM/AAAA)
 * @param {string|Date} dateValue - La date à formater
 * @returns {string} - La date formatée ou 'N/A'
 */
export const formatDate = (dateValue) => {
  const date = parseDate(dateValue);
  if (!date) return 'N/A';
  
  return date.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
};

/**
 * Formate une date avec l'heure au format français
 * @param {string|Date} dateValue - La date à formater
 * @returns {string} - La date et heure formatées ou 'N/A'
 */
export const formatDateTime = (dateValue) => {
  const date = parseDate(dateValue);
  if (!date) return 'N/A';
  
  const dateStr = date.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
  
  const timeStr = date.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit'
  });
  
  return `${dateStr} à ${timeStr}`;
};

/**
 * Formate une date avec l'heure complète (avec secondes)
 * @param {string|Date} dateValue - La date à formater
 * @returns {string} - La date et heure formatées ou 'N/A'
 */
export const formatDateTimeComplete = (dateValue) => {
  const date = parseDate(dateValue);
  if (!date) return 'N/A';
  
  const dateStr = date.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
  
  const timeStr = date.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
  
  return `${dateStr} à ${timeStr}`;
};

/**
 * Formate une date au format long (ex: 15 mars 2024)
 * @param {string|Date} dateValue - La date à formater
 * @returns {string} - La date formatée ou 'N/A'
 */
export const formatDateLong = (dateValue) => {
  const date = parseDate(dateValue);
  if (!date) return 'N/A';
  
  return date.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });
};

/**
 * Retourne un objet avec la date et l'heure séparées
 * @param {string|Date} dateValue - La date à formater
 * @returns {{date: string, time: string}} - Objet avec date et heure ou {date: 'N/A', time: 'N/A'}
 */
export const formatDateTimeSplit = (dateValue) => {
  const date = parseDate(dateValue);
  if (!date) return { date: 'N/A', time: 'N/A' };
  
  return {
    date: date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    }),
    time: date.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit'
    })
  };
};

/**
 * Vérifie si une date est valide
 * @param {string|Date} dateValue - La date à vérifier
 * @returns {boolean} - true si la date est valide
 */
export const isValidDate = (dateValue) => {
  return parseDate(dateValue) !== null;
};
