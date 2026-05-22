import React, { useState } from 'react';
import { formatIdBadge } from '../../utils/idFormatter';
import { formatDateLong } from '../../utils/dateUtils';
import ProductCodeBadge from '../common/ProductCodeBadge';
import { getImageUrl } from '../../utils/imageUtils';

const OrderWorkflow = ({
  order,
  onPrepare,
  onCreateDelivery,
  onCancel,
  onEdit,
  onViewDetails,
  products
}) => {
  const [showCreateDeliveryModal, setShowCreateDeliveryModal] = useState(false);
  const [deliveryLines, setDeliveryLines] = useState([]);
  const [errorMessage, setErrorMessage] = useState('');

  // Auto-dismiss error after 5 seconds
  React.useEffect(() => {
    if (errorMessage) {
      const timer = setTimeout(() => {
        setErrorMessage('');
      }, 5000);
      
      return () => clearTimeout(timer);
    }
  }, [errorMessage]);

  const getStatusConfig = (statut) => {
    const configs = {
      'EN_ATTENTE': { label: 'En attente', color: 'bg-amber-100 text-amber-700 border-amber-200', icon: '⏱', step: 1 },
      'PREPAREE': { label: 'Préparée', color: 'bg-blue-100 text-blue-700 border-blue-200', icon: '📦', step: 2 },
      'EN_LIVRAISON': { label: 'En livraison', color: 'bg-purple-100 text-purple-700 border-purple-200', icon: '🚚', step: 3 },
      'LIVREE': { label: 'Livrée', color: 'bg-blue-600 text-white border-blue-700', icon: '✓', step: 4 },
      'ECHEC': { label: 'Échec', color: 'bg-red-600 text-white border-red-700', icon: '⚠️', step: 0 },
      'CONFIRMEE': { label: 'Confirmée', color: 'bg-emerald-600 text-white border-emerald-700', icon: '🌟', step: 4 },
      'ANNULEE': { label: 'Annulée', color: 'bg-red-100 text-red-700 border-red-200', icon: '✕', step: 0 }
    };
    return configs[statut] || configs['EN_ATTENTE'];
  };

  const statusConfig = getStatusConfig(order.statut);

  const handleAddDeliveryLine = () => {
    setDeliveryLines([...deliveryLines, { produit: '', format_id: '', quantite: 0 }]);
  };

  const handleRemoveDeliveryLine = (index) => {
    setDeliveryLines(deliveryLines.filter((_, i) => i !== index));
  };

  const handleDeliveryLineChange = (index, field, value) => {
    const updated = [...deliveryLines];
    updated[index][field] = value;
    setDeliveryLines(updated);
  };

  // Calculer la quantité totale déjà saisie pour un couple produit+format
  const getTotalQuantityForLineKey = (produitId, formatId) => {
    return deliveryLines
      .filter(line => line.produit === produitId && line.format_id === formatId)
      .reduce((sum, line) => sum + (line.quantite || 0), 0);
  };

  // Vérifier si un couple produit+format dépasse la quantité restante
  const isLineOverLimit = (produitId, formatId) => {
    const total = getTotalQuantityForLineKey(produitId, formatId);
    const available = getAvailableQuantity(produitId, formatId);
    return total > available;
  };

  const handleSubmitDelivery = () => {
    const validLines = deliveryLines.filter(l => l.produit && l.quantite > 0);
    if (validLines.length === 0) {
      setErrorMessage('Veuillez ajouter au moins un produit');
      return;
    }

    // 🔒 VALIDATION: Cumuler les quantités par couple produit+format pour détecter les doublons
    const quantiteParLigne = {};
    for (const line of validLines) {
      const key = `${line.produit}::${line.format_id}`;
      if (!quantiteParLigne[key]) {
        quantiteParLigne[key] = { produit: line.produit, format_id: line.format_id, quantite: 0 };
      }
      quantiteParLigne[key].quantite += line.quantite;
    }

    // Vérifier que la somme des quantités ne dépasse pas la quantité restante
    for (const entry of Object.values(quantiteParLigne)) {
      const { produit: produitId, format_id: formatId, quantite: quantiteTotale } = entry;
      const ligneCommande = order.lignesCommande?.find(
        l => l.produit?._id === produitId && l.format_id?.toString() === formatId
      );
      const quantiteRestante = ligneCommande
        ? (ligneCommande.quantite_restante !== undefined ? ligneCommande.quantite_restante : ligneCommande.quantite)
        : 0;

      if (quantiteTotale > quantiteRestante) {
        const produitNom = ligneCommande?.produit?.nom || 'Produit inconnu';
        setErrorMessage(`Erreur: Vous essayez de livrer ${quantiteTotale} unités de "${produitNom}" mais il ne reste que ${quantiteRestante} unités à livrer. Vérifiez que vous n'avez pas ajouté le même produit plusieurs fois.`);
        return;
      }
    }

    // Regrouper les lignes identiques (même produit + même format) en une seule ligne
    const lignesGroupees = [];
    for (const entry of Object.values(quantiteParLigne)) {
      const { produit: produitId, format_id: formatId, quantite: quantiteTotale } = entry;
      lignesGroupees.push({
        produit: produitId,
        format_id: formatId,
        quantite: quantiteTotale
      });
    }

    onCreateDelivery(order._id, lignesGroupees);
    setShowCreateDeliveryModal(false);
    setDeliveryLines([]);
    setErrorMessage('');
  };

  const getAvailableQuantity = (produitId, formatId) => {
    const ligne = order.lignesCommande?.find(
      l => l.produit?._id === produitId && l.format_id?.toString() === formatId
    );
    return ligne ? (ligne.quantite_restante || ligne.quantite) : 0;
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 p-3 sm:p-6 transition-colors">
      {/* Header with Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 mb-2">
            <h3 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white tracking-tight">Détails de la Commande</h3>
            <span
              className="px-2.5 py-0.5 sm:px-3 sm:py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 font-mono font-bold text-xs sm:text-sm rounded-lg border border-blue-200 dark:border-blue-800/50 self-start"
              title={`ID Complet: ${order._id}`}
            >
              {order.id_formate || `#${formatIdBadge(order, 'commande')}`}
            </span>
            {order.mode_paiement === 'CARTE' && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 sm:px-3 sm:py-1 bg-purple-50 dark:bg-purple-950/30 text-purple-700 dark:text-purple-300 font-bold text-xs sm:text-sm rounded-lg border border-purple-200 dark:border-purple-800/50 self-start">
                💳 Carte Stripe
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-500 dark:text-slate-400">
            <p className="flex items-center gap-2">
              <span className="text-gray-400">🏪</span>
              <span className="font-semibold text-gray-700 dark:text-slate-200">{order.pointDeVente?.nom || 'N/A'}</span>
            </p>
            {order.planification && (
              <p className="flex items-center gap-2 bg-brand-50 dark:bg-brand-900/20 px-2 py-1 rounded-lg border border-brand-100 dark:border-brand-800/50">
                <span className="text-brand-600 dark:text-brand-400">🚚</span>
                <span className="font-bold text-brand-700 dark:text-brand-300">
                  Prévue pour: {new Date(order.planification.date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })} ({order.planification.creneau})
                </span>
              </p>
            )}
          </div>
        </div>
        <div className={`px-4 py-2 self-start sm:self-center inline-flex items-center text-xs font-bold rounded-full border shadow-sm ${statusConfig.color}`}>
          <span className="mr-2 text-base">{statusConfig.icon}</span>
          <span className="uppercase tracking-wider">{statusConfig.label}</span>
        </div>
      </div>

      {/* Progress Steps */}
      <div className="mb-10 sm:mb-12 px-1 sm:px-4">
        <div className="relative flex items-center justify-between">
          <div className="absolute top-1/2 left-0 w-full h-1 bg-gray-100 dark:bg-slate-700 -translate-y-1/2 z-0 rounded-full" />

          {[
            { step: 1, label: 'En attente', icon: '⏱' },
            { step: 2, label: 'Préparée', icon: '📦' },
            { step: 3, label: 'En livraison', icon: '🚚' },
            { step: 4, label: 'Livrée', icon: '✓' }
          ].map((item) => {
            const isActive = statusConfig.step >= item.step;
            const isCurrent = statusConfig.step === item.step;

            return (
              <div key={item.step} className="relative z-10 flex flex-col items-center">
                <div className={`w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center text-sm sm:text-xl transition-all duration-500 shadow-sm ${isActive
                    ? 'bg-blue-600 text-white scale-110 shadow-lg shadow-blue-200 dark:shadow-none'
                    : 'bg-white dark:bg-slate-800 border-2 border-gray-100 dark:border-slate-700 text-gray-300 dark:text-slate-600'
                  } ${isCurrent ? 'ring-4 ring-blue-50 dark:ring-blue-900/20' : ''}`}>
                  {item.icon}
                </div>
                <span className={`absolute -bottom-6 sm:-bottom-7 text-[8px] sm:text-[10px] uppercase tracking-wider sm:tracking-widest font-bold transition-colors duration-300 whitespace-nowrap ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400 dark:text-slate-500'
                  }`}>
                  {item.label}
                </span>
                {isCurrent && (
                  <div className="absolute top-0 w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl animate-ping bg-blue-400 opacity-20 z-[-1]" />
                )}
              </div>
            );
          })}

          <div
            className="absolute top-1/2 left-0 h-1 bg-blue-600 -translate-y-1/2 transition-all duration-1000 ease-out z-[5] rounded-full"
            style={{ width: `${Math.max(0, (statusConfig.step - 1) / 3 * 100)}%` }}
          />
        </div>
      </div>

      {/* Order Lines */}
      <div className="mb-8">
        <h4 className="text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
          <span className="w-1.5 h-1.5 bg-blue-600 rounded-full"></span>
          Articles commandés
        </h4>

        {/* Desktop Table */}
        <div className="hidden sm:block border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden bg-white dark:bg-slate-800 shadow-sm">
          <div className="max-h-[400px] overflow-auto scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-700 scrollbar-track-transparent">
            <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700 border-collapse">
              <thead className="bg-slate-50/50 dark:bg-slate-900/50 sticky top-0 z-10 backdrop-blur-md">
                <tr>
                  <th colSpan="2" className="px-6 py-4 text-left text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">Produit</th>
                  <th className="px-4 py-4 text-center text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest w-24">Commandé</th>
                  <th className="px-4 py-4 text-center text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest w-28">Reste</th>
                  <th className="px-6 py-4 text-right text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest w-32">Prix Unit.</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-slate-800 divide-y divide-slate-100 dark:divide-slate-700/50">
                {order.lignesCommande?.map((ligne, idx) => {
                  const product = ligne.produit;
                  const lot = ligne.lot;
                  const restant = ligne.quantite_restante !== undefined ? ligne.quantite_restante : ligne.quantite;

                  return (
                    <tr key={idx} className="group hover:bg-slate-50/80 dark:hover:bg-slate-700/50 transition-all border-b border-slate-100 dark:border-slate-700/50 last:border-0">
                      <td className="py-4 pl-6 pr-2 w-16">
                        <div className="w-12 h-12 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl overflow-hidden shadow-sm group-hover:scale-105 transition-transform flex items-center justify-center p-1">
                          {product?.image ? (
                            <img src={getImageUrl(product.image)} alt={product.nom} className="w-full h-full object-contain" />
                          ) : (
                            <span className="text-slate-300">📦</span>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-2">
                        <div className="flex flex-col">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-bold text-slate-900 dark:text-white text-sm leading-tight">{product?.nom || 'N/A'}</span>
                            {product && <ProductCodeBadge produit={product} size="xs" />}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 font-medium uppercase tracking-tighter">
                            {product?.marque?.nom || 'Sans marque'}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-center">
                        <div className="inline-flex flex-col items-center">
                          <span className="text-sm font-bold text-slate-700 dark:text-slate-300">{ligne.quantite}</span>
                          <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">unités</span>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-center">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-[11px] font-black ring-1 ${restant === 0
                            ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 ring-emerald-100 dark:ring-emerald-800'
                            : 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 ring-blue-100 dark:ring-blue-800'
                          }`}>
                          {restant}
                        </span>
                      </td>
                      <td className="py-4 pl-2 pr-6 text-right">
                        <div className="text-sm font-semibold text-slate-900 dark:text-white">
                          {(ligne.prix_unitaire || 0).toFixed(2)}
                          <span className="text-[10px] ml-1 opacity-50 font-normal">DT</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Mobile Card Layout */}
        <div className="sm:hidden space-y-3">
          {order.lignesCommande?.map((ligne, idx) => {
            const product = ligne.produit;
            const formats = product?.formats || [];
            const format = formats.find(f => f._id === ligne.format_id?.toString());
            const restant = ligne.quantite_restante !== undefined ? ligne.quantite_restante : ligne.quantite;

            return (
              <div key={idx} className="bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl p-4 shadow-sm flex flex-col gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl overflow-hidden p-1 flex-shrink-0 flex items-center justify-center shadow-sm">
                    {product?.image ? (
                      <img src={getImageUrl(product.image)} alt={product.nom} className="w-full h-full object-contain" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-2xl">📦</div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="text-sm font-black text-slate-900 dark:text-white truncate">{product?.nom || 'N/A'}</div>
                      {product && <ProductCodeBadge produit={product} size="xs" />}
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 font-medium uppercase tracking-tighter">
                        {product?.marque?.nom || 'Sans marque'}
                      </div>
                      {format && (
                        <div className="text-[10px] text-blue-600 dark:text-blue-400 font-bold bg-blue-50 dark:bg-blue-900/30 px-1.5 py-0.5 rounded-md border border-blue-100 dark:border-blue-800">
                          {format.volume}L • {format.emballage}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-50 dark:border-slate-700/50">
                  <div className="text-center">
                    <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-1">Cmd</span>
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{ligne.quantite}</p>
                  </div>
                  <div className="text-center">
                    <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-1">Reste</span>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-black ring-1 ${restant === 0
                        ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 ring-emerald-100 dark:ring-emerald-800'
                        : 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 ring-blue-100 dark:ring-blue-800'
                      }`}>
                      {restant}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-1">Prix</span>
                    <p className="text-sm font-black text-slate-900 dark:text-white">{(ligne.prix_unitaire || 0).toFixed(2)} <span className="text-[10px] opacity-50">DT</span></p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap gap-2 sm:gap-3 pt-4 sm:pt-6 border-t border-gray-100 dark:border-slate-700">
        <button
          onClick={() => onViewDetails && onViewDetails(order)}
          className="inline-flex items-center gap-1.5 sm:gap-2 px-3 py-2 sm:px-5 sm:py-2.5 bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 text-gray-600 dark:text-slate-300 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-600 hover:border-gray-300 dark:hover:border-slate-500 transition-all duration-200 font-bold text-xs sm:text-sm shadow-sm"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </svg>
          Voir détails
        </button>

        {order.statut === 'EN_ATTENTE' && (
          <button
            onClick={() => onPrepare(order._id)}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-4 py-2 sm:px-6 sm:py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all duration-200 font-bold text-xs sm:text-sm shadow-md hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
            Préparer la commande
          </button>
        )}

        {order.statut === 'PREPAREE' && (
          <button
            onClick={() => setShowCreateDeliveryModal(true)}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-all duration-200 font-bold text-sm shadow-md hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            Créer livraison
          </button>
        )}

        {order.statut === 'EN_LIVRAISON' && (() => {
          const hasRemainingQuantity = order.lignesCommande?.some(ligne =>
            (ligne.quantite_restante !== undefined ? ligne.quantite_restante : ligne.quantite) > 0
          );

          return hasRemainingQuantity ? (
            <button
              onClick={() => setShowCreateDeliveryModal(true)}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-all duration-200 font-bold text-sm shadow-md hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              Autre livraison
            </button>
          ) : null;
        })()}

        {order.statut !== 'LIVREE' && order.statut !== 'ANNULEE' && order.statut !== 'ECHEC' && order.statut !== 'CONFIRMEE' && (
          <>
            <button
              onClick={() => onEdit(order)}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl transition-all duration-300 font-bold text-sm shadow-sm ${order.statut === 'PREPAREE' || order.statut === 'EN_LIVRAISON'
                ? 'bg-gray-100 dark:bg-slate-700 text-gray-400 dark:text-slate-500 cursor-not-allowed border border-transparent'
                : 'bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-amber-600 dark:text-amber-400 hover:bg-amber-500 hover:text-white hover:border-amber-500 hover:shadow-md'
                }`}
              disabled={order.statut === 'PREPAREE' || order.statut === 'EN_LIVRAISON'}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              Modifier
            </button>
            <button
              onClick={() => onCancel(order._id)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-500 hover:text-white hover:border-red-500 transition-all duration-300 font-bold text-sm shadow-sm"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              Annuler
            </button>
          </>
        )}
      </div>

      {/* Create Delivery Modal */}
      {showCreateDeliveryModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col border border-gray-200 dark:border-slate-700">
            {/* Error Message Banner - Fixed at top */}
            {errorMessage && (
              <div className="bg-red-50 dark:bg-red-900/20 border-b-2 border-red-200 dark:border-red-800 p-4 flex items-start gap-3 animate-slideDown">
                <svg className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div className="flex-1">
                  <p className="text-sm font-medium text-red-800 dark:text-red-300">{errorMessage}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setErrorMessage('')}
                  className="text-red-400 hover:text-red-600 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            )}

            <div className="p-6 border-b border-gray-200 dark:border-slate-700 flex justify-between items-center">
              <div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">Créer une Livraison</h3>
                <p className="text-sm text-gray-600 dark:text-slate-400 mt-1">
                  Sélectionnez les produits et quantités à livrer
                </p>
              </div>
              <button
                onClick={() => {
                  setShowCreateDeliveryModal(false);
                  setDeliveryLines([]);
                  setErrorMessage('');
                }}
                className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition-all"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto flex-1 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-700">
              {deliveryLines.map((line, index) => {
                const isOverLimit = line.produit && line.format_id && isLineOverLimit(line.produit, line.format_id);
                const totalForLine = line.produit && line.format_id
                  ? getTotalQuantityForLineKey(line.produit, line.format_id)
                  : 0;
                const availableForLine = line.produit && line.format_id
                  ? getAvailableQuantity(line.produit, line.format_id)
                  : 0;

                return (
                  <div key={index} className={`flex flex-col sm:flex-row gap-3 items-stretch sm:items-start p-3 sm:p-4 rounded-lg ${isOverLimit ? 'bg-red-50 dark:bg-red-900/20 border-2 border-red-300 dark:border-red-800' : 'bg-gray-50 dark:bg-slate-900/50'}`}>
                    <div className="flex-1">
                      <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                        Produit / Format
                      </label>
                      <select
                        value={line.produit && line.format_id ? `${line.produit}::${line.format_id}` : ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (!val) {
                            handleDeliveryLineChange(index, 'produit', '');
                            handleDeliveryLineChange(index, 'format_id', '');
                            return;
                          }
                          const [produitId, formatId] = val.split('::');
                          handleDeliveryLineChange(index, 'produit', produitId);
                          handleDeliveryLineChange(index, 'format_id', formatId);
                        }}
                        className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg p-2 focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white transition-colors"
                      >
                        <option value="">Sélectionner un produit / format</option>
                        {order.lignesCommande
                          ?.filter(l => (l.quantite_restante || l.quantite) > 0)
                          .map((ligne) => {
                            const product = ligne.produit;
                            const formats = product?.formats || [];
                            const format = formats.find(f => f._id === ligne.format_id?.toString());
                            const labelFormat = format
                              ? `${format.emballage} ${format.volume}L`
                              : `Format inconnu`;
                            const key = `${product._id}::${ligne.format_id}`;
                            const restant = ligne.quantite_restante !== undefined ? ligne.quantite_restante : ligne.quantite;
                            return (
                              <option key={key} value={key}>
                                {product.nom} – {labelFormat} (Restant: {restant})
                              </option>
                            );
                          })}
                      </select>
                      {isOverLimit && (
                        <p className="text-xs text-red-600 dark:text-red-400 mt-1 font-semibold">
                          ⚠️ Total saisi: {totalForLine} / Disponible: {availableForLine}
                        </p>
                      )}
                    </div>
                    <div className="w-full sm:w-32">
                      <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                        Quantité
                      </label>
                      <input
                        type="number"
                        min="1"
                        max={getAvailableQuantity(line.produit)}
                        value={line.quantite}
                        onChange={(e) => handleDeliveryLineChange(index, 'quantite', parseInt(e.target.value) || 0)}
                        className={`w-full bg-white dark:bg-slate-700 border rounded-lg p-2 focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white ${isOverLimit ? 'border-red-500' : 'border-gray-300 dark:border-slate-600'}`}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveDeliveryLine(index)}
                      className="mt-0 sm:mt-8 p-2 text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200 hover:shadow-sm self-end sm:self-auto"
                      title="Supprimer cette ligne"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                );
              })}

              <button
                onClick={handleAddDeliveryLine}
                className="w-full py-3 border-2 border-dashed border-gray-300 dark:border-slate-700 rounded-xl text-gray-600 dark:text-slate-400 hover:border-indigo-400 dark:hover:border-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-all duration-200 font-bold flex items-center justify-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                Ajouter un produit
              </button>
            </div>

            <div className="p-6 border-t border-gray-200 dark:border-slate-700 flex justify-end gap-3 bg-gray-50 dark:bg-slate-800/50">
              <button
                onClick={() => {
                  setShowCreateDeliveryModal(false);
                  setDeliveryLines([]);
                  setErrorMessage('');
                }}
                className="inline-flex items-center gap-2 px-6 py-2.5 text-gray-700 dark:text-slate-300 bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-600 hover:border-gray-400 dark:hover:border-slate-500 transition-all duration-200 font-bold shadow-sm"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
                Annuler
              </button>
              <button
                onClick={handleSubmitDelivery}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-all duration-200 font-bold shadow-md hover:shadow-lg"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Créer la livraison
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrderWorkflow;
