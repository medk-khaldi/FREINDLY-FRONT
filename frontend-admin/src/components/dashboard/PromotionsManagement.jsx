import React, { useState, useEffect } from 'react';
import promotionService from '../../services/promotionService';
import configService from '../../services/configService';
import SmartSearch from '../common/SmartSearch';
import { 
  TagIcon, 
  PlusIcon, 
  TrashIcon, 
  CheckCircleIcon, 
  XCircleIcon,
  ShoppingBagIcon,
  GiftIcon,
  TicketIcon,
  PencilIcon
} from '@heroicons/react/24/solid';
import { formatDateTimeComplete } from '../../utils/dateFormatter';
import { getImageUrl } from '../../utils/imageUtils';

const PromotionsManagement = ({ products, onRefresh, hideHeader = false, readOnly = false }) => {
  const [promotions, setPromotions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [newPromo, setNewPromo] = useState({
    produit: null,
    type: 'PRIX',
    reductionValeur: 0,
    isPercentage: true,
    quantiteMin: 3,
    quantiteGratuite: 1,
    actionQuantite: 'GRATUIT',
    reductionLotValeur: 10,
    dateDebut: new Date().toISOString().split('T')[0],
    dateFin: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    description: ''
  });
  const [editingPromoId, setEditingPromoId] = useState(null);
  
  // Settings State
  const [minOrderAmount, setMinOrderAmount] = useState(100);
  const [isSavingConfig, setIsSavingConfig] = useState(false);
  
  // Loyalty Config State
  const [loyaltyConfig, setLoyaltyConfig] = useState({
    pointsParDT: 10,
    pointsParAvis: 50,
    bonusInscription: 100,
    valeurPoint: 0.01,
    seuilSilver: 1000,
    seuilGold: 5000,
    multiplicateurSilver: 1.5,
    multiplicateurGold: 2.0,
    minPointsToUse: 500
  });
  const [isSavingLoyalty, setIsSavingLoyalty] = useState(false);

  const fetchPromos = async () => {
    setLoading(true);
    try {
      const data = await promotionService.getAllPromotions();
      setPromotions(data);
    } catch (error) {
      console.error("Erreur chargement promos:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchConfigs = async () => {
    try {
      const config = await configService.getConfig('MIN_ORDER_AMOUNT');
      setMinOrderAmount(config.value);
      
      const loyalty = await configService.getConfig('LOYALTY_CONFIG');
      if (loyalty && loyalty.value) {
        setLoyaltyConfig({
          pointsParDT: 10,
          pointsParAvis: 50,
          bonusInscription: 100,
          valeurPoint: 0.01,
          seuilSilver: 1000,
          seuilGold: 5000,
          multiplicateurSilver: 1.5,
          multiplicateurGold: 2.0,
          minPointsToUse: 500,
          ...loyalty.value
        });
      }
    } catch (error) {
      console.error("Erreur chargement config:", error);
    }
  };

  useEffect(() => {
    fetchPromos();
    fetchConfigs();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!newPromo.produit) {
      alert("Veuillez choisir un produit");
      return;
    }
    try {
      const promoData = {
        ...newPromo,
        produit: newPromo.produit._id
      };

      if (editingPromoId) {
        await promotionService.updatePromotion(editingPromoId, promoData);
      } else {
        await promotionService.createPromotion(promoData);
      }

      setShowModal(false);
      setEditingPromoId(null);
      fetchPromos();
      if (onRefresh) onRefresh();
    } catch (error) {
      console.error("Erreur sauvegarde promo:", error);
      alert("Erreur lors de la sauvegarde");
    }
  };

  const openEditModal = (promo) => {
    setNewPromo({
      produit: promo.produit,
      type: promo.type,
      reductionValeur: promo.reductionValeur,
      isPercentage: promo.isPercentage,
      quantiteMin: promo.quantiteMin,
      quantiteGratuite: promo.quantiteGratuite,
      actionQuantite: promo.actionQuantite,
      reductionLotValeur: promo.reductionLotValeur,
      dateDebut: promo.dateDebut.split('T')[0],
      dateFin: promo.dateFin.split('T')[0],
      description: promo.description || ''
    });
    setEditingPromoId(promo._id);
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Supprimer cette promotion ?")) return;
    try {
      await promotionService.deletePromotion(id);
      fetchPromos();
      if (onRefresh) onRefresh();
    } catch (error) {
      console.error("Erreur suppression:", error);
    }
  };

  const handleToggle = async (id) => {
    try {
      await promotionService.toggleStatus(id);
      fetchPromos();
      if (onRefresh) onRefresh();
    } catch (error) {
      console.error("Erreur toggle:", error);
    }
  };

  const isExpired = (dateFin) => new Date(dateFin) < new Date();

  const handleUpdateMinOrder = async () => {
    setIsSavingConfig(true);
    try {
      await configService.updateConfig({
        key: 'MIN_ORDER_AMOUNT',
        value: Number(minOrderAmount),
        description: 'Montant minimum requis pour passer une commande sur la marketplace'
      });
      alert("Configuration mise à jour !");
    } catch (error) {
      console.error("Erreur mise à jour config:", error);
      alert("Erreur lors de la mise à jour");
    } finally {
      setIsSavingConfig(false);
    }
  };

  const handleUpdateLoyaltyConfig = async () => {
    setIsSavingLoyalty(true);
    try {
      await configService.updateConfig({
        key: 'LOYALTY_CONFIG',
        value: loyaltyConfig,
        description: 'Configuration globale du programme de fidélité'
      });
      alert("Programme de fidélité mis à jour !");
    } catch (error) {
      console.error("Erreur mise à jour fidélité:", error);
      alert("Erreur lors de la mise à jour");
    } finally {
      setIsSavingLoyalty(false);
    }
  };

  return (
    <div className="p-6 space-y-8">
      {/* Header Section - Premium Design */}
      {!hideHeader && (
        <div className="relative mb-6 sm:mb-10 p-4 sm:p-7 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/50 shadow-soft overflow-hidden transition-all">
          {/* Decorative subtle background accents */}
          <div className="absolute top-0 right-0 -mt-6 -mr-6 h-32 w-32 bg-brand-500/5 dark:bg-brand-400/10 rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 left-0 -mb-6 -ml-6 h-24 w-24 bg-emerald-500/5 dark:bg-emerald-400/10 rounded-full blur-2xl"></div>
          
          <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="flex items-center gap-5">
              <div className="h-14 w-14 bg-brand-50 dark:bg-brand-900/30 rounded-2xl flex items-center justify-center text-brand-600 dark:text-brand-400 border border-brand-100 dark:border-brand-800/50 shadow-sm ring-8 ring-brand-500/5 transition-transform hover:scale-105">
                <TagIcon className="w-7 h-7 sm:w-8 sm:h-8" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-display font-bold text-slate-900 dark:text-white tracking-tight leading-tight transition-colors">
                  Promotions & Fidélité
                </h1>
                <p className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 font-black uppercase tracking-[0.2em] mt-1 transition-colors">
                  Marketing & Ventes
                </p>
              </div>
            </div>
            
            {!readOnly && (
              <button 
                onClick={() => {
                  setEditingPromoId(null);
                  setNewPromo({
                    produit: null,
                    type: 'PRIX',
                    reductionValeur: 0,
                    isPercentage: true,
                    quantiteMin: 3,
                    quantiteGratuite: 1,
                    actionQuantite: 'GRATUIT',
                    reductionLotValeur: 10,
                    dateDebut: new Date().toISOString().split('T')[0],
                    dateFin: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                    description: ''
                  });
                  setShowModal(true);
                }}
                className="w-full md:w-auto flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-700 text-white px-6 py-3 rounded-xl font-bold transition-all shadow-lg shadow-brand-200 dark:shadow-none active:scale-95"
              >
                <PlusIcon className="w-5 h-5" />
                Nouvelle Promotion
              </button>
            )}
          </div>
        </div>
      )}

      {/* Marketplace Settings Section */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-3xl shadow-sm border border-gray-100 dark:border-slate-700/50">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-2xl flex items-center justify-center">
              <ShoppingBagIcon className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-black text-blue-900 dark:text-white">Paramètres Marketplace</h3>
              <p className="text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wider">Configurez les règles globales de vente</p>
            </div>
          </div>
          
            <div className="flex items-end gap-4 bg-gray-50 dark:bg-slate-700/50 p-4 rounded-2xl border border-gray-100 dark:border-slate-600 flex-1 max-w-md">
              <div className="flex-1 space-y-1">
                <label className="text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest ml-1">Minimum de commande (DT)</label>
                <input 
                  type="number" 
                  value={minOrderAmount}
                  onChange={(e) => setMinOrderAmount(e.target.value)}
                  disabled={readOnly}
                  className="w-full bg-white dark:bg-slate-800 border-2 border-gray-200 dark:border-slate-600 rounded-xl px-4 py-2 focus:border-blue-600 outline-none font-bold text-blue-900 dark:text-white disabled:opacity-70"
                  placeholder="Ex: 100"
                />
              </div>
              {!readOnly && (
                <button 
                  onClick={handleUpdateMinOrder}
                  disabled={isSavingConfig}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl font-bold transition-all disabled:opacity-50 h-[44px]"
                >
                  {isSavingConfig ? '...' : 'Enregistrer'}
                </button>
              )}
            </div>
        </div>
      </div>

      {/* Loyalty Program Settings Section */}
      <div className="bg-white dark:bg-slate-800 p-8 rounded-[40px] shadow-sm border border-gray-100 dark:border-slate-700/50">
        <div className="flex items-center gap-4 mb-8">
          <div className="w-14 h-14 bg-amber-50 dark:bg-amber-900/30 text-amber-500 dark:text-amber-400 rounded-3xl flex items-center justify-center text-2xl">
            ⭐
          </div>
          <div>
            <h3 className="text-xl font-black text-blue-900 dark:text-white">Programme de Fidélité</h3>
            <p className="text-sm font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wider">Gérez les récompenses et paliers clients</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {/* Points par DT */}
          <div className="space-y-2">
            <label className="text-xs font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest ml-1">Points / 1 DT dépensé</label>
            <input 
              type="number" 
              value={loyaltyConfig.pointsParDT}
              onChange={(e) => setLoyaltyConfig({...loyaltyConfig, pointsParDT: Number(e.target.value)})}
              disabled={readOnly}
              className="w-full bg-gray-50 dark:bg-slate-700/50 border-2 border-gray-100 dark:border-slate-600 rounded-2xl px-4 py-3 focus:border-amber-500 outline-none font-bold text-blue-900 dark:text-white disabled:opacity-70"
            />
          </div>
          {/* Points par avis */}
          <div className="space-y-2">
            <label className="text-xs font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest ml-1">Points / Avis posté</label>
            <input 
              type="number" 
              value={loyaltyConfig.pointsParAvis}
              onChange={(e) => setLoyaltyConfig({...loyaltyConfig, pointsParAvis: Number(e.target.value)})}
              disabled={readOnly}
              className="w-full bg-gray-50 dark:bg-slate-700/50 border-2 border-gray-100 dark:border-slate-600 rounded-2xl px-4 py-3 focus:border-amber-500 outline-none font-bold text-blue-900 dark:text-white disabled:opacity-70"
            />
          </div>
          {/* Bonus inscription */}
          <div className="space-y-2">
            <label className="text-xs font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest ml-1">Bonus Inscription</label>
            <input 
              type="number" 
              value={loyaltyConfig.bonusInscription}
              onChange={(e) => setLoyaltyConfig({...loyaltyConfig, bonusInscription: Number(e.target.value)})}
              disabled={readOnly}
              className="w-full bg-gray-50 dark:bg-slate-700/50 border-2 border-gray-100 dark:border-slate-600 rounded-2xl px-4 py-3 focus:border-amber-500 outline-none font-bold text-blue-900 dark:text-white disabled:opacity-70"
            />
          </div>
          {/* Valeur point */}
          <div className="space-y-2">
            <label className="text-xs font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest ml-1">Valeur 1 point (en DT)</label>
            <input 
              type="number" step="0.001"
              value={loyaltyConfig.valeurPoint}
              onChange={(e) => setLoyaltyConfig({...loyaltyConfig, valeurPoint: Number(e.target.value)})}
              disabled={readOnly}
              className="w-full bg-gray-50 dark:bg-slate-700/50 border-2 border-gray-100 dark:border-slate-600 rounded-2xl px-4 py-3 focus:border-amber-500 outline-none font-bold text-blue-900 dark:text-white disabled:opacity-70"
            />
          </div>
          {/* Min points to use */}
          <div className="space-y-2">
            <label className="text-xs font-black text-amber-600 dark:text-amber-400 uppercase tracking-widest ml-1">Seuil minimum d'utilisation (pts)</label>
            <input 
              type="number" 
              value={loyaltyConfig.minPointsToUse}
              onChange={(e) => setLoyaltyConfig({...loyaltyConfig, minPointsToUse: Number(e.target.value)})}
              disabled={readOnly}
              className="w-full bg-amber-50 dark:bg-amber-900/30 border-2 border-amber-100 dark:border-amber-800/30 rounded-2xl px-4 py-3 focus:border-amber-500 outline-none font-bold text-blue-900 dark:text-white disabled:opacity-70"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8 p-6 bg-amber-50/50 dark:bg-amber-900/10 rounded-[32px] border border-amber-100/50 dark:border-amber-800/30">
          {/* Seuil Silver */}
          <div className="space-y-2">
            <label className="text-xs font-black text-amber-600 dark:text-amber-400 uppercase tracking-widest ml-1">Seuil palier SILVER (pts)</label>
            <input 
              type="number" 
              value={loyaltyConfig.seuilSilver}
              onChange={(e) => setLoyaltyConfig({...loyaltyConfig, seuilSilver: Number(e.target.value)})}
              disabled={readOnly}
              className="w-full bg-white dark:bg-slate-800 border-2 border-amber-100 dark:border-amber-800/30 rounded-2xl px-4 py-3 focus:border-amber-500 outline-none font-bold text-blue-900 dark:text-white disabled:opacity-70"
            />
          </div>
          {/* Multiplicateur Silver */}
          <div className="space-y-2">
            <label className="text-xs font-black text-amber-600 dark:text-amber-400 uppercase tracking-widest ml-1">Multiplicateur SILVER (x)</label>
            <input 
              type="number" step="0.1"
              value={loyaltyConfig.multiplicateurSilver}
              onChange={(e) => setLoyaltyConfig({...loyaltyConfig, multiplicateurSilver: Number(e.target.value)})}
              disabled={readOnly}
              className="w-full bg-white dark:bg-slate-800 border-2 border-amber-100 dark:border-amber-800/30 rounded-2xl px-4 py-3 focus:border-amber-500 outline-none font-bold text-blue-900 dark:text-white disabled:opacity-70"
            />
          </div>
          {/* Seuil Gold */}
          <div className="space-y-2">
            <label className="text-xs font-black text-amber-600 dark:text-amber-400 uppercase tracking-widest ml-1">Seuil palier GOLD (pts)</label>
            <input 
              type="number" 
              value={loyaltyConfig.seuilGold}
              onChange={(e) => setLoyaltyConfig({...loyaltyConfig, seuilGold: Number(e.target.value)})}
              disabled={readOnly}
              className="w-full bg-white dark:bg-slate-800 border-2 border-amber-100 dark:border-amber-800/30 rounded-2xl px-4 py-3 focus:border-amber-500 outline-none font-bold text-blue-900 dark:text-white disabled:opacity-70"
            />
          </div>
          {/* Multiplicateur Gold */}
          <div className="space-y-2">
            <label className="text-xs font-black text-amber-600 dark:text-amber-400 uppercase tracking-widest ml-1">Multiplicateur GOLD (x)</label>
            <input 
              type="number" step="0.1"
              value={loyaltyConfig.multiplicateurGold}
              onChange={(e) => setLoyaltyConfig({...loyaltyConfig, multiplicateurGold: Number(e.target.value)})}
              disabled={readOnly}
              className="w-full bg-white dark:bg-slate-800 border-2 border-amber-100 dark:border-amber-800/30 rounded-2xl px-4 py-3 focus:border-amber-500 outline-none font-bold text-blue-900 dark:text-white disabled:opacity-70"
            />
          </div>
        </div>

        {!readOnly && (
          <div className="flex justify-end">
            <button 
              onClick={handleUpdateLoyaltyConfig}
              disabled={isSavingLoyalty}
              className="flex items-center gap-3 bg-amber-500 hover:bg-amber-600 text-white px-10 py-4 rounded-2xl font-black transition-all shadow-xl shadow-amber-100 disabled:opacity-50"
            >
              {isSavingLoyalty ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                '💾 Enregistrer la configuration fidélité'
              )}
            </button>
          </div>
        )}
      </div>

      {/* Grid of Promotions */}
      {promotions.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 rounded-[40px] p-20 border-2 border-dashed border-gray-100 dark:border-slate-700/50 flex flex-col items-center justify-center text-center">
          <div className="w-24 h-24 bg-rose-50 dark:bg-rose-900/30 text-rose-500 dark:text-rose-400 rounded-3xl flex items-center justify-center mb-6">
            <TicketIcon className="w-12 h-12" />
          </div>
          <h3 className="text-2xl font-black text-blue-900 dark:text-white mb-2">Aucune promotion active</h3>
          <p className="text-gray-500 dark:text-slate-400 max-w-sm font-medium mb-8">
            Commencez par créer votre première promotion pour booster vos ventes sur la marketplace.
          </p>
          <button 
            onClick={() => setShowModal(true)}
            className="bg-blue-600 text-white px-8 py-4 rounded-2xl font-black shadow-xl shadow-blue-200 hover:scale-105 transition-transform"
          >
            Créer ma première promotion
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {promotions.map(promo => (
            <div key={promo._id} className={`bg-white dark:bg-slate-800 rounded-3xl border ${promo.actif && !isExpired(promo.dateFin) ? 'border-blue-100 dark:border-blue-900/30 shadow-blue-50/50 dark:shadow-none' : 'border-gray-200 dark:border-slate-700/50 opacity-75'} shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden group`}>
              <div className="p-6">
                {/* Product Image Section */}
                <div className="relative h-40 mb-4 rounded-2xl overflow-hidden bg-gray-100 dark:bg-slate-700/50 group-hover:shadow-inner transition-all">
                  {promo.produit?.image ? (
                    <img 
                      src={getImageUrl(promo.produit.image)} 
                      alt={promo.produit.nom}
                      className="w-full h-full object-contain mix-blend-multiply dark:mix-blend-normal transition-transform duration-500 group-hover:scale-110"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-300 dark:text-slate-600">
                      <ShoppingBagIcon className="w-12 h-12" />
                    </div>
                  )}
                  {/* Badge Status */}
                  <div className={`absolute top-3 left-3 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${promo.actif && !isExpired(promo.dateFin) ? 'bg-green-500 text-white' : 'bg-gray-500 text-white'}`}>
                    {promo.actif && !isExpired(promo.dateFin) ? 'Active' : 'Inactive'}
                  </div>
                </div>

                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${promo.type === 'PRIX' ? 'bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400' : 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400'}`}>
                      {promo.type === 'PRIX' ? <TicketIcon className="w-6 h-6" /> : <GiftIcon className="w-6 h-6" />}
                    </div>
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-500 block">
                        {promo.type === 'PRIX' ? 'Réduction Prix' : 'Avantage Quantité'}
                      </span>
                      <h3 className="font-bold text-gray-900 dark:text-white truncate max-w-[150px]">
                        {promo.produit?.nom || 'Produit inconnu'}
                      </h3>
                    </div>
                  </div>
                  {!readOnly && (
                    <div className="flex gap-1">
                      <button onClick={() => openEditModal(promo)} className="p-2 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-xl hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors" title="Modifier">
                        <PencilIcon className="w-5 h-5" />
                      </button>
                      <button onClick={() => handleToggle(promo._id)} className={`p-2 rounded-xl transition-colors ${promo.actif ? 'bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400' : 'bg-gray-100 dark:bg-slate-700/50 text-gray-400 dark:text-slate-500'}`} title={promo.actif ? "Désactiver" : "Activer"}>
                        {promo.actif ? <CheckCircleIcon className="w-5 h-5" /> : <XCircleIcon className="w-5 h-5" />}
                      </button>
                      <button onClick={() => handleDelete(promo._id)} className="p-2 bg-rose-50 dark:bg-rose-900/30 text-rose-500 dark:text-rose-400 rounded-xl hover:bg-rose-100 dark:hover:bg-rose-900/50 transition-colors" title="Supprimer">
                        <TrashIcon className="w-5 h-5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Promo Details */}
                <div className="bg-gray-50 dark:bg-slate-700/30 rounded-2xl p-4 mb-4">
                  {promo.type === 'PRIX' ? (
                    <div className="text-center">
                      <span className="text-3xl font-black text-rose-600 dark:text-rose-400">
                        -{promo.reductionValeur}{promo.isPercentage ? '%' : ' DT'}
                      </span>
                      <p className="text-xs font-bold text-gray-500 dark:text-slate-400 mt-1 uppercase">Sur le prix unitaire</p>
                    </div>
                  ) : (
                    <div className="text-center">
                      <span className="text-xl font-black text-blue-600 dark:text-blue-400">
                        {promo.actionQuantite === 'GRATUIT' 
                          ? `${promo.quantiteMin} + ${promo.quantiteGratuite} OFFERT`
                          : `${promo.quantiteMin} produits → -${promo.reductionLotValeur}%`}
                      </span>
                      <p className="text-xs font-bold text-gray-500 dark:text-slate-400 mt-1 uppercase">Offre Volume</p>
                    </div>
                  )}
                </div>

                {/* Dates */}
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-gray-400 dark:text-slate-500 uppercase">Validité</span>
                    <span className={isExpired(promo.dateFin) ? 'text-rose-500' : 'text-blue-600 dark:text-blue-400'}>
                      {isExpired(promo.dateFin) ? 'Expirée' : 'En cours'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600 dark:text-slate-300 font-medium">{new Date(promo.dateDebut).toLocaleDateString()}</span>
                    <span className="text-gray-300 dark:text-slate-600">→</span>
                    <span className="text-gray-600 dark:text-slate-300 font-medium">{new Date(promo.dateFin).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Création */}
      {showModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-blue-900/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-800 rounded-[40px] w-full max-w-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
            <div className="bg-blue-600 p-8 text-white flex justify-between items-center">
              <div>
                <h3 className="text-2xl font-black tracking-tight">{editingPromoId ? 'Modifier la Promotion' : 'Nouvelle Promotion'}</h3>
                <p className="text-blue-100 text-sm font-medium">{editingPromoId ? 'Ajustez vos paramètres' : 'Définissez vos règles de vente'}</p>
              </div>
              <button onClick={() => setShowModal(false)} className="bg-white/20 hover:bg-white/30 p-2 rounded-2xl transition-colors">
                <PlusIcon className="w-6 h-6 rotate-45" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-8 space-y-6 max-h-[70vh] overflow-y-auto">
              {/* Produit */}
              <div className="space-y-2">
                <label className="text-sm font-black text-blue-900 dark:text-white uppercase tracking-wider">Produit cible</label>
                <SmartSearch 
                  options={products}
                  value={newPromo.produit?._id}
                  onChange={(val) => {
                    const prod = products.find(p => p._id === val);
                    setNewPromo({ ...newPromo, produit: prod });
                  }}
                  placeholder="Sélectionner un produit..."
                  displayField="nom"
                  valueField="_id"
                  allowCreate={false}
                />
              </div>

              {/* Type Toggle */}
              <div className="flex gap-4">
                <button 
                  type="button"
                  onClick={() => setNewPromo({...newPromo, type: 'PRIX'})}
                  className={`flex-1 p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 ${newPromo.type === 'PRIX' ? 'border-blue-600 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' : 'border-gray-100 dark:border-slate-700 text-gray-400 dark:text-slate-500'}`}
                >
                  <TicketIcon className="w-8 h-8" />
                  <span className="font-bold">Réduction Prix</span>
                </button>
                <button 
                  type="button"
                  onClick={() => setNewPromo({...newPromo, type: 'QUANTITE'})}
                  className={`flex-1 p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 ${newPromo.type === 'QUANTITE' ? 'border-blue-600 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' : 'border-gray-100 dark:border-slate-700 text-gray-400 dark:text-slate-500'}`}
                >
                  <ShoppingBagIcon className="w-8 h-8" />
                  <span className="font-bold">Avantage Quantité</span>
                </button>
              </div>

              {/* Dynamic Fields */}
              <div className="bg-gray-50 dark:bg-slate-700/30 rounded-3xl p-6 space-y-4">
                {newPromo.type === 'PRIX' ? (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-xs font-black text-gray-400 dark:text-slate-400 uppercase">Valeur</label>
                      <input 
                        type="number" 
                        value={newPromo.reductionValeur}
                        onChange={(e) => setNewPromo({...newPromo, reductionValeur: Number(e.target.value)})}
                        className="w-full bg-white dark:bg-slate-800 border-2 border-gray-100 dark:border-slate-600 rounded-xl p-3 focus:border-blue-600 outline-none font-bold dark:text-white"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-black text-gray-400 dark:text-slate-400 uppercase">Unité</label>
                      <select 
                        value={newPromo.isPercentage ? 'true' : 'false'}
                        onChange={(e) => setNewPromo({...newPromo, isPercentage: e.target.value === 'true'})}
                        className="w-full bg-white dark:bg-slate-800 border-2 border-gray-100 dark:border-slate-600 rounded-xl p-3 focus:border-blue-600 outline-none font-bold dark:text-white"
                      >
                        <option value="true">Pourcentage (%)</option>
                        <option value="false">Montant Fixe (DT)</option>
                      </select>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-xs font-black text-gray-400 dark:text-slate-400 uppercase">Seuil d'achat (Min)</label>
                        <input 
                          type="number" 
                          value={newPromo.quantiteMin}
                          onChange={(e) => setNewPromo({...newPromo, quantiteMin: Number(e.target.value)})}
                          className="w-full bg-white dark:bg-slate-800 border-2 border-gray-100 dark:border-slate-600 rounded-xl p-3 focus:border-blue-600 outline-none font-bold dark:text-white"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-black text-gray-400 dark:text-slate-400 uppercase">Type d'avantage</label>
                        <select 
                          value={newPromo.actionQuantite}
                          onChange={(e) => setNewPromo({...newPromo, actionQuantite: e.target.value})}
                          className="w-full bg-white dark:bg-slate-800 border-2 border-gray-100 dark:border-slate-600 rounded-xl p-3 focus:border-blue-600 outline-none font-bold dark:text-white"
                        >
                          <option value="GRATUIT">Produits Offerts</option>
                          <option value="REDUCTION_LOT">Remise sur tout le lot</option>
                        </select>
                      </div>
                    </div>
                    {newPromo.actionQuantite === 'GRATUIT' ? (
                      <div className="space-y-2">
                        <label className="text-xs font-black text-gray-400 dark:text-slate-400 uppercase">Quantité offerte</label>
                        <input 
                          type="number" 
                          value={newPromo.quantiteGratuite}
                          onChange={(e) => setNewPromo({...newPromo, quantiteGratuite: Number(e.target.value)})}
                          className="w-full bg-white dark:bg-slate-800 border-2 border-gray-100 dark:border-slate-600 rounded-xl p-3 focus:border-blue-600 outline-none font-bold dark:text-white"
                        />
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <label className="text-xs font-black text-gray-400 dark:text-slate-400 uppercase">Réduction sur le lot (%)</label>
                        <input 
                          type="number" 
                          value={newPromo.reductionLotValeur}
                          onChange={(e) => setNewPromo({...newPromo, reductionLotValeur: Number(e.target.value)})}
                          className="w-full bg-white dark:bg-slate-800 border-2 border-gray-100 dark:border-slate-600 rounded-xl p-3 focus:border-blue-600 outline-none font-bold dark:text-white"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Dates */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-black text-blue-900 dark:text-white uppercase tracking-wider">Date Début</label>
                  <input 
                    type="date" 
                    value={newPromo.dateDebut}
                    onChange={(e) => setNewPromo({...newPromo, dateDebut: e.target.value})}
                    className="w-full bg-white dark:bg-slate-800 border-2 border-gray-100 dark:border-slate-600 rounded-2xl p-3 focus:border-blue-600 outline-none font-bold dark:text-white"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-black text-blue-900 dark:text-white uppercase tracking-wider">Date Fin</label>
                  <input 
                    type="date" 
                    value={newPromo.dateFin}
                    onChange={(e) => setNewPromo({...newPromo, dateFin: e.target.value})}
                    className="w-full bg-white dark:bg-slate-800 border-2 border-gray-100 dark:border-slate-600 rounded-2xl p-3 focus:border-blue-600 outline-none font-bold dark:text-white"
                  />
                </div>
              </div>

              <div className="pt-4">
                <button 
                  type="submit"
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white p-5 rounded-2xl font-black text-lg transition-all shadow-xl shadow-blue-200 dark:shadow-none"
                >
                  {editingPromoId ? 'Mettre à jour la promotion' : 'Lancer la promotion'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PromotionsManagement;
