import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import MarketplaceNavbar from '../components/MarketplaceNavbar';
import { getImageUrl } from '../utils/imageUtils';
import Modal from '../components/Modal';
import citiesData from '../data/cities.json';
import { useToast } from '../contexts/ToastContext';
import MarketplaceFooter from '../components/MarketplaceFooter';
import ProfileSkeleton from '../components/skeletons/ProfileSkeleton';
import LocationPicker from '../components/common/LocationPicker';
import { getShortPlusCode } from '../utils/plusCodeUtils';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const ClientProfilePage = () => {
  const { user: client, setUser: setClient, loading } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('orders'); // 'orders' or 'info'
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  // Profile Info State
  const [formData, setFormData] = useState({
    nom: client?.nom || '',
    prenom: client?.prenom || '',
    telephone: client?.telephone || '',
    responsable_nom: client?.responsable_nom || '',
    adresse: client?.adresse || '',
    latitude: client?.latitude || '',
    longitude: client?.longitude || ''
  });
  const [updating, setUpdating] = useState(false);
  const [message, setMessage] = useState(null);

  // Loyalty State
  const [loyaltyData, setLoyaltyData] = useState(null);
  const [loadingPoints, setLoadingPoints] = useState(false);

  // Address Modal State
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [addressForm, setAddressForm] = useState({
    label: 'Maison',
    gouvernorat: '',
    delegation: '',
    localite: '',
    rue: '',
    codePostal: '',
    isDefault: false,
    latitude: '',
    longitude: ''
  });

  // Extract governorates from the nested cities.json structure
  const tunisiaData = citiesData?.FR?.Tunisie?.governorates || [];
  const governorates = tunisiaData.map(g => g.nom).sort();

  // Derived location options
  const delegations = React.useMemo(() => {
    if (!addressForm.gouvernorat) return [];
    const gov = tunisiaData.find(g => g.nom === addressForm.gouvernorat);
    return gov ? gov.delegations.map(d => d.nom).sort() : [];
  }, [addressForm.gouvernorat, tunisiaData]);

  const localities = React.useMemo(() => {
    if (!addressForm.gouvernorat || !addressForm.delegation) return [];
    const gov = tunisiaData.find(g => g.nom === addressForm.gouvernorat);
    const del = gov?.delegations.find(d => d.nom === addressForm.delegation);
    return del ? del.cites.sort() : [];
  }, [addressForm.gouvernorat, addressForm.delegation, tunisiaData]);

  const fetchLoyaltyPoints = async () => {
    try {
      setLoadingPoints(true);
      const response = await axios.get(`${API_BASE}/points/me`, { withCredentials: true });
      setLoyaltyData(response.data);
    } catch (err) {
      console.error("Erreur points:", err);
    } finally {
      setLoadingPoints(false);
    }
  };

  useEffect(() => {
    if (client) {
      let latVal = '';
      let lngVal = '';
      
      if (client.userType === 'client' || client.role === 'client') {
        const defaultAddr = client.adresses?.find(a => a.isDefault) || client.adresses?.[0];
        if (defaultAddr) {
          latVal = defaultAddr.latitude || '';
          lngVal = defaultAddr.longitude || '';
        }
      } else {
        latVal = client.latitude || '';
        lngVal = client.longitude || '';
      }

      setFormData({
        nom: client.nom || '',
        prenom: client.prenom || '',
        telephone: client.telephone || '',
        responsable_nom: client.responsable_nom || '',
        adresse: client.adresse || '',
        latitude: latVal ? latVal.toString() : '',
        longitude: lngVal ? lngVal.toString() : ''
      });
      fetchOrders();
      fetchLoyaltyPoints();
    }
  }, [client]);

  const fetchOrders = async () => {
    try {
      setLoadingOrders(true);
      const response = await axios.get(`${API_BASE}/commandes/mes-commandes`, { withCredentials: true });
      setOrders(response.data);
    } catch (err) {
      console.error("Erreur lors de la récupération des commandes:", err);
    } finally {
      setLoadingOrders(false);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setUpdating(true);
    setMessage(null);

    try {
      const isPDV = client?.userType === 'pdv' || client?.role === 'pdv';
      const endpoint = isPDV 
        ? `${API_BASE}/pdv/auth/profile`
        : `${API_BASE}/client/auth/profile`;

      const response = await axios.put(endpoint, formData, { withCredentials: true });

      setClient(prev => ({ 
        ...prev, 
        ...response.data.user,
        userType: prev.userType,
        role: prev.role
      }));
      setMessage({ type: 'success', text: 'Profil mis à jour avec succès !' });
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Erreur lors de la mise à jour' });
    } finally {
      setUpdating(false);
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    if (!addressForm.latitude || !addressForm.longitude) {
      toast.warning('Veuillez désigner précisément l\'adresse sur la carte.');
      return;
    }

    let finalRue = addressForm.rue;
    if (!finalRue && addressForm.latitude && addressForm.longitude) {
      const plusCode = getShortPlusCode(Number(addressForm.latitude), Number(addressForm.longitude));
      if (plusCode) {
        finalRue = `${plusCode}${addressForm.gouvernorat ? ' ' + addressForm.gouvernorat : ''}`;
      }
    }

    if (!addressForm.gouvernorat || !addressForm.delegation || !addressForm.localite || !finalRue) {
      toast.warning('Veuillez remplir tous les champs obligatoires.');
      return;
    }

    setUpdating(true);
    try {
      const newAddresses = [...(client.adresses || [])];
      const addressToAdd = { ...addressForm, rue: finalRue };

      // If this is the first address or set as default, update others
      if (addressToAdd.isDefault || newAddresses.length === 0) {
        newAddresses.forEach(a => a.isDefault = false);
        addressToAdd.isDefault = true;
      }

      newAddresses.push(addressToAdd);

      const response = await axios.put(`${API_BASE}/client/auth/profile`, { adresses: newAddresses }, { withCredentials: true });

      setClient(prev => ({ ...prev, ...response.data.user }));
      setShowAddressModal(false);
      setAddressForm({
        label: 'Maison',
        gouvernorat: '',
        delegation: '',
        localite: '',
        rue: '',
        codePostal: '',
        isDefault: false,
        latitude: '',
        longitude: ''
      });
      setMessage({ type: 'success', text: 'Adresse ajoutée avec succès !' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur lors de l\'ajout de l\'adresse');
    } finally {
      setUpdating(false);
    }
  };

  const handleDeleteAddress = async (index) => {
    const confirmed = await toast.confirm('Voulez-vous vraiment supprimer cette adresse ?');
    if (!confirmed) return;

    try {
      const newAddresses = client.adresses.filter((_, i) => i !== index);
      // If we deleted the default one and there are others, make the first one default
      if (client.adresses[index].isDefault && newAddresses.length > 0) {
        newAddresses[0].isDefault = true;
      }

      const response = await axios.put(`${API_BASE}/client/auth/profile`, { adresses: newAddresses }, { withCredentials: true });
      setClient(prev => ({ ...prev, ...response.data.user }));
    } catch (err) {
      toast.error('Erreur lors de la suppression');
    }
  };

  const handleSetDefaultAddress = async (index) => {
    try {
      const newAddresses = client.adresses.map((addr, i) => ({
        ...addr,
        isDefault: i === index
      }));

      const response = await axios.put(`${API_BASE}/client/auth/profile`, { adresses: newAddresses }, { withCredentials: true });
      setClient(prev => ({ ...prev, ...response.data.user }));
    } catch (err) {
      toast.error('Erreur lors du changement d\'adresse par défaut');
    }
  };

  // Order Filtering & Expansion State
  const [filterStatus, setFilterStatus] = useState('TOUTES');
  const [expandedOrderId, setExpandedOrderId] = useState(null);

  const filteredOrders = orders
    .filter(order => filterStatus === 'TOUTES' ? true : order.statut === filterStatus)
    .slice(0, 10);

  const getStatusCounts = () => {
    const counts = { TOUTES: orders.length };
    orders.forEach(o => {
      counts[o.statut] = (counts[o.statut] || 0) + 1;
    });
    return counts;
  };

  const statusCounts = getStatusCounts();

  const renderTimeline = (currentStatus) => {
    const steps = [
      { id: 'EN_ATTENTE', label: 'En attente' },
      { id: 'PREPAREE', label: 'Préparée' },
      { id: 'EN_LIVRAISON', label: 'En livraison' },
      { id: 'LIVREE', label: 'Livrée' }
    ];

    if (currentStatus === 'ANNULEE') {
      return (
        <div className="flex items-center justify-center p-6 bg-rose-50 rounded-2xl border border-rose-100">
          <div className="flex items-center gap-3 text-rose-600">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
            <span className="font-black uppercase tracking-widest text-sm">Commande Annulée</span>
          </div>
        </div>
      );
    }

    const currentIndex = steps.findIndex(s => s.id === currentStatus);
    
    return (
      <div className="relative pt-6 pb-10 sm:pt-8 sm:pb-12 px-2 sm:px-4">
        <div className="absolute top-1/2 left-0 w-full h-0.5 sm:h-1 bg-gray-100 -translate-y-1/2"></div>
        <div 
          className="absolute top-1/2 left-0 h-0.5 sm:h-1 bg-blue-600 -translate-y-1/2 transition-all duration-1000" 
          style={{ width: `${(Math.max(0, currentIndex) / (steps.length - 1)) * 100}%` }}
        ></div>
        
        <div className="relative flex justify-between">
          {steps.map((step, idx) => {
            const isCompleted = idx < currentIndex;
            const isCurrent = idx === currentIndex;
            const isPast = idx <= currentIndex;

            return (
              <div key={step.id} className="flex flex-col items-center">
                <div className={`w-6 h-6 sm:w-8 sm:h-8 rounded-full border-[3px] sm:border-4 flex items-center justify-center transition-all duration-500 z-10 ${
                  isCompleted ? 'bg-green-500 border-green-100' : 
                  isCurrent ? 'bg-blue-600 border-blue-100 scale-110 sm:scale-125 shadow-lg shadow-blue-200' : 
                  'bg-white border-gray-100'
                }`}>
                  {isCompleted ? (
                    <svg className="w-3 h-3 sm:w-4 sm:h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                  ) : isCurrent ? (
                    <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-white rounded-full animate-pulse"></div>
                  ) : null}
                </div>
                <span className={`absolute mt-8 sm:mt-10 text-[8px] sm:text-[10px] font-black uppercase tracking-tighter whitespace-nowrap ${isPast ? 'text-slate-900' : 'text-gray-400'}`}>
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'LIVREE': return 'bg-[#ECFDF5] text-[#059669]';
      case 'EN_LIVRAISON': return 'bg-[#EFF6FF] text-[#2563EB]';
      case 'PREPAREE': return 'bg-[#FFFBEB] text-[#D97706]';
      case 'EN_ATTENTE': return 'bg-[#F1F5F9] text-[#475569]';
      case 'ANNULEE': return 'bg-[#FEF2F2] text-[#DC2626]';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const formatPrice = (price) => {
    return parseFloat(price || 0).toFixed(3).replace('.', ',');
  };

  // Replace original orders rendering block
  const renderOrdersTab = () => (
    <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6 mb-6 sm:mb-8">
        <h2 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight">Historique</h2>
        
        {/* Status Filters */}
        <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
          {['TOUTES', 'EN_ATTENTE', 'PREPAREE', 'EN_LIVRAISON', 'LIVREE', 'ANNULEE'].map(status => {
            const count = statusCounts[status] || 0;
            if (status !== 'TOUTES' && count === 0) return null;
            
            return (
              <button
                key={status}
                onClick={() => setFilterStatus(status)}
                className={`flex-shrink-0 px-6 py-2.5 rounded-full text-[11px] font-black uppercase tracking-wider transition-all flex items-center gap-3 border-2 ${
                  filterStatus === status 
                    ? 'bg-[#0F172A] text-white border-[#0F172A]' 
                    : 'bg-white text-[#64748B] border-gray-100 hover:border-gray-200'
                }`}
              >
                {status === 'TOUTES' ? 'Toutes' : status.replace('_', ' ')}
                <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                  filterStatus === status ? 'bg-white/20 text-white' : 'bg-[#F1F5F9] text-[#64748B]'
                }`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {loadingOrders ? (
        <div className="space-y-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-32 w-full skeleton-pulse rounded-[32px]"></div>
          ))}
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white rounded-[40px] p-16 border border-gray-100 text-center shadow-xl shadow-gray-100/50">
          <div className="w-24 h-24 bg-gray-50 rounded-[32px] flex items-center justify-center mx-auto mb-8">
            <svg className="w-12 h-12 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" /></svg>
          </div>
          <h3 className="text-xl font-black text-slate-900 mb-2 uppercase">Aucune commande trouvée</h3>
          <p className="text-gray-400 font-medium mb-10 max-w-xs mx-auto leading-relaxed">
            {filterStatus === 'TOUTES' 
              ? "Vous n'avez pas encore passé de commande sur notre boutique."
              : `Aucune commande avec le statut "${filterStatus.replace('_', ' ')}".`}
          </p>
          <a href="/" className="inline-flex items-center gap-3 px-10 py-4 bg-slate-900 text-white rounded-2xl font-black text-sm hover:bg-slate-800 transition-all active:scale-95 shadow-xl shadow-slate-200">
            Commencer mes achats
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
          </a>
        </div>
      ) : (
        <div className="space-y-6">
          {filteredOrders.map((order) => (
            <div 
              key={order._id} 
              className={`bg-white rounded-[40px] shadow-sm border transition-all duration-300 overflow-hidden ${
                expandedOrderId === order._id ? 'ring-2 ring-[#0F172A] border-transparent shadow-xl' : 'border-gray-100 hover:border-gray-200 hover:shadow-md'
              }`}
            >
                {/* Header / Summary Card */}
              <div 
                className="p-6 sm:p-10 cursor-pointer group"
                onClick={() => setExpandedOrderId(expandedOrderId === order._id ? null : order._id)}
              >
                <div className="flex flex-wrap justify-between items-center gap-8">
                  <div className="flex items-center gap-6">
                    <div className="w-16 h-16 bg-[#F8FAFC] rounded-[24px] flex items-center justify-center text-[#94A3B8] group-hover:bg-[#0F172A] group-hover:text-white transition-all duration-500 shadow-inner">
                      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" /></svg>
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-base sm:text-2xl font-black text-[#0F172A] tracking-tight">
                          {order.id_formate || `CMD-${String(order.numero_commande || '').padStart(4, '0')}`}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${getStatusColor(order.statut)}`}>
                          {order.statut.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm font-bold text-[#94A3B8]">
                        {new Date(order.date_commande).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-start w-full sm:w-auto gap-4 sm:gap-20">
                    <div className="hidden md:block text-right">
                      <p className="text-[10px] font-black text-[#94A3B8] uppercase tracking-[0.2em] mb-1">Articles</p>
                      <p className="text-lg font-black text-[#475569]">
                        {order.lignesCommande.reduce((acc, l) => acc + l.quantite, 0)} items
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[9px] sm:text-[10px] font-black text-[#94A3B8] uppercase tracking-[0.2em] mb-1">Total</p>
                      <p className="text-xl sm:text-4xl font-black text-[#0F172A] tracking-tighter">
                        {formatPrice(order.total || 0)} <span className="text-[10px] sm:text-sm font-bold">DT</span>
                      </p>
                    </div>
                    <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center bg-[#F8FAFC] text-[#94A3B8] transition-all duration-500 ${expandedOrderId === order._id ? 'rotate-180 bg-[#0F172A] text-white shadow-lg' : 'group-hover:bg-gray-100 group-hover:text-[#475569]'}`}>
                      <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 9l-7 7-7-7" /></svg>
                    </div>
                  </div>
                </div>
              </div>

              {/* Detail Panel */}
              {expandedOrderId === order._id && (
                <div className="border-t border-gray-50 bg-gray-50/30 p-8 space-y-10 animate-in slide-in-from-top-4 duration-500">
                  
                  {/* Progress Timeline */}
                  <div className="max-w-2xl mx-auto">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-4 text-center">Suivi de la commande</p>
                    {renderTimeline(order.statut)}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                    {/* Items List */}
                    <div className="lg:col-span-2 space-y-4">
                      <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2">Détail des produits</p>
                      <div className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-sm">
                        {order.lignesCommande.map((ligne, idx) => (
                          <div key={idx} className={`flex items-center gap-6 p-4 ${idx !== order.lignesCommande.length - 1 ? 'border-b border-gray-50' : ''}`}>
                            <a href={`/product/${ligne.produit?._id}`} className="w-20 h-20 bg-gray-50 rounded-2xl flex-shrink-0 p-3 hover:bg-white transition-all border border-transparent hover:border-gray-100 shadow-inner">
                              <img src={getImageUrl(ligne.produit?.image)} alt={ligne.produit?.nom} className="w-full h-full object-contain" />
                            </a>
                            <div className="flex-1">
                              <a href={`/product/${ligne.produit?._id}`} className="text-sm font-black text-slate-900 hover:text-blue-600 transition-colors block mb-1">
                                {ligne.produit?.nom}
                              </a>
                              <div className="flex items-center gap-3">
                                <span className="text-[10px] font-black px-2 py-1 bg-gray-100 text-gray-500 rounded-lg">Qté: {ligne.quantite}</span>
                                {ligne.lot && (
                                  <span className="text-[10px] font-black px-2 py-1 bg-amber-50 text-amber-600 rounded-lg">Lot: {ligne.lot.nom}</span>
                                )}
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-xs font-bold text-gray-400 mb-1">{formatPrice(ligne.prix_unitaire)} DT</p>
                              <p className="text-sm font-black text-slate-900">{formatPrice(ligne.prix_unitaire * ligne.quantite)} DT</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Delivery Info */}
                    <div className="space-y-4">
                      <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2">Livraison</p>
                      <div className="bg-slate-900 text-white rounded-3xl p-6 shadow-xl shadow-slate-200">
                        <div className="flex items-center gap-3 mb-6">
                          <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center">
                            <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                          </div>
                          <div>
                            <p className="text-[9px] font-black text-slate-400 uppercase">Adresse de livraison</p>
                            <p className="text-xs font-bold">{order.adresse_livraison?.prenom} {order.adresse_livraison?.nom}</p>
                          </div>
                        </div>
                        <div className="space-y-2 text-xs font-medium text-slate-300 leading-relaxed italic">
                          <p>{order.adresse_livraison?.rue}</p>
                          <p>{order.adresse_livraison?.localite}, {order.adresse_livraison?.delegation}</p>
                          <p>{order.adresse_livraison?.gouvernorat} {order.adresse_livraison?.codePostal}</p>
                          <p className="pt-2 flex items-center gap-2 text-white not-italic font-black">
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                            {order.adresse_livraison?.telephone}
                          </p>
                        </div>
                      </div>

                      {/* Summary Card */}
                      <div className="bg-white rounded-3xl border border-gray-100 p-6 space-y-3">
                        <div className="flex justify-between text-[10px] font-bold text-gray-500 uppercase">
                          <span>Sous-total</span>
                          <span>{formatPrice(order.sousTotal || (order.total - (order.fraisLivraison || 8) + (order.codePromo?.reduction || 0) + (order.fidelite?.reduction || 0)))} DT</span>
                        </div>
                        <div className="flex justify-between text-[10px] font-bold text-gray-500 uppercase">
                          <span>Livraison</span>
                          <span>{formatPrice(order.fraisLivraison !== undefined ? order.fraisLivraison : 8)} DT</span>
                        </div>
                        
                        {order.codePromo && (
                          <div className="flex justify-between text-[10px] font-bold text-emerald-600 uppercase">
                            <span>Code Promo ({order.codePromo.code})</span>
                            <span>-{formatPrice(order.codePromo.reduction)} DT</span>
                          </div>
                        )}

                        {order.fidelite?.reduction > 0 && (
                          <div className="flex justify-between text-[10px] font-bold text-amber-600 uppercase">
                            <span>Points Fidélité (-{order.fidelite.pointsUtilises} pts)</span>
                            <span>-{formatPrice(order.fidelite.reduction)} DT</span>
                          </div>
                        )}

                        <div className="pt-3 border-t border-gray-50 flex justify-between items-end">
                          <span className="text-[10px] font-black text-slate-900 uppercase">Total payé</span>
                          <span className="text-xl font-black text-slate-900">{formatPrice(order.total || 0)} DT</span>
                        </div>
                      </div>

                      {order.statut === 'LIVREE' && (
                        <button
                          onClick={async (e) => {
                            e.stopPropagation();
                            const confirmed = await toast.confirm("Avez-vous bien reçu tous vos articles ?");
                            if (confirmed) {
                              try {
                                await axios.patch(`${API_BASE}/commandes/${order._id}/confirmer-reception`, {}, { withCredentials: true });
                                toast.success("Merci ! Votre réception est confirmée. Gagnez des points en laissant un avis !");
                                fetchOrders();
                                fetchLoyaltyPoints();
                              } catch (err) {
                                toast.error("Erreur lors de la confirmation");
                              }
                            }
                          }}
                          className="w-full mt-4 py-4 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl font-black text-sm transition-all shadow-lg shadow-emerald-100 flex items-center justify-center gap-3"
                        >
                          <span>✅</span>
                          Confirmer la réception
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderPointsTab = () => (
    <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
      <div className="flex items-center justify-between gap-6">
        <h2 className="text-3xl font-black text-slate-900 tracking-tight">Programme de Fidélité</h2>
        <div className={`px-6 py-2 rounded-2xl font-black text-sm uppercase tracking-widest ${
          loyaltyData?.niveau === 'GOLD' ? 'bg-amber-100 text-amber-600 border border-amber-200' :
          loyaltyData?.niveau === 'SILVER' ? 'bg-slate-100 text-slate-500 border border-slate-200' :
          'bg-orange-50 text-orange-600 border border-orange-100'
        }`}>
          Niveau {loyaltyData?.niveau || 'BRONZE'}
        </div>
      </div>

      {loadingPoints ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="h-64 w-full skeleton-pulse rounded-[40px]"></div>
            <div className="h-64 w-full skeleton-pulse rounded-[40px]"></div>
          </div>
        </div>
      ) : (
        <>
          {/* Points Summary Card */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-gradient-to-br from-amber-400 to-amber-600 rounded-[40px] p-10 text-white shadow-2xl shadow-amber-100 relative overflow-hidden group">
              <div className="relative z-10">
                <p className="text-[10px] font-black uppercase tracking-[0.3em] opacity-80 mb-2">Solde actuel</p>
                <div className="flex items-baseline gap-3">
                  <h3 className="text-6xl font-black tracking-tighter">{loyaltyData?.points || 0}</h3>
                  <span className="text-xl font-bold opacity-80">points</span>
                </div>
                <div className="mt-8 pt-8 border-t border-white/20">
                  <p className="text-xs font-bold opacity-90 mb-1">Valeur estimée en réduction</p>
                  <p className="text-3xl font-black">{loyaltyData?.valeurEnDT || '0,000'} DT</p>
                </div>
              </div>
              <div className="absolute -right-10 -bottom-10 text-[180px] opacity-10 rotate-12 group-hover:rotate-0 transition-transform duration-700">⭐</div>
            </div>

            <div className="bg-white rounded-[40px] p-10 border border-gray-100 shadow-xl shadow-gray-100/50 flex flex-col justify-center">
              <h4 className="text-xl font-black text-slate-900 mb-6 uppercase tracking-tight">Comment ça marche ?</h4>
              <ul className="space-y-4">
                {[
                  { icon: '🛒', text: `Gagnez ${loyaltyData?.config?.pointsParDT || 10} pts pour chaque 1 DT dépensé` },
                  { icon: '✍️', text: `Gagnez ${loyaltyData?.config?.pointsParAvis || 50} pts par avis produit` },
                  { icon: '🎁', text: 'Utilisez vos points pour payer vos commandes' },
                  { icon: '🚀', text: 'Passez aux niveaux supérieurs pour des bonus' }
                ].map((item, i) => (
                  <li key={i} className="flex items-center gap-4 group">
                    <span className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center text-xl group-hover:bg-amber-50 transition-colors">{item.icon}</span>
                    <span className="text-sm font-bold text-gray-600">{item.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Points History */}
          <div className="bg-white rounded-[40px] border border-gray-100 shadow-xl shadow-gray-100/50 overflow-hidden">
            <div className="p-8 border-b border-gray-50 flex items-center justify-between">
              <h4 className="font-black text-slate-900 uppercase tracking-widest text-sm">Historique des points</h4>
            </div>
            <div className="divide-y divide-gray-50">
              {loyaltyData?.historique?.length > 0 ? (
                loyaltyData.historique.map((entry, i) => (
                  <div key={i} className="p-6 flex items-center justify-between hover:bg-gray-50/50 transition-colors">
                    <div className="flex items-center gap-5">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl ${
                        entry.type === 'GAIN' ? 'bg-green-50 text-green-500' : 'bg-rose-50 text-rose-500'
                      }`}>
                        {entry.type === 'GAIN' ? '📈' : '📉'}
                      </div>
                      <div>
                        <p className="text-sm font-black text-slate-900 mb-0.5">{entry.description}</p>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                          {new Date(entry.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                    <div className={`text-lg font-black ${entry.type === 'GAIN' ? 'text-green-500' : 'text-rose-500'}`}>
                      {entry.type === 'GAIN' ? '+' : '-'}{entry.points}
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-20 text-center text-gray-300 font-bold italic">
                  Aucun mouvement de points pour le moment.
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );

  if (loading) {
    return (
      <div className="marketplace-body min-h-screen bg-gray-50 flex flex-col">
        <MarketplaceNavbar />
        <div className="flex-grow">
          <ProfileSkeleton />
        </div>
        <MarketplaceFooter />
      </div>
    );
  }

  if (!client) {
    return (
      <div className="marketplace-body min-h-screen bg-gray-50 flex flex-col">
        <MarketplaceNavbar />
        <div className="flex-grow flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-[40px] p-12 border border-gray-100 text-center shadow-xl shadow-gray-100/50">
            <div className="w-24 h-24 bg-rose-50 rounded-[32px] flex items-center justify-center mx-auto mb-8">
              <svg className="w-12 h-12 text-rose-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m0 0v2m0-2h2m-2 0H10m11-3V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2h11l4 4V12z" />
              </svg>
            </div>
            <h3 className="text-2xl font-black text-slate-900 mb-4 uppercase">Session expirée</h3>
            <p className="text-gray-500 font-medium mb-10 leading-relaxed">
              Veuillez vous connecter pour accéder à votre profil et suivre vos commandes.
            </p>
            <a 
              href="/login" 
              className="block w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-sm hover:bg-slate-800 transition-all active:scale-95 shadow-xl shadow-slate-200"
            >
              Se connecter
            </a>
          </div>
        </div>
        <MarketplaceFooter />
      </div>
    );
  }

  return (
    <div className="marketplace-body min-h-screen bg-gray-50 flex flex-col font-sans">
      <MarketplaceNavbar />

      <main className="flex-grow pb-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
        {/* Profile Header */}
        <div className="bg-white rounded-[24px] sm:rounded-3xl shadow-xl overflow-hidden border border-gray-100 mb-6 sm:mb-8 p-6 sm:p-8 flex flex-col md:flex-row items-center gap-6 sm:gap-8 animate-in fade-in slide-in-from-top-4 duration-700">
          <div className="relative">
            <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-2xl sm:rounded-3xl bg-slate-50 border-4 border-white shadow-lg overflow-hidden flex items-center justify-center">
              {client.profileImage ? (
                <img src={getImageUrl(client.profileImage)} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <span className="text-5xl font-black text-slate-200">
                  {client.prenom?.[0] || client.nom?.[0] || 'U'}
                </span>
              )}
            </div>
          </div>

          <div className="text-center md:text-left flex-1">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-900 mb-2">
              {(client.userType === 'pdv' || client.role === 'pdv') ? client.nom : (client.prenom ? `${client.prenom} ${client.nom || ''}` : client.email.split('@')[0])}
            </h1>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-gray-500 font-bold text-sm">
              <span className="flex items-center gap-1.5">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                {client.email}
              </span>
              <span className="w-1 h-1 bg-gray-300 rounded-full hidden sm:block"></span>
              <span className="flex items-center gap-1.5 uppercase tracking-wider text-slate-600 bg-slate-100 px-3 py-1 rounded-full text-[10px]">
                {(client.userType === 'pdv' || client.role === 'pdv') ? 'Compte Point de Vente' : 'Compte Client Particulier'}
              </span>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="bg-gray-50 p-3 sm:p-4 rounded-xl sm:rounded-2xl border border-gray-100 text-center">
              <p className="text-[8px] sm:text-[10px] uppercase font-black text-gray-400 mb-1">Commandes</p>
              <p className="text-xl sm:text-2xl font-black text-slate-900">{client.nombreCommandes || orders.length}</p>
            </div>
          </div>
        </div>

        {/* Tabs Content */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar Tabs (Horizontal scroll on mobile) */}
          <div className="lg:col-span-1 flex lg:flex-col gap-2 overflow-x-auto no-scrollbar pb-2 lg:pb-0">
            <button
              onClick={() => setActiveTab('orders')}
              className={`flex-shrink-0 lg:w-full flex items-center gap-3 lg:gap-4 px-5 lg:px-6 py-3 lg:py-4 rounded-xl lg:rounded-2xl font-black text-xs lg:text-sm transition-all ${activeTab === 'orders' ? 'bg-slate-900 text-white shadow-lg lg:shadow-xl shadow-slate-100' : 'bg-white text-gray-500 hover:bg-gray-100'}`}
            >
              <svg className="w-5 h-5 hidden lg:block" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" /></svg>
              Mes Commandes
            </button>
            {(client.userType === 'client' || client.role === 'client') && (
              <button
                onClick={() => setActiveTab('points')}
                className={`flex-shrink-0 lg:w-full flex items-center gap-3 lg:gap-4 px-5 lg:px-6 py-3 lg:py-4 rounded-xl lg:rounded-2xl font-black text-xs lg:text-sm transition-all ${activeTab === 'points' ? 'bg-amber-500 text-white shadow-lg lg:shadow-xl shadow-amber-100' : 'bg-white text-gray-500 hover:bg-gray-100'}`}
              >
                <span className="text-lg">⭐</span>
                Mes Points
              </button>
            )}
            <button
              onClick={() => setActiveTab('info')}
              className={`flex-shrink-0 lg:w-full flex items-center gap-3 lg:gap-4 px-5 lg:px-6 py-3 lg:py-4 rounded-xl lg:rounded-2xl font-black text-xs lg:text-sm transition-all ${activeTab === 'info' ? 'bg-slate-900 text-white shadow-lg lg:shadow-xl shadow-slate-100' : 'bg-white text-gray-500 hover:bg-gray-100'}`}
            >
              <svg className="w-5 h-5 hidden lg:block" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
              Mes Infos
            </button>
          </div>

          <div className="lg:col-span-3">
            {activeTab === 'orders' ? renderOrdersTab() : 
             activeTab === 'points' ? renderPointsTab() : (
              <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
                <h2 className="text-2xl font-black text-slate-900 mb-6">Mes Informations</h2>

                <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-8">
                  {message && (
                    <div className={`mb-6 p-4 rounded-2xl flex items-center gap-3 ${message.type === 'success' ? 'bg-green-50 text-green-700 border border-green-100' : 'bg-red-50 text-red-700 border border-red-100'}`}>
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                      <span className="text-sm font-bold">{message.text}</span>
                    </div>
                  )}

                  <form onSubmit={handleUpdateProfile} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {client?.userType === 'pdv' || client?.role === 'pdv' ? (
                        <>
                          <div className="space-y-2">
                            <label className="text-xs font-black text-gray-400 uppercase ml-1">Nom du Magasin</label>
                            <input
                              type="text"
                              value={formData.nom}
                              onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                              className="w-full px-5 py-4 bg-gray-50 border border-slate-200 rounded-2xl focus:bg-white focus:ring-4 focus:ring-slate-100 transition-all outline-none font-bold text-gray-700"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-xs font-black text-gray-400 uppercase ml-1">Nom du Responsable</label>
                            <input
                              type="text"
                              value={formData.responsable_nom}
                              onChange={(e) => setFormData({ ...formData, responsable_nom: e.target.value })}
                              className="w-full px-5 py-4 bg-gray-50 border border-slate-200 rounded-2xl focus:bg-white focus:ring-4 focus:ring-slate-100 transition-all outline-none font-bold text-gray-700"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-xs font-black text-gray-400 uppercase ml-1">Adresse du Magasin</label>
                            <input
                              type="text"
                              value={formData.adresse}
                              onChange={(e) => setFormData({ ...formData, adresse: e.target.value })}
                              className="w-full px-5 py-4 bg-gray-50 border border-slate-200 rounded-2xl focus:bg-white focus:ring-4 focus:ring-slate-100 transition-all outline-none font-bold text-gray-700"
                            />
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="space-y-2">
                            <label className="text-xs font-black text-gray-400 uppercase ml-1">Prénom</label>
                            <input
                              type="text"
                              value={formData.prenom}
                              onChange={(e) => setFormData({ ...formData, prenom: e.target.value })}
                              className="w-full px-5 py-4 bg-gray-50 border border-slate-200 rounded-2xl focus:bg-white focus:ring-4 focus:ring-slate-100 transition-all outline-none font-bold text-gray-700"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-xs font-black text-gray-400 uppercase ml-1">Nom</label>
                            <input
                              type="text"
                              value={formData.nom}
                              onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                              className="w-full px-5 py-4 bg-gray-50 border border-slate-200 rounded-2xl focus:bg-white focus:ring-4 focus:ring-slate-100 transition-all outline-none font-bold text-gray-700"
                            />
                          </div>
                        </>
                      )}
                      <div className="space-y-2">
                        <label className="text-xs font-black text-gray-400 uppercase ml-1">Email (Non modifiable)</label>
                        <input
                          type="email"
                          disabled
                          value={client.email}
                          className="w-full px-5 py-4 bg-gray-100 border border-slate-200 rounded-2xl font-bold text-gray-400 cursor-not-allowed"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-black text-gray-400 uppercase ml-1">Téléphone</label>
                        <input
                          type="tel"
                          value={formData.telephone}
                          onChange={(e) => setFormData({ ...formData, telephone: e.target.value })}
                          className="w-full px-5 py-4 bg-gray-50 border border-slate-200 rounded-2xl focus:bg-white focus:ring-4 focus:ring-slate-100 transition-all outline-none font-bold text-gray-700"
                        />
                      </div>

                      {/* Map for B2B PDV and B2C Client Profile Edit */}
                      <div className="col-span-1 md:col-span-2 space-y-3">
                        <label className="block text-xs font-black text-gray-400 uppercase ml-1">
                          {client?.userType === 'pdv' || client?.role === 'pdv' ? "Localisation du Magasin sur la Carte" : "Localisation de Livraison par Défaut sur la Carte"}
                        </label>
                        <div className="rounded-2xl overflow-hidden border border-slate-200">
                          <LocationPicker 
                            initialPosition={formData.latitude && formData.longitude ? { latitude: Number(formData.latitude), longitude: Number(formData.longitude) } : null}
                            onChange={(coords) => {
                              setFormData(prev => {
                                const plusCode = getShortPlusCode(Number(coords.latitude), Number(coords.longitude));
                                const suffix = coords.governorate ? ` ${coords.governorate}` : '';
                                let newAddr = prev.adresse || '';
                                if (!newAddr || newAddr === 'Point sur la carte' || newAddr === 'Sélectionné sur la carte') {
                                  newAddr = `📍 ${plusCode}${suffix}`;
                                } else if (!newAddr.includes('+')) {
                                  newAddr = `${newAddr} (📍 ${plusCode}${suffix})`;
                                }
                                return {
                                  ...prev,
                                  latitude: coords.latitude.toString(),
                                  longitude: coords.longitude.toString(),
                                  adresse: newAddr
                                };
                              });
                            }}
                          />
                        </div>
                        {formData.latitude && formData.longitude && (
                          <p className="text-[10px] font-black text-green-600 uppercase tracking-widest font-mono">✓ Position : {formData.latitude}, {formData.longitude}</p>
                        )}
                      </div>
                    </div>

                    <div className="pt-4">
                      <button
                        type="submit"
                        disabled={updating}
                        className="px-10 py-4 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-black text-lg transition-all shadow-xl shadow-slate-100 disabled:opacity-70 active:scale-95"
                      >
                        {updating ? 'Enregistrement...' : 'Sauvegarder les modifications'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        </div>
        </div>
      </main>
      <MarketplaceFooter />
    </div>
  );
};

export default ClientProfilePage;
