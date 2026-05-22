import React, { useState, useEffect } from 'react';
import Modal from './Modal';
import { useCart } from '../contexts/CartContext';
import { getAllProducts } from '../services/productService';
import ProductCard from './ProductCard';
import { Link } from 'react-router-dom';
import { getImageUrl } from '../utils/imageUtils';

const StockSuggestionModal = () => {
  const { stockError, setStockError, setIsCartOpen } = useCart();
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (stockError && stockError.product) {
      const fetchSuggestions = async () => {
        setLoading(true);
        try {
          const allProds = await getAllProducts();
          const related = allProds
            .filter(p => 
              p._id !== stockError.product._id && 
              p.categorie?._id === stockError.product.categorie?._id &&
              p.stockDisponible > 0
            )
            .slice(0, 3);
          setSuggestions(related);
        } catch (err) {
          console.error("Erreur suggestions stock:", err);
        } finally {
          setLoading(false);
        }
      };
      fetchSuggestions();
    }
  }, [stockError]);

  if (!stockError) return null;

  const { product, available, requested, type } = stockError;

  const getTitle = () => {
    switch (type) {
      case 'OUT_OF_STOCK': return "Oups ! Produit épuisé";
      case 'FORMAT_LIMIT': return "Format non disponible";
      case 'ADJUSTED': 
      case 'ADJUSTED_CART': return "Stock limité atteint";
      default: return "Info Stock";
    }
  };

  const getMessage = () => {
    switch (type) {
      case 'OUT_OF_STOCK': 
        return `Désolé, le produit "${product.nom}" n'est plus disponible pour le moment.`;
      case 'FORMAT_LIMIT':
        return `Le stock restant pour "${product.nom}" ne permet pas d'ajouter ce format spécifique (lot).`;
      case 'ADJUSTED':
        return `Nous avons ajouté le maximum de stock disponible pour "${product.nom}" à votre panier.`;
      case 'ADJUSTED_CART':
        return `La quantité de "${product.nom}" dans votre panier a été ajustée au maximum de stock disponible actuellement.`;
      default:
        return "";
    }
  };

  return (
    <Modal
      isOpen={!!stockError}
      onClose={() => setStockError(null)}
      title={getTitle()}
      size="md"
    >
      <div className="space-y-6">
        <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 flex gap-4">
          <div className="text-2xl">⚠️</div>
          <div>
            <p className="text-sm font-bold text-amber-900 leading-tight mb-1">
              {getMessage()}
            </p>
            <p className="text-xs text-amber-700">
              {type === 'OUT_OF_STOCK' ? "Découvrez nos alternatives ci-dessous." : "Votre commande a été mise à jour selon la disponibilité réelle du produit."}
            </p>
          </div>
        </div>

        {suggestions.length > 0 && (
          <div>
            <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2">
              <span className="w-8 h-[1px] bg-gray-200"></span>
              Suggestions pour vous
            </h4>
            <div className="grid grid-cols-1 gap-4">
              {suggestions.map(p => (
                <Link 
                  key={p._id} 
                  to={`/product/${p._id}`} 
                  onClick={() => setStockError(null)}
                  className="flex items-center gap-4 p-3 bg-gray-50 rounded-2xl hover:bg-blue-50 transition-all group border border-transparent hover:border-blue-100"
                >
                  <div className="w-16 h-16 bg-white rounded-xl border border-gray-100 p-1 flex-shrink-0">
                    <img 
                      src={getImageUrl(p.image)} 
                      alt={p.nom} 
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h5 className="text-sm font-black text-gray-800 truncate group-hover:text-blue-600 transition-colors">{p.nom}</h5>
                    <p className="text-[10px] text-gray-400 font-bold uppercase">{p.categorie?.nom}</p>
                    <p className="text-xs font-black text-blue-600 mt-1">{parseFloat(p.prix_reference || p.prix).toFixed(3).replace('.', ',')} DT</p>
                  </div>
                  <div className="text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-gray-100">
          <button 
            onClick={() => setStockError(null)}
            className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-xl font-black text-xs uppercase tracking-wider hover:bg-gray-200 transition-all"
          >
            Continuer mes achats
          </button>
          <button 
            onClick={() => {
              setStockError(null);
              setIsCartOpen(true);
            }}
            className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-black text-xs uppercase tracking-wider shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all"
          >
            Voir mon panier
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default StockSuggestionModal;
