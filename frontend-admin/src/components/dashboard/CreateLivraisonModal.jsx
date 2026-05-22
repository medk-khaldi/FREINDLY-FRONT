import { useState, useEffect } from 'react';
import Modal from '../common/Modal';
import { formatIdBadge } from '../../utils/idFormatter';
import { getImageUrl } from '../../utils/imageUtils';
import { TruckIcon } from '@heroicons/react/24/outline';

const CreateLivraisonModal = ({ 
    isOpen, 
    onClose, 
    onSubmit, 
    preparedOrders = [], // Valeur par défaut
    products = [], // Valeur par défaut
    preselectedOrder,
    camions = [], // 🆕 Liste des camions disponibles
    deliveries = [], // 🆕 Liste des livraisons pour calculer l'occupation
    chauffeurs = [] // 🆕 Liste des chauffeurs pour afficher l'assignation
}) => {
    const [selectedCommande, setSelectedCommande] = useState('');
    const [selectedCamionId, setSelectedCamionId] = useState(''); // 🆕 Camion sélectionné pour simuler la capacité
    const [lignesLivraison, setLignesLivraison] = useState([]);
    const [loading, setLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [commandeSearchTerm, setCommandeSearchTerm] = useState('');
    const [showCommandeDropdown, setShowCommandeDropdown] = useState(false);

    // Réinitialiser le formulaire quand le modal s'ouvre
    useEffect(() => {
        if (isOpen) {
            console.log('🔍 Modal livraison ouvert:', {
                preparedOrdersCount: preparedOrders.length,
                productsCount: products.length,
                hasPreselectedOrder: !!preselectedOrder
            });
            
            // Si une commande est présélectionnée, l'utiliser
            if (preselectedOrder) {
                setSelectedCommande(preselectedOrder._id);
                const commandeId = preselectedOrder.id_formate || 
                    (preselectedOrder.numero_commande ? `CMD-${preselectedOrder.numero_commande.toString().padStart(4, '0')}` : 
                    formatIdBadge(preselectedOrder._id, 'commande'));
                setCommandeSearchTerm(`${commandeId} - ${preselectedOrder.pointDeVente?.nom}`);
            } else {
                setSelectedCommande('');
                setCommandeSearchTerm('');
            }
            setLignesLivraison([]);
            setSelectedCamionId(''); // Reset camion
            setSelectedCamionId(''); // Reset camion
            setShowCommandeDropdown(false);
            setErrorMessage('');
        }
    }, [isOpen, preselectedOrder]);


    // Quand une commande est sélectionnée, initialiser les lignes de livraison
    useEffect(() => {
        if (selectedCommande) {
            // Si on a une commande présélectionnée, l'utiliser directement
            let commande;
            if (preselectedOrder && preselectedOrder._id === selectedCommande) {
                commande = preselectedOrder;
            } else {
                commande = preparedOrders.find(c => c._id === selectedCommande);
            }
            
            if (commande && commande.lignesCommande) {
                const lignesInitiales = commande.lignesCommande
                    .filter(ligne => ligne.quantite_restante > 0)
                    .map(ligne => {
                        // Si c'est un lot, calculer les quantités en lots
                        if (ligne.lot && ligne.quantite_lots) {
                            const quantiteParLot = ligne.lot.quantite_unitaire || 1;
                            const lotsRestants = Math.floor(ligne.quantite_restante / quantiteParLot);
                            const lotsMax = Math.floor(ligne.quantite_restante / quantiteParLot);
                            
                            return {
                                produit: ligne.produit._id,
                                produitNom: ligne.produit.nom,
                                quantiteMax: lotsMax, // en lots
                                quantite: lotsMax, // Default to max instead of empty
                                prix_unitaire: ligne.prix_unitaire,
                                // Informations sur le lot
                                lot: ligne.lot,
                                quantite_lots: ligne.quantite_lots,
                                isLot: true,
                                quantiteMaxUnites: ligne.quantite_restante // garder la référence en unités
                            };
                        } else {
                            return {
                                produit: ligne.produit._id,
                                produitNom: ligne.produit.nom,
                                quantiteMax: ligne.quantite_restante, // en unités
                                quantite: ligne.quantite_restante, // Default to max instead of empty
                                prix_unitaire: ligne.prix_unitaire,
                                isLot: false
                            };
                        }
                    });
                setLignesLivraison(lignesInitiales);
            }
        } else {
            setLignesLivraison([]);
        }
    }, [selectedCommande, preparedOrders, preselectedOrder]);

    const handleQuantiteChange = (index, newQuantite) => {
        const newLignes = [...lignesLivraison];
        const quantite = Math.max(0, Math.min(parseInt(newQuantite) || 0, newLignes[index].quantiteMax));
        newLignes[index].quantite = quantite;
        setLignesLivraison(newLignes);
    };

    const handleRemoveLigne = (index) => {
        const newLignes = lignesLivraison.filter((_, i) => i !== index);
        setLignesLivraison(newLignes);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        // Réinitialiser le message d'erreur
        setErrorMessage('');
        
        if (!selectedCommande) {
            setErrorMessage('Veuillez sélectionner une commande');
            return;
        }

        // 🚚 NOUVEAU: Blocage STRICT (100%)
        let finalLignes = lignesLivraison.filter(ligne => ligne.quantite > 0);
        
        // 🚚 NOUVEAU: Logique de Split Automatique (90%)
        let isSplitting = false;
        if (selectedCamionId && capacityLimit > 0 && totalWeightOnTruck > capacityLimit) {
            isSplitting = true;
            console.log('⚖️ Surcharge détectée, calcul du split à 90%...');
        }

        const targetWeight = capacityLimit ? capacityLimit * 0.9 : Infinity;
        const availableWeightForNewItems = targetWeight - occupiedWeight;
        let currentWeight = 0;

        // Convertir les quantités et appliquer le split si nécessaire
        const lignesConverties = [];
        
        for (const ligne of finalLignes) {
            const product = products.find(p => p._id === ligne.produit);
            const poidsUnitaire = product?.poids_unitaire || 0;
            const unitsInOneItem = ligne.isLot ? (ligne.lot?.quantite_unitaire || 1) : 1;
            const weightPerItem = poidsUnitaire * unitsInOneItem;
            
            let quantiteATransmettre = ligne.quantite;

            if (isSplitting) {
                const remainingCapacity = availableWeightForNewItems - currentWeight;
                if (remainingCapacity <= 0) {
                    quantiteATransmettre = 0;
                } else {
                    const maxPossibleItems = Math.floor(remainingCapacity / weightPerItem);
                    quantiteATransmettre = Math.min(ligne.quantite, maxPossibleItems);
                }
            }

            if (quantiteATransmettre > 0) {
                const quantiteEnUnites = ligne.isLot 
                    ? quantiteATransmettre * (ligne.lot?.quantite_unitaire || 1)
                    : quantiteATransmettre;
                
                lignesConverties.push({
                    produit: ligne.produit,
                    quantite: quantiteEnUnites,
                    prix_unitaire: ligne.prix_unitaire,
                    lot: ligne.lot?._id || null,
                    quantite_lots: ligne.isLot ? quantiteATransmettre : null
                });
                
                currentWeight += quantiteATransmettre * weightPerItem;
            }
        }

        if (lignesConverties.length === 0) {
            if (isSplitting) {
                setErrorMessage('Le camion est déjà trop plein (90%+) pour ajouter même un seul article de cette sélection.');
            } else {
                setErrorMessage('Veuillez sélectionner au moins un produit avec une quantité > 0');
            }
            return;
        }

        setLoading(true);
        try {
            // Passer le camion assigné s'il a été choisi
            await onSubmit(selectedCommande, lignesConverties, selectedCamionId);
            onClose();
        } catch (error) {
            console.error('Erreur création livraison:', error);
            setErrorMessage(error.response?.data?.message || error.message || 'Erreur lors de la création de la livraison');
        } finally {
            setLoading(false);
        }
    };

    const commandeSelectionnee = preselectedOrder && preselectedOrder._id === selectedCommande 
        ? preselectedOrder 
        : preparedOrders.find(c => c._id === selectedCommande);
    
    const totalArticles = lignesLivraison.reduce((sum, { quantite }) => {
        return sum + quantite; // Compter directement la quantité (lots ou unités)
    }, 0);

    // ⚖️ CALCUL DU POIDS TOTAL
    const totalPoids = lignesLivraison.reduce((sum, ligne) => {
        const product = products.find(p => p._id === ligne.produit);
        const poidsUnitaire = product?.poids_unitaire || 0;
        const quantiteEnUnites = ligne.isLot 
            ? ligne.quantite * (ligne.lot?.quantite_unitaire || 1)
            : ligne.quantite;
        return sum + (quantiteEnUnites * poidsUnitaire);
    }, 0);

    const selectedCamion = camions.find(c => c._id === selectedCamionId);
    const capacityLimit = selectedCamion ? selectedCamion.capacite : null;
    
    // 🚚 NOUVEAU: Calculer le poids déjà occupé par CETTE COMMANDE sur ce camion
    const occupiedWeight = deliveries
        .filter(liv => 
            selectedCamionId && selectedCommande &&
            (liv.camion_assigne?._id === selectedCamionId || liv.camion_assigne === selectedCamionId) &&
            (liv.commande?._id === selectedCommande || liv.commande === selectedCommande) &&
            ['EN_ATTENTE', 'EN_COURS'].includes(liv.statut)
        )
        .reduce((sum, liv) => {
            const poidsLiv = liv.lignesLivraison?.reduce((acc, ligne) => {
                const product = products.find(p => (p._id === (ligne.produit?._id || ligne.produit)));
                return acc + (product?.poids_unitaire || 0) * (ligne.quantite || 0);
            }, 0) || 0;
            return sum + poidsLiv;
        }, 0);

    const totalWeightOnTruck = totalPoids + occupiedWeight;
    const isOverloaded = capacityLimit && totalWeightOnTruck > capacityLimit;
    const isNearLimit = capacityLimit && totalWeightOnTruck > (capacityLimit * 0.90) && totalWeightOnTruck <= capacityLimit;

    // 🚚 NOUVEAU: Calculer l'occupation par CETTE COMMANDE pour TOUS les camions (pour les griser)
    const getTruckOccupancyForOrder = (camionId) => {
        if (!selectedCommande) return 0;
        return deliveries
            .filter(liv => 
                (liv.camion_assigne?._id === camionId || liv.camion_assigne === camionId) &&
                (liv.commande?._id === selectedCommande || liv.commande === selectedCommande) &&
                ['EN_ATTENTE', 'EN_COURS'].includes(liv.statut)
            )
            .reduce((sum, liv) => {
                const poidsLiv = liv.lignesLivraison?.reduce((acc, ligne) => {
                    const product = products.find(p => (p._id === (ligne.produit?._id || ligne.produit)));
                    return acc + (product?.poids_unitaire || 0) * (ligne.quantite || 0);
                }, 0) || 0;
                return sum + poidsLiv;
            }, 0);
    };

    // Créer une liste de commandes qui inclut la commande présélectionnée si elle n'est pas déjà dans preparedOrders
    const availableOrders = preselectedOrder && !preparedOrders.find(c => c._id === preselectedOrder._id)
        ? [preselectedOrder, ...preparedOrders]
        : preparedOrders;

    // Filtrer les commandes pour la recherche (comme pour les produits)
    const getFilteredCommandes = (searchTerm) => {
        if (!searchTerm || searchTerm.length === 0) {
            return availableOrders;
        }
        
        const term = searchTerm.toLowerCase();
        return availableOrders.filter(c => {
            const commandeId = c.id_formate || 
                (c.numero_commande ? `CMD-${c.numero_commande.toString().padStart(4, '0')}` : 
                formatIdBadge(c._id, 'commande'));
            return commandeId.toLowerCase().includes(term) ||
                   c.pointDeVente?.nom?.toLowerCase().includes(term) ||
                   c.pointDeVente?.adresse?.toLowerCase().includes(term);
        });
    };

    const handleCommandeSelect = (commandeId) => {
        const commande = availableOrders.find(c => c._id === commandeId);
        if (commande) {
            const commandeIdFormatted = commande.id_formate || 
                (commande.numero_commande ? `CMD-${commande.numero_commande.toString().padStart(4, '0')}` : 
                formatIdBadge(commande._id, 'commande'));
            setCommandeSearchTerm(`${commandeIdFormatted} - ${commande.pointDeVente?.nom}`);
            setSelectedCommande(commandeId);
            setShowCommandeDropdown(false);
        }
    };

    return (
        <Modal 
            isOpen={isOpen} 
            onClose={onClose} 
            title="Créer une Livraison" 
            size="2xl"
            errorMessage={errorMessage}
            onClearError={() => setErrorMessage('')}
        >
            {/* Vérification des données nécessaires */}
            {availableOrders.length === 0 && products.length === 0 ? (
                <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p className="text-gray-600 dark:text-slate-300 font-medium">Chargement des données...</p>
                    <p className="text-gray-400 dark:text-slate-500 text-sm mt-1">Chargement des commandes et produits</p>
                </div>
            ) : products.length === 0 ? (
                <div className="text-center py-8">
                    <svg className="w-16 h-16 mx-auto mb-4 text-orange-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 15.5c-.77.833.192 2.5 1.732 2.5z" />
                    </svg>
                    <p className="text-gray-600 dark:text-slate-300 font-medium">Produits non chargés</p>
                    <p className="text-gray-400 dark:text-slate-500 text-sm mt-1">Impossible d'afficher les détails des produits</p>
                    <button
                        type="button"
                        onClick={onClose}
                        className="mt-4 px-4 py-2 bg-gray-100 dark:bg-slate-700 text-gray-700 dark:text-slate-200 rounded-lg hover:bg-gray-200 dark:hover:bg-slate-600 transition-colors"
                    >
                        Fermer et réessayer
                    </button>
                </div>
            ) : availableOrders.length === 0 ? (
                <div className="text-center py-8">
                    <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p className="text-gray-600 font-medium">Aucune commande préparée disponible</p>
                    <p className="text-gray-400 text-sm mt-1">Préparez d'abord des commandes pour créer des livraisons</p>
                    <button
                        type="button"
                        onClick={onClose}
                        className="mt-4 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                    >
                        Fermer
                    </button>
                </div>
            ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Sélection de la commande */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                        Commande à livrer <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                        <input
                            type="text"
                            value={commandeSearchTerm}
                            onChange={(e) => {
                                setCommandeSearchTerm(e.target.value);
                                setShowCommandeDropdown(true);
                                if (!e.target.value) {
                                    setSelectedCommande('');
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
                            placeholder="Cliquez pour voir toutes les commandes préparées..."
                            className="w-full border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 rounded-lg p-3 focus:ring-2 focus:ring-blue-500 pr-10 transition-colors"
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
                            className="mt-1 bg-white dark:bg-slate-800 border-2 border-gray-300 dark:border-slate-600 rounded-lg shadow-2xl max-h-80 overflow-y-auto"
                            style={{ zIndex: 9999 }}
                        >
                                {commandeSearchTerm && (
                                    <div className="sticky top-0 bg-gray-50 dark:bg-slate-900/80 px-4 py-2 border-b border-gray-200 dark:border-slate-700 text-xs text-gray-600 dark:text-slate-400 backdrop-blur-sm">
                                        {getFilteredCommandes(commandeSearchTerm).length} résultat(s) trouvé(s)
                                    </div>
                                )}
                                {getFilteredCommandes(commandeSearchTerm).length > 0 ? (
                                    getFilteredCommandes(commandeSearchTerm).map(commande => {
                                        const commandeId = commande.id_formate || 
                                            (commande.numero_commande ? `CMD-${commande.numero_commande.toString().padStart(4, '0')}` : 
                                            formatIdBadge(commande._id, 'commande'));
                                        const articlesDisponibles = commande.lignesCommande?.filter(l => l.quantite_restante > 0).length || 0;
                                        
                                        return (
                                            <div
                                                key={commande._id}
                                                onMouseDown={(e) => {
                                                    e.preventDefault();
                                                    handleCommandeSelect(commande._id);
                                                }}
                                                className="px-4 py-3 hover:bg-blue-50 dark:hover:bg-blue-900/20 cursor-pointer border-b border-gray-100 dark:border-slate-700/50 last:border-b-0 transition-colors"
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className="h-10 w-10 rounded-lg overflow-hidden bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center flex-shrink-0 shadow-sm">
                                                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                        </svg>
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center gap-2 mb-1">
                                                            <span className="text-sm font-bold text-gray-900 dark:text-slate-100">{commandeId}</span>
                                                            <span className="px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded text-xs font-semibold border border-green-200 dark:border-green-800/50">
                                                                {articlesDisponibles} article{articlesDisponibles > 1 ? 's' : ''}
                                                            </span>
                                                        </div>
                                                        <div className="text-xs text-gray-600 dark:text-slate-400 truncate">
                                                            <span className="font-medium text-slate-700 dark:text-slate-300">{commande.pointDeVente?.nom}</span>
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
                    
                    {selectedCommande && commandeSelectionnee && (
                        <div className="mt-2 p-2 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800/50 rounded text-sm flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <svg className="w-4 h-4 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                                <span className="font-medium text-green-900 dark:text-green-300">Sélectionnée:</span>
                                <span className="text-green-800 dark:text-green-400">
                                    {commandeSelectionnee.id_formate || 
                                        (commandeSelectionnee.numero_commande ? `CMD-${commandeSelectionnee.numero_commande.toString().padStart(4, '0')}` : 
                                        formatIdBadge(commandeSelectionnee._id, 'commande'))} - {commandeSelectionnee.pointDeVente?.nom}
                                </span>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setSelectedCommande('');
                                    setCommandeSearchTerm('');
                                    setLignesLivraison([]);
                                }}
                                className="text-green-600 hover:text-green-800"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                    )}
                </div>



                {/* Articles à livrer */}
                {lignesLivraison.length > 0 && (
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-3">
                            Articles à livrer <span className="text-red-500">*</span>
                        </label>
                        
                        <div className="space-y-3">
                            {lignesLivraison.map((ligne, index) => {
                                const product = products.find(p => p._id === ligne.produit);
                                
                                return (
                                    <div key={index} className="border-2 border-gray-200 rounded-lg p-4 bg-gray-50">
                                        <div className="flex gap-3 items-start">
                                            {/* Image et nom du produit */}
                                            <div className="flex-1">
                                                <div className="flex items-center gap-3 mb-3">
                                                    <div className="h-10 w-10 rounded-lg flex items-center justify-center overflow-hidden bg-gray-100 dark:bg-slate-700 border border-gray-200 dark:border-slate-600 flex-shrink-0">
                                                        {product?.image ? (
                                                            <img 
                                                                src={getImageUrl(product.image)}
                                                                alt={ligne.produitNom}
                                                                className="h-full w-full object-cover"
                                                                onError={(e) => {
                                                                    e.target.style.display = 'none';
                                                                    e.target.nextSibling.style.display = 'flex';
                                                                }}
                                                            />
                                                        ) : null}
                                                        <div 
                                                            className="h-full w-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center"
                                                            style={{ display: product?.image ? 'none' : 'flex' }}
                                                        >
                                                            <span className="text-blue-600 dark:text-blue-400 font-bold text-xs">
                                                                {ligne.produitNom?.charAt(0) || '?'}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <div className="flex-1">
                                                        <div className="font-medium text-gray-900 dark:text-slate-100">{ligne.produitNom}</div>
                                                        <div className="text-xs text-gray-600 dark:text-slate-400 mt-0.5">
                                                            {ligne.isLot 
                                                                ? `Disponible: ${ligne.quantiteMax} ${ligne.lot.nom}(×${ligne.lot.quantite_unitaire})`
                                                                : `Disponible: ${ligne.quantiteMax} unités`
                                                            }
                                                        </div>
                                                    </div>
                                                </div>
                                                
                                                {/* Input de quantité */}
                                                <div>
                                                    <label className="block text-xs text-gray-600 dark:text-slate-400 mb-1">
                                                        Quantité à livrer {ligne.isLot ? `(${ligne.lot.nom})` : '(unités)'}
                                                    </label>
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        max={ligne.quantiteMax}
                                                        value={ligne.quantite || ""}
                                                        onChange={(e) => {
                                                            const val = parseInt(e.target.value);
                                                            if (val >= 0 || e.target.value === "") {
                                                                handleQuantiteChange(index, e.target.value);
                                                            }
                                                        }}
                                                        className="w-full border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 transition-colors"
                                                        placeholder={`Max: ${ligne.quantiteMax}`}
                                                    />
                                                    {ligne.isLot && ligne.quantite > 0 && (
                                                        <p className="text-xs text-blue-600 mt-1">
                                                            = {ligne.quantite * ligne.lot.quantite_unitaire} unités au total
                                                        </p>
                                                    )}
                                                </div>
                                                
                                                {(ligne.quantite === 0 || ligne.quantite === '') && (
                                                    <p className="text-xs text-orange-600 mt-2">
                                                        ⚠️ Cet article ne sera pas inclus (quantité = 0)
                                                    </p>
                                                )}
                                            </div>
                                            
                                            {/* Bouton de suppression */}
                                            {lignesLivraison.length > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveLigne(index)}
                                                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors mt-1"
                                                >
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                    </svg>
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}


                {/* Résumé du poids */}
                {lignesLivraison.length > 0 && (
                    <div className={`border rounded-lg p-4 flex items-center justify-between my-4 transition-all duration-300 ${
                        isOverloaded 
                            ? 'bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800/50' 
                            : isNearLimit 
                                ? 'bg-amber-50 border-amber-200 dark:bg-amber-900/20 dark:border-amber-800/50' 
                                : 'bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800/50'
                    }`}>
                        <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-lg ${
                                isOverloaded ? 'bg-red-100 dark:bg-red-900/40' : isNearLimit ? 'bg-amber-100 dark:bg-amber-900/40' : 'bg-blue-100 dark:bg-blue-900/40'
                            }`}>
                                <svg className={`w-6 h-6 ${
                                    isOverloaded ? 'text-red-600 dark:text-red-400' : isNearLimit ? 'text-amber-600 dark:text-amber-400' : 'text-blue-600 dark:text-blue-400'
                                }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
                                </svg>
                            </div>
                            <div>
                                <div className={`text-sm font-bold ${
                                    isOverloaded ? 'text-red-900 dark:text-red-300' : isNearLimit ? 'text-amber-900 dark:text-amber-300' : 'text-blue-900 dark:text-blue-300'
                                }`}>Poids Total Estimé</div>
                                <div className={`text-xs ${
                                    isOverloaded ? 'text-red-700 dark:text-red-400' : isNearLimit ? 'text-amber-700 dark:text-amber-400' : 'text-blue-700 dark:text-blue-400'
                                }`}>
                                {isOverloaded ? '⚠️ LIMITÉ À 90% POUR SÉCURITÉ' : 'Respecte la marge de sécurité (90%)'}
                            </div>
                        </div>
                    </div>
                    <div className="text-right">
                        <div className={`text-2xl font-black ${
                            isOverloaded ? 'text-red-600 dark:text-red-400' : isNearLimit ? 'text-amber-600 dark:text-amber-400' : 'text-blue-600 dark:text-blue-400'
                        }`}>
                            {totalWeightOnTruck.toFixed(1)} kg
                        </div>
                        {occupiedWeight > 0 && (
                            <div className={`text-[10px] font-bold ${isOverloaded ? 'text-red-400' : 'text-gray-400'}`}>
                                ({totalPoids.toFixed(1)} + {occupiedWeight.toFixed(1)} déjà pris)
                            </div>
                        )}
                        <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">
                            {totalArticles} article(s)
                        </div>
                    </div>
                </div>
                )}

                {isOverloaded && (
                    <div className="mb-6 p-4 bg-amber-50 dark:bg-amber-900/20 border-2 border-amber-200 dark:border-amber-800/50 rounded-xl flex items-start gap-3 shadow-sm">
                        <div className="p-2 bg-amber-100 dark:bg-amber-900/40 rounded-lg text-amber-600 dark:text-amber-400 flex-shrink-0">
                            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                            </svg>
                        </div>
                        <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                            <strong className="block mb-1 text-sm text-amber-900 dark:text-amber-200">💡 Note sur la division intelligente :</strong> 
                            En cliquant sur <span className="font-bold text-amber-900 dark:text-amber-100">"Diviser & Créer"</span>, le système limitera automatiquement cette livraison à <span className="font-bold text-amber-900 dark:text-amber-100">90% de la capacité ({ (capacityLimit * 0.9).toFixed(0) } kg)</span>. 
                            Le reliquat restera disponible dans la commande pour une prochaine planification.
                        </p>
                    </div>
                )}



                {/* Boutons */}
                <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 dark:border-slate-700">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-6 py-2 text-gray-700 dark:text-slate-200 bg-gray-100 dark:bg-slate-700 rounded-lg hover:bg-gray-200 dark:hover:bg-slate-600 transition-colors font-medium"
                        disabled={loading}
                    >
                        Annuler
                    </button>
                    <button
                        type="submit"
                        className={`px-6 py-2 rounded-lg transition-all shadow-lg font-medium text-white ${
                            isOverloaded 
                                ? 'bg-amber-600 hover:bg-amber-700 active:scale-95' 
                                : 'bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 active:scale-95'
                        }`}
                        disabled={loading || !selectedCommande || totalArticles === 0}
                    >
                        {loading ? 'Création...' : isOverloaded ? 'Diviser & Créer' : 'Créer la Livraison'}
                    </button>
                </div>
            </form>
            )}
        </Modal>
    );
};

export default CreateLivraisonModal;