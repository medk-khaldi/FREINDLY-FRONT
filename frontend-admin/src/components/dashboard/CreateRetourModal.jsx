import React, { useState, useEffect } from 'react';
import { getAllOrders } from '../../services/orderService';
import { createRetour } from '../../services/retourService';
import { getAllDeliveries } from '../../services/deliveryService';
import CodeBadge from '../common/CodeBadge';

const CreateRetourModal = ({ isOpen, onClose, onSuccess }) => {
  const [commandes, setCommandes] = useState([]);
  const [livraisons, setLivraisons] = useState([]);
  const [selectedCommande, setSelectedCommande] = useState(null);
  const [selectedLivraison, setSelectedLivraison] = useState(null);
  const [selectedLigne, setSelectedLigne] = useState(null);
  const [quantite, setQuantite] = useState('');
  const [motif, setMotif] = useState('');
  const [impactFinancier, setImpactFinancier] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [loadingCommandes, setLoadingCommandes] = useState(true);
  const [loadingLivraisons, setLoadingLivraisons] = useState(false);
  const [saisieEnLots, setSaisieEnLots] = useState(false);

  // États pour le dropdown de commandes
  const [commandeSearchTerm, setCommandeSearchTerm] = useState('');
  const [showCommandeDropdown, setShowCommandeDropdown] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchCommandes();
      resetForm();
    }
  }, [isOpen]);

  const fetchCommandes = async () => {
    try {
      setLoadingCommandes(true);
      const data = await getAllOrders();
      // Filtrer uniquement les commandes LIVREES qui ont des lignes
      const commandesLivrees = data.filter(cmd =>
        cmd.statut === 'LIVREE' &&
        cmd.lignesCommande &&
        cmd.lignesCommande.length > 0
      );
      
      // Trier par date de création (plus récentes en premier)
      const commandesTriees = commandesLivrees.sort((a, b) => {
        // Utiliser createdAt en priorité, puis date_creation, puis date_commande
        const dateA = new Date(a.createdAt || a.date_creation || a.date_commande || 0);
        const dateB = new Date(b.createdAt || b.date_creation || b.date_commande || 0);
        return dateB - dateA; // Ordre décroissant (plus récent en premier)
      });
      
      setCommandes(commandesTriees);
    } catch (err) {
      console.error('Erreur chargement commandes:', err);
      setError('Impossible de charger les commandes');
    } finally {
      setLoadingCommandes(false);
    }
  };

  const fetchLivraisonsForCommande = async (commandeId) => {
    try {
      setLoadingLivraisons(true);
      const data = await getAllDeliveries();

      console.log('🚚 Toutes les livraisons récupérées:', data.length);

      // Filtrer uniquement les livraisons LIVREE pour cette commande
      // Les livraisons ECHEC créent automatiquement des retours depuis le chauffeur
      const livraisonsCommande = data.filter(liv => {
        // Gérer les cas où commande peut être un string (ID) ou un objet peuplé
        const livraisonCommandeId = typeof liv.commande === 'string'
          ? liv.commande
          : liv.commande?._id;

        const matchCommande = livraisonCommandeId === commandeId;
        const isLivree = liv.statut === 'LIVREE';

        console.log('🔍 Livraison:', liv.id_formate || `LIV-${liv.numero_livraison}`, {
          commandeId: livraisonCommandeId,
          statut: liv.statut,
          matchCommande,
          isLivree,
          lignesCount: liv.lignesLivraison?.length || 0
        });

        return matchCommande && isLivree;
      });

      console.log('✅ Livraisons LIVREE pour cette commande:', livraisonsCommande.length);
      livraisonsCommande.forEach(liv => {
        console.log('  -', liv.id_formate || `LIV-${liv.numero_livraison}`,
          'Lignes:', liv.lignesLivraison?.length || 0);
      });

      setLivraisons(livraisonsCommande);
    } catch (err) {
      console.error('Erreur chargement livraisons:', err);
      setError('Impossible de charger les livraisons');
    } finally {
      setLoadingLivraisons(false);
    }
  };

  const resetForm = () => {
    setSelectedCommande(null);
    setSelectedLivraison(null);
    setSelectedLigne(null);
    setQuantite('');
    setMotif('');
    setImpactFinancier('');
    setError(null);
    setSaisieEnLots(false);
    setCommandeSearchTerm('');
    setShowCommandeDropdown(false);
    setLivraisons([]);
  };

  // Filtrer les commandes pour la recherche
  const getFilteredCommandes = (searchTerm) => {
    let filteredCommandes;
    
    if (!searchTerm || searchTerm.length === 0) {
      filteredCommandes = commandes;
    } else {
      const term = searchTerm.toLowerCase();
      filteredCommandes = commandes.filter(c => {
        const commandeId = c.id_formate || `CMD-${c.numero_commande}`;
        return commandeId.toLowerCase().includes(term) ||
          c.pointDeVente?.nom?.toLowerCase().includes(term);
      });
    }
    
    // Maintenir le tri par date (plus récentes en premier) même après filtrage
    return filteredCommandes.sort((a, b) => {
      const dateA = new Date(a.createdAt || a.date_creation || a.date_commande || 0);
      const dateB = new Date(b.createdAt || b.date_creation || b.date_commande || 0);
      return dateB - dateA; // Ordre décroissant (plus récent en premier)
    });
  };

  const handleCommandeSelect = (commande) => {
    const commandeId = commande.id_formate || `CMD-${commande.numero_commande}`;
    setCommandeSearchTerm(`${commandeId} - ${commande.pointDeVente?.nom}`);
    setSelectedCommande(commande);
    setShowCommandeDropdown(false);
    setSelectedLivraison(null);
    setSelectedLigne(null);
    setQuantite('');
    setImpactFinancier('');

    // Charger automatiquement les livraisons en échec pour cette commande
    fetchLivraisonsForCommande(commande._id);
  };

  const handleCommandeChange = (e) => {
    const commandeId = e.target.value;
    const commande = commandes.find(c => c._id === commandeId);
    setSelectedCommande(commande);
    setSelectedLivraison(null);
    setSelectedLigne(null);
    setQuantite('');
    setImpactFinancier('');

    // Charger automatiquement les livraisons en échec pour cette commande
    if (commande) {
      fetchLivraisonsForCommande(commande._id);
    }
  };

  const handleLivraisonSelect = (livraison) => {
    console.log('🎯 Livraison sélectionnée:', {
      id: livraison._id,
      id_formate: livraison.id_formate,
      statut: livraison.statut,
      lignesLivraison: livraison.lignesLivraison?.length || 0,
      lignesDetail: livraison.lignesLivraison?.map(ll => ({
        produit: typeof ll.produit === 'string' ? ll.produit : ll.produit?._id,
        produitNom: ll.produit?.nom || 'Nom non disponible',
        quantite: ll.quantite
      })) || []
    });

    setSelectedLivraison(livraison);
    setSelectedLigne(null);
    setQuantite('');
    setImpactFinancier('');
  };

  const getProduitsDisponibles = () => {
    if (!selectedCommande || !selectedLivraison) return [];

    console.log('🔍 Commande lignes:', selectedCommande.lignesCommande?.length);
    console.log('🔍 Livraison lignes:', selectedLivraison.lignesLivraison?.length);

    // Retourner directement les lignes de livraison avec les quantités spécifiques à cette livraison
    // Enrichir avec les informations de prix depuis la commande
    const lignesDisponibles = selectedLivraison.lignesLivraison?.map(ligneLivraison => {
      // Trouver la ligne de commande correspondante pour récupérer le prix
      const ligneCommande = selectedCommande.lignesCommande.find(lc => {
        const lcProduitId = typeof lc.produit === 'string' ? lc.produit : lc.produit?._id;
        const llProduitId = typeof ligneLivraison.produit === 'string' ? ligneLivraison.produit : ligneLivraison.produit?._id;
        return String(lcProduitId) === String(llProduitId);
      });

      console.log('🔍 Ligne livraison:', {
        produit: ligneLivraison.produit?.nom || 'Nom non disponible',
        quantite: ligneLivraison.quantite,
        quantite_lots: ligneLivraison.quantite_lots,
        quantite_retournee: ligneLivraison.quantite_retournee || 0
      });

      // Créer une ligne hybride avec les données de livraison et le prix de la commande
      return {
        ...ligneLivraison,
        prix_unitaire: ligneCommande?.prix_unitaire || 0,
        // Utiliser les quantités de la livraison, pas de la commande
        quantite: ligneLivraison.quantite,
        quantite_lots: ligneLivraison.quantite_lots,
        quantite_retournee: ligneLivraison.quantite_retournee || 0
      };
    }).filter(ligne => ligne) || [];

    console.log('✅ Lignes disponibles (livraison):', lignesDisponibles.length);
    console.log('✅ Détail lignes disponibles:', lignesDisponibles.map(l => ({
      id: l._id,
      produit: typeof l.produit === 'string' ? l.produit : l.produit?._id,
      nom: l.produit?.nom || 'Nom non disponible',
      quantite_livraison: l.quantite,
      quantite_retournee: l.quantite_retournee || 0
    })));

    return lignesDisponibles;
  };

  const handleLigneChange = (e) => {
    const ligneId = e.target.value;
    const ligne = getProduitsDisponibles().find(l => l._id === ligneId);
    setSelectedLigne(ligne);
    setQuantite('');

    // Définir le mode de saisie par défaut : par lot si le produit a un lot, sinon par unité
    if (ligne && ligne.lot) {
      setSaisieEnLots(true); // Mode par lot par défaut si le produit a un lot
    } else {
      setSaisieEnLots(false); // Mode par unité si pas de lot
    }

    if (ligne && quantite) {
      const impact = ligne.prix_unitaire * parseFloat(quantite);
      setImpactFinancier(impact.toFixed(2));
    }
  };

  const handleQuantiteChange = (e) => {
    const value = e.target.value;
    setQuantite(value);

    if (selectedLigne && value) {
      let impact = 0;
      const commandeEnLots = selectedLigne.lot && selectedLigne.quantite_lots && selectedLigne.quantite_lots > 0;

      if (commandeEnLots) {
        if (saisieEnLots) {
          impact = selectedLigne.prix_unitaire * parseFloat(value);
        } else {
          const prixParUnite = selectedLigne.prix_unitaire / (selectedLigne.lot.quantite_unitaire || 1);
          impact = prixParUnite * parseFloat(value);
        }
      } else {
        let quantiteEnUnites = parseFloat(value);
        if (saisieEnLots && selectedLigne.lot) {
          quantiteEnUnites = parseFloat(value) * (selectedLigne.lot.quantite_unitaire || 1);
        }
        impact = selectedLigne.prix_unitaire * quantiteEnUnites;
      }

      setImpactFinancier(impact.toFixed(2));
    }
  };

  const getQuantiteRetournable = (ligne) => {
    if (!ligne) return 0;
    // Utiliser les quantités de la livraison, pas de la commande
    const retournee = ligne.quantite_retournee || 0;
    return ligne.quantite - retournee;
  };

  const getQuantiteRetournableEnLots = (ligne) => {
    if (!ligne || !ligne.lot) return 0;
    const quantiteEnUnites = getQuantiteRetournable(ligne);
    return Math.floor(quantiteEnUnites / (ligne.lot.quantite_unitaire || 1));
  };

  const validateForm = () => {
    if (!selectedLigne) {
      setError('Veuillez sélectionner une ligne de commande');
      return false;
    }

    const qty = parseFloat(quantite);
    if (!qty || qty <= 0) {
      setError('La quantité doit être supérieure à 0');
      return false;
    }

    // Convertir en unités si saisie en lots
    let quantiteEnUnites = qty;
    if (saisieEnLots && selectedLigne.lot) {
      quantiteEnUnites = qty * (selectedLigne.lot.quantite_unitaire || 1);
    }

    const maxRetournable = getQuantiteRetournable(selectedLigne);
    if (quantiteEnUnites > maxRetournable) {
      const unite = saisieEnLots ? 'lots' : 'unités';
      setError(`Impossible de retourner ${qty} ${unite}. Maximum retournable: ${maxRetournable} unités`);
      return false;
    }

    if (!motif.trim()) {
      setError('Le motif est obligatoire');
      return false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    try {
      setLoading(true);
      setError(null);

      // Convertir en unités si saisie en lots
      let quantiteEnUnites = parseFloat(quantite);
      let quantiteLots = null;

      if (saisieEnLots && selectedLigne.lot) {
        quantiteLots = parseFloat(quantite);  // Sauvegarder la quantité en lots
        quantiteEnUnites = parseFloat(quantite) * (selectedLigne.lot.quantite_unitaire || 1);
      }

      // Trouver la ligne de commande correspondante à cette ligne de livraison
      const ligneCommande = selectedCommande.lignesCommande.find(lc => {
        const lcProduitId = typeof lc.produit === 'string' ? lc.produit : lc.produit?._id;
        const llProduitId = typeof selectedLigne.produit === 'string' ? selectedLigne.produit : selectedLigne.produit?._id;
        return String(lcProduitId) === String(llProduitId);
      });

      if (!ligneCommande) {
        setError('Impossible de trouver la ligne de commande correspondante');
        return;
      }

      const retourData = {
        ligneCommande: ligneCommande._id, // Utiliser l'ID de la ligne de commande
        quantite: quantiteEnUnites, // Toujours envoyer en unités au backend
        quantite_lots: quantiteLots, // Envoyer la quantité en lots si applicable
        motif: motif.trim(),
        impact_financier: impactFinancier ? parseFloat(impactFinancier) : 0,
        // Ajouter des informations sur la livraison pour traçabilité
        livraison_id: selectedLivraison._id,
        ligne_livraison_id: selectedLigne._id
      };

      await createRetour(retourData);

      if (onSuccess) {
        onSuccess();
      }

      onClose();
    } catch (err) {
      console.error('Erreur création retour:', err);
      setError(err.response?.data?.message || 'Erreur lors de la création du retour');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-gray-200 dark:border-slate-700 transition-colors">
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b border-gray-200 dark:border-slate-700">
          <h2 className="text-xl font-bold text-gray-800 dark:text-slate-100 flex items-center gap-2">
            <svg className="w-6 h-6 text-orange-600 dark:text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 15v-1a4 4 0 00-4-4H8m0 0l3 3m-3-3l3-3m9 14V5a2 2 0 00-2-2H6a2 2 0 00-2 2v16l4-2 4 2 4-2 4 2z" />
            </svg>
            Créer un Retour par Livraison
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-slate-300 transition-colors p-2 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-full"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-lg p-4">
              <p className="text-red-600 dark:text-red-400 text-sm font-medium">{error}</p>
            </div>
          )}

          {/* Sélection Commande */}
          <div>
            <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2 uppercase tracking-wider">
              Commande *
            </label>
            {loadingCommandes ? (
              <div className="text-sm text-gray-500 dark:text-slate-400 animate-pulse">Chargement des commandes...</div>
            ) : commandes.length === 0 ? (
              <div className="bg-yellow-50 dark:bg-amber-900/20 border border-yellow-200 dark:border-amber-800/50 rounded-lg p-4">
                <p className="text-yellow-800 dark:text-amber-300 text-sm font-medium">
                  Aucune commande livrée disponible pour créer un retour.
                </p>
                <p className="text-yellow-600 dark:text-amber-500 text-xs mt-1">
                  Les retours ne sont possibles que pour les commandes avec le statut "LIVREE".
                </p>
              </div>
            ) : (
              <>
                <div className="relative">
                  <input
                    type="text"
                    value={commandeSearchTerm}
                    onChange={(e) => {
                      setCommandeSearchTerm(e.target.value);
                      setShowCommandeDropdown(true);
                      if (!e.target.value) {
                        setSelectedCommande(null);
                      }
                    }}
                    onFocus={() => {
                      if (!selectedCommande) {
                        setShowCommandeDropdown(true);
                      }
                    }}
                    onBlur={() => {
                      setTimeout(() => setShowCommandeDropdown(false), 200);
                    }}
                    placeholder="Cliquez pour voir toutes les commandes livrées..."
                    className="w-full border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 pr-10 transition-colors placeholder-gray-400 dark:placeholder-slate-500"
                    required
                    autoComplete="off"
                  />
                  <svg
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>

                {/* Dropdown en dehors du conteneur relatif pour éviter le clipping */}
                {showCommandeDropdown && !selectedCommande && (
                  <div
                    className="mt-1 bg-white dark:bg-slate-800 border-2 border-gray-300 dark:border-slate-700 rounded-lg shadow-2xl max-h-80 overflow-y-auto"
                    style={{ zIndex: 9999 }}
                  >
                    {commandeSearchTerm && (
                      <div className="sticky top-0 bg-gray-50 dark:bg-slate-900/80 px-4 py-2 border-b border-gray-200 dark:border-slate-700 text-xs text-gray-600 dark:text-slate-400 backdrop-blur-sm">
                        {getFilteredCommandes(commandeSearchTerm).length} résultat(s) trouvé(s)
                      </div>
                    )}
                    {getFilteredCommandes(commandeSearchTerm).length > 0 ? (
                      getFilteredCommandes(commandeSearchTerm).map(commande => {
                        const commandeId = commande.id_formate || `CMD-${commande.numero_commande}`;
                        const articlesCount = commande.lignesCommande?.length || 0;

                        return (
                          <div
                            key={commande._id}
                            onMouseDown={(e) => {
                              e.preventDefault();
                              handleCommandeSelect(commande);
                            }}
                            className="px-4 py-3 hover:bg-blue-50 dark:hover:bg-blue-900/20 cursor-pointer border-b border-gray-100 dark:border-slate-700/50 last:border-b-0 transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              <div className="h-10 w-10 rounded-lg overflow-hidden bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center flex-shrink-0 shadow-sm">
                                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="text-sm font-bold text-gray-900 dark:text-slate-100">{commandeId}</span>
                                  <span className="px-2 py-0.5 bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400 rounded text-xs font-semibold border border-orange-200 dark:border-orange-800/50">
                                    {articlesCount} ligne{articlesCount > 1 ? 's' : ''}
                                  </span>
                                </div>
                                <div className="text-xs text-gray-600 dark:text-slate-400 truncate">
                                  <span className="font-medium text-slate-700 dark:text-slate-300">{commande.pointDeVente?.nom || 'Point de vente'}</span>
                                  {commande.pointDeVente?.adresse && (
                                    <span className="text-gray-400 dark:text-slate-500"> • {commande.pointDeVente.adresse}</span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="px-4 py-8 text-sm text-gray-500 text-center">
                        <svg className="w-12 h-12 mx-auto mb-2 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        Aucune commande trouvée
                      </div>
                    )}
                  </div>
                )}

                {selectedCommande && (
                  <div className="mt-2 p-2 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800/50 rounded text-sm flex items-center justify-between transition-colors">
                    <div className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      <span className="font-medium text-green-900 dark:text-green-300">Sélectionnée:</span>
                      <span className="text-green-800 dark:text-green-400">
                        {selectedCommande.id_formate || `CMD-${selectedCommande.numero_commande}`} 
                        {selectedCommande.pointDeVente?.nom ? ` - ${selectedCommande.pointDeVente.nom}` : ''}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCommande(null);
                        setCommandeSearchTerm('');
                        setSelectedLigne(null);
                      }}
                      className="text-green-600 dark:text-green-400 hover:text-green-800 dark:hover:text-green-300"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Sélection Livraison */}
          {selectedCommande && (
            <div>
              <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2 uppercase tracking-wider">
                Livraison réussie *
              </label>
              {loadingLivraisons ? (
                <div className="text-sm text-gray-500 dark:text-slate-400 animate-pulse">Chargement des livraisons...</div>
              ) : livraisons.length === 0 ? (
                <div className="bg-yellow-50 dark:bg-amber-900/20 border border-yellow-200 dark:border-amber-800/50 rounded-lg p-4">
                  <p className="text-yellow-800 dark:text-amber-300 text-sm font-medium">
                    Aucune livraison réussie trouvée pour cette commande.
                  </p>
                  <p className="text-yellow-600 dark:text-amber-500 text-xs mt-1">
                    Les retours manuels ne sont possibles que pour les livraisons avec le statut "LIVREE".
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {livraisons.map((livraison) => (
                    <div
                      key={livraison._id}
                      className={`border rounded-lg p-4 cursor-pointer transition-all ${selectedLivraison?._id === livraison._id
                        ? 'border-green-500 bg-green-50 dark:bg-green-900/20 dark:border-green-600'
                        : 'border-gray-300 dark:border-slate-600 hover:border-green-300 dark:hover:border-green-500/50'
                        }`}
                      onClick={() => handleLivraisonSelect(livraison)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="font-bold text-gray-900 dark:text-slate-100 flex items-center gap-2">
                            <svg className="w-4 h-4 text-green-500 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                            <CodeBadge item={livraison} type="LIV" size="sm" />
                            <span className="px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded text-xs font-black border border-green-200 dark:border-green-800/50">
                              LIVREE
                            </span>
                          </div>
                          <div className="text-sm text-gray-600 dark:text-slate-400 mt-1">
                            Date: {new Date(livraison.date_livraison || livraison.createdAt).toLocaleDateString('fr-FR')}
                          </div>
                          <div className="text-sm text-gray-500 dark:text-slate-500 mt-1 flex items-center gap-4 font-medium">
                            <span>Produits: {livraison.lignesLivraison?.length || 0} article(s)</span>
                            <span className="text-blue-600 dark:text-blue-400 text-xs font-bold uppercase tracking-wide">Retour manuel possible</span>
                          </div>
                        </div>
                        {selectedLivraison?._id === livraison._id && (
                          <div className="ml-4">
                            <svg className="w-6 h-6 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                            </svg>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Sélection Ligne de Commande */}
          {selectedCommande && selectedLivraison && (
            <div>
              <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2 uppercase tracking-wider">
                Produit de la livraison *
              </label>
              <div className="space-y-2">
                {getProduitsDisponibles().length === 0 ? (
                  <div className="bg-yellow-50 dark:bg-amber-900/20 border border-yellow-200 dark:border-amber-800/50 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <svg className="w-5 h-5 text-yellow-600 dark:text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16c-.77.833.192 2.5 1.732 2.5z" />
                      </svg>
                      <span className="font-bold text-yellow-800 dark:text-amber-200">Aucun produit disponible</span>
                    </div>
                    <p className="text-yellow-700 dark:text-amber-400 text-sm">
                      Aucun produit de cette livraison n'est disponible pour créer un retour.
                    </p>
                    <div className="mt-2 text-xs text-gray-600 dark:text-slate-400 bg-white dark:bg-slate-900/40 border border-yellow-300 dark:border-amber-800/50 rounded p-2">
                      <div className="font-bold mb-1">Debug Info:</div>
                      <div>Commande: {selectedCommande?.lignesCommande?.length || 0} lignes</div>
                      <div>Livraison: {selectedLivraison?.lignesLivraison?.length || 0} lignes</div>
                    </div>
                  </div>
                ) : (
                  getProduitsDisponibles().map((ligne) => {
                    const retournable = getQuantiteRetournable(ligne);
                    const isDisabled = retournable <= 0;

                    return (
                      <div
                        key={ligne._id}
                        className={`border rounded-lg p-4 cursor-pointer transition-all ${selectedLigne?._id === ligne._id
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 dark:border-blue-600'
                          : isDisabled
                            ? 'border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800/50 opacity-50 cursor-not-allowed'
                            : 'border-gray-300 dark:border-slate-600 hover:border-blue-300 dark:hover:border-blue-500/50'
                          }`}
                        onClick={() => !isDisabled && handleLigneChange({ target: { value: ligne._id } })}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="font-bold text-gray-900 dark:text-slate-100 flex items-center gap-2">
                              <svg className="w-4 h-4 text-gray-500 dark:text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                              </svg>
                              {ligne.produit?.nom || 'Produit'}
                              <span className="px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded text-xs font-black border border-green-200 dark:border-green-800/50">
                                Livré
                              </span>
                            </div>

                            {/* Affichage avec lot */}
                            {ligne.lot ? (
                              <div className="text-sm text-gray-600 dark:text-slate-400 mt-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-black bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/50">
                                    Lot: {ligne.lot.nom} (x{ligne.lot.quantite_unitaire || '?'})
                                  </span>
                                </div>
                                <div>
                                  Livré: <span className="font-bold text-slate-800 dark:text-slate-200">
                                    {ligne.quantite_lots ? `${ligne.quantite_lots} lots` : `${ligne.quantite} unités`}
                                  </span>
                                  {' '}({ligne.quantite} unités)
                                  {ligne.quantite_retournee > 0 && (
                                    <> | Retourné: <span className="font-bold text-orange-600 dark:text-orange-400">{ligne.quantite_retournee} unités</span></>
                                  )}
                                  {' '}| Retournable: <span className={`font-bold ${isDisabled ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>
                                    {retournable} unités
                                  </span>
                                </div>
                              </div>
                            ) : (
                              /* Affichage sans lot */
                              <div className="text-sm text-gray-600 dark:text-slate-400 mt-1">
                                Livré: <span className="font-bold text-slate-800 dark:text-slate-200">{ligne.quantite}</span> unités
                                {ligne.quantite_retournee > 0 && (
                                  <> | Retourné: <span className="font-bold text-orange-600 dark:text-orange-400">{ligne.quantite_retournee}</span></>
                                )}
                                {' '}| Retournable: <span className={`font-bold ${isDisabled ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>
                                  {retournable}
                                </span>
                              </div>
                            )}

                            <div className="text-sm text-gray-500 dark:text-slate-500 mt-1 font-medium">
                              Prix unitaire: {ligne.prix_unitaire?.toFixed(2)} DT
                            </div>

                            {/* Info sur le type de retour */}
                            <div className="text-xs text-blue-600 dark:text-blue-400 mt-1 flex items-center gap-1 font-medium italic">
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              Retour manuel sur quantité livrée (défectueux, erreur, etc.)
                            </div>
                          </div>
                          {selectedLigne?._id === ligne._id && (
                            <div className="ml-4">
                              <svg className="w-6 h-6 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                              </svg>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Quantité */}
          {selectedLigne && (
            <div>
              {/* Sélecteur de mode de saisie (si lot disponible) */}
              {selectedLigne.lot && (
                <div className="mb-3">
                  <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2 uppercase tracking-wider">
                    Mode de saisie
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSaisieEnLots(false);
                        setQuantite('');
                      }}
                      className={`flex-1 px-4 py-2 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-2 ${!saisieEnLots
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                        : 'bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-600'
                        }`}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                      </svg>
                      Unités individuelles
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSaisieEnLots(true);
                        setQuantite('');
                      }}
                      className={`flex-1 px-4 py-2 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-2 ${saisieEnLots
                        ? 'bg-purple-600 text-white shadow-md shadow-purple-500/20'
                        : 'bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-600'
                        }`}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
                      </svg>
                      Lots ({selectedLigne.lot.nom})
                    </button>
                  </div>
                </div>
              )}

              {/* Champ de saisie */}
              <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2 uppercase tracking-wider">
                {saisieEnLots && selectedLigne.lot ? (
                  <>
                    Nombre de lots à retourner * <span className="text-xs normal-case font-medium opacity-60">(max: {getQuantiteRetournableEnLots(selectedLigne)})</span>
                  </>
                ) : (
                  <>
                    Quantité à retourner * <span className="text-xs normal-case font-medium opacity-60">(max: {getQuantiteRetournable(selectedLigne)} unités)</span>
                  </>
                )}
              </label>

              {/* Info box */}
              {saisieEnLots && selectedLigne.lot ? (
                <div className="mb-2 text-xs text-gray-600 dark:text-slate-400 bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800/50 rounded p-2 flex items-start gap-2 transition-colors">
                  <svg className="w-4 h-4 text-purple-600 dark:text-purple-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div>
                    Info: Vous saisissez en <span className="font-bold">lots</span> ({selectedLigne.lot.nom}).
                    <br />
                    1 lot = {selectedLigne.lot.quantite_unitaire || '?'} unités
                    {quantite && (
                      <>
                        <br />
                        <span className="font-bold text-purple-700 dark:text-purple-300">{quantite} lots = {parseFloat(quantite) * (selectedLigne.lot.quantite_unitaire || 1)} unités</span>
                      </>
                    )}
                  </div>
                </div>
              ) : selectedLigne.lot ? (
                <div className="mb-2 text-xs text-gray-600 dark:text-slate-400 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800/50 rounded p-2 flex items-start gap-2 transition-colors">
                  <svg className="w-4 h-4 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div>
                    Info: Vous saisissez en <span className="font-bold">unités individuelles</span>.
                    <br />
                    1 lot ({selectedLigne.lot.nom}) = {selectedLigne.lot.quantite_unitaire || '?'} unités
                  </div>
                </div>
              ) : null}

              <input
                type="number"
                value={quantite}
                onChange={handleQuantiteChange}
                min="1"
                max={saisieEnLots && selectedLigne.lot
                  ? getQuantiteRetournableEnLots(selectedLigne)
                  : getQuantiteRetournable(selectedLigne)
                }
                className="w-full px-4 py-3 border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors font-bold"
                placeholder={saisieEnLots && selectedLigne.lot ? "Entrez le nombre de lots" : "Entrez la quantité en unités"}
                required
              />
            </div>
          )}

          {/* Motif */}
          <div>
            <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-2 uppercase tracking-wider">
              Motif du retour *
            </label>
            <textarea
              value={motif}
              onChange={(e) => setMotif(e.target.value)}
              rows="3"
              className="w-full px-4 py-3 border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
              placeholder="Ex: Produit endommagé, périmé, erreur de livraison..."
              required
            />
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-6 border-t border-gray-200 dark:border-slate-700 transition-colors">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 text-gray-700 dark:text-slate-200 bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 rounded-lg transition-colors font-bold"
              disabled={loading}
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 bg-blue-600 dark:bg-blue-600 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed font-bold shadow-lg shadow-blue-500/20"
              disabled={loading || !selectedLigne}
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Création...
                </span>
              ) : 'Créer le Retour'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateRetourModal;
