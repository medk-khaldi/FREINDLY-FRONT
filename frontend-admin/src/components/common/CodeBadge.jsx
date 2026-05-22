import React from 'react';
import { 
  getFormattedProductCode,
  getFormattedCommandeCode,
  getFormattedLivraisonCode,
  getFormattedVoyageCode,
  getFormattedChauffeurCode,
  getFormattedCamionCode,
  getFormattedStockCode,
  getFormattedRetourCode
} from '../../utils/codeUtils';

/**
 * Badge générique pour afficher les codes (Produit, Voyage, Commande, Livraison, etc.)
 * Format: XXX-YYYY avec style moderne
 */
const CodeBadge = ({ item, type = 'PRD', size = 'sm', variant = 'default', code: customCode }) => {
  // Si un code personnalisé est fourni, l'utiliser directement
  if (customCode) {
    const code = customCode;
    const prefix = code.split('-')[0] || 'PRD';
    
    // Couleurs selon le type
    const typeColors = {
      'PRD': 'from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800',
      'VOY': 'from-purple-50 to-violet-50 dark:from-purple-900/20 dark:to-violet-900/20 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800',
      'CMD': 'from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 text-green-700 dark:text-green-300 border-green-200 dark:border-green-800',
      'LIV': 'from-orange-50 to-amber-50 dark:from-orange-900/20 dark:to-amber-900/20 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-800',
      'CHF': 'from-cyan-50 to-sky-50 dark:from-cyan-900/20 dark:to-sky-900/20 text-cyan-700 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800',
      'CAM': 'from-yellow-50 to-amber-50 dark:from-yellow-900/20 dark:to-amber-900/20 text-yellow-700 dark:text-yellow-300 border-yellow-200 dark:border-yellow-800',
      'STK': 'from-pink-50 to-rose-50 dark:from-pink-900/20 dark:to-rose-900/20 text-pink-700 dark:text-pink-300 border-pink-200 dark:border-pink-800',
      'RET': 'from-red-50 to-rose-50 dark:from-red-900/20 dark:to-rose-900/20 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800'
    };

    // Styles selon la taille
    const sizeClasses = {
      xs: 'text-xs px-2 py-0.5',
      sm: 'text-xs px-2.5 py-1',
      md: 'text-sm px-3 py-1.5',
      lg: 'text-base px-4 py-2'
    };

    // Styles selon la variante (override les couleurs de type)
    const variantClasses = {
      default: null,
      primary: 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white border-blue-600',
      secondary: 'bg-gradient-to-r from-gray-100 to-gray-200 dark:from-slate-700 dark:to-slate-800 text-gray-700 dark:text-slate-300 border-gray-300 dark:border-slate-600',
      success: 'bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 text-green-700 dark:text-green-300 border-green-200 dark:border-green-800',
      warning: 'bg-gradient-to-r from-orange-50 to-amber-50 dark:from-orange-900/20 dark:to-amber-900/20 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-800',
      danger: 'bg-gradient-to-r from-red-50 to-rose-50 dark:from-red-900/20 dark:to-rose-900/20 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800'
    };

    const colorClass = variant === 'default' 
      ? `bg-gradient-to-r ${typeColors[prefix] || typeColors['PRD']}`
      : variantClasses[variant];

    const typeLabels = {
      'PRD': 'Code Produit',
      'VOY': 'Code Voyage',
      'CMD': 'Code Commande',
      'LIV': 'Code Livraison',
      'CHF': 'Code Chauffeur',
      'CAM': 'Code Camion',
      'STK': 'Code Stock',
      'RET': 'Code Retour'
    };

    return (
      <span 
        className={`
          inline-flex items-center gap-1.5 
          font-mono font-semibold 
          rounded-md 
          border
          transition-all duration-200
          ${sizeClasses[size]} 
          ${colorClass}
        `}
        title={`${typeLabels[prefix]}: ${code}`}
      >
        <svg 
          className="w-3 h-3" 
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
        >
          <path 
            strokeLinecap="round" 
            strokeLinejoin="round" 
            strokeWidth={2} 
            d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14" 
          />
        </svg>
        {code}
      </span>
    );
  }

  // Déterminer le préfixe et la fonction selon le type
  const typeConfig = {
    'PRD': { prefix: 'PRD', fn: getFormattedProductCode },
    'VOY': { prefix: 'VOY', fn: getFormattedVoyageCode },
    'CMD': { prefix: 'CMD', fn: getFormattedCommandeCode },
    'LIV': { prefix: 'LIV', fn: getFormattedLivraisonCode },
    'CHF': { prefix: 'CHF', fn: getFormattedChauffeurCode },
    'CAM': { prefix: 'CAM', fn: getFormattedCamionCode },
    'STK': { prefix: 'STK', fn: getFormattedStockCode },
    'RET': { prefix: 'RET', fn: getFormattedRetourCode },
    'product': { prefix: 'PRD', fn: getFormattedProductCode },
    'voyage': { prefix: 'VOY', fn: getFormattedVoyageCode },
    'commande': { prefix: 'CMD', fn: getFormattedCommandeCode },
    'livraison': { prefix: 'LIV', fn: getFormattedLivraisonCode },
    'chauffeur': { prefix: 'CHF', fn: getFormattedChauffeurCode },
    'camion': { prefix: 'CAM', fn: getFormattedCamionCode },
    'stock': { prefix: 'STK', fn: getFormattedStockCode },
    'retour': { prefix: 'RET', fn: getFormattedRetourCode }
  };

  const config = typeConfig[type] || typeConfig['PRD'];
  const code = config.fn(item);
  const prefix = config.prefix;

  // Couleurs selon le type
  const typeColors = {
    'PRD': 'from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800',
    'VOY': 'from-purple-50 to-violet-50 dark:from-purple-900/20 dark:to-violet-900/20 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800',
    'CMD': 'from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 text-green-700 dark:text-green-300 border-green-200 dark:border-green-800',
    'LIV': 'from-orange-50 to-amber-50 dark:from-orange-900/20 dark:to-amber-900/20 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-800',
    'CHF': 'from-cyan-50 to-sky-50 dark:from-cyan-900/20 dark:to-sky-900/20 text-cyan-700 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800',
    'CAM': 'from-yellow-50 to-amber-50 dark:from-yellow-900/20 dark:to-amber-900/20 text-yellow-700 dark:text-yellow-300 border-yellow-200 dark:border-yellow-800',
    'STK': 'from-pink-50 to-rose-50 dark:from-pink-900/20 dark:to-rose-900/20 text-pink-700 dark:text-pink-300 border-pink-200 dark:border-pink-800',
    'RET': 'from-red-50 to-rose-50 dark:from-red-900/20 dark:to-rose-900/20 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800'
  };

  // Styles selon la taille
  const sizeClasses = {
    xs: 'text-xs px-2 py-0.5',
    sm: 'text-xs px-2.5 py-1',
    md: 'text-sm px-3 py-1.5',
    lg: 'text-base px-4 py-2'
  };

  // Styles selon la variante (override les couleurs de type)
  const variantClasses = {
    default: null, // Utilise les couleurs du type
    primary: 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white border-blue-600',
    secondary: 'bg-gradient-to-r from-gray-100 to-gray-200 dark:from-slate-700 dark:to-slate-800 text-gray-700 dark:text-slate-300 border-gray-300 dark:border-slate-600',
    success: 'bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 text-green-700 dark:text-green-300 border-green-200 dark:border-green-800',
    warning: 'bg-gradient-to-r from-orange-50 to-amber-50 dark:from-orange-900/20 dark:to-amber-900/20 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-800',
    danger: 'bg-gradient-to-r from-red-50 to-rose-50 dark:from-red-900/20 dark:to-rose-900/20 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800'
  };

  // Déterminer les classes de couleur
  const colorClass = variant === 'default' 
    ? `bg-gradient-to-r ${typeColors[prefix] || typeColors['PRD']}`
    : variantClasses[variant];

  // Labels pour le tooltip
  const typeLabels = {
    'PRD': 'Code Produit',
    'VOY': 'Code Voyage',
    'CMD': 'Code Commande',
    'LIV': 'Code Livraison',
    'CHF': 'Code Chauffeur',
    'CAM': 'Code Camion',
    'STK': 'Code Stock',
    'RET': 'Code Retour'
  };

  return (
    <span 
      className={`
        inline-flex items-center gap-1.5 
        font-mono font-semibold 
        rounded-md 
        border
        transition-all duration-200
        ${sizeClasses[size]} 
        ${colorClass}
      `}
      title={`${typeLabels[prefix]}: ${code}`}
    >
      <svg 
        className="w-3 h-3" 
        fill="none" 
        stroke="currentColor" 
        viewBox="0 0 24 24"
      >
        <path 
          strokeLinecap="round" 
          strokeLinejoin="round" 
          strokeWidth={2} 
          d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14" 
        />
      </svg>
      {code}
    </span>
  );
};

export default CodeBadge;
