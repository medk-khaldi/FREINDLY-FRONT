/**
 * Formate une date au format complet français (date + heure)
 * @param {string|Date} date - La date à formater
 * @returns {string} Date formatée (ex: "06/03/2026 à 14:30:45")
 */
export const formatDateTimeComplete = (date) => {
  if (!date) return 'N/A';
  
  const dateObj = new Date(date);
  
  // Vérifier si la date est valide
  if (isNaN(dateObj.getTime())) return 'N/A';
  
  const dateStr = dateObj.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
  
  const timeStr = dateObj.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
  
  return `${dateStr} à ${timeStr}`;
};

/**
 * Formate une date au format court français (date seulement)
 * @param {string|Date} date - La date à formater
 * @returns {string} Date formatée (ex: "06/03/2026")
 */
export const formatDateOnly = (date) => {
  if (!date) return 'N/A';
  
  const dateObj = new Date(date);
  
  // Vérifier si la date est valide
  if (isNaN(dateObj.getTime())) return 'N/A';
  
  return dateObj.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
};
