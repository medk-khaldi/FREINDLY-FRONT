import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import MarketplaceNavbar from '../components/MarketplaceNavbar';
import MarketplaceFooter from '../components/MarketplaceFooter';
import { getImageUrl } from '../utils/imageUtils';

const OrderSuccessPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const res = await axios.get(`${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/commandes/${id}`, { withCredentials: true });
        setOrder(res.data);
      } catch (err) {
        console.error("Error fetching order:", err);
        // If order not found or error, redirect to home after a delay
        setTimeout(() => navigate('/'), 3000);
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
    // Scroll to top on mount
    window.scrollTo(0, 0);
  }, [id, navigate]);

  const formatPrice = (price) => {
    // Round to 2dp first to eliminate floating-point noise (e.g. 5499.999 → 5500.000)
    const rounded = Math.round(parseFloat(price) * 100) / 100;
    return rounded.toFixed(3).replace('.', ',');
  };

  if (loading) {
    return (
      <div className="marketplace-body min-h-screen bg-gray-50 flex flex-col">
        <MarketplaceNavbar />
        <div className="flex-grow container mx-auto px-4 py-20 flex flex-col items-center justify-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-gray-500 font-bold animate-pulse text-lg">Chargement de votre confirmation...</p>
        </div>
        <MarketplaceFooter />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="marketplace-body min-h-screen bg-gray-50 flex flex-col">
        <MarketplaceNavbar />
        <div className="flex-grow container mx-auto px-4 py-20 text-center">
          <div className="text-6xl mb-6">🔍</div>
          <h1 className="text-2xl font-black text-gray-800 mb-4">Commande introuvable</h1>
          <p className="text-gray-500 mb-8">Nous n'avons pas pu charger les détails de cette commande.</p>
          <Link to="/" className="bg-blue-600 text-white px-8 py-3 rounded-2xl font-bold hover:bg-blue-700 transition-all">
            Retour à l'accueil
          </Link>
        </div>
        <MarketplaceFooter />
      </div>
    );
  }

  return (
    <div className="marketplace-body min-h-screen bg-gray-50 flex flex-col font-sans">
      <MarketplaceNavbar />

      <main className="flex-grow container mx-auto px-4 py-12 max-w-4xl">
        {/* Success Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-24 h-24 bg-emerald-100 text-emerald-600 rounded-full mb-6 relative overflow-hidden">
            <svg className="w-12 h-12 relative z-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
            </svg>
            <div className="absolute inset-0 bg-emerald-500 opacity-20 animate-ping"></div>
          </div>
          <h1 className="text-3xl md:text-4xl font-black text-gray-900 mb-2">Merci pour votre commande !</h1>
          <p className="text-gray-500 mt-2">Un e-mail de confirmation a été envoyé à <strong>{user?.email || order.adresse_livraison?.email}</strong>.</p>

        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
          {/* Customer Info Card */}
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8">
            <div className="flex items-center gap-3 mb-6">
              <span className="text-2xl">👤</span>
              <h2 className="text-xl font-black text-gray-800">Informations Client</h2>
            </div>
            <div className="space-y-4">
              <div>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Nom Complet</p>
                <p className="text-gray-800 font-bold">{order.adresse_livraison?.prenom} {order.adresse_livraison?.nom}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Téléphone</p>
                <p className="text-gray-800 font-bold">{order.adresse_livraison?.telephone}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">E-mail</p>
                <p className="text-gray-800 font-bold">{order.adresse_livraison?.email || user?.email}</p>
              </div>
            </div>
          </div>

          {/* Shipping Address Card */}
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8">
            <div className="flex items-center gap-3 mb-6">
              <span className="text-2xl">📍</span>
              <h2 className="text-xl font-black text-gray-800">Adresse de Livraison</h2>
            </div>
            <div className="space-y-4">
              <div>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Détails de Livraison</p>
                <p className="text-gray-800 font-bold leading-relaxed">
                  {order.adresse_livraison?.rue}
                </p>
                {((order.adresse_livraison?.gouvernorat && order.adresse_livraison?.gouvernorat !== 'Tunisie' && !order.adresse_livraison?.rue?.includes(order.adresse_livraison?.gouvernorat)) || order.adresse_livraison?.delegation) && (
                  <p className="text-xs font-bold text-gray-500 mt-1 uppercase tracking-wide">
                    {[
                      order.adresse_livraison?.delegation,
                      order.adresse_livraison?.gouvernorat && order.adresse_livraison?.gouvernorat !== 'Tunisie' ? order.adresse_livraison.gouvernorat : ''
                    ].filter(Boolean).join(', ')}
                  </p>
                )}
                {order.adresse_livraison?.localite && (
                  <p className="text-xs font-medium text-gray-400">
                    {order.adresse_livraison.localite} {order.adresse_livraison.codePostal ? `(${order.adresse_livraison.codePostal})` : ''}
                  </p>
                )}
              </div>
              {order.fidelite?.pointsGagnes > 0 && (
                <div className="pt-2">
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-50 text-amber-700 rounded-full text-xs font-black">
                    ⭐ +{order.fidelite.pointsGagnes} points gagnés
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Order Summary Items */}
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden mb-8">
          <div className="px-8 py-6 border-b border-gray-50 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-black text-gray-800">Contenu de la commande</h2>
            </div>
            <span className="bg-gray-100 text-gray-600 px-3 py-1 rounded-full text-xs font-black uppercase">
              {order.lignesCommande?.length} Articles
            </span>
          </div>
          <div className="p-0">
            {order.lignesCommande?.map((ligne, idx) => (
              <div key={ligne._id} className={`flex items-center gap-4 p-6 ${idx !== order.lignesCommande.length - 1 ? 'border-b border-gray-50' : ''}`}>
                <div className="w-16 h-16 bg-gray-50 rounded-2xl flex-shrink-0 border border-gray-100 p-1">
                  <img 
                    src={getImageUrl(ligne.produit?.image)} 
                    alt={ligne.produit?.nom} 
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-black text-gray-800 truncate">{ligne.produit?.nom}</h3>
                  <p className="text-xs text-gray-400 font-bold uppercase">
                    {ligne.lot ? `Lot de ${ligne.lot.nom}` : (ligne.produit?.categorie?.nom || 'Produit')}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-400 font-bold mb-1">x{ligne.quantite}</p>
                  <p className="text-sm font-black text-blue-600">{formatPrice(ligne.prix_unitaire * ligne.quantite)} DT</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Totals Section */}
        <div className="bg-blue-600 rounded-3xl shadow-xl shadow-blue-100 p-8 text-white">
          <div className="space-y-3 mb-6 pb-6 border-b border-blue-500 border-dashed">
            <div className="flex justify-between items-center text-sm opacity-90">
              <span className="font-bold">Sous-total</span>
              <span className="font-black">{formatPrice(order.sousTotal || (order.total - (order.fraisLivraison || 8) + (order.fidelite?.reduction || 0) + (order.codePromo?.reduction || 0)))} DT</span>
            </div>
            <div className="flex justify-between items-center text-sm opacity-90">
              <span className="font-bold">Livraison</span>
              <span className="font-black">{formatPrice(order.fraisLivraison !== undefined ? order.fraisLivraison : 8)} DT</span>
            </div>
            {order.codePromo && (
              <div className="flex justify-between items-center text-sm text-emerald-300">
                <span className="font-bold">Code Promo ({order.codePromo.code})</span>
                <span className="font-black">-{formatPrice(order.codePromo.reduction)} DT</span>
              </div>
            )}
            {order.fidelite?.pointsUtilises > 0 && (
              <div className="flex justify-between items-center text-sm text-amber-300">
                <span className="font-bold">Points Fidélité ({order.fidelite.pointsUtilises} pts)</span>
                <span className="font-black">-{formatPrice(order.fidelite.reduction)} DT</span>
              </div>
            )}
          </div>
          <div className="flex justify-between items-center">
            <span className="text-xl font-black uppercase tracking-widest">Total Payé</span>
            <span className="text-3xl font-black">{formatPrice(order.total)} DT</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-12 flex flex-col sm:flex-row items-center gap-4">
          <Link 
            to="/profile" 
            className="w-full sm:flex-1 bg-white border-2 border-gray-100 text-gray-700 py-4 rounded-2xl font-black text-sm uppercase tracking-wider text-center hover:border-blue-200 hover:text-blue-600 transition-all shadow-sm"
          >
            Voir mes commandes
          </Link>
          <Link 
            to="/" 
            className="w-full sm:flex-1 bg-gray-900 text-white py-4 rounded-2xl font-black text-sm uppercase tracking-wider text-center hover:bg-gray-800 transition-all shadow-xl shadow-gray-200"
          >
            Continuer mes achats
          </Link>
        </div>
      </main>

      <MarketplaceFooter />
    </div>
  );
};

export default OrderSuccessPage;
