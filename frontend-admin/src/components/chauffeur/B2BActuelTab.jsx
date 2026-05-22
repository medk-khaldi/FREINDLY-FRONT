import React, { useState, useEffect } from 'react';
import {
    ClockIcon,
    TruckIcon,
    CheckCircleIcon,
    ExclamationTriangleIcon,
    PhoneIcon,
    MapIcon,
    PlayIcon,
    StopIcon,
    CubeIcon,
    ChevronDownIcon,
    ChevronUpIcon
} from '@heroicons/react/24/outline';
import CurrentDeliveryFocus from './CurrentDeliveryFocus';
import { getFormattedVoyageCode, getFormattedLivraisonCode } from '../../utils/codeUtils';
import { debugVoyageData, debugClientGroups } from '../../utils/debugVoyageData';
import { getImageUrl } from '../../utils/imageUtils';


export default function B2BActuelTab({
    currentVoyage,
    isPending,
    voyageLivraisons,
    currentTime,
    onNavigate,
    onCall,
    onChangeStatus,
    onOpenEchecModal,
    onOpenProductEchecModal, // Nouvelle prop
    onDemarrerVoyage,
    onTerminerVoyage,
    onOpenDetails
}) {
    // État local pour le chargement de la termination
    const [isTerminating, setIsTerminating] = useState(false);

    // Réinitialiser l'état de terminaison si le voyage change ou son statut change (depuis le parent)
    useEffect(() => {
        setIsTerminating(false);
    }, [currentVoyage?._id, currentVoyage?.statut]);
    // État pour la livraison sélectionnée manuellement
    const [selectedLivraisonId, setSelectedLivraisonId] = useState(null);
    // État pour contrôler l'affichage des clients suivants
    const [showAllNextClients, setShowAllNextClients] = useState(false);
    const NEXT_CLIENTS_LIMIT = 3; // Nombre de clients suivants à afficher initialement
    const PRODUCTS_LIMIT = 3; // Nombre de produits à afficher initialement dans le chargement
    // État pour contrôler l'affichage des produits par client
    const [expandedProducts, setExpandedProducts] = useState({});

    // Calculer les livraisons pour pouvoir les utiliser dans useEffect
    const livraisonsRestantes = currentVoyage ? voyageLivraisons.filter(l => l.statut !== 'LIVREE' && l.statut !== 'ECHEC') : [];

    // Réinitialiser la sélection si la livraison sélectionnée n'est plus disponible
    useEffect(() => {
        if (selectedLivraisonId && currentVoyage) {
            const isStillAvailable = livraisonsRestantes.some(l => l._id === selectedLivraisonId);
            if (!isStillAvailable) {
                setSelectedLivraisonId(null);
            }
        }
    }, [selectedLivraisonId, livraisonsRestantes, currentVoyage]);

    // Fonction pour gérer la termination avec état de chargement local
    const handleTerminer = async (voyageId) => {
        if (isTerminating) return;
        setIsTerminating(true);
        try {
            await onTerminerVoyage(voyageId);
        } catch (error) {
            console.error("Erreur termination:", error);
        } finally {
            setIsTerminating(false);
        }
    };

    // Si pas de voyage assigné du tout ou voyage terminé
    if (!currentVoyage || currentVoyage.statut === 'TERMINE') {
        return (
            <div className="flex flex-col items-center justify-center p-8 text-center animate-fade-in space-y-6">
                <div className="relative">
                    <div className="h-32 w-32 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-4 border-4 border-slate-200 dark:border-slate-700 transition-colors">
                        <TruckIcon className="w-16 h-16 text-slate-400 dark:text-slate-500" />
                    </div>
                </div>
                <div className="space-y-3">
                    <h2 className="text-3xl font-bold text-slate-800 dark:text-white">Aucun trajet en cours</h2>
                    <p className="text-slate-600 dark:text-slate-400 max-w-md text-lg">
                        Vous n'avez pas de voyage actif pour le moment.
                    </p>
                </div>
            </div>
        );
    }

    // Recalculer les livraisons (maintenant qu'on sait que currentVoyage existe)
    const livraisonsLivrees = voyageLivraisons.filter(l => l.statut === 'LIVREE');
    const livraisonsEnCours = voyageLivraisons.filter(l => l.statut === 'EN_COURS');

    // Le focus est sur la livraison sélectionnée manuellement, sinon "EN_COURS", sinon la première "EN_ATTENTE"
    let currentStop;
    if (selectedLivraisonId) {
        currentStop = livraisonsRestantes.find(l => l._id === selectedLivraisonId);
    }
    if (!currentStop) {
        currentStop = livraisonsEnCours.length > 0 ? livraisonsEnCours[0] : livraisonsRestantes[0];
    }

    // Prochaines étapes du voyage (toutes les livraisons restantes sauf celles du client en cours)
    const currentPOSId = currentStop?.commande?.pointDeVente?._id;
    const nextStops = livraisonsRestantes.filter(l => {
        if (!currentStop) return true;
        if (currentPOSId && l.commande?.pointDeVente?._id === currentPOSId) return false;
        return l._id !== currentStop._id;
    });

    // Fonction pour sélectionner une livraison
    const handleSelectLivraison = (livraisonId) => {
        setSelectedLivraisonId(livraisonId);
    };

    // Grouper les livraisons par point de vente
    const groupLivraisonsByPointDeVente = (livraisons) => {
        const grouped = {};
        livraisons.forEach(livraison => {
            const isMarketplace = !!livraison.commande?.client;
            const pointDeVenteId = isMarketplace
                ? (livraison.commande.client._id || livraison.commande.client)
                : (livraison.commande?.pointDeVente?._id || 'unknown');

            let clientName = 'Client inconnu';
            if (isMarketplace) {
                const c = livraison.commande.client;
                clientName = `${c.prenom || ''} ${c.nom || ''}`.trim() || c.email || 'Client Marketplace';
            } else {
                clientName = livraison.commande?.pointDeVente?.nom || 'Client inconnu';
            }

            if (!grouped[pointDeVenteId]) {
                // Pour le marketplace, on crée un pseudo pointDeVente avec l'adresse de livraison
                const marketplacePDV = isMarketplace ? {
                    _id: pointDeVenteId,
                    nom: clientName,
                    adresse: `${livraison.commande.adresse_livraison?.rue || ''}, ${livraison.commande.adresse_livraison?.localite || ''}, ${livraison.commande.adresse_livraison?.gouvernorat || ''}`.trim().replace(/^, |, $/, '')
                } : null;

                grouped[pointDeVenteId] = {
                    pointDeVente: isMarketplace ? marketplacePDV : livraison.commande?.pointDeVente,
                    nom: clientName,
                    livraisons: [],
                    totalQuantite: 0,
                    lotsSummary: {}
                };
            }

            // Calculer la quantité totale et les lots pour CETTE livraison spécifique
            let livraisonQte = 0;
            let livraisonLots = {};

            const processLine = (ligne) => {
                let qte = 0;
                if (ligne.lot && (ligne.quantite_lots || (ligne.quantite / (ligne.lot.quantite_unitaire || 1)))) {
                    const qteLots = ligne.quantite_lots || (ligne.quantite / (ligne.lot.quantite_unitaire || 1));
                    qte = qteLots * (ligne.lot.quantite_unitaire || 1);

                    const lotName = ligne.lot.quantite_unitaire ? `(X${ligne.lot.quantite_unitaire})` : 'u.';
                    livraisonLots[lotName] = (livraisonLots[lotName] || 0) + qteLots;
                } else {
                    qte = ligne.quantite || 0;
                    livraisonLots['u.'] = (livraisonLots['u.'] || 0) + qte;
                }
                return qte;
            };

            if (livraison.lignesLivraison && livraison.lignesLivraison.length > 0) {
                livraisonQte = livraison.lignesLivraison.reduce((acc, ligne) => acc + processLine(ligne), 0);
            } else if (livraison.commande?.lignesCommande) {
                livraisonQte = livraison.commande.lignesCommande.reduce((acc, ligne) => acc + processLine(ligne), 0);
            } else if (livraison.commande?.produits) {
                livraisonQte = livraison.commande.produits.reduce((acc, p) => acc + processLine(p), 0);
            }

            // Attacher la quantité calculée et le résumé des lots à la livraison
            livraison.calculatedTotalQuantity = livraisonQte;
            livraison.lotsSummary = livraisonLots;

            grouped[pointDeVenteId].livraisons.push(livraison);
            grouped[pointDeVenteId].totalQuantite += livraisonQte;

            // Fusionner les résumés de lots
            Object.keys(livraisonLots).forEach(lotName => {
                grouped[pointDeVenteId].lotsSummary[lotName] = (grouped[pointDeVenteId].lotsSummary[lotName] || 0) + livraisonLots[lotName];
            });
        });

        return Object.values(grouped);
    };

    // Grouper les livraisons par point de vente
    const clientsUniques = groupLivraisonsByPointDeVente(voyageLivraisons);
    const clientsLivres = groupLivraisonsByPointDeVente(livraisonsLivrees);
    const clientsRestants = groupLivraisonsByPointDeVente(livraisonsRestantes);

    // Debug optionnel (décommentez pour déboguer)
    // debugVoyageData(currentVoyage, voyageLivraisons);
    // debugClientGroups(clientsUniques);

    // Recalculer le pourcentage basé sur les clients uniques
    const progressPercentage = clientsUniques.length > 0
        ? Math.round((clientsLivres.length / clientsUniques.length) * 100)
        : 0;

    // Calculer la quantité totale et le résumé des lots global
    const totalQuantiteGlobale = clientsUniques.reduce((sum, client) => sum + client.totalQuantite, 0);
    const globalLotsSummary = {};
    clientsUniques.forEach(client => {
        Object.entries(client.lotsSummary).forEach(([name, qte]) => {
            globalLotsSummary[name] = (globalLotsSummary[name] || 0) + qte;
        });
    });

    const formatLotsSummary = (summary) => {
        const entries = Object.entries(summary);
        if (entries.length === 0) return "0 articles";

        return entries.map(([name, qte]) => `${qte} ${name}`).join(', ');
    };

    return (
        <div className="space-y-6 animate-fade-in pb-20 dark:text-white">
            {/* Header du Dashboard : Info Principale du Voyage */}
            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center space-x-4">
                    <div className="h-12 w-12 bg-blue-50 dark:bg-blue-800 border border-blue-100 dark:border-blue-700 rounded-xl flex items-center justify-center">
                        <MapIcon className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                        <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-0.5 flex gap-2">
                            <span className={isPending ? "text-amber-600 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400"}>
                                {isPending ? '● EN ATTENTE' : '● EN COURS'}
                            </span>
                            <span>VOYAGE {getFormattedVoyageCode(currentVoyage).replace('#', '')}</span>
                            <span className="text-slate-400 dark:text-slate-600 font-normal">•</span>
                            <span className="text-blue-600 dark:text-blue-400">
                                {new Date(currentVoyage.date_depart).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                            </span>
                        </p>
                        <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
                            {clientsUniques.length} Clients
                        </h2>
                    </div>
                </div>

                <div className="flex items-center space-x-2">
                    <button
                        onClick={() => onOpenDetails && onOpenDetails(currentVoyage)}
                        className="flex items-center space-x-1.5 bg-blue-50 dark:bg-blue-900/30 border border-blue-100 dark:border-blue-800 rounded-lg px-3 py-2 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-all active:scale-95"
                    >
                        <MapIcon className="w-4 h-4" />
                        <span className="font-bold text-xs uppercase tracking-tight">Consulter</span>
                    </button>
                    <div className="flex items-center space-x-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-lg px-3 py-2">
                        <ClockIcon className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                        <span className="font-bold text-slate-800 dark:text-white text-sm">
                            {currentTime.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                    </div>
                </div>
            </div>

            {/* Barre de Progression B2B */}
            {!isPending && voyageLivraisons.length > 0 && (
                <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
                    <div className="flex justify-between items-end mb-2">
                        <span className="text-sm font-bold text-slate-600 dark:text-white uppercase tracking-wider">Avancement Voyage</span>
                        <span className="text-xl font-black text-slate-900 dark:text-white">
                            {clientsLivres.length} / {clientsUniques.length} <span className="text-sm font-medium text-slate-500 dark:text-slate-400">Clients</span>
                        </span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-4 overflow-hidden border border-slate-200 dark:border-slate-700">
                        <div
                            className="bg-blue-600 h-full transition-all duration-1000 ease-out"
                            style={{ width: `${progressPercentage}%` }}
                        ></div>
                    </div>
                </div>
            )}

            {/* État : Avant le départ / Préparation du chargement */}
            {isPending ? (
                <div className="space-y-6">
                    <div className="bg-gradient-to-br from-white to-blue-50 dark:from-slate-900 dark:to-slate-800 rounded-xl shadow-lg border border-blue-200 dark:border-slate-700 overflow-hidden">
                        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-3 sm:px-5 sm:py-4 text-white">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-lg flex items-center justify-center">
                                        <CubeIcon className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-lg">Feuille de Chargement</h3>
                                        <p className="text-blue-100 text-sm">Vérifiez votre cargaison avant le départ</p>
                                    </div>
                                </div>
                                <div></div>
                            </div>
                        </div>

                        <div className="p-4 sm:p-6">
                            <div className="grid gap-4">
                                {clientsUniques.map((clientGroup, index) => {
                                    const pointDeVente = clientGroup.pointDeVente;
                                    const adresse = pointDeVente?.adresse || 'Adresse non indiquée';
                                    const totalQte = clientGroup.totalQuantite;

                                    return (
                                        <div key={index} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden">
                                            <div className="bg-gradient-to-r from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-700 px-3 py-2.5 sm:px-4 sm:py-3 border-b border-slate-200 dark:border-slate-700">
                                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-lg shadow-sm">
                                                            {index + 1}
                                                        </div>
                                                        <div>
                                                            <h4 className="font-bold text-slate-800 dark:text-white text-base">{clientGroup.nom}</h4>
                                                            <p className="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                                                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                                                    <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                                                                </svg>
                                                                {adresse}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className="text-right">
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Détails des produits à charger pour ce client */}
                                            <div className="p-3 sm:p-4">
                                                {(() => {
                                                    // Extraire les produits de toutes les livraisons de ce client
                                                    const produitsClient = [];

                                                    clientGroup.livraisons.forEach(livraison => {
                                                        if (livraison.lignesLivraison && livraison.lignesLivraison.length > 0) {
                                                            livraison.lignesLivraison.forEach(ligne => {
                                                                if (ligne.produit) {
                                                                    produitsClient.push({
                                                                        nom: ligne.produit.nom,
                                                                        quantite: ligne.quantite,
                                                                        quantite_lots: ligne.quantite_lots,
                                                                        lot: ligne.lot,
                                                                        image: ligne.produit.image
                                                                    });
                                                                }
                                                            });
                                                        } else if (livraison.commande && livraison.commande.lignesCommande) {
                                                            livraison.commande.lignesCommande.forEach(ligne => {
                                                                if (ligne.produit) {
                                                                    produitsClient.push({
                                                                        nom: ligne.produit.nom,
                                                                        quantite: ligne.quantite,
                                                                        quantite_lots: ligne.quantite_lots,
                                                                        lot: ligne.lot,
                                                                        image: ligne.produit.image
                                                                    });
                                                                }
                                                            });
                                                        }
                                                    });

                                                    return produitsClient.length > 0 ? (
                                                        <div className="space-y-3">
                                                            <div className="flex items-center justify-between mb-3">
                                                                <h5 className="font-semibold text-slate-700 dark:text-white text-sm">Produits à charger :</h5>
                                                                <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-full text-xs font-bold">
                                                                    {produitsClient.length} produit{produitsClient.length > 1 ? 's' : ''}
                                                                </span>
                                                            </div>

                                                            <div className="grid gap-2">
                                                                {(expandedProducts[pointDeVente?._id || index] ? produitsClient : produitsClient.slice(0, PRODUCTS_LIMIT)).map((produit, prodIdx) => {
                                                                    const quantiteAffichee = produit.lot && produit.quantite_lots ? produit.quantite_lots : produit.quantite;
                                                                    const uniteAffichee = produit.lot?.nom ?
                                                                        `${produit.lot.nom}${produit.lot.quantite_unitaire ? ` (${produit.lot.quantite_unitaire})` : ''}` :
                                                                        'u.';

                                                                    return (
                                                                        <div key={prodIdx} className="flex items-center justify-between p-1.5 sm:p-2 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                                                                            <div className="flex items-center gap-2 flex-1">
                                                                                <div className="w-8 h-8 rounded-lg overflow-hidden shadow-sm border border-slate-200">
                                                                                    {produit.image ? (
                                                                                        <img
                                                                                            src={getImageUrl(produit.image)}
                                                                                            alt={produit.nom}
                                                                                            className="w-full h-full object-cover"
                                                                                        />
                                                                                    ) : (
                                                                                        <div className="w-full h-full bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center">
                                                                                            <CubeIcon className="w-4 h-4 text-white" />
                                                                                        </div>
                                                                                    )}
                                                                                </div>
                                                                                <div className="flex-1">
                                                                                    <h6 className="font-medium text-slate-800 dark:text-white text-xs">
                                                                                        {quantiteAffichee} {produit.nom}
                                                                                        {produit.lot?.quantite_unitaire && (
                                                                                            <span className="text-slate-600"> (X{produit.lot.quantite_unitaire})</span>
                                                                                        )}
                                                                                    </h6>
                                                                                </div>
                                                                            </div>

                                                                        </div>
                                                                    );
                                                                })}

                                                                {produitsClient.length > PRODUCTS_LIMIT && (
                                                                    <div className="text-center py-2">
                                                                        <button
                                                                            onClick={() => setExpandedProducts(prev => ({
                                                                                ...prev,
                                                                                [pointDeVente?._id || index]: !prev[pointDeVente?._id || index]
                                                                            }))}
                                                                            className="text-xs text-blue-600 dark:text-blue-400 font-bold hover:underline flex items-center justify-center gap-1 mx-auto py-1 px-3 rounded-full hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-all border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                                                                        >
                                                                            {expandedProducts[pointDeVente?._id || index] ? (
                                                                                <>
                                                                                    <ChevronUpIcon className="w-3 h-3" />
                                                                                    Voir moins
                                                                                </>
                                                                            ) : (
                                                                                <>
                                                                                    <ChevronDownIcon className="w-3 h-3" />
                                                                                    +{produitsClient.length - PRODUCTS_LIMIT} autre{produitsClient.length - PRODUCTS_LIMIT > 1 ? 's' : ''} produit{produitsClient.length - PRODUCTS_LIMIT > 1 ? 's' : ''}
                                                                                </>
                                                                            )}
                                                                        </button>
                                                                    </div>
                                                                )}
                                                            </div>

                                                        </div>
                                                    ) : (
                                                        <div className="flex items-center justify-between">
                                                            <div className="flex items-center gap-2">
                                                                <div className="w-3 h-3 bg-green-400 rounded-full"></div>
                                                                <span className="text-sm font-medium text-green-600">Prêt pour chargement</span>
                                                            </div>
                                                            <div className="flex items-center gap-2 text-slate-500">
                                                                <CubeIcon className="w-4 h-4" />
                                                                <span className="text-xs font-medium">À charger maintenant</span>
                                                            </div>
                                                        </div>
                                                    );
                                                })()}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Résumé Global */}
                            <div className="mt-6 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/30 dark:to-emerald-900/30 border border-green-200 dark:border-green-700 rounded-xl p-4">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                                            <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                            </svg>
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-green-800 dark:text-green-300">Récapitulatif du Voyage</h4>
                                            <p className="text-green-600 dark:text-green-400 text-sm">{clientsUniques.length} clients</p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-green-800 font-bold text-lg">{clientsUniques.length}</div>
                                        <div className="text-green-600 text-xs">arrêts prévus</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                        <button
                            onClick={() => onDemarrerVoyage(currentVoyage._id)}
                            className="flex-1 py-5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-black text-xl shadow-md hover:shadow-lg transition-all active:scale-95 flex items-center justify-center space-x-3"
                        >
                            <PlayIcon className="w-8 h-8" />
                            <span>DÉMARRER LE VOYAGE</span>
                        </button>
                        <button
                            onClick={() => onOpenDetails && onOpenDetails(currentVoyage)}
                            className="flex-1 py-5 bg-white dark:bg-slate-800 border-2 border-blue-600 text-blue-600 dark:text-blue-400 rounded-xl font-black text-xl shadow-sm hover:shadow-md transition-all active:scale-95 flex items-center justify-center space-x-3"
                        >
                            <MapIcon className="w-8 h-8" />
                            <span>CONSULTER VOYAGE</span>
                        </button>
                    </div>
                </div>
            ) : (
                /* État : En Voyage (Focus Actuel) */
                <div className="space-y-6">
                    {currentStop ? (() => {
                        const currentPOSId = currentStop.commande?.pointDeVente?._id || 'unknown';
                        const currentStopLivraisons = currentPOSId !== 'unknown'
                            ? livraisonsRestantes.filter(l => l.commande?.pointDeVente?._id === currentPOSId)
                            : [currentStop];

                        return (
                            <CurrentDeliveryFocus
                                livraisons={currentStopLivraisons}
                                onNavigate={onNavigate}
                                onCall={onCall}
                                onChangeStatus={onChangeStatus}
                                onOpenEchecModal={onOpenEchecModal}
                                onOpenProductEchecModal={onOpenProductEchecModal}
                                isCompleted={false}
                            />
                        );
                    })() : (
                        // Plus de point de vente : Fin de voyage
                        <div className="bg-emerald-50 dark:bg-emerald-900/30 rounded-2xl p-8 border-2 border-emerald-200 dark:border-emerald-700 text-center space-y-6">
                            <div className="inline-flex items-center justify-center w-20 h-20 bg-emerald-100 rounded-full mb-2">
                                <CheckCircleIcon className="w-12 h-12 text-emerald-600" />
                            </div>
                            <div>
                                <h3 className="text-2xl font-black text-emerald-900 dark:text-white mb-2">Toutes les livraisons sont terminées</h3>
                                <p className="text-emerald-700 dark:text-emerald-300 font-medium text-lg mb-6">
                                    Veuillez retourner à l'entrepôt central.
                                </p>
                            </div>

                            {!isTerminating && (
                                <button
                                    onClick={() => handleTerminer(currentVoyage._id)}
                                    className="w-full py-6 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-black text-2xl shadow-md transition-all active:scale-95 flex items-center justify-center space-x-4"
                                >
                                    <StopIcon className="w-10 h-10" />
                                    <span>TERMINER (RETOUR DÉPÔT)</span>
                                </button>
                            )}
                            {isTerminating && (
                                <div className="w-full py-6 bg-emerald-100 text-emerald-600 rounded-xl font-bold text-xl flex items-center justify-center space-x-4 animate-pulse">
                                    <div className="w-6 h-6 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
                                    <span>TERMINAISON EN COURS...</span>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Timeline des prochains arrêts (Clients restants) */}
                    {!isPending && nextStops.length > 0 && (
                        <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm">
                            <div className="flex items-center justify-between mb-4">
                                <h4 className="font-bold text-slate-800 dark:text-white uppercase tracking-wider text-sm">
                                    Clients Suivants ({groupLivraisonsByPointDeVente(nextStops).length})
                                </h4>
                                <div className="text-xs text-blue-600 font-medium">
                                    Cliquez pour changer l'ordre
                                </div>
                            </div>
                            <div className="space-y-3">
                                {(showAllNextClients ? groupLivraisonsByPointDeVente(nextStops) : groupLivraisonsByPointDeVente(nextStops).slice(0, NEXT_CLIENTS_LIMIT)).map((clientGroup, index) => {
                                    const pointDeVente = clientGroup.pointDeVente;
                                    const adresse = pointDeVente?.adresse || 'Adresse non indiquée';
                                    const totalQte = clientGroup.totalQuantite;
                                    const nombreLivraisons = clientGroup.livraisons.length;

                                    // Prendre la première livraison du groupe pour la sélection
                                    const premiereLivraison = clientGroup.livraisons[0];

                                    return (
                                        <button
                                            key={`client-${pointDeVente?._id || index}`}
                                            onClick={() => handleSelectLivraison(premiereLivraison._id)}
                                            className="w-full flex items-start space-x-4 p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-900/30 hover:border-blue-300 transition-all duration-200 text-left group"
                                        >
                                            <div className="w-8 h-8 rounded bg-slate-200 dark:bg-slate-700 group-hover:bg-blue-500 group-hover:text-white flex items-center justify-center font-bold text-slate-600 dark:text-white text-sm flex-shrink-0 transition-colors">
                                                {index + 2}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center justify-between mb-1">
                                                    <h5 className="font-bold text-slate-900 dark:text-white truncate group-hover:text-blue-900">
                                                        {clientGroup.nom}
                                                    </h5>
                                                    {nombreLivraisons > 1 && (
                                                        <span className="text-[10px] bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded border border-blue-100 font-black">
                                                            {nombreLivraisons} LIVRAISONS
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-sm text-slate-600 dark:text-slate-400 truncate group-hover:text-blue-700 mb-2">{adresse}</p>

                                                {/* Affichage des livraisons individuelles si multiples */}
                                                {nombreLivraisons > 1 ? (
                                                    <div className="mt-2 space-y-2 pl-3 border-l-2 border-dashed border-slate-200 dark:border-slate-700">
                                                        {clientGroup.livraisons.map((livraison, lIdx) => (
                                                            <div key={livraison._id} className="flex items-center justify-between py-1 border-b border-slate-50 dark:border-slate-800 last:border-0 hover:bg-slate-50/50 rounded px-1 transition-colors">
                                                                <div className="flex flex-col">
                                                                    <span className="text-[11px] font-black text-slate-500 dark:text-white flex items-center gap-1">
                                                                        <div className="w-1 h-1 bg-blue-500 rounded-full"></div>
                                                                        {getFormattedLivraisonCode(livraison)}
                                                                    </span>
                                                                </div>

                                                            </div>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    totalQte > 0 && (
                                                        <div className="flex items-center text-xs font-semibold text-slate-500 group-hover:text-blue-600 mt-1">
                                                            <CubeIcon className="w-3.5 h-3.5 mr-1" />
                                                            {totalQte} Unités prévues
                                                        </div>
                                                    )
                                                )}

                                                <div className="text-[10px] text-blue-600 font-black mt-2 opacity-0 group-hover:opacity-100 transition-opacity uppercase tracking-wider">
                                                    &rarr; Cliquer pour sélectionner cet arrêt
                                                </div>
                                            </div>
                                        </button>
                                    )
                                })}

                                {/* Bouton Voir plus/moins pour les clients suivants */}
                                {groupLivraisonsByPointDeVente(nextStops).length > NEXT_CLIENTS_LIMIT && (
                                    <button
                                        onClick={() => setShowAllNextClients(!showAllNextClients)}
                                        className="w-full mt-3 py-3 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-white hover:text-slate-800 font-medium text-sm transition-all duration-200 flex items-center justify-center gap-2"
                                    >
                                        {showAllNextClients ? (
                                            <>
                                                <ChevronUpIcon className="w-4 h-4" />
                                                Voir moins de clients
                                            </>
                                        ) : (
                                            <>
                                                <ChevronDownIcon className="w-4 h-4" />
                                                Voir {groupLivraisonsByPointDeVente(nextStops).length - NEXT_CLIENTS_LIMIT} client{groupLivraisonsByPointDeVente(nextStops).length - NEXT_CLIENTS_LIMIT > 1 ? 's' : ''} de plus
                                            </>
                                        )}
                                    </button>
                                )}
                            </div>
                        </div>
                    )}

                </div>
            )}
        </div>
    );
}
