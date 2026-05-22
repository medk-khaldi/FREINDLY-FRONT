import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import ProductCard from '../components/ProductCard';
import ProductCardSkeleton from '../components/skeletons/ProductCardSkeleton';
import favorisService from '../services/favorisService';
import MarketplaceNavbar from '../components/MarketplaceNavbar';
import MarketplaceFooter from '../components/MarketplaceFooter';
import { HeartIcon } from '@heroicons/react/24/outline';
import { Link } from 'react-router-dom';

const FavoritesPage = () => {
  const { user: client } = useAuth();
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFavorites = async () => {
      if (!client) {
        setLoading(false);
        return;
      }
      try {
        const data = await favorisService.getFavoris();
        // Sort: in stock first
        const sortedData = (data || []).sort((a, b) => {
          const aOut = (a.stockDisponible === 0 || !a.stockDisponible) ? 1 : 0;
          const bOut = (b.stockDisponible === 0 || !b.stockDisponible) ? 1 : 0;
          return aOut - bOut;
        });
        setFavorites(sortedData);
      } catch (err) {
        console.error("Erreur lors de la récupération des favoris:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchFavorites();
  }, [client]);

  const handleRemoveFavori = (produitId, isNowFavori) => {
    if (!isNowFavori) {
      setFavorites(prev => prev.filter(p => p._id !== produitId));
    }
  };

  return (
    <div className="marketplace-body min-h-screen bg-gray-50 flex flex-col">
      <MarketplaceNavbar />
      
      <main className="flex-grow container mx-auto px-4 py-8">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-12 h-12 bg-pink-100 rounded-2xl flex items-center justify-center text-pink-600">
            <HeartIcon className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-3xl font-black text-slate-900">Mes Favoris</h1>
            <p className="text-slate-500 font-bold text-sm uppercase tracking-wider">Vos coups de cœur</p>
          </div>
        </div>

        {!client ? (
          <div className="bg-white rounded-3xl shadow-xl p-12 text-center border border-gray-100 max-w-2xl mx-auto">
            <div className="w-20 h-20 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 00-2 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
            </div>
            <h2 className="text-2xl font-black text-slate-800 mb-4">Connectez-vous pour voir vos favoris</h2>
            <p className="text-slate-500 font-bold mb-8">Retrouvez tous les produits que vous avez aimés en un seul endroit.</p>
            <Link 
              to="/login" 
              className="inline-block px-10 py-4 bg-blue-600 text-white rounded-2xl font-black text-lg shadow-xl shadow-blue-100 hover:bg-blue-700 transition-all active:scale-95"
            >
              Se Connecter
            </Link>
          </div>
        ) : loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
            {[...Array(10)].map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : favorites.length === 0 ? (
          <div className="bg-white rounded-3xl shadow-xl p-12 text-center border border-gray-100 max-w-2xl mx-auto">
            <div className="w-20 h-20 bg-pink-50 text-pink-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <HeartIcon className="w-10 h-10" />
            </div>
            <h2 className="text-2xl font-black text-slate-800 mb-4">Votre liste est vide</h2>
            <p className="text-slate-500 font-bold mb-8">Vous n'avez pas encore ajouté de produits à vos favoris.</p>
            <Link 
              to="/" 
              className="inline-block px-10 py-4 bg-slate-900 text-white rounded-2xl font-black text-lg shadow-xl hover:bg-slate-800 transition-all active:scale-95"
            >
              Découvrir nos produits
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
            {favorites.map(item => (
              <ProductCard 
                key={item._id} 
                product={item} 
                onToggleFavori={handleRemoveFavori} 
              />
            ))}
          </div>
        )}
      </main>

      <MarketplaceFooter />
    </div>
  );
};

export default FavoritesPage;
