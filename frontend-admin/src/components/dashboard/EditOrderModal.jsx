import React, { useState, useEffect, useMemo, useRef } from 'react';
import Modal from '../common/Modal';
import { getImageUrl } from '../../utils/imageUtils';
 
const formatPrice = (price) => {
  if (price === undefined || price === null) return '0.00';
  return Number(price).toFixed(2);
};

const EditOrderModal = ({ isOpen, onClose, onSubmit, order, products, stocks, lots }) => {
  const [orderLines, setOrderLines] = useState([]);
  const [productSearchTerms, setProductSearchTerms] = useState({});
  const [errorMessage, setErrorMessage] = useState('');
  const isInitialized = useRef(false);
  const currentOrderId = useRef(null);

  console.log('🎨 EditOrderModal render:', { 
    isOpen, 
    hasOrder: !!order, 
    productsCount: products?.length || 0,
    orderLinesCount: orderLines.length,
    orderLines: orderLines.map(l => ({ produit: l.produit, quantite: l.quantite }))
  });

  const getOriginalLine = (produitId) => {
    if (!order || !order.lignesCommande) return null;
    return order.lignesCommande.find(l =>
      (l.produit?._id || l.produit) === produitId
    ) || null;
  };

  const getQuantiteOriginale = (produitId) => {
    const ligne = getOriginalLine(produitId);
    return ligne ? (ligne.quantite || 0) : 0;
  };

  // Fonction pour obtenir les lots disponibles pour un produit
  const getLotsForProduct = (produitId) => {
    if (!produitId || !lots || !products) return [];
    const product = products.find(p => p._id === produitId);
    if (!product || !product.lots || !Array.isArray(product.lots)) return [];
    
    // Filtrer les lots qui sont associés à ce produit
    const availableLots = lots.filter(lot => {
      // Vérifier si l'ID du lot est dans la liste des lots du produit
      return product.lots.some(productLotId => {
        const lotId = lot._id;
        const productLot = typeof productLotId === 'object' ? productLotId._id : productLotId;
        return String(lotId) === String(productLot);
      });
    });
    
    return availableLots;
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

  // Calculer le stock disponible pour un produit
  const getStockDisponible = (line) => {
    if (!line.produit) return 0;
    const produitId = line.produit;
    
    // Utiliser les stocks consolidés
    const stockConsolide = stocks.find(s => {
      const sid = s.produit?._id || s.produit;
      return String(sid) === String(produitId);
    });
    
    const disponible = stockConsolide ? (stockConsolide.quantite_disponible || 0) : 0;
    
    // IMPORTANT: Rajouter la quantité déjà réservée par CETTE commande
    // car on est en train de la modifier (le backend la libérera avant de re-réserver)
    const qteOriginale = getQuantiteOriginale(produitId);
    
    return disponible + qteOriginale;
  };

  // Calculer la quantité réelle en unités individuelles (avec conversion lot)
  const getQuantiteReelle = (line) => {
    if (!line.produit || !line.quantite) return 0;
    
    // Si un lot est sélectionné, multiplier par la quantité unitaire du lot
    if (line.isLot && line.lot) {
      const lot = lots.find(l => l._id === line.lot);
      if (lot) {
        return line.quantite * (lot.quantite_unitaire || 1);
      }
    }
    
    // Sinon, retourner la quantité directe
    return line.quantite;
  };

  // Calculer le prix total de la commande
  const prixTotal = useMemo(() => {
    return orderLines.reduce((sum, line) => {
      if (!line.produit || !line.quantite || !line.prix_unitaire) return sum;
      
      const quantiteReelle = getQuantiteReelle(line);
      return sum + (quantiteReelle * line.prix_unitaire);
    }, 0);
  }, [orderLines, lots]);

  // Initialiser les lignes avec les données de la commande existante
  useEffect(() => {
    console.log('📝 EditOrderModal - isOpen changed:', isOpen, 'order:', order?._id);
    
    // Réinitialiser seulement quand le modal s'ouvre
    if (isOpen && order && order.lignesCommande && Array.isArray(order.lignesCommande)) {
      // Vérifier si c'est une nouvelle commande ou si on vient d'ouvrir le modal
      const isNewOrder = order._id !== currentOrderId.current;
      
      if (isNewOrder) {
        console.log('📦 Initialisation des lignes pour commande:', order._id);
        console.log('📦 Lignes commande:', order.lignesCommande);
        
        currentOrderId.current = order._id;
        
        const initialLines = order.lignesCommande.map(ligne => {
          const produitId = ligne.produit?._id || ligne.produit;
          console.log('  - Ligne:', { produitId, quantite: ligne.quantite, prix: ligne.prix_unitaire, lot: ligne.lot });
          
          const product = products.find(p => p._id === produitId);
          
          // Si la ligne a un lot, initialiser avec les données du lot
          if (ligne.lot && ligne.quantite_lots) {
            return {
              produit: produitId,
              quantite: ligne.quantite_lots || 0, // Quantité en lots
              prix_unitaire: product?.prix_reference || ligne.prix_unitaire || 0, // Utiliser le prix de référence (unité)
              lot: ligne.lot._id || ligne.lot, // ID du lot
              isLot: true,
              quantiteUnites: ligne.quantite || 0 // Garder la référence en unités
            };
          } else {
            return {
              produit: produitId,
              quantite: ligne.quantite || 0, // Quantité en unités
              prix_unitaire: ligne.prix_unitaire || 0,
              lot: '',
              isLot: false
            };
          }
        });
        console.log('✅ Lignes initialisées:', initialLines);
        setOrderLines(initialLines);
        
        // Initialiser les termes de recherche avec les noms des produits
        const initialSearchTerms = {};
        order.lignesCommande.forEach((ligne, index) => {
          const produitId = ligne.produit?._id || ligne.produit;
          const product = products.find(p => p._id === produitId);
          if (product) {
            initialSearchTerms[index] = product.nom;
          }
        });
        console.log('🔍 Termes de recherche initialisés:', initialSearchTerms);
        setProductSearchTerms(initialSearchTerms);
        
        isInitialized.current = true;
      }
    } else if (!isOpen) {
      // Quand le modal se ferme, réinitialiser
      console.log('🔒 Modal fermé, réinitialisation');
      currentOrderId.current = null;
      isInitialized.current = false;
    }
  }, [isOpen, order, products]); // Dépendances: isOpen, order et products

  const handleAddLine = () => {
    console.log('➕ Ajout d\'une nouvelle ligne');
    console.log('📊 Lignes actuelles:', orderLines.length);
    const newLines = [...orderLines, { 
      produit: '', 
      quantite: 0,
      prix_unitaire: 0,
      lot: '',
      isLot: false
    }];
    console.log('📊 Nouvelles lignes:', newLines.length);
    setOrderLines(newLines);
  };

  const handleRemoveLine = (index) => {
    setOrderLines(orderLines.filter((_, i) => i !== index));
  };

  const handleLineChange = (index, field, value) => {
    const updated = [...orderLines];
    const oldValue = updated[index][field];
    updated[index][field] = value;
    
    if (field === 'produit') {
      // Réinitialiser les champs
      updated[index].quantite = 0;
      updated[index].lot = '';
      updated[index].isLot = false;
      
      // Charger le prix unitaire du produit sélectionné
      if (value) {
        console.log('🔍 Recherche du produit:', value);
        console.log('📦 Produits disponibles:', products.map(p => ({ id: p._id, nom: p.nom, prix: p.prix_unitaire })));
        
        const product = products.find(p => p._id === value);
        console.log('✅ Produit trouvé:', product);
        
        if (product) {
          // Utiliser prix_reference si prix_unitaire n'existe pas
          const prix = product.prix_unitaire || product.prix_reference || 0;
          
          if (prix > 0) {
            updated[index].prix_unitaire = prix;
            console.log(`💰 Prix unitaire chargé pour ${product.nom}: ${prix} DT`);
          } else {
            updated[index].prix_unitaire = 0;
            console.log(`⚠️ Pas de prix défini pour le produit ${product.nom} (prix_unitaire: ${product.prix_unitaire}, prix_reference: ${product.prix_reference})`);
          }
        } else {
          updated[index].prix_unitaire = 0;
          console.log(`❌ Produit non trouvé avec ID: ${value}`);
        }
      } else {
        updated[index].prix_unitaire = 0;
      }
    }
    
    if (field === 'lot') {
      const quantiteActuelle = updated[index].quantite;
      const prixActuel = updated[index].prix_unitaire;
      
      if (value && quantiteActuelle > 0) {
        // Passage à un lot
        const nouveauLot = lots.find(l => l._id === value);
        
        if (nouveauLot) {
          let quantiteEnUnites = quantiteActuelle;
          
          // Si on était déjà en mode lot, convertir d'abord en unités
          if (updated[index].isLot && oldValue) {
            const ancienLot = lots.find(l => l._id === oldValue);
            if (ancienLot) {
              quantiteEnUnites = quantiteActuelle * (ancienLot.quantite_unitaire || 1);
            }
          }
          
          // Convertir en nouveau lot (quantité seulement, le prix reste unitaire)
          const quantiteEnNouveauLot = Math.floor(quantiteEnUnites / (nouveauLot.quantite_unitaire || 1));
          updated[index].quantite = quantiteEnNouveauLot;
        }
        
        updated[index].isLot = true;
      } else if (value && quantiteActuelle === 0) {
        // Sélection d'un lot sans quantité
        updated[index].isLot = true;
      } else if (!value && updated[index].isLot && quantiteActuelle > 0) {
        // Passage aux unités simples depuis un lot
        const ancienLot = lots.find(l => l._id === oldValue);
        if (ancienLot) {
          const quantiteEnUnites = quantiteActuelle * (ancienLot.quantite_unitaire || 1);
          updated[index].quantite = quantiteEnUnites;
        }
        updated[index].isLot = false;
      } else {
        // Nouveau lot sans quantité ou reset
        updated[index].isLot = !!value;
        if (!quantiteActuelle) {
          updated[index].quantite = 0;
        }
      }
    }
    
    setOrderLines(updated);
  };

  const handleProductSelect = (index, productId) => {
    const product = products.find(p => p._id === productId);
    handleLineChange(index, 'produit', productId);
    setProductSearchTerms({...productSearchTerms, [index]: product?.nom || ''});
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Réinitialiser le message d'erreur
    setErrorMessage('');
    
    console.log('📤 Soumission modification:', orderLines);
    
    const validLines = orderLines.filter(l => l.produit && l.quantite > 0 && l.prix_unitaire > 0);
    if (validLines.length === 0) {
      setErrorMessage('Veuillez ajouter au moins un produit');
      return;
    }

    // Construire le payload pour l'API
    const lignesConverties = validLines.map(line => {
      let quantiteEnUnites = line.quantite;
      let quantiteLots = null;
      let lotId = null;
      
      // Si c'est un lot, convertir en unités
      if (line.isLot && line.lot) {
        const lot = lots.find(l => l._id === line.lot);
        if (lot) {
          quantiteEnUnites = line.quantite * (lot.quantite_unitaire || 1);
          quantiteLots = line.quantite;
          lotId = line.lot;
        }
      }
      
      return {
        produit: line.produit,
        quantite: quantiteEnUnites, // Toujours en unités pour le backend
        prix_unitaire: line.prix_unitaire,
        lot: lotId,
        quantite_lots: quantiteLots
      };
    });

    console.log('📦 Lignes converties:', lignesConverties);
    
    try {
      // Attendre le résultat de la soumission
      await onSubmit(order._id, { lignes: lignesConverties });
      // Si succès, le parent ferme le modal - ne rien faire ici
    } catch (err) {
      // En cas d'erreur, afficher le message
      console.error('Erreur lors de la soumission:', err);
      setErrorMessage(err.response?.data?.message || err.message || 'Erreur lors de la modification de la commande');
    }
  };

  const handleClose = () => {
    setOrderLines([]);
    setProductSearchTerms({});
    setErrorMessage('');
    currentOrderId.current = null;
    isInitialized.current = false;
    onClose();
  };

  if (!order) return null;

  // Vérifier s'il y a des erreurs (stock insuffisant uniquement - le seuil est informatif)
  const hasErrors = orderLines.some(line => {
    if (!line.produit || !line.quantite) return false;
    const disponible = getStockDisponible(line);
    const quantiteReelle = getQuantiteReelle(line);
    const originale = getQuantiteOriginale(line.produit);
    const difference = quantiteReelle - originale;
    
    // Vérifier stock insuffisant (seulement si on augmente la quantité)
    return difference > 0 && difference > disponible;
  });


  return (
    <Modal 
        isOpen={isOpen} 
        onClose={handleClose} 
        title="Modifier la Commande" 
        size="xl"
        errorMessage={errorMessage}
        onClearError={() => setErrorMessage('')}
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Info commande */}
        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <span className="text-gray-600 dark:text-slate-400">Point de vente:</span>
              <span className="ml-2 font-semibold text-slate-900 dark:text-white">
                {order.pointDeVente?.nom || 'N/A'}{order.pointDeVente?.adresse ? ` (${order.pointDeVente.adresse})` : ''}
              </span>
            </div>
            <div>
              <span className="text-gray-600 dark:text-slate-400">Statut:</span>
              <span className="ml-2 font-semibold text-slate-900 dark:text-white uppercase tracking-wider text-xs">{order.statut}</span>
            </div>
            {order.planification && (
              <div className="col-span-3 mt-2 pt-2 border-t border-blue-100 dark:border-blue-800/50 flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-xs">🚚</span>
                  <span className="text-gray-600 dark:text-slate-400 text-xs font-medium uppercase tracking-widest">Planification:</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="px-2 py-0.5 bg-white dark:bg-slate-800 border border-blue-200 dark:border-blue-700 rounded text-blue-700 dark:text-blue-300 font-bold text-xs">
                    📅 {new Date(order.planification.date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })}
                  </span>
                  <span className="px-2 py-0.5 bg-white dark:bg-slate-800 border border-blue-200 dark:border-blue-700 rounded text-blue-700 dark:text-blue-300 font-bold text-xs uppercase tracking-tighter">
                    ⏱ {order.planification.creneau}
                  </span>
                </div>
              </div>
            )}
            <div className="mt-2 text-right col-span-3">
              <span className="text-gray-600 dark:text-slate-400">Prix Total Estimé:</span>
              <span className="ml-2 font-bold text-blue-600 dark:text-blue-400">{prixTotal.toFixed(2)} DT</span>
            </div>
          </div>
        </div>

        {/* Alerte globale si erreurs de stock */}
        {hasErrors && (
          <div className="bg-red-50 dark:bg-red-900/20 border-2 border-red-300 dark:border-red-800 rounded-lg p-4">
            <div className="flex items-start">
              <span className="text-2xl mr-3">❌</span>
              <div>
                <h4 className="font-semibold text-red-800 dark:text-red-300 mb-1">Stock insuffisant</h4>
                <p className="text-sm text-red-700 dark:text-red-400">
                  Certains articles dépassent le stock disponible. 
                  Corrigez les quantités pour pouvoir commander.
                </p>
              </div>
            </div>
          </div>
        )}


        {/* Lignes de commande */}
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h4 className="font-semibold text-gray-900 dark:text-white">Articles</h4>
          </div>

          {orderLines.map((line, index) => {
            const product = products.find(p => p._id === line.produit);
            const quantiteOriginale = line.produit
              ? getQuantiteOriginale(line.produit)
              : 0;
            const disponible = getStockDisponible(line);
            const quantiteReelle = getQuantiteReelle(line);
            const difference = quantiteReelle - quantiteOriginale;
            const restantApres = disponible - (difference > 0 ? difference : 0);
            
            // Vérifications d'erreur
            const isOverStock = difference > 0 && difference > disponible;

            return (
              <div key={index} className={`border-2 rounded-lg p-4 ${
                isOverStock ? 'bg-red-50 dark:bg-red-900/20 border-red-300 dark:border-red-800' : 'bg-gray-50 dark:bg-slate-800/50 border-gray-200 dark:border-slate-700'
              }`}>
                {/* Alertes par ligne - séparées pour plus de visibilité */}
                {isOverStock && (
                  <div className="mb-3 p-2 bg-red-100 dark:bg-red-900/40 border border-red-300 dark:border-red-800 rounded text-sm">
                    <p className="text-red-700 dark:text-red-300 font-semibold">
                      ⚠️ Stock insuffisant: vous augmentez de {difference} unités mais seulement {disponible} disponibles (actuellement: {quantiteOriginale})
                    </p>
                  </div>
                )}
                

                <div className="flex gap-3 items-start mb-3">
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                      Produit
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={productSearchTerms[index] || ''}
                        onChange={(e) => {
                          setProductSearchTerms({...productSearchTerms, [index]: e.target.value});
                          if (!e.target.value) {
                            handleLineChange(index, 'produit', '');
                          }
                        }}
                        onFocus={(e) => {
                          // Afficher le dropdown au focus si aucun produit n'est sélectionné
                          if (!line.produit) {
                            setProductSearchTerms({...productSearchTerms, [index]: productSearchTerms[index] || ''});
                          }
                          // Fix mobile
                          if (window.innerWidth < 640) {
                            setTimeout(() => {
                              e.target.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            }, 300);
                          }
                        }}
                        onBlur={() => {
                          // Délai pour permettre le clic sur un élément du dropdown
                          setTimeout(() => {
                            const newTerms = {...productSearchTerms};
                            if (!line.produit) {
                              delete newTerms[index];
                            }
                            setProductSearchTerms(newTerms);
                          }, 200);
                        }}
                        placeholder="Cliquez pour voir tous les produits..."
                        className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 pr-8 text-slate-900 dark:text-white transition-colors"
                        required
                      />
                      <svg 
                        className="absolute right-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400"
                        fill="none" 
                        stroke="currentColor" 
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                      
                      {productSearchTerms.hasOwnProperty(index) && !line.produit && (
                        <div className="absolute z-[100] w-full mt-1 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl shadow-lg max-h-80 overflow-y-auto transition-colors">
                          {productSearchTerms[index] && (
                            <div className="sticky top-0 bg-gray-50 dark:bg-slate-900/50 px-4 py-2 border-b border-gray-200 dark:border-slate-700 text-xs text-gray-600 dark:text-slate-400">
                              {getFilteredProducts(productSearchTerms[index]).length} résultat(s) trouvé(s)
                            </div>
                          )}
                          {getFilteredProducts(productSearchTerms[index]).length > 0 ? (
                            getFilteredProducts(productSearchTerms[index]).map(p => (
                              <div
                                key={p._id}
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  handleProductSelect(index, p._id);
                                }}
                                className="px-4 py-3 hover:bg-blue-50 dark:hover:bg-blue-900/20 cursor-pointer border-b border-gray-100 dark:border-slate-700 last:border-b-0 transition-colors"
                              >
                                <div className="flex items-center gap-3">
                                  <div className="h-10 w-10 rounded-lg overflow-hidden bg-gray-100 dark:bg-slate-700 border border-gray-200 dark:border-slate-600 flex-shrink-0">
                                    {p.image ? (
                                      <img 
                                        src={getImageUrl(p.image)}
                                        alt={p.nom}
                                        className="h-full w-full object-cover"
                                      />
                                    ) : (
                                      <div className="h-full w-full bg-blue-100 flex items-center justify-center">
                                        <span className="text-blue-600 font-bold text-xs">
                                          {p.nom?.charAt(0) || '?'}
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="text-sm font-medium text-gray-900 dark:text-white truncate">{p.nom}</div>
                                    <div className="text-xs text-gray-500 dark:text-slate-400">
                                      {p.marque?.nom} • {p.categorie?.nom}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ))
                          ) : (
                            <div className="px-4 py-8 text-sm text-gray-500 dark:text-slate-500 text-center">
                              <svg className="w-12 h-12 mx-auto mb-2 text-gray-300 dark:text-slate-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              Aucun produit trouvé
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    {line.produit && product && (
                      <div className="mt-2 p-2 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded text-xs flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <svg className="w-3 h-3 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                          <span className="font-medium text-green-900 dark:text-green-300">Sélectionné:</span>
                          <span className="text-green-800 dark:text-green-400">{product.nom}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            handleLineChange(index, 'produit', '');
                            const newTerms = {...productSearchTerms};
                            newTerms[index] = '';
                            setProductSearchTerms(newTerms);
                          }}
                          className="text-green-600 hover:text-green-800"
                        >
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    )}
                    {line.produit && (
                      <p className="text-xs text-gray-600 dark:text-slate-400 mt-1">
                        Actuellement commandé: {quantiteOriginale} unités pour ce format.
                      </p>
                    )}
                  </div>
                  {orderLines.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveLine(index)}
                      className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors mt-7"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  )}
                </div>

                {/* Sélecteur de lot */}
                {line.produit && (
                  <div className="mb-3">
                    <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                      Type de Lot (optionnel)
                    </label>
                    <select
                      value={line.lot || ''}
                      onChange={(e) => handleLineChange(index, 'lot', e.target.value)}
                      className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white transition-colors"
                    >
                      <option value="">Unité simple (pas de conversion)</option>
                      {getLotsForProduct(line.produit).map(lot => (
                        <option key={lot._id} value={lot._id}>
                          {lot.nom} (x{lot.quantite_unitaire}) - Conversion automatique
                        </option>
                      ))}
                    </select>
                    {getLotsForProduct(line.produit).length === 0 && (
                      <p className="text-xs text-gray-500 dark:text-slate-500 mt-1">
                        Aucun lot disponible pour ce produit
                      </p>
                    )}
                  </div>
                )}

                <div className="flex gap-3">
                  <div className="flex-1">
                    <label className="block text-xs text-gray-600 dark:text-slate-400 mb-1">
                      {line.isLot && line.lot
                        ? (() => {
                            const lot = lots.find(l => l._id === line.lot);
                            return lot ? `Quantité ${lot.nom}(x${lot.quantite_unitaire})` : 'Quantité (en lots)';
                          })()
                        : 'Quantité (en unités)'
                      }
                    </label>
                    <input
                      type="number"
                      min="1"
                      placeholder={line.isLot ? "Quantité en lots" : "Quantité en unités"}
                      value={line.quantite || ''}
                      onChange={(e) => {
                        const val = parseInt(e.target.value);
                        handleLineChange(index, 'quantite', isNaN(val) ? '' : val);
                      }}
                      className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white"
                      required
                    />
                    {line.isLot && line.lot && line.quantite > 0 && (
                      <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                        = {line.quantite * (lots.find(l => l._id === line.lot)?.quantite_unitaire || 1)} unités au total
                      </p>
                    )}
                    {!line.isLot && line.quantite > 0 && getLotsForProduct(line.produit).length > 0 && (
                      <p className="text-xs text-gray-500 dark:text-slate-500 mt-1">
                        💡 Astuce: Sélectionnez un lot ci-dessus pour une conversion automatique
                      </p>
                    )}
                  </div>
                  <div className="flex-1">
                    <label className="block text-xs text-gray-600 dark:text-slate-400 mb-1">
                      Prix unitaire (DT) (par unité individuelle)
                    </label>
                    <div className="w-full border border-gray-200 dark:border-slate-700 rounded-lg p-2 bg-gray-50 dark:bg-slate-800 text-sm font-medium text-gray-700 dark:text-slate-300">
                      {line.prix_unitaire > 0 ? `${formatPrice(line.prix_unitaire)} DT` : 'Calcul automatique'}
                    </div>
                  </div>
                </div>

                {/* Informations sur le stock */}
                {line.produit && (
                  <div className="mt-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                    <div className="flex justify-between text-sm">
                      <span className="text-blue-700 dark:text-blue-300">Stock disponible:</span>
                      <span className="font-semibold text-blue-900 dark:text-blue-100">{disponible} unités</span>
                    </div>
                    {isOverStock && (
                      <div className="mt-2 text-sm text-red-600 dark:text-red-400">
                        ⚠️ Stock insuffisant ! Disponible: {disponible} unités
                      </div>
                    )}
                  </div>
                )}

                {/* Sous-total */}
                {line.quantite > 0 && line.prix_unitaire > 0 && (
                  <div className="mt-3 pt-3 border-t border-gray-200 dark:border-slate-700 flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-slate-400">Sous-total:</span>
                    <span className="font-semibold text-gray-900 dark:text-white">
                      {(getQuantiteReelle(line) * line.prix_unitaire).toFixed(2)} DT
                    </span>
                  </div>
                )}
              </div>
            );
          })}

          <button
            type="button"
            onClick={(e) => {
              console.log('🖱️ Clic sur le bouton Ajouter un article', e);
              handleAddLine();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-800 border border-blue-300 dark:border-blue-800 text-blue-700 dark:text-blue-400 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/30 hover:border-blue-400 dark:hover:border-blue-700 transition-all duration-200 text-sm font-medium shadow-sm w-full justify-center"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Ajouter un article
          </button>

          {orderLines.length === 0 && (
            <div className="text-center py-8 text-gray-500 dark:text-slate-500">
              Aucun article. Cliquez sur "+ Ajouter un article" pour commencer.
            </div>
          )}
        </div>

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
            className={`px-6 py-2 rounded-lg transition-colors font-medium ${
              hasErrors || orderLines.length === 0
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
            title={hasErrors ? 'Corrigez les erreurs avant de soumettre' : ''}
          >
            Enregistrer les modifications
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default EditOrderModal;
