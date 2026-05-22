import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { getImageUrl } from '../utils/imageUtils';
import favorisService from '../services/favorisService';
import StarRating from './StarRating';
import { useToast } from '../contexts/ToastContext';

const ProductCard = ({ product, onToggleFavori }) => {
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { user: client, toggleFavori: syncFavoriLocal } = useAuth();
  const { toast } = useToast();
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectedLot, setSelectedLot] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [isFavoriLoading, setIsFavoriLoading] = useState(false);
  
  // Cap quantity when lot changes or based on purchaseLimit
  React.useEffect(() => {
    const stockMax = product.stockDisponible || 0;
    const purchaseMax = product.purchaseLimit !== undefined ? product.purchaseLimit : stockMax;
    const effectiveMax = Math.min(stockMax, purchaseMax);
    
    const max = selectedLot ? Math.floor(effectiveMax / selectedLot.quantite_unitaire) : effectiveMax;
    if (quantity > max) {
      setQuantity(Math.max(1, max));
    }
  }, [selectedLot, product.stockDisponible, product.purchaseLimit]); // eslint-disable-line react-hooks/exhaustive-deps
  
  const imageUrl = getImageUrl(product.image);

  const isFavori = client?.favoris?.some(f => {
    const fId = (typeof f === 'object' ? (f._id || f.id) : f)?.toString();
    const pId = (product._id || product.id)?.toString();
    return fId === pId && pId !== undefined;
  });

  const handleToggleFavori = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!client) {
      toast.warning("Veuillez vous connecter pour ajouter des favoris");
      return;
    }
    
    setIsFavoriLoading(true);
    const productId = product._id || product.id;
    try {
      const response = await favorisService.toggleFavori(productId);
      syncFavoriLocal(productId, response.favoris);
      if (onToggleFavori) onToggleFavori(productId, !isFavori);
    } catch (error) {
      console.error("Erreur lors du toggle favori:", error);
      if (error.response?.status === 404) {
        toast.error("Session expirée. Veuillez vous reconnecter.");
      } else if (error.response?.status === 401) {
        toast.error("Veuillez vous connecter pour ajouter des favoris.");
      } else {
        toast.error("Erreur lors de la mise à jour des favoris.");
      }
    } finally {
      setIsFavoriLoading(false);
    }
  };

  const formatPrice = (price) => {
    return parseFloat(price).toFixed(3).replace('.', ',');
  };

  const brandName = product.marque?.nom || product.brand || '';
  const hasLots = product.lots && product.lots.length > 0;
  const isOutOfStock = product.stockDisponible === 0;

  const handleAddToCartClick = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (isOutOfStock) return;
    if (!isSelecting) {
      setIsSelecting(true);
    } else {
      addToCart(product, selectedLot, quantity);
      setIsSelecting(false);
      setQuantity(1);
      setSelectedLot(null);
    }
  };

  const handleCardClick = () => {
    navigate(`/product/${product._id}`);
  };

  const promo = product.promotionActive;
  const hasActivePromo = promo && promo.actif && new Date(promo.dateDebut) <= new Date() && new Date(promo.dateFin) >= new Date();
  
  const getDiscountedPrice = () => {
    const basePrice = product.prix_reference || product.prix || 0;
    if (!hasActivePromo || promo.type !== 'PRIX') return basePrice;
    
    if (promo.isPercentage) {
      return basePrice * (1 - promo.reductionValeur / 100);
    } else {
      return Math.max(0, basePrice - promo.reductionValeur);
    }
  };

  const discountedPrice = getDiscountedPrice();
  const basePrice = product.prix_reference || product.prix || 0;

  return (
    <div 
      onClick={handleCardClick}
      className="bg-white rounded-2xl md:rounded-3xl shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100 group overflow-hidden flex flex-col h-full relative cursor-pointer"
    >
      {/* Heart Icon for Favorites - OUTSIDE overflow-hidden for proper touch target */}
      <button
        onClick={handleToggleFavori}
        disabled={isFavoriLoading}
        className={`absolute top-2 right-2 md:top-3 md:right-3 z-30 w-10 h-10 md:w-11 md:h-11 flex items-center justify-center rounded-full shadow-md transition-all duration-300 ${
          isFavori 
            ? 'bg-blue-600 text-white scale-110' 
            : 'bg-white/90 text-gray-400 hover:text-blue-600 hover:scale-110'
        } ${isFavoriLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
        title={isFavori ? "Retirer des favoris" : "Ajouter aux favoris"}
      >
        <svg 
          xmlns="http://www.w3.org/2000/svg" 
          viewBox="0 0 24 24" 
          fill={isFavori ? "currentColor" : "none"} 
          stroke="currentColor" 
          className="w-5 h-5"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
        </svg>
      </button>

      {/* Product Image */}
      <div className="relative aspect-square overflow-hidden bg-white p-5 md:p-6">
        {hasActivePromo && (
          <div className="absolute top-3 left-3 z-10 flex flex-col gap-1">
            {promo.type === 'PRIX' ? (
              <div className="bg-rose-600 text-white text-[10px] font-black px-2.5 py-1 rounded-lg shadow-lg uppercase tracking-wider animate-pulse">
                -{promo.reductionValeur}{promo.isPercentage ? '%' : ' DT'}
              </div>
            ) : (
              <div className="bg-blue-600 text-white text-[10px] font-black px-2.5 py-1 rounded-lg shadow-lg uppercase tracking-wider">
                {promo.actionQuantite === 'GRATUIT' ? 'Offre Spéciale' : 'Pack Éco'}
              </div>
            )}
          </div>
        )}

        <div className="block w-full h-full">
          <img 
            src={imageUrl || 'https://via.placeholder.com/300'} 
            alt={product.nom}
            className="w-full h-full object-contain group-hover:scale-110 transition-transform duration-500"
          />
        </div>
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors duration-300 pointer-events-none z-10"></div>
      </div>

      {/* Product Info */}
      <div className="p-3 md:p-4 flex flex-col flex-1 relative">
        
        {/* Lot Selection MODAL (Fixed Centered) */}
        {isSelecting && (
          <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4">
            {/* Backdrop */}
            <div 
              className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300"
              onClick={(e) => {
                e.stopPropagation();
                setIsSelecting(false);
              }}
            ></div>
            
            {/* Modal Content */}
            <div className="relative bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col">
              {/* Header */}
              <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                <h3 className="text-lg font-black text-gray-900 uppercase tracking-tight">Ajouter au panier</h3>
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsSelecting(false);
                  }}
                  className="w-8 h-8 flex items-center justify-center rounded-full bg-white shadow-sm border border-gray-100 text-gray-400 hover:text-gray-900 transition-colors"
                >×</button>
              </div>

              <div className="p-6 flex gap-6" onClick={(e) => e.stopPropagation()}>
                {/* Product Preview in Modal */}
                <div className="w-1/3 aspect-square bg-gray-50 rounded-2xl p-2 border border-gray-100 flex items-center justify-center overflow-hidden">
                  <img src={imageUrl} alt={product.nom} className="max-w-full max-h-full object-contain" />
                </div>
                
                <div className="flex-1 flex flex-col justify-center">
                  <span className="text-[10px] font-black text-rose-500 uppercase tracking-widest mb-1">{brandName}</span>
                  <h4 className="text-base font-black text-gray-900 leading-tight mb-2">{product.nom}</h4>
                  <div className="flex flex-col">
                    {hasActivePromo && promo.type === 'PRIX' && (
                      <span className="text-[10px] font-bold text-gray-400 line-through">{formatPrice(basePrice)} DT</span>
                    )}
                    <div className="flex items-baseline gap-1">
                      <span className="text-xl font-black text-blue-900">{formatPrice(discountedPrice)}</span>
                      <span className="text-[10px] font-black text-blue-900 uppercase">dt</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-6 pb-6 space-y-4" onClick={(e) => e.stopPropagation()}>
                {hasActivePromo && (
                  <div className={`p-4 rounded-2xl border ${promo.type === 'PRIX' ? 'bg-rose-50 border-rose-100' : 'bg-blue-50 border-blue-100'}`}>
                    <p className={`text-xs font-black ${promo.type === 'PRIX' ? 'text-rose-800' : 'text-blue-800'} flex items-center gap-2 mb-1`}>
                      <span className={`w-2 h-2 ${promo.type === 'PRIX' ? 'bg-rose-600' : 'bg-blue-600'} rounded-full animate-ping`}></span>
                      {promo.type === 'QUANTITE' ? (
                        <>OFFRE : {promo.actionQuantite === 'GRATUIT' 
                          ? `${promo.quantiteMin} achetés = ${promo.quantiteGratuite} GRATUIT` 
                          : `Dès ${promo.quantiteMin} produits → -${promo.reductionLotValeur}% sur le lot`}</>
                      ) : (
                        <>PROMO : -{promo.reductionValeur}{promo.isPercentage ? '%' : ' DT'}</>
                      )}
                    </p>
                    <p className="text-[12px] font-black text-rose-600 uppercase tracking-widest ml-4">
                      Valable jusqu'au {new Date(promo.dateFin).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                )}

                {hasLots && (
                  <div>
                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Choisir le format</label>
                    <div className="grid grid-cols-1 gap-2 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                      <button 
                        onClick={() => setSelectedLot(null)}
                        className={`w-full text-left px-4 py-3 rounded-2xl border-2 text-sm font-black transition-all flex justify-between items-center ${!selectedLot ? 'border-blue-600 bg-blue-50 text-blue-700 shadow-sm' : 'border-gray-100 bg-white text-gray-500 hover:border-gray-200'}`}
                      >
                        <div className="flex flex-col">
                          <span>Unité</span>
                          <span className="text-[11px] font-black text-gray-500 mt-0.5">Vente à la pièce</span>
                        </div>
                        {!selectedLot && <span className="text-blue-600">✓</span>}
                      </button>
                      {product.lots && product.lots.map(lot => (
                        <button 
                          key={lot._id}
                          onClick={() => setSelectedLot(lot)}
                          className={`w-full text-left px-4 py-3 rounded-2xl border-2 text-sm font-black transition-all flex justify-between items-center ${selectedLot?._id === lot._id ? 'border-blue-600 bg-blue-50 text-blue-700 shadow-sm' : 'border-gray-100 bg-white text-gray-500 hover:border-gray-200'}`}
                        >
                          <div className="flex flex-col">
                            <span>{lot.nom}</span>
                            <span className="text-[11px] font-black text-gray-500 mt-0.5">Contient {lot.quantite_unitaire} unités</span>
                          </div>
                          {selectedLot?._id === lot._id && <span className="text-blue-600">✓</span>}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-4 border-t border-gray-100">
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Quantité</label>
                  
                  {/* Quick Select Chips */}
                  <div className="flex flex-wrap gap-2 mb-4">
                    {[1, 2, 5, 10, 20, 50].map(val => (
                      <button
                        key={val}
                        onClick={() => setQuantity(val)}
                        className={`px-4 py-2 rounded-xl text-xs font-black transition-all border-2 ${quantity === val ? 'border-blue-600 bg-blue-600 text-white shadow-md' : 'border-gray-100 bg-gray-50 text-gray-600 hover:border-gray-200'}`}
                      >
                        {val}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center justify-between gap-6">
                    <div className="flex items-center border-2 border-gray-300 rounded-2xl overflow-hidden bg-white shadow-sm flex-1 max-w-[120px] focus-within:border-blue-500 transition-colors h-12">
                      <input 
                        type="number" 
                        min="1"
                        max={(() => {
                          const stockMax = product.stockDisponible || 0;
                          const purchaseMax = product.purchaseLimit !== undefined ? product.purchaseLimit : stockMax;
                          const effectiveMax = Math.min(stockMax, purchaseMax);
                          return selectedLot ? Math.floor(effectiveMax / selectedLot.quantite_unitaire) : effectiveMax;
                        })()}
                        value={quantity === 0 ? '' : quantity}
                        onChange={(e) => {
                          const val = e.target.value === '' ? 0 : parseInt(e.target.value) || 1;
                          const stockMax = product.stockDisponible || 0;
                          const purchaseMax = product.purchaseLimit !== undefined ? product.purchaseLimit : stockMax;
                          const effectiveMax = Math.min(stockMax, purchaseMax);
                          const max = selectedLot ? Math.floor(effectiveMax / selectedLot.quantite_unitaire) : effectiveMax;
                          setQuantity(Math.max(0, Math.min(val, max)));
                        }}
                        onFocus={() => setQuantity(0)}
                        onBlur={() => { if (quantity === 0) setQuantity(1); }}
                        className="w-full text-center text-base font-black border-none focus:ring-0 focus:outline-none bg-transparent text-gray-900"
                        placeholder="Qté"
                      />
                    </div>
                    
                    <button 
                      onClick={handleAddToCartClick}
                      className="flex-1 py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-sm uppercase tracking-wider shadow-lg shadow-blue-100 transition-all active:scale-95 flex items-center justify-center gap-2"
                    >
                      <span>Confirmer</span>
                      <span className="bg-white/20 px-2 py-0.5 rounded-lg text-[10px]">{quantity}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Brand Name */}
        {brandName && (
          <div className="mb-0.5">
            <span className="text-[10px] font-black text-rose-500 uppercase tracking-widest">
              {brandName}
            </span>
          </div>
        )}
        
        <div className="block">
          <h4 className="text-[11px] md:text-[15px] font-extrabold text-gray-900 leading-tight mb-1.5 line-clamp-2 group-hover:text-blue-600 transition-colors">
            {product.nom}
          </h4>
        </div>

        {product.nombreAvis > 0 && (
          <div className="mb-2">
            <StarRating rating={product.moyenneNote} size="sm" count={product.nombreAvis} />
          </div>
        )}
        
        <p className="text-[10px] md:text-[11px] text-gray-400 mb-3 font-medium italic">
          {product.format?.nom || 'Format standard'}
        </p>

        <div className="mt-auto">
          {hasActivePromo && (
            <div className="mb-2.5 flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                {promo.type === 'QUANTITE' ? (
                  <span className="text-[10px] font-black text-blue-600 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-100 shadow-sm">
                    {promo.actionQuantite === 'GRATUIT' ? `🎁 ${promo.quantiteMin}+${promo.quantiteGratuite} Offerts` : `📦 Lot -${promo.reductionLotValeur}%`}
                  </span>
                ) : (
                  <span className="text-[10px] font-black text-rose-600 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-100 shadow-sm">
                    🔥 Offre Prix
                  </span>
                )}
                
                <div className="flex items-center gap-1.5 text-slate-600 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-100">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-3 h-3">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span className="text-[10px] md:text-[11px] font-black uppercase tracking-widest text-slate-500">
                    Exp: {new Date(promo.dateFin).toLocaleDateString('fr-FR')}
                  </span>
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between mb-3">
            <div className="flex flex-col">
              {hasActivePromo && promo.type === 'PRIX' && (
                <span className="text-[11px] font-bold text-gray-400 line-through leading-none mb-1">
                  {formatPrice(basePrice)} DT
                </span>
              )}
              <div className="flex items-baseline gap-0.5 md:gap-1">
                <span className={`text-base md:text-2xl font-black ${hasActivePromo && promo.type === 'PRIX' ? 'text-rose-600' : 'text-blue-900'}`}>
                  {formatPrice(discountedPrice)}
                </span>
                <span className={`text-[8px] md:text-xs font-black ${hasActivePromo && promo.type === 'PRIX' ? 'text-rose-600' : 'text-blue-900'}`}>DT</span>
              </div>
              

            </div>
            {/* Low stock warning */}
            {!isOutOfStock && product.stockDisponible > 0 && product.stockDisponible <= 5 && (
              <span className="text-[10px] font-black text-orange-500 uppercase tracking-tight">
                Plus que {product.stockDisponible} !
              </span>
            )}
            
            {/* Purchase Limit Badge */}
            {!isOutOfStock && product.purchaseLimit !== undefined && product.purchaseLimit < product.stockDisponible && (
              <span className="text-[10px] font-black text-rose-500 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-100 uppercase tracking-tight shadow-sm" title="Limite fixée par l'administration">
                Limite: {product.purchaseLimit} u
              </span>
            )}
          </div>

          {isOutOfStock ? (
            <div className="flex flex-col gap-1.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-red-700 rounded-lg w-fit shadow-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
                <span className="text-[10px] font-black text-white uppercase tracking-wider">Hors Stock</span>
              </div>
              <button 
                disabled
                className="w-full py-2.5 px-4 bg-gray-100 text-gray-400 rounded-xl font-black text-xs cursor-not-allowed uppercase"
              >
                Indisponible
              </button>
            </div>
          ) : (
            <button 
              className="w-full py-2 md:py-2.5 px-2 md:px-4 bg-blue-50 hover:bg-blue-600 text-blue-600 hover:text-white rounded-xl font-black text-xs md:text-sm transition-all duration-300 flex justify-center items-center gap-1 md:gap-2 active:scale-[0.98] shadow-sm truncate"
              onClick={handleAddToCartClick}
            >
              {isSelecting ? 'Confirmer' : 'Ajouter au panier'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductCard;


