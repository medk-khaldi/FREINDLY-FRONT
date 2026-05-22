import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { getProductById, getAllProducts } from '../services/productService';
import { getImageUrl } from '../utils/imageUtils';
import favorisService from '../services/favorisService';
import ProductCard from '../components/ProductCard';
import MarketplaceNavbar from '../components/MarketplaceNavbar';
import ProductDetailSkeleton from '../components/skeletons/ProductDetailSkeleton';
import MarketplaceFooter from '../components/MarketplaceFooter';
import ReviewSection from '../components/ReviewSection';
import StarRating from '../components/StarRating';
import { useToast } from '../contexts/ToastContext';
import '../styles/StockShake.css';

const ProductDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { user: client, toggleFavori: syncFavoriLocal } = useAuth();
  const { toast } = useToast();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [selectedLot, setSelectedLot] = useState(null);
  const [isFavoriLoading, setIsFavoriLoading] = useState(false);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [addingToCart, setAddingToCart] = useState(false);
  const [isStockShake, setIsStockShake] = useState(false);

  useEffect(() => {
    const fetchProductData = async () => {
      setLoading(true);
      setError(false);
      try {
        const prod = await getProductById(id);
        if (!prod) {
          setError(true);
          return;
        }
        setProduct(prod);
        
        // Fetch related products (same category)
        try {
          const allProds = await getAllProducts();
          const related = allProds
            .filter(p => 
              p._id !== prod._id && 
              p.categorie?._id === prod.categorie?._id
            )
            .slice(0, 4);
          setRelatedProducts(related);
        } catch (err) {
          console.error("Erreur lors de la récupération des produits similaires:", err);
        }
      } catch (err) {
        console.error("Erreur lors de la récupération du produit:", err);
        setError(true);
      } finally {
        setLoading(false);
      }
    };

    fetchProductData();
    window.scrollTo(0, 0);
  }, [id]);
  
  // Cap quantity when lot changes
  useEffect(() => {
    if (product) {
      const max = selectedLot ? Math.floor(product.stockDisponible / selectedLot.quantite_unitaire) : product.stockDisponible;
      if (quantity > max) {
        setQuantity(Math.max(1, max));
      }
    }
  }, [selectedLot, product]); // eslint-disable-line react-hooks/exhaustive-deps

  const isFavori = client?.favoris?.some(f => {
    const fId = (typeof f === 'object' ? (f._id || f.id) : f)?.toString();
    const pId = (product?._id || product?.id)?.toString();
    return fId === pId && pId !== undefined;
  });

  const handleToggleFavori = async () => {
    if (!client) {
      toast.warning("Veuillez vous connecter pour ajouter des favoris");
      return;
    }
    
    setIsFavoriLoading(true);
    const productId = product._id || product.id;
    try {
      const response = await favorisService.toggleFavori(productId);
      syncFavoriLocal(productId, response.favoris);
    } catch (error) {
      console.error("Erreur lors du toggle favori:", error);
    } finally {
      setIsFavoriLoading(false);
    }
  };

  const handleAddToCart = () => {
    if (product.stockDisponible === 0) return;
    
    // Check if current quantity in detail exceeds what can be added
    const lotUnits = selectedLot?.quantite_unitaire || 1;
    if (quantity * lotUnits > product.stockDisponible) {
      triggerStockShake();
      return;
    }

    setAddingToCart(true);
    addToCart(product, selectedLot, quantity);
    setTimeout(() => setAddingToCart(false), 1500);
  };

  const triggerStockShake = () => {
    setIsStockShake(true);
    setTimeout(() => setIsStockShake(false), 500);
  };

  const formatPrice = (price) => {
    return parseFloat(price || 0).toFixed(3).replace('.', ',');
  };

  if (loading) {
    return (
      <div className="marketplace-body min-h-screen flex flex-col">
        <MarketplaceNavbar />
        <div className="flex-grow">
          <ProductDetailSkeleton />
        </div>
        <MarketplaceFooter />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="marketplace-body flex flex-col min-h-screen">
        <MarketplaceNavbar />
        <div className="flex-1 flex flex-col items-center justify-center p-4">
          <div className="bg-white p-8 rounded-3xl shadow-xl text-center max-w-md w-full">
            <div className="w-20 h-20 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-10 h-10">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
              </svg>
            </div>
            <h2 className="text-2xl font-black text-gray-900 mb-2">Produit introuvable</h2>
            <p className="text-gray-500 mb-8">Ce produit n'existe pas ou a été retiré de la vente.</p>
            <Link to="/" className="inline-block w-full py-4 bg-blue-600 text-white rounded-2xl font-black uppercase tracking-wider shadow-lg shadow-blue-100 hover:bg-blue-700 transition-colors">
              Retour à l'accueil
            </Link>
          </div>
        </div>
        <MarketplaceFooter />
      </div>
    );
  }

  const imageUrl = getImageUrl(product.image);
  const brandName = product.marque?.nom || '';
  const isOutOfStock = product.stockDisponible === 0;
  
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
    <div className="marketplace-body bg-gray-50 flex flex-col min-h-screen">
      <MarketplaceNavbar />
      
      <main className="flex-1 container py-8 px-4">
        {/* Breadcrumb */}
        <nav className="mb-4 sm:mb-8 flex items-center gap-2 text-[11px] sm:text-sm font-medium text-gray-500 overflow-x-auto whitespace-nowrap no-scrollbar pb-2 sm:pb-0">
          <Link to="/" className="hover:text-blue-600 transition-colors">Accueil</Link>
          <span>/</span>
          {product.categorie && (
            <>
              <Link to={`/search?category=${product.categorie._id}`} className="hover:text-blue-600 transition-colors">
                {product.categorie.nom}
              </Link>
              <span>/</span>
            </>
          )}
          <span className="text-gray-900 font-bold truncate max-w-[150px] sm:max-w-xs">{product.nom}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-start mb-10 sm:mb-16">
          {/* Left Column - Image Section */}
          <div className="relative bg-white p-4 sm:p-8 rounded-[24px] sm:rounded-[40px] shadow-2xl shadow-gray-200/50 border border-white overflow-hidden lg:sticky lg:top-24">
            {hasActivePromo && (
              <div className="absolute top-8 left-8 z-10">
                {promo.type === 'PRIX' ? (
                  <div className="bg-rose-600 text-white text-xs font-black px-4 py-2 rounded-2xl shadow-xl uppercase tracking-widest animate-pulse">
                    -{promo.reductionValeur}{promo.isPercentage ? '%' : ' DT'}
                  </div>
                ) : (
                  <div className="bg-blue-600 text-white text-xs font-black px-4 py-2 rounded-2xl shadow-xl uppercase tracking-widest">
                    {promo.actionQuantite === 'GRATUIT' ? 'Offre Spéciale' : 'Pack Éco'}
                  </div>
                )}
              </div>
            )}

            <button
              onClick={handleToggleFavori}
              disabled={isFavoriLoading}
              className={`absolute top-8 right-8 z-20 w-12 h-12 flex items-center justify-center rounded-full shadow-lg transition-all duration-300 ${
                isFavori 
                  ? 'bg-blue-600 text-white scale-110' 
                  : 'bg-white/90 text-gray-400 hover:text-blue-600 hover:scale-110'
              } ${isFavoriLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill={isFavori ? "currentColor" : "none"} viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
              </svg>
            </button>

            <div className="aspect-square flex items-center justify-center p-4">
              <img 
                src={imageUrl || 'https://via.placeholder.com/600'} 
                alt={product.nom}
                className="max-w-full max-h-full object-contain hover:scale-105 transition-transform duration-700"
              />
            </div>
          </div>

          {/* Right Column - Product Info Section */}
          <div className="flex flex-col">
            {/* Header */}
            <div className="mb-8">
              {brandName && (
                <span className="inline-block text-[10px] sm:text-xs font-black text-rose-500 uppercase tracking-[0.2em] mb-2 sm:mb-3">
                  {brandName}
                </span>
              )}
              <h1 className="text-xl sm:text-3xl lg:text-4xl font-black text-gray-900 leading-[1.1] mb-3 sm:mb-4">
                {product.nom}
              </h1>
              <div className="flex items-center gap-3 sm:gap-4 mb-3 sm:mb-4">
                <StarRating rating={product.moyenneNote} count={product.nombreAvis} />
                <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
                <p className="text-sm sm:text-lg text-gray-500 font-medium italic flex items-center gap-2">
                  <span>{product.format?.nom || 'Format standard'}</span>
                </p>
              </div>
            </div>

            {/* Price & Promo */}
            <div className="mb-6 sm:mb-10 bg-white p-5 sm:p-8 rounded-[24px] sm:rounded-[32px] shadow-lg shadow-gray-100 border border-gray-100">
              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 sm:gap-6 mb-6">
                <div className="flex flex-col shrink-0">
                  {hasActivePromo && promo.type === 'PRIX' && (
                    <span className="text-lg font-bold text-gray-400 line-through mb-1">
                      {formatPrice(basePrice)} DT
                    </span>
                  )}
                   <div className="flex items-baseline gap-1.5 sm:gap-2">
                    <span className={`text-2xl sm:text-4xl lg:text-5xl font-black ${hasActivePromo && promo.type === 'PRIX' ? 'text-rose-600' : 'text-blue-900'}`}>
                      {formatPrice(discountedPrice)}
                    </span>
                    <span className={`text-sm sm:text-xl font-black ${hasActivePromo && promo.type === 'PRIX' ? 'text-rose-600' : 'text-blue-900'} uppercase`}>dt</span>
                  </div>
                </div>
                
                {hasActivePromo && (
                  <div className={`w-full xl:w-auto p-4 sm:p-5 rounded-3xl border shadow-sm animate-in slide-in-from-left duration-500 overflow-hidden relative ${promo.type === 'PRIX' ? 'bg-rose-50 border-rose-100' : 'bg-blue-50 border-blue-100'}`}>
                    <div className="flex flex-row flex-wrap sm:flex-nowrap items-center justify-between gap-3 sm:gap-4 relative z-10 w-full">
                      <div className="flex items-center gap-3.5">
                        <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center text-xl sm:text-2xl shadow-sm ${promo.type === 'PRIX' ? 'bg-white text-rose-600' : 'bg-white text-blue-600'}`}>
                          {promo.type === 'PRIX' ? '🔥' : '🎁'}
                        </div>
                        <div>
                          <p className={`text-sm sm:text-base font-black uppercase tracking-tight ${promo.type === 'PRIX' ? 'text-rose-900' : 'text-blue-900'}`}>
                            {promo.type === 'QUANTITE' ? (
                              <>{promo.actionQuantite === 'GRATUIT' 
                                ? `${promo.quantiteMin} achetés = ${promo.quantiteGratuite} offerts` 
                                : `Offre Lot : -${promo.reductionLotValeur}%`}</>
                            ) : (
                              <span className="whitespace-nowrap">Réduction : -{promo.reductionValeur}{promo.isPercentage ? '%' : ' DT'}</span>
                            )}
                          </p>
                          <p className={`text-[10px] font-bold uppercase tracking-[0.15em] ${promo.type === 'PRIX' ? 'text-rose-600/70' : 'text-blue-600/70'}`}>
                             {promo.type === 'PRIX' ? 'Offre Spéciale' : 'Pack Avantage'}
                          </p>
                        </div>
                      </div>
                      
                      <div className={`px-4 py-2 rounded-xl flex flex-col items-center justify-center border bg-white/80 backdrop-blur-sm border-slate-100 text-slate-600`}>
                        <span className="text-[9px] font-black uppercase tracking-widest opacity-60">Expire le</span>
                        <span className="text-sm font-black tabular-nums">
                          {new Date(promo.dateFin).toLocaleDateString('fr-FR')}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Stock Status */}
              <div className="flex items-center gap-2 mb-8">
                {isOutOfStock ? (
                  <span className="inline-flex items-center gap-2 px-4 py-2 bg-rose-50 text-rose-600 rounded-full text-xs font-black uppercase tracking-wider border border-rose-100">
                    <span className="w-2 h-2 bg-rose-600 rounded-full animate-pulse"></span>
                    Rupture de stock
                  </span>
                ) : (
                  <span className={`inline-flex items-center gap-2 px-4 py-2 ${product.stockDisponible <= 5 ? 'bg-orange-50 text-orange-600 border-orange-100 animate-pulse-slow' : 'bg-emerald-50 text-emerald-600 border-emerald-100'} rounded-full text-xs font-black uppercase tracking-wider border`}>
                    <span className={`w-2 h-2 ${product.stockDisponible <= 5 ? 'bg-orange-600' : 'bg-emerald-600'} rounded-full`}></span>
                    {product.stockDisponible <= 5 ? `Plus que ${product.stockDisponible} exemplaires restants ! 🔥` : 'En stock - Expédition immédiate'}
                  </span>
                )}
              </div>

              {/* Add to Cart Section */}
              {!isOutOfStock && (
                <div className="space-y-8">
                  {/* Lot Selection */}
                  <div>
                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-4">Sélectionner le format</label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button 
                        onClick={() => setSelectedLot(null)}
                        className={`text-left p-4 rounded-2xl border-2 transition-all flex justify-between items-center ${!selectedLot ? 'border-blue-600 bg-blue-50/50 text-blue-900 shadow-md shadow-blue-100/50' : 'border-gray-100 bg-gray-50/50 text-gray-500 hover:border-gray-200'}`}
                      >
                        <div className="flex flex-col">
                          <span className="text-sm font-black uppercase">À l'unité</span>
                          <span className="text-[11px] font-bold text-gray-400 mt-0.5">Vente à la pièce</span>
                        </div>
                        {!selectedLot && <div className="w-5 h-5 bg-blue-600 rounded-full flex items-center justify-center text-white text-[10px]">✓</div>}
                      </button>
                      {product.lots && product.lots.map(lot => (
                        <button 
                          key={lot._id}
                          onClick={() => setSelectedLot(lot)}
                          className={`text-left p-4 rounded-2xl border-2 transition-all flex justify-between items-center ${selectedLot?._id === lot._id ? 'border-blue-600 bg-blue-50/50 text-blue-900 shadow-md shadow-blue-100/50' : 'border-gray-100 bg-gray-50/50 text-gray-500 hover:border-gray-200'}`}
                        >
                          <div className="flex flex-col">
                            <span className="text-sm font-black uppercase">{lot.nom}</span>
                            <span className="text-[11px] font-bold text-gray-400 mt-0.5">{lot.quantite_unitaire} unités</span>
                          </div>
                          {selectedLot?._id === lot._id && <div className="w-5 h-5 bg-blue-600 rounded-full flex items-center justify-center text-white text-[10px]">✓</div>}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-row items-end gap-3 pt-6 border-t border-gray-100">

                    <div className="flex flex-col gap-2 w-24 sm:w-32 flex-shrink-0">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">Quantité</label>
                      <div className={`flex items-center border-2 rounded-2xl overflow-hidden bg-white shadow-sm h-14 transition-all ${isStockShake ? 'stock-shake border-rose-500' : 'border-gray-200 focus-within:border-blue-600'}`}>
                        <input 
                          type="number" 
                          min="1"
                          value={quantity === 0 ? '' : quantity}
                          onChange={(e) => {
                            const val = e.target.value === '' ? 0 : parseInt(e.target.value) || 1;
                            const max = selectedLot ? Math.floor(product.stockDisponible / selectedLot.quantite_unitaire) : product.stockDisponible;
                            if (val > max) {
                              setQuantity(max);
                              triggerStockShake();
                            } else {
                              setQuantity(val);
                            }
                          }}
                          onFocus={() => setQuantity(0)}
                          onBlur={() => { if (quantity === 0) setQuantity(1); }}
                          className="w-full text-center text-xl font-black border-none focus:ring-0 focus:outline-none bg-transparent text-gray-900"
                          placeholder="Qté"
                        />
                      </div>
                    </div>

                    <button 
                      onClick={handleAddToCart}
                      disabled={addingToCart}
                      className={`flex-1 h-14 rounded-2xl font-black uppercase tracking-wider sm:tracking-[0.15em] text-xs sm:text-sm shadow-xl transition-all active:scale-95 flex items-center justify-center gap-2 sm:gap-3 ${addingToCart ? 'bg-emerald-500 text-white' : 'bg-blue-600 text-white hover:bg-blue-700 shadow-blue-200'}`}
                    >
                      {addingToCart ? (
                        <>

                          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-5 h-5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                          </svg>
                          <span>Ajouté !</span>
                        </>
                      ) : (
                        <>
                          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007zM8.625 10.5a.375.375 0 11-.75 0 .375.375 0 01.75 0zm7.5 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                          </svg>
                          <span>Ajouter au panier</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>

        {/* Review Section */}
        <ReviewSection produitId={product._id} />

        {/* Related Products Section */}
        {relatedProducts.length > 0 && (
          <section className="pt-16 border-t border-gray-100">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-black text-gray-900 uppercase tracking-tight">Produits similaires</h2>
              <Link to={`/search?category=${product.categorie?._id}`} className="text-sm font-black text-blue-600 hover:text-blue-700 uppercase tracking-wider">
                Voir plus →
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {relatedProducts.map(p => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          </section>
        )}
      </main>

      <MarketplaceFooter />
    </div>
  );
};

export default ProductDetailPage;
