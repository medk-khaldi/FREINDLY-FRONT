import React from 'react';
import CodeBadge from './CodeBadge';

/**
 * Badge pour afficher le code produit
 * Wrapper autour de CodeBadge avec type='PRD'
 */
const ProductCodeBadge = ({ produit, size = 'sm', variant = 'default' }) => {
  return <CodeBadge item={produit} type="PRD" size={size} variant={variant} />;
};

export default ProductCodeBadge;
