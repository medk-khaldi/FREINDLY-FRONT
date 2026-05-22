import React, { useState, useEffect } from 'react';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { Link } from 'react-router-dom';
import { getImageUrl } from '../utils/imageUtils';
import configService from '../services/configService';
import codePromoService from '../services/codePromoService';
import { useToast } from '../contexts/ToastContext';

const CartDrawer = () => {
  const { 
    cartItems, isCartOpen, setIsCartOpen, removeFromCart, updateQuantity, 
    clearCart, cartTotal, cartCount, cartSavings,
    appliedPromo, setAppliedPromo, promoDiscount, finalTotal, clearPromo,
    cartLoading, minOrderAmount, isBelowMinimum, remainingAmount,
    deliveryFee, freeShippingThreshold, remainingForFreeShipping, calculateItemTotal
  } = useCart();
  const { user: client } = useAuth();
  const { toast } = useToast();
  
  // Promo Code Local State
  const [promoInput, setPromoInput] = useState('');
  const [promoLoading, setPromoLoading] = useState(false);
  const [promoError, setPromoError] = useState('');

  const handleApplyPromo = async () => {
    if (!promoInput.trim()) return;
    setPromoLoading(true);
    setPromoError('');
    try {
      const res = await codePromoService.validate(promoInput, cartTotal);
      setAppliedPromo(res);
      setPromoInput('');
      toast.success("Code promo appliqué !");
    } catch (err) {
      setPromoError(err);
      toast.error(err);
    } finally {
      setPromoLoading(false);
    }
  };

  const handleRemovePromo = () => {
    clearPromo();
    setPromoError('');
    toast.info("Code promo retiré");
  };


  // Only block if config is loaded AND cart is below minimum
  const progressPercent = minOrderAmount > 0 ? Math.min(100, (finalTotal / minOrderAmount) * 100) : 100;

  // Helper to calculate discounted total for an item (copy logic from CartContext for UI consistency)
  const calculateItemPrice = (item) => {
    let basePrice = item.prix_reference || item.prix || 0;
    if (item.selectedLot && item.selectedLot.quantite_unitaire) {
      basePrice *= item.selectedLot.quantite_unitaire;
    }
    const promo = item.promotionActive;
    
    if (!promo || !promo.actif) return basePrice;
    
    const now = new Date();
    if (new Date(promo.dateDebut) > now || new Date(promo.dateFin) < now) return basePrice;

    if (promo.type === 'PRIX') {
      return promo.isPercentage 
        ? basePrice * (1 - promo.reductionValeur / 100)
        : Math.max(0, basePrice - promo.reductionValeur);
    }
    
    // For quantity promos, the unit price shown is usually the base one, 
    // unless we want to show effective price. Let's keep it simple.
    return basePrice;
  };

  const formatPrice = (price) => {
    return parseFloat(price).toFixed(3).replace('.', ',');
  };

  // Group items by category
  const groupedItems = cartItems.reduce((acc, item) => {
    const catName = item.categorie?.nom || 'Autre';
    if (!acc[catName]) acc[catName] = [];
    acc[catName].push(item);
    return acc;
  }, {});

  // Prevent scroll bleed
  React.useEffect(() => {
    if (isCartOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isCartOpen]);

  if (!isCartOpen) return null;

  return (
    <div className="fixed inset-0 z-[4000] overflow-hidden">
      {/* Overlay */}
      <div 
        className="absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
        onClick={() => setIsCartOpen(false)}
      ></div>

      {/* Drawer */}
      <div className="absolute inset-y-0 right-0 w-full sm:max-w-md flex">
        <div className="w-full bg-white shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
          
          {/* Header */}
          <div className="px-5 sm:px-6 py-5 sm:py-6 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h2 className="text-xl sm:text-2xl font-black text-blue-900">Mon Panier</h2>
              <span className="bg-blue-600 text-white text-[10px] sm:text-xs font-bold px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full">
                {cartCount}
              </span>
            </div>
            <button 
              onClick={() => setIsCartOpen(false)}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            >
              <span className="text-2xl leading-none">×</span>
            </button>
          </div>

          {/* Login Prompt (Only if NOT logged in) */}
          {!client && (
            <div className="px-6 py-5 bg-gray-50 border-b border-gray-100">
              <p className="text-sm font-bold text-gray-800 mb-4">Connectez-vous pour retrouver vos produits favoris !</p>
              <div className="flex gap-4">
                <Link 
                  to="/login" 
                  className="flex-1 py-2 px-4 border border-blue-600 text-blue-600 rounded-lg text-center font-bold text-sm hover:bg-blue-50 transition-colors"
                >
                  Connectez-vous
                </Link>
                <Link 
                  to="/login?tab=register" 
                  onClick={() => setIsCartOpen(false)}
                  className="flex-1 py-2 px-4 text-blue-600 rounded-lg text-center font-bold text-sm hover:underline transition-colors"
                >
                  Créer mon compte
                </Link>
              </div>
            </div>
          )}

          {/* Items List */}
          <div className="flex-1 overflow-y-auto px-6 py-4 custom-scrollbar relative">
            {cartLoading && (
              <div className="absolute inset-0 z-10 bg-white/60 backdrop-blur-[1px] flex flex-col items-center justify-center">
                <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-2"></div>
                <p className="text-[10px] font-black text-blue-900 uppercase tracking-widest animate-pulse">Mise à jour des prix...</p>
              </div>
            )}
            {cartItems.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-gray-400">
                <p className="text-lg font-semibold">Votre panier est vide</p>
                <button 
                  onClick={() => setIsCartOpen(false)}
                  className="mt-4 text-blue-600 font-bold hover:underline"
                >
                  Continuer mes achats
                </button>
              </div>
            ) : (
              Object.entries(groupedItems).map(([catName, items]) => (
                <div key={catName} className="mb-8">
                  <div className="flex items-center justify-between mb-4 pb-2 border-b border-gray-50">
                    <h3 className="text-sm font-black text-gray-800 uppercase tracking-wider">{catName}</h3>
                    <span className="text-blue-600 font-bold text-xs">{items.length} ▼</span>
                  </div>
                  
                  <div className="space-y-6">
                    {items.map((item) => {
                      const itemPrice = calculateItemPrice(item);
                      let basePrice = item.prix_reference || item.prix || 0;
                      if (item.selectedLot && item.selectedLot.quantite_unitaire) {
                        basePrice *= item.selectedLot.quantite_unitaire;
                      }
                      const itemLotUnits = item.selectedLot?.quantite_unitaire || 1;
                      const totalUnits = (item.quantity * itemLotUnits);
                      const otherUnitsSameProduct = cartItems
                        .filter(ci => (ci._id || ci.id) === item._id && (ci.cartItemId || ci._id) !== (item.cartItemId || item._id))
                        .reduce((total, ci) => total + (ci.quantity * (ci.selectedLot?.quantite_unitaire || 1)), 0);
                      const totalProductUnits = totalUnits + otherUnitsSameProduct;
                      const purchaseMax = item.purchaseLimit !== undefined ? item.purchaseLimit : item.stockDisponible;
                      const isLimitReached = typeof purchaseMax === 'number' && totalProductUnits >= purchaseMax && purchaseMax < item.stockDisponible;
                      const hasDiscount = itemPrice < basePrice;

                      return (
                        <div key={item.cartItemId || item._id} className="flex gap-4 relative">
                          <div className="w-20 h-20 bg-gray-50 rounded-xl overflow-hidden flex-shrink-0 border border-gray-100">
                            <img 
                              src={getImageUrl(item.image) || 'https://via.placeholder.com/150'} 
                              alt={item.nom}
                              className="w-full h-full object-contain p-2"
                            />
                          </div>
                          
                          <div className="flex-1 flex flex-col">
                            <div className="flex justify-between items-start mb-1">
                              <div>
                                {hasDiscount && (
                                  <span className="bg-rose-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded uppercase mb-1 inline-block">Offre</span>
                                )}
                                <h4 className="text-sm font-bold text-gray-800 leading-tight line-clamp-2">{item.nom}</h4>
                                <p className="text-[10px] text-gray-500 mt-1">
                                  {item.selectedLot ? (
                                    <span className="text-blue-600 font-bold">Lot: {item.selectedLot.nom}</span>
                                  ) : (
                                    item.format?.nom || 'Unité'
                                  )}
                                </p>


                               </div>
                               <button 
                                 onClick={() => removeFromCart(item.cartItemId || item._id)}
                                 className="text-[10px] font-bold text-gray-400 hover:text-red-600 underline"
                               >
                                 Supprimer
                               </button>
                            </div>
                            
                            <div className="mt-auto flex justify-between items-end">
                              <div className="flex flex-col gap-1">
                                {item.stockDisponible <= 10 && (
                                  <span className={`text-[9px] font-black uppercase tracking-tighter ${item.stockDisponible <= 5 ? 'text-rose-600 animate-pulse' : 'text-orange-500'}`}>
                                    Plus que {item.stockDisponible} en stock 🔥
                                  </span>
                                )}
                                <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden">
                                  <button 
                                    onClick={() => updateQuantity(item.cartItemId || item._id, item.quantity - 1)}
                                    className="px-2 py-1 bg-gray-50 hover:bg-gray-100 text-gray-600 font-bold"
                                  >
                                    −
                                  </button>
                                  <input 
                                    type="number"
                                    min="1"
                                    value={item.quantity}
                                    onChange={(e) => {
                                      const val = e.target.value === '' ? '' : parseInt(e.target.value);
                                      if (val !== '' && !isNaN(val)) {
                                        updateQuantity(item.cartItemId || item._id, val);
                                      }
                                    }}
                                    onBlur={(e) => {
                                      if (e.target.value === '' || parseInt(e.target.value) < 1) {
                                        updateQuantity(item.cartItemId || item._id, 1);
                                      }
                                    }}
                                    className="px-2 py-1 text-sm font-black text-gray-800 border-x border-gray-200 w-12 text-center bg-transparent outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none focus:ring-0"
                                  />
                                  {(() => {
                                    const nextTotalProductUnits = totalProductUnits + itemLotUnits;
                                    const effectiveMax = Math.min(item.stockDisponible, purchaseMax);
                                    const isMaxReached = typeof item.stockDisponible === 'number' && nextTotalProductUnits > effectiveMax;
                                    
                                    return (
                                      <button 
                                        onClick={() => updateQuantity(item.cartItemId || item._id, item.quantity + 1)}
                                        disabled={isMaxReached}
                                        className={`px-2 py-1 font-bold transition-colors ${isMaxReached ? 'bg-gray-100 text-gray-300 cursor-not-allowed' : 'bg-gray-50 hover:bg-gray-100 text-gray-600'}`}
                                      >
                                        +
                                      </button>
                                    );
                                  })()}

                                </div>
                                {isLimitReached && (
                                  <span className="text-[9px] font-black text-rose-500 uppercase tracking-tighter mt-1 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-100">
                                    Limite d'achat atteinte
                                  </span>
                                )}
                              </div>
                                <div className="text-right flex flex-col">
                                  {hasDiscount && (
                                    <span className="text-[10px] font-bold text-gray-400 line-through">
                                      {formatPrice(basePrice * item.quantity)} DT
                                    </span>
                                  )}
                                  <span className={`text-sm font-black ${hasDiscount ? 'text-rose-600' : 'text-blue-900'}`}>
                                    {formatPrice(calculateItemTotal(item))}
                                    <span className="text-[10px] ml-0.5">DT</span>
                                  </span>
                                </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          {cartItems.length > 0 && (
            <div className="px-6 py-6 border-t border-gray-100 bg-white">
              {/* Free Shipping Message */}
              <div className="mb-4">
                {remainingForFreeShipping > 0 ? (
                  <p className="text-[10px] font-bold text-blue-600">
                    Livraison gratuite dès <span className="font-black">{formatPrice(freeShippingThreshold)} DT</span> 
                    (Plus que <span className="font-black">{formatPrice(remainingForFreeShipping)} DT</span>)
                  </p>
                ) : (
                  <p className="text-[10px] font-black text-emerald-600">
                    ✨ Livraison gratuite offerte !
                  </p>
                )}
              </div>


              <div className="flex flex-col gap-2 mb-6">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-gray-500">Sous-total (Hors remise)</span>
                  <span className="text-xs font-bold text-gray-500 line-through">{formatPrice(cartTotal + cartSavings)} DT</span>
                </div>
                {cartSavings > 0 && (
                  <div className="flex justify-between items-center text-emerald-600">
                    <span className="text-xs font-bold uppercase tracking-wider">Économies réalisées</span>
                    <span className="text-xs font-black">-{formatPrice(cartSavings)} DT</span>
                  </div>
                )}
                <div className="flex justify-between items-center pt-2 border-t border-gray-50">
                  <span className="text-sm font-black text-gray-800 uppercase tracking-tight">Total à payer</span>
                  <div className="text-right">
                    <span className="text-xl sm:text-2xl font-black text-blue-900">
                      {formatPrice(finalTotal)}
                      <span className="text-xs sm:text-sm ml-1">DT</span>
                    </span>
                  </div>
                </div>
              </div>


              {/* Minimum Amount Warning */}
              {isBelowMinimum && (
                <div className="mb-6 p-4 bg-orange-50 border border-orange-100 rounded-2xl">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-[10px] font-black text-orange-700 uppercase tracking-wider">Minimum de commande</span>
                    <span className="text-[10px] font-black text-orange-700">{formatPrice(finalTotal)} / {formatPrice(minOrderAmount)} DT</span>
                  </div>
                  <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden mb-3">
                    <div 
                      className="h-full bg-orange-500 rounded-full transition-all duration-500"
                      style={{ width: `${progressPercent}%` }}
                    ></div>
                  </div>
                  <p className="text-[11px] font-bold text-orange-800 leading-tight">
                    Il vous manque <span className="font-black underline">{formatPrice(remainingAmount)} DT</span> pour valider votre commande. Le minimum est de <span className="font-black">{formatPrice(minOrderAmount)} DT</span>.
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between gap-4">
                <button 
                  onClick={clearCart}
                  className="flex items-center gap-2 text-xs font-bold text-gray-400 hover:text-red-500 transition-colors"
                >
                  <span>🗑</span> Vider
                </button>
                
                {isBelowMinimum ? (
                  <div className="flex-1 py-4 bg-gray-100 text-gray-400 rounded-2xl font-black text-base text-center cursor-not-allowed">
                    Minimum {formatPrice(minOrderAmount)} DT
                  </div>
                ) : !client ? (
                  <Link 
                  to="/login" 
                  onClick={() => setIsCartOpen(false)}
                  className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-center hover:bg-slate-800 transition-all shadow-xl active:scale-95 block"
                >
                  Se connecter pour commander
                </Link>
                ) : (
                  <Link 
                    to="/checkout"
                    onClick={() => setIsCartOpen(false)}
                    className="flex-1 py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-base shadow-xl shadow-blue-200 transition-all active:scale-[0.98] text-center block"
                  >
                    Finaliser ma commande
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: #f1f1f1; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
        
        @keyframes slideInRight {
          from { transform: translateX(100%); }
          to { transform: translateX(0); }
        }
        .animate-in { animation: slideInRight 0.3s ease-out; }
      `}} />
    </div>
  );
};

export default CartDrawer;
