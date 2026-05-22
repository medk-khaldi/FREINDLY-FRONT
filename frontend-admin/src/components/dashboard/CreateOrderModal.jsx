import React, { useState, useMemo, useEffect } from 'react';
import Modal from '../common/Modal';
import SmartSearch from '../common/SmartSearch';
import { getImageUrl } from '../../utils/imageUtils';

// Utilitaire simple pour formater un prix
const formatPrice = (price) => {
  if (price === undefined || price === null) return '0.00';
  return Number(price).toFixed(2);
};

const CreateOrderModal = ({ isOpen, onClose, onSubmit, pointsDeVente, products, stocks = [], lots = [] }) => {
  const [selectedPointDeVente, setSelectedPointDeVente] = useState('');
  const [orderLines, setOrderLines] = useState([]);
  const [productSearchTerms, setProductSearchTerms] = useState({});
  const [errorMessage, setErrorMessage] = useState('');

  // Réinitialiser le formulaire quand le modal s'ouvre
  useEffect(() => {
    if (isOpen) {
      setSelectedPointDeVente('');
      setOrderLines([]);
      setProductSearchTerms({});
      setErrorMessage('');
    }
  }, [isOpen]);

  // Calculer le stock disponible pour une ligne
  const getStockDisponible = (line) => {
    if (!line.produit) return 0;
    const produitId = line.produit;
    
    // Utiliser les stocks consolidés pour obtenir la quantité disponible
    const stockConsolide = stocks.find(sc => {
      const scProduitId = sc.produit?._id || sc.produit;
      return String(scProduitId) === String(produitId);
    });
    
    return stockConsolide ? (stockConsolide.quantite_disponible || 0) : 0;
  };

  // Calculer la quantité réelle en unités individuelles (avec conversion lot)
  const getQuantiteReelle = (line) => {
    if (!line.produit || !line.quantite) return 0;
    
    // Si un lot est sélectionné, multiplier par la quantité unitaire du lot
    if (line.lot) {
      const lots = getLotsForProduct(line.produit);
      const selectedLot = lots.find(lot => lot._id === line.lot);
      if (selectedLot) {
        return line.quantite * selectedLot.quantite_unitaire;
      }
    }
    
    // Sinon, retourner la quantité directe
    return line.quantite;
  };

  // Obtenir le prix du produit (avec conversion lot si applicable)
  const getPrixProduit = (produitId, lotId = null) => {
    if (!produitId) return 0;
    const product = products.find(p => p._id === produitId);
    return product?.prix_reference || 0; // Toujours retourner le prix par unité individuelle
  };

  // Obtenir les lots disponibles pour un produit
  const getLotsForProduct = (produitId) => {
    if (!produitId) return [];
    const product = products.find(p => p._id === produitId);
    
    if (!product?.lots) return [];
    
    // Si product.lots contient des objets complets, les retourner directement
    if (product.lots.length > 0 && typeof product.lots[0] === 'object' && product.lots[0]._id) {
      return product.lots;
    }
    
    // Sinon, si product.lots contient des IDs, filtrer depuis la liste lots
    return lots.filter(lot => product.lots.includes(lot._id));
  };

  // Filtrer les produits pour la recherche
  const getFilteredProducts = (searchTerm) => {
    if (!searchTerm || searchTerm.length === 0) {
      // Si pas de terme de recherche, retourner tous les produits (limité à 50)
      return products.slice(0, 50);
    }
    
    const term = searchTerm.toLowerCase();
    return products.filter(p => 
      p.nom?.toLowerCase().includes(term) ||
      p.marque?.nom?.toLowerCase().includes(term) ||
      p.categorie?.nom?.toLowerCase().includes(term)
    ).slice(0, 50); // Limiter à 50 résultats
  };

  // Calculer le prix total de la commande
  const prixTotal = useMemo(() => {
    return orderLines.reduce((sum, line) => {
      if (!line.produit || !line.quantite) return sum;
      const prix = getPrixProduit(line.produit, line.lot);
      const quantiteReelle = getQuantiteReelle(line);
      return sum + (quantiteReelle * prix);
    }, 0);
  }, [orderLines, products, lots]);

  const handleAddLine = () => {
    setOrderLines([...orderLines, {
      produit: '',
      lot: '',
      quantite: 0
    }]);
  };

  const handleRemoveLine = (index) => {
    setOrderLines(orderLines.filter((_, i) => i !== index));
  };

  const handleLineChange = (index, field, value) => {
    const updated = [...orderLines];
    updated[index][field] = value;
    // Quand on change de produit, réinitialiser le lot et la quantité
    if (field === 'produit') {
      updated[index].lot = '';
      updated[index].quantite = 0;
    }
    setOrderLines(updated);
  };

  const handleProductSelect = (index, productId) => {
    const product = products.find(p => p._id === productId);
    handleLineChange(index, 'produit', productId);
    setProductSearchTerms({...productSearchTerms, [index]: product?.nom || ''});
  };

  // Validation de base: stock suffisant uniquement (le seuil minimum est informatif)
  const hasErrors = orderLines.some(line => {
    if (!line.produit || !line.quantite) return false;
    const disponible = getStockDisponible(line);
    const quantiteReelle = getQuantiteReelle(line);
    
    // Vérifier stock insuffisant - SEUL blocage réel
    return quantiteReelle > disponible;
  });


  const handleSubmit = (e) => {
    e.preventDefault();

    // Réinitialiser le message d'erreur
    setErrorMessage('');

    if (!selectedPointDeVente) {
      setErrorMessage('Veuillez sélectionner un point de vente');
      return;
    }

    const validLines = orderLines.filter(l => l.produit && l.quantite > 0);
    if (validLines.length === 0) {
      setErrorMessage('Veuillez ajouter au moins un produit');
      return;
    }

    // Construire le payload pour l'API
    const lignesConverties = validLines.map(line => {
      const product = products.find(p => p._id === line.produit);
      const prix = getPrixProduit(line.produit, line.lot);
      const quantiteReelle = getQuantiteReelle(line); // Quantité en unités individuelles
      
      return {
        produit: line.produit,
        format_id: product?.format?._id || null, // Utiliser le format du produit s'il existe
        lot: line.lot || null, // Inclure le lot s'il est sélectionné
        quantite: quantiteReelle, // Envoyer la quantité convertie
        quantite_lots: line.lot ? line.quantite : null, // Quantité en lots si applicable
        prix_unitaire: prix // Ajouter le prix unitaire calculé
      };
    });

    onSubmit({
      point_vente: selectedPointDeVente,
      lignes: lignesConverties
    });

    // Ne pas réinitialiser ici - laisser le parent fermer le modal
    // Le reset se fera dans handleClose quand le parent fermera le modal
  };

  const handleClose = () => {
    setSelectedPointDeVente('');
    setOrderLines([]);
    setProductSearchTerms({});
    onClose();
  };

  return (
    <Modal 
        isOpen={isOpen} 
        onClose={handleClose} 
        title="Créer une Commande" 
        size="lg"
        errorMessage={errorMessage}
        onClearError={() => setErrorMessage('')}
    >
      <form onSubmit={handleSubmit} className="space-y-6 min-h-[450px]">
        {/* Point de Vente Selection */}
        <div>
          <SmartSearch
            label="Point de Vente"
            value={selectedPointDeVente}
            onChange={(value) => setSelectedPointDeVente(value || '')}
            options={pointsDeVente.map(pdv => ({
              ...pdv,
              displayValue: `${pdv.nom}${pdv.adresse ? ` - ${pdv.adresse}` : ''}`
            }))}
            displayField="displayValue"
            placeholder="Rechercher un point de vente..."
            allowCreate={false}
            required={true}
          />
          
          {selectedPointDeVente && (
            <div className="mt-3 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl flex items-start gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
              <div className="bg-blue-100 dark:bg-blue-800 p-2.5 rounded-xl text-blue-600 dark:text-blue-400 shadow-sm border border-blue-200 dark:border-blue-700">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-black text-blue-900 dark:text-blue-100 truncate">
                  {pointsDeVente.find(p => p._id === selectedPointDeVente)?.nom}
                </h4>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <svg className="w-3.5 h-3.5 text-blue-500 dark:text-blue-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  </svg>
                  <p className="text-xs text-blue-700 dark:text-blue-300 font-medium truncate">
                    {pointsDeVente.find(p => p._id === selectedPointDeVente)?.adresse}
                  </p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setSelectedPointDeVente('')}
                className="text-blue-400 hover:text-blue-600 p-1 hover:bg-blue-100 rounded-lg transition-colors"
                title="Changer de point de vente"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          )}
        </div>

        {/* Info: Date générée automatiquement */}
        

        {/* Alerte globale si erreurs de stock */}
        {hasErrors && (
          <div className="bg-red-50 dark:bg-red-900/20 border-2 border-red-300 dark:border-red-800 rounded-lg p-4">
            <div className="flex items-start">
              <span className="text-2xl mr-3">❌</span>
              <div>
                <h4 className="font-semibold text-red-800 dark:text-red-300 mb-1">Stock insuffisant</h4>
                <p className="text-sm text-red-700 dark:text-red-400">
                  Certaines lignes dépassent le stock disponible. 
                  Veuillez réduire les quantités pour pouvoir commander.
                </p>
              </div>
            </div>
          </div>
        )}


        {/* Order Lines */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-3">
            Produits <span className="text-red-500">*</span>
          </label>

          <div className="space-y-3">
            {orderLines.map((line, index) => {
              const product = products.find(p => p._id === line.produit);
              const disponible = getStockDisponible(line);
              const quantiteReelle = getQuantiteReelle(line);
              
              // Vérifier stock insuffisant
              const isOverStock = quantiteReelle > disponible && line.quantite > 0;
              
              const hasError = isOverStock;
              const prix = getPrixProduit(line.produit, line.lot);

              return (
                <div key={index} className={`p-4 rounded-lg border-2 ${
                  hasError ? 'bg-red-50 dark:bg-red-900/20 border-red-300 dark:border-red-800' : 'bg-gray-50 dark:bg-slate-800/50 border-gray-200 dark:border-slate-700'
                }`}>
                  {/* Alertes par ligne - séparées pour plus de visibilité */}
                  {isOverStock && (
                    <div className="mb-3 p-2 bg-red-100 dark:bg-red-900/40 border border-red-300 dark:border-red-800 rounded text-sm">
                      <p className="text-red-700 dark:text-red-300 font-semibold">
                        ⚠️ Stock insuffisant: vous demandez {line.quantite} {line.lot ? 'lots' : 'unités'} 
                        {line.lot && ` (= ${quantiteReelle} unités individuelles)`} mais seulement {disponible} unités disponibles
                      </p>
                    </div>
                  )}
                  

                  <div className="flex gap-4 items-start">
                    {line.produit && (
                      <div className="w-16 h-16 sm:w-20 sm:h-20 bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 rounded-xl overflow-hidden flex-shrink-0 shadow-sm">
                        {(() => {
                          const p = products.find(prod => String(prod._id) === String(line.produit));
                          return p?.image ? (
                            <img src={getImageUrl(p.image)} alt={p.nom} className="w-full h-full object-contain" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-gray-50 dark:bg-slate-800 text-gray-300 dark:text-slate-600">
                              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                            </div>
                          );
                        })()}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <SmartSearch
                        label="Produit"
                        value={line.produit}
                        onChange={(value) => handleProductSelect(index, value)}
                        options={products.map(p => {
                          const stockConsolide = stocks.find(sc => String(sc.produit?._id || sc.produit) === String(p._id));
                          const stockDispo = stockConsolide ? (stockConsolide.quantite_disponible || 0) : 0;
                          return {
                            ...p,
                            subLabel: `${p.marque?.nom || ''} • ${p.categorie?.nom || ''} • Stock: ${stockDispo}u`,
                            image: p.image // 🆕 On passe l'image
                          };
                        })}
                        placeholder="Rechercher un produit..."
                        allowCreate={false}
                        required={true}
                        size="sm"
                      />
                    </div>
                    {orderLines.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveLine(index)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors mt-5"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    )}
                  </div>

                  {/* Affichage du stock disponible */}
                  {line.produit && (
                    <div className="mt-3">
                      <p className="text-sm text-gray-600 dark:text-slate-400">
                        Stock disponible: {disponible} unités
                      </p>
                    </div>
                  )}

                  {/* Sélection du lot - seulement si le produit a des lots */}
                  {line.produit && getLotsForProduct(line.produit).length > 0 && (
                    <div className="mt-3">
                      <label className="block text-sm text-gray-600 dark:text-slate-400 mb-1">
                        Type de Lot (optionnel)
                      </label>
                      <select
                        value={line.lot}
                        onChange={(e) => handleLineChange(index, 'lot', e.target.value)}
                        className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white transition-colors"
                      >
                        <option value="">Unité simple </option>
                        {getLotsForProduct(line.produit).map(lot => (
                          <option key={lot._id} value={lot._id}>
                            {lot.nom} (×{lot.quantite_unitaire})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="flex gap-3 mt-3">
                    <div className="flex-1">
                      <label className="block text-xs text-gray-600 dark:text-slate-400 mb-1">
                        Quantité (en unités)
                      </label>
                      <input
                        type="number"
                        min="1"
                        placeholder="Quantité en unités"
                        value={line.quantite || ""}
                        onChange={(e) => {
                          const val = parseInt(e.target.value);
                          if (val >= 0 || e.target.value === "") {
                            handleLineChange(index, 'quantite', val || 0);
                          }
                        }}
                        className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white"
                        required
                      />
                    </div>
                    <div className="flex-1">
                      <label className="block text-xs text-gray-600 dark:text-slate-400 mb-1">
                        Prix unitaire (DT)
                      </label>
                      <div className="w-full border border-gray-100 dark:border-slate-700 rounded-lg p-2 bg-gray-50 dark:bg-slate-800 text-sm text-gray-700 dark:text-slate-300">
                        {product ? `${formatPrice(prix)} DT` : 'Sélectionnez un produit'}
                      </div>
                    </div>
                  </div>

                  {/* Sous-total */}
                  {line.quantite > 0 && product && (
                    <div className="mt-3 pt-3 border-t border-gray-200 dark:border-slate-700 flex justify-between text-sm">
                      <span className="text-gray-600 dark:text-slate-400">Sous-total:</span>
                      <span className="font-semibold text-gray-900 dark:text-white">
                        {(getQuantiteReelle(line) * prix).toFixed(2)} DT
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleAddLine}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-800 border border-blue-300 dark:border-blue-800 text-blue-700 dark:text-blue-400 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/30 hover:border-blue-400 dark:hover:border-blue-700 transition-all duration-200 text-sm font-medium shadow-sm w-full justify-center"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Ajouter un autre produit
          </button>
        </div>

        {/* Total */}
        {orderLines.length > 0 && (
          <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-gray-700 dark:text-slate-300">Total estimé:</span>
              <span className="text-xl font-bold text-blue-600 dark:text-blue-400">
                {prixTotal.toFixed(2)} DT
              </span>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-slate-700">
          <button
            type="button"
            onClick={handleClose}
            className="px-6 py-2 text-gray-700 dark:text-slate-300 bg-gray-100 dark:bg-slate-800 rounded-lg hover:bg-gray-200 dark:hover:bg-slate-700 transition-colors font-medium"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={hasErrors || orderLines.length === 0}
            className={`px-6 py-2 rounded-lg transition-all shadow-lg font-medium ${hasErrors || orderLines.length === 0
              ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
              : 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-700 hover:to-indigo-700'
              }`}
            title={hasErrors ? 'Corrigez les erreurs avant de soumettre' : ''}
          >
            Créer la commande
          </button>
        </div>

        {/* Spacer for mobile keyboard - allows scrolling last elements to the top */}
        <div className="h-64 sm:hidden"></div>
      </form>
    </Modal>
  );
};

export default CreateOrderModal;
