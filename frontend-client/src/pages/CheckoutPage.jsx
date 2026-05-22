import React, { useState, useMemo, useEffect } from 'react';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import { useToast } from '../contexts/ToastContext';
import axios from 'axios';
import MarketplaceNavbar from '../components/MarketplaceNavbar';
import MarketplaceFooter from '../components/MarketplaceFooter';
import CheckoutSkeleton from '../components/skeletons/CheckoutSkeleton';
import { getImageUrl } from '../utils/imageUtils';
import configService from '../services/configService';
import codePromoService from '../services/codePromoService';
import { useLoading } from '../contexts/LoadingContext';
import { loadStripe } from '@stripe/stripe-js';
import { Elements } from '@stripe/react-stripe-js';
import StripeCheckoutForm from '../components/StripeCheckoutForm';
import LocationPicker from '../components/common/LocationPicker';
import { getShortPlusCode } from '../utils/plusCodeUtils';

// Safely load Stripe only if the publishable key is present to prevent runtime crashes when the key is missing or env is not restarted
const stripePromise = process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY 
  ? loadStripe(process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY) 
  : null;

const CheckoutPage = () => {
  const { 
    cartItems, cartTotal, cartCount, clearCart, removeFromCart, updateQuantity, calculateItemTotal,
    appliedPromo, setAppliedPromo, promoDiscount, finalTotal, clearPromo, minOrderAmount, isBelowMinimum, deliveryFee 
  } = useCart();
  const { user: client, setUser: setClient, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const { startLoading, stopLoading } = useLoading();
  const navigate = useNavigate();

  // Payment states
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [stripeClientSecret, setStripeClientSecret] = useState(null);
  const [stripeTotalEur, setStripeTotalEur] = useState(0);

  // Loyalty Points State
  const [pointsToUse, setPointsToUse] = useState(0);
  const [loyaltyInfo, setLoyaltyInfo] = useState(null);
  const [loadingPoints, setLoadingPoints] = useState(false);
  
  // Promo Code State
  const [promoInput, setPromoInput] = useState('');
  const [promoLoading, setPromoLoading] = useState(false);
  const [promoError, setPromoError] = useState('');




  // Get today's date in YYYY-MM-DD format
  const todayStr = new Date().toISOString().split('T')[0];

  // If all today's slots are already past, default to tomorrow
  const getInitialDeliveryDate = () => {
    const currentHour = new Date().getHours();
    // Latest slot starts at 17:00, so if currentHour >= 17 no slots left today
    if (currentHour >= 17) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      return tomorrow.toISOString().split('T')[0];
    }
    return todayStr;
  };

  // Form states
  const [deliveryDate, setDeliveryDate] = useState(getInitialDeliveryDate);
  const [timeSlot, setTimeSlot] = useState('');
  const [specialRequest, setSpecialRequest] = useState('');
  
  const [address, setAddress] = useState(() => {
    // Initial pre-fill if client is already loaded
    if (client) {
      const isPDV = client.userType === 'pdv';
      const userAdresses = client.adresses || [];
      const defaultAddr = userAdresses.find(a => a.isDefault) || userAdresses[0];
      return {
        email: client.email || '',
        firstName: isPDV ? (client.responsable_nom || '') : (client.prenom || client.firstName || ''),
        lastName: client.nom || client.lastName || '',
        phone: client.telephone || client.phone || '',
        governorate: defaultAddr?.gouvernorat || '',
        delegation: isPDV ? (defaultAddr?.delegation || '') : '',
        locality: isPDV ? (defaultAddr?.localite || '') : '',
        zip: isPDV ? (defaultAddr?.codePostal || '') : '',
        street: isPDV ? (client.adresse || '') : (defaultAddr?.rue || '')
      };
    }
    return {
      email: '',
      firstName: '',
      lastName: '',
      phone: '',
      governorate: '',
      delegation: '',
      locality: '',
      zip: '',
      street: ''
    };
  });

  // Pre-fill from client data whenever client loads or changes
  useEffect(() => {
    if (!client) return;
    console.log('[Checkout] Client object received:', JSON.stringify(client, null, 2));
    
    const isPDV = client.userType === 'pdv';
    const userAdresses = client.adresses || [];
    const defaultAddr = userAdresses.find(a => a.isDefault) || userAdresses[0];

    setAddress(prev => ({
      ...prev,
      email:       client.email       || prev.email,
      firstName:   isPDV ? (client.responsable_nom || '') : (client.prenom || client.firstName || prev.firstName),
      lastName:    client.nom         || client.lastName    || prev.lastName,
      phone:       client.telephone   || client.phone       || prev.phone,
      street:      isPDV ? (client.adresse || '') : (defaultAddr?.rue || prev.street),
      governorate: isPDV ? (defaultAddr?.gouvernorat || prev.governorate) : (defaultAddr?.gouvernorat || prev.governorate || ''),
      delegation:  isPDV ? (defaultAddr?.delegation || prev.delegation) : '',
      locality:    isPDV ? (defaultAddr?.localite || prev.locality) : '',
      zip:         isPDV ? (defaultAddr?.codePostal || prev.zip) : '',
      latitude:    isPDV ? (client.latitude || prev.latitude) : (defaultAddr?.latitude || prev.latitude),
      longitude:   isPDV ? (client.longitude || prev.longitude) : (defaultAddr?.longitude || prev.longitude),
    }));
  }, [client]);

  useEffect(() => {
    const fetchLoyalty = async () => {
      if (client) {
        try {
          setLoadingPoints(true);
          const res = await axios.get(`${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/points/me`, { withCredentials: true });
          setLoyaltyInfo(res.data);
        } catch (err) {
          console.error("Error fetching loyalty points:", err);
        } finally {
          setLoadingPoints(false);
        }
      }
    };
    fetchLoyalty();
  }, [client]);



  const timeSlots = [
    "10:00 - 11:00", "11:00 - 12:00", "12:00 - 13:00", "13:00 - 14:00",
    "14:00 - 15:00", "15:00 - 16:00", "16:00 - 17:00", "17:00 - 18:00"
  ];

  // Filter time slots if the selected date is today
  const getAvailableSlots = () => {
    if (deliveryDate !== todayStr) return timeSlots;
    
    const currentHour = new Date().getHours();
    return timeSlots.filter(slot => {
      const slotStartHour = parseInt(slot.split(':')[0]);
      return slotStartHour > currentHour;
    });
  };

  const availableSlots = getAvailableSlots();

  const totalToPay = cartTotal + deliveryFee;

  const formatPrice = (price) => {
    return parseFloat(price).toFixed(3).replace('.', ',');
  };

  const [isSubmitting, setIsSubmitting] = useState(false);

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
    toast.info("Code promo retiré");
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <MarketplaceNavbar />
        <CheckoutSkeleton />
        <MarketplaceFooter />
      </div>
    );
  }

  const handleStripePaymentConfirm = async (paymentIntentId) => {
    startLoading("Enregistrement de votre commande...");
    setIsSubmitting(true);
    try {
      const response = await axios.post(`${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/payment/confirm`, {
        paymentIntentId,
        items: cartItems,
        adresse_livraison: address,
        codePromo: appliedPromo ? { code: appliedPromo.code } : null,
        pointsUtilises: pointsToUse,
        note_client: specialRequest,
        fraisLivraison: deliveryFee,
        planification: { date: deliveryDate, creneau: timeSlot }
      }, { withCredentials: true });

      toast.success('Paiement et commande validés !');
      clearCart();
      clearPromo();

      if (response.data.user) {
        setClient(prev => ({
          ...prev,
          ...response.data.user,
          nom: response.data.user.nom,
          prenom: response.data.user.prenom
        }));
      }

      setStripeClientSecret(null);
      navigate(`/order-success/${response.data.commandeId}`);
    } catch (err) {
      const errorMsg = err.response?.data?.message || "Une erreur est survenue lors de la confirmation.";
      toast.error(errorMsg);
    } finally {
      setIsSubmitting(false);
      stopLoading();
    }
  };

  const handleOrder = async () => {
    if (!address.email || !address.phone) {
      toast.warning('Veuillez remplir votre email et votre numéro de téléphone.');
      return;
    }

    // Obtain final coordinates
    const finalLat = address.latitude || (client?.userType === 'client' 
      ? (client.adresses?.find(a => a.isDefault)?.latitude || client.adresses?.[0]?.latitude) 
      : client.latitude);
    const finalLng = address.longitude || (client?.userType === 'client' 
      ? (client.adresses?.find(a => a.isDefault)?.longitude || client.adresses?.[0]?.longitude) 
      : client.longitude);

    if (!finalLat || !finalLng) {
      toast.warning('Veuillez désigner précisément votre adresse de livraison sur la carte.');
      return;
    }

    let finalStreet = address.street;
    if (finalLat && finalLng && (!finalStreet || finalStreet === 'Point sur la carte')) {
      const plusCode = getShortPlusCode(Number(finalLat), Number(finalLng));
      if (plusCode) {
        const gov = address.governorate && address.governorate !== 'Sélectionné sur la carte' ? address.governorate : '';
        finalStreet = `${plusCode}${gov ? ' ' + gov : ''}`;
      }
    }

    // Préparer l'adresse de livraison finale avec les coordonnées
    const finalAddress = {
      ...address,
      governorate: address.governorate || 'Sélectionné sur la carte',
      street: finalStreet || 'Point sur la carte',
      locality: client?.userType === 'pdv' ? (address.locality || '') : '',
      delegation: client?.userType === 'pdv' ? (address.delegation || '') : '',
      zip: client?.userType === 'pdv' ? (address.zip || '') : '',
      latitude: Number(finalLat),
      longitude: Number(finalLng)
    };

    // Only validate if config is loaded
    if (isBelowMinimum) {
      toast.warning(`Le montant minimum pour passer une commande est de ${formatPrice(minOrderAmount)} DT.`);
      return;
    }

    if (paymentMethod === 'CARTE') {
      startLoading("Préparation du paiement sécurisé...");
      setIsSubmitting(true);
      try {
        const response = await axios.post(`${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/payment/create-payment-intent`, {
          items: cartItems,
          codePromo: appliedPromo ? { code: appliedPromo.code } : null,
          pointsUtilises: pointsToUse,
          fraisLivraison: deliveryFee
        }, { withCredentials: true });

        setStripeTotalEur(response.data.totalEur);
        setStripeClientSecret(response.data.clientSecret);
      } catch (err) {
        const errorMsg = err.response?.data?.message || "Impossible d'initier le paiement par carte.";
        toast.error(errorMsg);
      } finally {
        setIsSubmitting(false);
        stopLoading();
      }
      return;
    }

    startLoading("Validation de votre commande...");
    setIsSubmitting(true);
    try {
      const response = await axios.post(`${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/commandes/client`, {
        items: cartItems,
        adresse_livraison: finalAddress,
        total: finalTotal + deliveryFee - (pointsToUse * (loyaltyInfo?.config?.valeurPoint || 0.01)),
        sousTotal: cartTotal,
        fraisLivraison: deliveryFee,
        codePromo: appliedPromo ? { code: appliedPromo.code } : null,
        pointsUtilises: pointsToUse,
        note_client: specialRequest,
        planification: { date: deliveryDate, creneau: timeSlot }
      }, { withCredentials: true });


      toast.success('Commande passée avec succès !');
      clearCart();
      clearPromo();

      if (response.data.user) {
        // Mettre à jour le client dans le contexte avec les nouvelles adresses
        setClient(prev => ({
          ...prev,
          ...response.data.user,
          nom: response.data.user.nom,
          prenom: response.data.user.prenom
        }));
      }

      navigate(`/order-success/${response.data.commandeId}`);
    } catch (err) {
      const errorMsg = err.response?.data?.details 
        ? `${err.response.data.message}: ${err.response.data.details.join(', ')}`
        : (err.response?.data?.message || "Une erreur est survenue lors de la commande.");
      toast.error(errorMsg);
    } finally {
      setIsSubmitting(false);
      stopLoading();
    }
  };

  return (
    <div className="marketplace-body min-h-screen bg-gray-50 flex flex-col font-sans">
      <MarketplaceNavbar />

      <main className="flex-grow py-6 sm:py-12 px-2 sm:px-4 pb-32 lg:pb-12">
        <div className="max-w-7xl mx-auto">
          {/* Page Header */}
          <div className="mb-6 md:mb-12 text-center md:text-left">
            <h1 className="text-xl sm:text-3xl md:text-4xl font-black text-blue-900 mb-2">Finalisation de commande</h1>
            <p className="text-gray-500 font-medium text-xs sm:text-base md:text-lg">Veuillez vérifier vos informations et confirmer votre achat.</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                    {/* Main Content (Left) */}
            <div className="lg:col-span-8 space-y-10">
              
              {/* STEP 1: LIVRAISON */}
              <div className="relative pl-9 sm:pl-12">
                {/* Vertical Line Connector */}
                <div className="absolute left-3.5 sm:left-5 top-10 bottom-0 w-0.5 bg-slate-100 -mb-10"></div>
                
                <div className="absolute left-0 top-0 w-7 h-7 sm:w-10 sm:h-10 bg-white border-2 border-blue-600 text-blue-600 rounded-lg sm:rounded-xl flex items-center justify-center font-bold text-sm sm:text-lg shadow-sm z-10">1</div>
                
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm transition-all hover:shadow-md group">
                  <div className="px-5 sm:px-8 py-4 sm:py-5 border-b border-slate-50 flex items-center justify-between bg-slate-50/30">
                    <div className="flex flex-col">
                      <h2 className="text-lg sm:text-xl font-bold text-blue-950">Livraison</h2>
                      <p className="text-[10px] sm:text-[11px] font-bold text-blue-500 uppercase tracking-wider mt-0.5">Planification</p>
                    </div>
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-blue-50 flex items-center justify-center text-lg sm:text-xl grayscale group-hover:grayscale-0 transition-all hidden sm:flex">🕒</div>
                  </div>
                  <div className="p-5 sm:p-8 flex flex-col sm:grid sm:grid-cols-2 gap-5 sm:gap-8">
                    <div className="space-y-2">
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest px-1">Date de livraison</label>
                      <input 
                        type="date" 
                        value={deliveryDate}
                        min={todayStr}
                        onChange={(e) => {
                          setDeliveryDate(e.target.value);
                          setTimeSlot('');
                        }}
                        className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-100 rounded-xl focus:bg-white focus:border-blue-500 transition-all outline-none font-bold text-slate-700"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest px-1">Créneau horaire</label>
                      <select 
                        value={timeSlot}
                        onChange={(e) => setTimeSlot(e.target.value)}
                        className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-100 rounded-xl focus:bg-white focus:border-blue-500 transition-all outline-none font-bold text-slate-700 cursor-pointer"
                        disabled={availableSlots.length === 0}
                      >
                        <option value="">
                          {availableSlots.length === 0 ? "Aucun créneau disponible" : "Choisir l'heure..."}
                        </option>
                        {availableSlots.map(slot => (
                          <option key={slot} value={slot}>{slot}</option>
                        ))}
                      </select>
                      {availableSlots.length === 0 && (
                        <p className="text-[10px] font-bold text-amber-600 bg-amber-50 p-2 rounded-lg border border-amber-100">
                          💡 Choisissez une date ultérieure pour voir les créneaux.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* STEP 2: RÉCAPITULATIF PRODUITS */}
              <div className="relative pl-9 sm:pl-12">
                {/* Vertical Line Connector */}
                <div className="absolute left-3.5 sm:left-5 top-10 bottom-0 w-0.5 bg-slate-100 -mb-10"></div>

                <div className="absolute left-0 top-0 w-7 h-7 sm:w-10 sm:h-10 bg-white border-2 border-blue-600 text-blue-600 rounded-lg sm:rounded-xl flex items-center justify-center font-bold text-sm sm:text-lg shadow-sm z-10">2</div>
                
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden transition-all hover:shadow-md group">
                  <div className="px-5 sm:px-8 py-4 sm:py-5 border-b border-slate-50 flex items-center justify-between bg-slate-50/30">
                    <div className="flex flex-col">
                      <h2 className="text-lg sm:text-xl font-bold text-blue-950">Articles</h2>
                      <p className="text-[10px] sm:text-[11px] font-bold text-blue-500 uppercase tracking-wider mt-0.5">Vérification de votre panier</p>
                    </div>
                    <span className="bg-blue-600 text-white text-[9px] sm:text-[10px] font-black px-2.5 sm:px-4 py-1 sm:py-1.5 rounded-full uppercase tracking-wider shadow-sm shadow-blue-100">{cartCount} <span className="hidden sm:inline">articles</span></span>
                  </div>
                  
                  <div className="p-3 sm:p-6 space-y-3 sm:space-y-4">
                    {cartItems.map((item) => (
                      <div key={item.cartItemId || item._id} className="group p-3 sm:p-4 bg-slate-50/30 rounded-xl sm:rounded-2xl border border-slate-100 hover:border-blue-200 hover:bg-white transition-all flex items-center gap-3 sm:gap-5">
                        <div className="w-12 h-12 sm:w-16 sm:h-16 bg-white rounded-lg sm:rounded-xl overflow-hidden flex-shrink-0 border border-slate-100 shadow-sm p-1 transition-transform group-hover:scale-105">
                          <img 
                            src={getImageUrl(item.image) || 'https://via.placeholder.com/150'} 
                            alt={item.nom}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className="text-[8px] sm:text-[9px] font-black text-blue-500 uppercase tracking-widest">{item.categorie?.nom || 'Produit'}</span>
                          </div>
                          <h4 className="text-[12px] sm:text-[15px] font-bold text-slate-800 truncate">{item.nom}</h4>
                          <p className="text-[9px] sm:text-[11px] font-bold text-slate-400">
                            {item.selectedLot ? `Lot de ${item.selectedLot.nom}` : (item.format?.nom || 'Unité')}
                          </p>
                        </div>

                        <div className="flex flex-col items-end gap-1 sm:gap-2">
                          <div className="text-right">
                            <span className="text-[12px] sm:text-[15px] font-black text-blue-900 whitespace-nowrap">
                              {formatPrice(calculateItemTotal(item))} <span className="text-[8px] sm:text-[10px] text-slate-400">DT</span>
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 sm:gap-3 bg-white px-1.5 py-1 rounded-lg border border-slate-100 shadow-sm">
                            <button onClick={() => updateQuantity(item.cartItemId || item._id, item.quantity - 1)} className="w-5 h-5 sm:w-7 sm:h-7 flex items-center justify-center rounded bg-slate-50 text-slate-400 hover:bg-blue-600 hover:text-white transition-all font-bold text-xs">−</button>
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
                              className="font-bold text-slate-800 text-xs sm:text-base w-8 sm:w-10 text-center bg-transparent border-none outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none focus:ring-0 p-0"
                            />
                            <button onClick={() => updateQuantity(item.cartItemId || item._id, item.quantity + 1)} className="w-5 h-5 sm:w-7 sm:h-7 flex items-center justify-center rounded bg-slate-50 text-slate-400 hover:bg-blue-600 hover:text-white transition-all font-bold text-xs">+</button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* STEP 3 & 4: NOTES & ADRESSE */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                <div className="relative pl-9 sm:pl-12">
                  <div className="absolute left-0 top-0 w-7 h-7 sm:w-10 sm:h-10 bg-white border-2 border-blue-600 text-blue-600 rounded-lg sm:rounded-xl flex items-center justify-center font-bold text-sm sm:text-lg shadow-sm z-10">3</div>
                  <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-7 h-full hover:shadow-md transition-all">
                    <h3 className="text-lg font-bold text-blue-950 mb-5 flex items-center gap-2.5">
                      <span className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center text-sm">📝</span> 
                      Note
                    </h3>
                    <textarea 
                      placeholder="Commentaires pour la livraison..."
                      value={specialRequest}
                      onChange={(e) => setSpecialRequest(e.target.value)}
                      className="w-full h-36 p-5 bg-slate-50 border-2 border-slate-50 rounded-xl focus:bg-white focus:border-blue-500 outline-none font-medium text-slate-600 resize-none transition-all"
                    ></textarea>
                  </div>
                </div>

                <div className="relative pl-9 sm:pl-12">
                  <div className="absolute left-0 top-0 w-7 h-7 sm:w-10 sm:h-10 bg-white border-2 border-blue-600 text-blue-600 rounded-lg sm:rounded-xl flex items-center justify-center font-bold text-sm sm:text-lg shadow-sm z-10">4</div>
                  <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 sm:p-7 h-full hover:shadow-md transition-all">
                    <h3 className="text-lg font-bold text-blue-950 mb-5 flex items-center gap-2.5">
                      <span className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center text-sm">📍</span> 
                      Adresse
                    </h3>
                    <div className="space-y-4">
                      <div className="p-4 bg-blue-600 rounded-xl text-white shadow-md shadow-blue-100">
                        <p className="text-base font-bold">
                          {address.firstName} {address.lastName}
                        </p>
                        <p className="text-xs font-medium opacity-80 mt-0.5">{address.phone}</p>
                      </div>
                      <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                        <p className="text-xs font-bold text-slate-700 leading-relaxed">
                          {[
                            address.street,
                            address.locality,
                            address.delegation,
                            address.governorate,
                            address.zip ? `(${address.zip})` : ''
                          ].filter(Boolean).join(', ')}
                        </p>
                      </div>
                      <button 
                        onClick={() => {
                          document.getElementById('address-form')?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="w-full py-2.5 text-[11px] font-bold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg uppercase tracking-wider transition-colors"
                      >
                        Modifier les détails
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* DETAILED ADDRESS FORM */}
              <div id="address-form" className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden scroll-mt-24">
                <div className="px-8 py-6 border-b border-slate-50 bg-slate-50/30 flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-bold text-blue-950">Détails d'expédition</h2>
                    <p className="text-xs font-bold text-slate-400 mt-0.5">Informations de livraison complètes</p>
                  </div>
                  <div className="w-10 h-10 bg-white rounded-xl shadow-sm border border-slate-100 flex items-center justify-center text-lg hidden sm:flex">📄</div>
                </div>
                <div className="p-5 sm:p-8 space-y-6 sm:space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-2">
                      <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest px-1">Prénom</label>
                      <input type="text" placeholder="Prénom" className="w-full px-5 py-3 bg-slate-50 border-2 border-slate-50 rounded-xl focus:bg-white focus:border-blue-500 outline-none font-bold text-slate-700 transition-all" value={address.firstName} onChange={(e) => setAddress({...address, firstName: e.target.value})} />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest px-1">Nom de famille</label>
                      <input type="text" placeholder="Nom" className="w-full px-5 py-3 bg-slate-50 border-2 border-slate-50 rounded-xl focus:bg-white focus:border-blue-500 outline-none font-bold text-slate-700 transition-all" value={address.lastName} onChange={(e) => setAddress({...address, lastName: e.target.value})} />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-2">
                      <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest px-1">E-mail</label>
                      <input type="email" placeholder="votre@email.com" className="w-full px-5 py-3 bg-slate-50 border-2 border-slate-50 rounded-xl focus:bg-white focus:border-blue-500 outline-none font-bold text-slate-700 transition-all" value={address.email} onChange={(e) => setAddress({...address, email: e.target.value})} />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest px-1">Téléphone</label>
                      <input type="text" placeholder="Numéro de mobile" className="w-full px-5 py-3 bg-slate-50 border-2 border-slate-50 rounded-xl focus:bg-white focus:border-blue-500 outline-none font-bold text-slate-700 transition-all" value={address.phone} onChange={(e) => setAddress({...address, phone: e.target.value})} />
                    </div>
                  </div>



                  {/* 🗺️ Localisation sur la Carte */}
                  <div className="space-y-3 pt-6 border-t border-slate-100">
                    <div className="flex flex-col">
                      <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest px-1">
                        Localisation sur la carte <span className="text-slate-400 font-medium">(Optionnel)</span>
                      </label>
                      <p className="text-[11px] text-slate-400 px-1 font-medium mt-1">
                        {client?.userType === 'pdv'
                          ? "Par défaut, la localisation de votre magasin sera utilisée. Vous pouvez sélectionner un autre point sur la carte si vous souhaitez recevoir la commande à un endroit différent."
                          : "Par défaut, la localisation par défaut de votre compte sera utilisée. Vous pouvez sélectionner un autre point sur la carte si vous désirez être livré à un endroit différent."}
                      </p>
                    </div>
                    <LocationPicker 
                      initialPosition={
                        address.latitude && address.longitude 
                          ? { latitude: address.latitude, longitude: address.longitude }
                          : (client?.userType === 'client' 
                             ? (() => {
                                 const defaultAddr = client?.adresses?.find(a => a.isDefault) || client?.adresses?.[0];
                                 return defaultAddr?.latitude && defaultAddr?.longitude 
                                   ? { latitude: Number(defaultAddr.latitude), longitude: Number(defaultAddr.longitude) } 
                                   : null;
                               })()
                             : (client?.userType === 'pdv' && client?.latitude ? { latitude: Number(client.latitude), longitude: Number(client.longitude) } : null))
                      }
                      onChange={(coords) => {
                        const plusCode = getShortPlusCode(Number(coords.latitude), Number(coords.longitude));
                        const suffix = coords.governorate ? ` ${coords.governorate}` : '';
                        setAddress(prev => ({
                          ...prev,
                          latitude: coords.latitude,
                          longitude: coords.longitude,
                          governorate: coords.governorate || prev.governorate,
                          street: plusCode ? `📍 ${plusCode}${suffix}` : prev.street
                        }));
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Sticky Summary (Right) */}
            <div className="lg:col-span-4">
              <div className="sticky top-28 space-y-5">
                
                <div className="bg-white rounded-3xl shadow-[0_20px_50px_rgba(37,99,235,0.1)] overflow-hidden relative border border-slate-100 transition-all hover:shadow-[0_20px_60px_rgba(37,99,235,0.15)]">
                  {/* Subtle Top Accent Line */}
                  <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-400 via-blue-600 to-indigo-600"></div>
                  
                  {/* Header */}
                  <div className="px-5 sm:px-8 pt-7 sm:pt-9 pb-5 sm:pb-6 relative z-10">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xl font-extrabold text-blue-950 tracking-tight flex items-center gap-2.5">
                        <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse"></span>
                        Récapitulatif
                      </h3>
                      <span className="text-[11px] font-black text-blue-600 bg-blue-50 px-3 py-1 rounded-full uppercase tracking-wider border border-blue-100">
                        {cartCount} article{cartCount > 1 ? 's' : ''}
                      </span>
                    </div>
                  </div>

                  {/* Divider */}
                  <div className="mx-8 h-px bg-slate-100"></div>
                  
                  {/* Line Items */}
                  <div className="px-5 sm:px-8 py-5 sm:py-6 space-y-4 relative z-10">
                    <div className="flex justify-between items-center">
                      <span className="text-[13px] sm:text-[14px] font-bold text-slate-500">Sous-total</span>
                      <span className="text-[13px] sm:text-[14px] font-extrabold text-blue-950 tabular-nums">{formatPrice(cartTotal)} DT</span>
                    </div>

                    {appliedPromo && (
                      <div className="flex justify-between items-center py-1 px-3 bg-emerald-50 rounded-xl border border-emerald-100/50">
                        <span className="text-[13px] font-bold text-emerald-600">Remise promo</span>
                        <span className="text-[13px] font-black text-emerald-600 tabular-nums">−{formatPrice(promoDiscount)} DT</span>
                      </div>
                    )}

                    <div className="flex justify-between items-center">
                      <span className="text-[13px] sm:text-[14px] font-bold text-slate-500">Livraison</span>
                      <span className={`text-[13px] sm:text-[14px] font-extrabold tabular-nums ${deliveryFee === 0 ? 'text-emerald-500' : 'text-blue-950'}`}>
                        {deliveryFee === 0 ? 'Offerte' : formatPrice(deliveryFee) + ' DT'}
                      </span>
                    </div>

                    {pointsToUse > 0 && (
                      <div className="flex justify-between items-center py-1 px-3 bg-amber-50 rounded-xl border border-amber-100/50">
                        <span className="text-[13px] font-bold text-amber-600">Points fidélité</span>
                        <span className="text-[13px] font-black text-amber-600 tabular-nums">−{formatPrice(pointsToUse * (loyaltyInfo?.config?.valeurPoint || 0.01))} DT</span>
                      </div>
                    )}
                  </div>

                  {/* Promo Code Section */}
                  <div className="mx-5 sm:mx-8 mb-5 relative z-10">
                    <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-100 group transition-all focus-within:border-blue-200">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Code promo</span>
                        {appliedPromo && (
                          <button 
                            onClick={handleRemovePromo}
                            className="text-[11px] font-black text-rose-500 hover:text-rose-600 transition-colors uppercase"
                          >
                            Retirer
                          </button>
                        )}
                      </div>
                      
                      {!appliedPromo ? (
                        <div className="flex flex-col xs:flex-row gap-2">
                          <input 
                            type="text" 
                            value={promoInput}
                            onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                            placeholder="Entrer le code"
                            className="flex-1 bg-white border-2 border-slate-200 rounded-xl px-4 py-2.5 text-[13px] font-bold text-slate-700 outline-none focus:border-blue-500 transition-all placeholder:text-slate-300"
                          />
                          <button 
                            onClick={handleApplyPromo}
                            disabled={promoLoading || !promoInput.trim()}
                            className="xs:w-16 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white rounded-xl text-[12px] font-black transition-all shadow-md shadow-blue-200 flex items-center justify-center"
                          >
                            {promoLoading ? (
                              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            ) : 'OK'}
                          </button>
                        </div>
                      ) : (
                        <div className="py-2.5 px-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-lg">🏷️</span>
                            <span className="text-[13px] font-black text-emerald-700">{appliedPromo.code}</span>
                          </div>
                          <span className="text-[9px] font-black bg-emerald-500 text-white px-2 py-0.5 rounded-md uppercase">Actif</span>
                        </div>
                      )}
                      {promoError && (
                        <p className="mt-2 text-[10px] font-bold text-rose-500 text-center uppercase tracking-tight">{promoError}</p>
                      )}
                    </div>
                  </div>

                  {/* Loyalty Points Section */}
                  {loyaltyInfo?.points > 0 && (
                    <div className="mx-5 sm:mx-8 mb-5 relative z-10">
                      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-amber-50 to-white border border-amber-100 shadow-sm">
                        <div className="flex items-center justify-between mb-4">
                          <span className="text-[11px] font-black text-amber-700/60 uppercase tracking-widest">Points fidélité</span>
                          <span className="text-[11px] font-black bg-amber-500 text-white px-2.5 py-1 rounded-lg shadow-sm">{loyaltyInfo.points} pts</span>
                        </div>
                        
                        {loyaltyInfo.points < (loyaltyInfo.config?.minPointsToUse || 500) ? (
                          <p className="text-[11px] font-black text-amber-600/50 text-center py-1 uppercase tracking-tight">
                            Minimum {loyaltyInfo.config?.minPointsToUse || 500} pts requis
                          </p>
                        ) : (
                          <>
                            <input 
                              type="range" 
                              min="0" 
                              max={loyaltyInfo.points} 
                              step="50"
                              value={pointsToUse} 
                              onChange={(e) => {
                                const val = parseInt(e.target.value);
                                if (val > 0 && val < (loyaltyInfo.config?.minPointsToUse || 500)) {
                                  setPointsToUse(loyaltyInfo.config?.minPointsToUse || 500);
                                } else {
                                  setPointsToUse(val);
                                }
                              }}
                              className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-amber-500 mb-3"
                            />
                            <p className="text-[11px] font-bold text-amber-600 text-center">
                              {pointsToUse === 0 
                                ? "Faites glisser pour utiliser vos points" 
                                : `−${formatPrice(pointsToUse * (loyaltyInfo?.config?.valeurPoint || 0.01))} DT de remise`
                              }
                            </p>
                          </>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Mode de Paiement */}
                  <div className="mx-5 sm:mx-8 mb-6 relative z-10">
                    <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-100 shadow-sm">
                      <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest block mb-3">Mode de Paiement</span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('COD')}
                          className={`p-4 rounded-xl border-2 text-left transition-all relative flex flex-col justify-between h-24 ${
                            paymentMethod === 'COD'
                              ? 'border-blue-600 bg-blue-50/50 shadow-md shadow-blue-100/50'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <span className="text-lg">💵</span>
                          <div>
                            <p className="font-extrabold text-[13px] text-slate-800">À la livraison</p>
                            <p className="text-[10px] font-medium text-slate-400 mt-0.5">Payez en espèces à la livraison</p>
                          </div>
                          {paymentMethod === 'COD' && (
                            <span className="absolute top-3 right-3 w-4 h-4 rounded-full bg-blue-600 flex items-center justify-center text-[8px] text-white font-bold">✓</span>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => setPaymentMethod('CARTE')}
                          className={`p-4 rounded-xl border-2 text-left transition-all relative flex flex-col justify-between h-24 ${
                            paymentMethod === 'CARTE'
                              ? 'border-purple-600 bg-purple-50/50 shadow-md shadow-purple-100/50'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <span className="text-lg">💳</span>
                          <div>
                            <p className="font-extrabold text-[13px] text-slate-800">Carte bancaire</p>
                            <p className="text-[10px] font-medium text-slate-400 mt-0.5">Paiement sécurisé par Stripe (EUR)</p>
                          </div>
                          {paymentMethod === 'CARTE' && (
                            <span className="absolute top-3 right-3 w-4 h-4 rounded-full bg-purple-600 flex items-center justify-center text-[8px] text-white font-bold">✓</span>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Total Container */}
                  <div className="mx-5 sm:mx-8 mt-2 p-5 sm:p-7 rounded-[1.5rem] sm:rounded-[2rem] bg-blue-50 border-2 border-blue-100/50 relative z-10 mb-8 shadow-inner shadow-blue-100/20">
                    <div className="flex justify-between items-baseline">
                      <span className="text-[12px] font-black text-blue-900/40 uppercase tracking-widest">Total à payer</span>
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-3xl sm:text-4xl font-black text-blue-900 tracking-tighter tabular-nums">
                          {formatPrice(finalTotal + deliveryFee - (pointsToUse * (loyaltyInfo?.config?.valeurPoint || 0.01)))}
                        </span>
                        <span className="text-sm font-black text-blue-600">DT</span>
                      </div>
                    </div>
                  </div>

                  {/* Confirm Button */}
                  <div className="px-5 sm:px-8 pb-8 relative z-10">
                    <button 
                      onClick={handleOrder}
                      disabled={isSubmitting || cartCount === 0 || isBelowMinimum}
                      className={`w-full py-5 bg-gradient-to-br from-blue-600 to-blue-800 hover:from-blue-700 hover:to-blue-900 text-white rounded-2xl font-black text-lg uppercase tracking-wider transition-all flex items-center justify-center active:scale-[0.98] shadow-xl shadow-blue-200 border-b-4 border-blue-900/30 ${isSubmitting || isBelowMinimum ? 'opacity-40 cursor-not-allowed grayscale' : 'hover:-translate-y-1'}`}
                    >
                      {isSubmitting ? (
                        <div className="w-6 h-6 border-3 border-white border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        'Confirmer la commande'
                      )}
                    </button>
                    
                    {isBelowMinimum && (
                      <p className="mt-4 text-[11px] font-black text-amber-600 text-center uppercase tracking-widest animate-pulse">
                        Montant minimum {formatPrice(minOrderAmount)} DT requis
                      </p>
                    )}
                  </div>
                </div>

                {/* Trust Indicators */}
                <div className="flex items-center justify-center gap-2 px-4">
                  <svg className="w-3.5 h-3.5 text-slate-400" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" /></svg>
                  <span className="text-[11px] font-medium text-slate-400">Paiement sécurisé · Livraison suivie · Support 24/7</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      <MarketplaceFooter />

      {/* MOBILE STICKY BOTTOM BAR */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-[100] bg-white border-t border-slate-100 p-4 shadow-[0_-10px_30px_rgba(0,0,0,0.05)] animate-in slide-in-from-bottom duration-500">
        <div className="flex items-center justify-between gap-4 max-w-lg mx-auto">
          <div className="flex flex-col">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">À payer</span>
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-black text-blue-950">
                {formatPrice(finalTotal + deliveryFee - (pointsToUse * (loyaltyInfo?.config?.valeurPoint || 0.01)))}
              </span>
              <span className="text-[10px] font-black text-blue-600">DT</span>
            </div>
          </div>
          <button 
            onClick={handleOrder}
            disabled={isSubmitting || cartCount === 0 || isBelowMinimum}
            className={`flex-1 py-3.5 bg-blue-600 text-white rounded-xl font-black text-sm uppercase tracking-wider shadow-lg shadow-blue-100 transition-all active:scale-95 flex items-center justify-center ${isSubmitting || isBelowMinimum ? 'opacity-40 grayscale' : ''}`}
          >
            {isSubmitting ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : 'Commander'}
          </button>
        </div>
      </div>

      {stripeClientSecret && stripePromise && (
        <Elements stripe={stripePromise} options={{ clientSecret: stripeClientSecret }}>
          <StripeCheckoutForm
            totalTnd={finalTotal + deliveryFee - (pointsToUse * (loyaltyInfo?.config?.valeurPoint || 0.01))}
            totalEur={stripeTotalEur}
            onSubmitSuccess={handleStripePaymentConfirm}
            onClose={() => setStripeClientSecret(null)}
          />
        </Elements>
      )}
    </div>
  );
};

export default CheckoutPage;
