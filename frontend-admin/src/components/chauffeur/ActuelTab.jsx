import { useState, useEffect } from 'react';
import { 
    ClockIcon, 
    TruckIcon, 
    CheckCircleIcon,
    ExclamationTriangleIcon,
    PhoneIcon,
    MapIcon,
    PlayIcon,
    StopIcon
} from '@heroicons/react/24/outline';
import { getClientInfo } from "../../utils/clientInfoUtils";
import LivraisonCard from "./LivraisonCard";


export default function ActuelTab({
    voyages,
    livraisons,
    onNavigate,
    onCall,
    onChangeStatus,
    onOpenEchecModal,
    onDemarrerVoyage,
    onTerminerVoyage,
    onOpenDetails
}) {
    const [currentTime, setCurrentTime] = useState(new Date());
    const [showQuickStats, setShowQuickStats] = useState(true);

    // Mettre à jour l'heure toutes les minutes
    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentTime(new Date());
        }, 60000);
        return () => clearInterval(timer);
    }, []);

    // 1. Déterminer le focus principal : le voyage en cours
    let currentVoyage = voyages.find(v => v.statut === 'EN_COURS');
    let isPending = false;

    // 2. S'il n'y a pas de voyage en cours, on cherche le prochain en attente
    if (!currentVoyage) {
        const maintenant = new Date();
        const aujourdhuiStr = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate()).getTime();
        
        // Priorité : Voyage d'aujourd'hui
        currentVoyage = voyages.find(v => {
            if (v.statut !== 'EN_ATTENTE') return false;
            const d = new Date(v.date_depart);
            const dOnly = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
            return dOnly === aujourdhuiStr;
        });

        if (!currentVoyage) {
            currentVoyage = voyages.find(v => v.statut === 'EN_ATTENTE');
        }
        isPending = true;
    }

    if (!currentVoyage) {
        return (
            <div className="flex flex-col items-center justify-center p-8 text-center animate-fade-in space-y-6">
                <div className="relative">
                    <div className="h-32 w-32 bg-gradient-to-br from-blue-100 to-indigo-200 dark:from-blue-900/50 dark:to-indigo-900/50 rounded-full flex items-center justify-center mb-4 border-4 border-blue-300 dark:border-blue-700 shadow-lg">
                        <TruckIcon className="w-16 h-16 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div className="absolute -bottom-2 -right-2 h-8 w-8 bg-green-500 rounded-full flex items-center justify-center">
                        <CheckCircleIcon className="w-5 h-5 text-white" />
                    </div>
                </div>
                <div className="space-y-3">
                    <h2 className="text-3xl font-bold text-slate-800 dark:text-white">Aucun trajet en cours</h2>
                    <p className="text-slate-600 dark:text-slate-400 max-w-md text-lg">
                        Vous n'avez pas de voyage assigné pour le moment. Profitez de votre pause professionnelle !
                    </p>
                    <div className="mt-6 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700">
                        <div className="flex items-center justify-center space-x-2 text-slate-700 dark:text-slate-300">
                            <ClockIcon className="w-5 h-5" />
                            <span className="font-medium">
                                {currentTime.toLocaleTimeString('fr-FR', { 
                                    hour: '2-digit', 
                                    minute: '2-digit' 
                                })}
                            </span>
                        </div>
                        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                            {currentTime.toLocaleDateString('fr-FR', { 
                                weekday: 'long', 
                                year: 'numeric', 
                                month: 'long', 
                                day: 'numeric' 
                            })}
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    // Filtrer les livraisons spécifiques à ce voyage
    const voyageLivraisons = livraisons.filter(l => {
        const voyageId = l.voyage?._id || l.voyage;
        return voyageId && voyageId.toString() === currentVoyage._id.toString();
    });

    const livraisonsRestantes = voyageLivraisons.filter(l => l.statut !== 'LIVREE' && l.statut !== 'ECHEC');
    const livraisonsLivrees = voyageLivraisons.filter(l => l.statut === 'LIVREE');
    const livraisonsEnCours = voyageLivraisons.filter(l => l.statut === 'EN_COURS');
    const livraisonsEchec = voyageLivraisons.filter(l => l.statut === 'ECHEC');

    const progressPercentage = voyageLivraisons.length > 0 
        ? Math.round((livraisonsLivrees.length / voyageLivraisons.length) * 100) 
        : 0;

    // Calculer le temps estimé
    const getEstimatedTime = () => {
        if (livraisonsRestantes.length === 0) return "Terminé";
        const avgTimePerDelivery = 20; // 20 minutes par livraison
        const totalMinutes = livraisonsRestantes.length * avgTimePerDelivery;
        const hours = Math.floor(totalMinutes / 60);
        const minutes = totalMinutes % 60;
        return hours > 0 ? `${hours}h ${minutes}min` : `${minutes}min`;
    };

    return (
        <div className="space-y-6 animate-fade-in pb-20">
            {/* Header du Trajet Actuel avec Détails Intégrés */}
            <div className="bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-blue-950 dark:to-indigo-950 rounded-3xl shadow-lg p-6 border border-slate-200 dark:border-slate-800 relative overflow-hidden">
                {/* Décoration arriere-plan douce */}
                <div className="absolute top-0 right-0 -mt-4 -mr-4 w-32 h-32 bg-slate-200 dark:bg-slate-700 opacity-20 rounded-full blur-2xl"></div>
                <div className="absolute bottom-0 left-0 -mb-8 -ml-8 w-40 h-40 bg-blue-200 dark:bg-blue-800 opacity-15 rounded-full blur-3xl"></div>
                
                {/* Indicateurs de statut */}
                <div className="absolute top-4 right-4 flex items-center space-x-2">
                    {!isPending && (
                        <div className="flex items-center space-x-2 bg-green-100 dark:bg-green-900/30 rounded-full px-3 py-1 border border-green-200 dark:border-green-800">
                            <div className="h-2 w-2 bg-green-500 rounded-full animate-pulse"></div>
                            <span className="text-xs font-medium text-green-700 dark:text-green-300">GPS Actif</span>
                        </div>
                    )}
                    <button
                        onClick={() => onOpenDetails && onOpenDetails(currentVoyage)}
                        className="bg-blue-600 hover:bg-blue-700 text-white rounded-full px-4 py-1 border border-blue-500 shadow-sm transition-all active:scale-95 flex items-center space-x-1.5"
                    >
                        <MapIcon className="w-3.5 h-3.5" />
                        <span className="text-xs font-bold uppercase">Consulter</span>
                    </button>
                    <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-full px-3 py-1 border border-slate-200 dark:border-slate-700">
                        <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                            {currentTime.toLocaleTimeString('fr-FR', { 
                                hour: '2-digit', 
                                minute: '2-digit' 
                            })}
                        </span>
                    </div>
                </div>
                
                <div className="relative z-10">
                    <div className="mb-6">
                        <div className="flex items-center space-x-3 mb-3">
                            <span className="inline-block px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-full text-sm font-semibold tracking-wide border border-slate-200 dark:border-slate-700">
                                {isPending ? 'PROCHAIN VOYAGE' : 'VOYAGE EN COURS'}
                            </span>
                            {!isPending && (
                                <span className="inline-block px-4 py-2 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 rounded-full text-sm font-semibold tracking-wide border border-green-200 dark:border-green-800">
                                    ACTIF
                                </span>
                            )}
                        </div>
                        <h2 className="text-3xl md:text-4xl font-bold mb-4 text-slate-800 dark:text-white flex items-center gap-3">
                            {currentVoyage.camion?.immatriculation || "Véhicule non assigné"}
                            <span className="text-blue-600 dark:text-blue-400 text-xl md:text-2xl font-medium">
                                • {new Date(currentVoyage.date_depart).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                            </span>
                        </h2>
                        
                        {/* Période estimée du voyage */}
                        <div className="bg-white/70 dark:bg-slate-800/50 backdrop-blur-sm rounded-2xl p-4 border border-white/50 dark:border-slate-700 mb-6">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-3">
                                    <div className="h-12 w-12 bg-indigo-100 dark:bg-indigo-900/40 rounded-xl flex items-center justify-center">
                                        <ClockIcon className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                                    </div>
                                    <div>
                                        <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">Période estimée du voyage</p>
                                        <p className="text-lg font-bold text-slate-800 dark:text-white">
                                            {(() => {
                                                const avgTimePerDelivery = 20; // 20 minutes par livraison
                                                const travelTime = voyageLivraisons.length * 10; // 10 min de trajet entre chaque point
                                                const totalMinutes = (voyageLivraisons.length * avgTimePerDelivery) + travelTime + 30; // +30min pour retour
                                                const hours = Math.floor(totalMinutes / 60);
                                                const minutes = totalMinutes % 60;
                                                return hours > 0 ? `${hours}h ${minutes}min` : `${minutes}min`;
                                            })()}
                                        </p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className="bg-indigo-50 dark:bg-indigo-900/20 rounded-xl px-4 py-2 border border-indigo-200 dark:border-indigo-800">
                                        <p className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">Basé sur</p>
                                        <p className="text-sm font-bold text-indigo-800 dark:text-indigo-200">
                                            {voyageLivraisons.length} livraison{voyageLivraisons.length > 1 ? 's' : ''} + trajets
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Détails du voyage intégrés */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                            <div className="bg-white/70 dark:bg-slate-800/50 backdrop-blur-sm rounded-2xl p-4 border border-white/50 dark:border-slate-700">
                                <div className="flex items-center space-x-3">
                                    <div className="h-12 w-12 bg-blue-100 dark:bg-blue-900/40 rounded-xl flex items-center justify-center">
                                        <TruckIcon className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                                    </div>
                                    <div>
                                        <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">Véhicule</p>
                                        <p className="text-lg font-bold text-slate-800 dark:text-white">
                                            {currentVoyage.camion?.marque} {currentVoyage.camion?.modele}
                                        </p>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="bg-white/70 dark:bg-slate-800/50 backdrop-blur-sm rounded-2xl p-4 border border-white/50 dark:border-slate-700">
                                <div className="flex items-center space-x-3">
                                    <div className="h-12 w-12 bg-purple-100 dark:bg-purple-900/40 rounded-xl flex items-center justify-center">
                                        <ClockIcon className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                                    </div>
                                    <div>
                                        <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">Temps estimé</p>
                                        <p className="text-lg font-bold text-slate-800 dark:text-white">
                                            {!isPending ? getEstimatedTime() : 'À démarrer'}
                                        </p>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="bg-white/70 dark:bg-slate-800/50 backdrop-blur-sm rounded-2xl p-4 border border-white/50 dark:border-slate-700">
                                <div className="flex items-center space-x-3">
                                    <div className="h-12 w-12 bg-emerald-100 dark:bg-emerald-900/40 rounded-xl flex items-center justify-center">
                                        <svg className="w-6 h-6 text-emerald-600 dark:text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                                        </svg>
                                    </div>
                                    <div>
                                        <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">Livraisons</p>
                                        <p className="text-lg font-bold text-slate-800 dark:text-white">
                                            {voyageLivraisons.length} total{voyageLivraisons.length > 1 ? 'es' : ''}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white/70 dark:bg-slate-800/50 backdrop-blur-sm rounded-2xl p-4 border border-white/50 dark:border-slate-700">
                                <div className="flex items-center space-x-3">
                                    <div className="h-12 w-12 bg-amber-100 dark:bg-amber-900/40 rounded-xl flex items-center justify-center">
                                        <svg className="w-6 h-6 text-amber-600 dark:text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                        </svg>
                                    </div>
                                    <div>
                                        <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">Points de vente</p>
                                        <p className="text-lg font-bold text-slate-800 dark:text-white">
                                            {[...new Set(voyageLivraisons.map(l => getClientInfo(l.commande).nom).filter(Boolean))].length} unique{[...new Set(voyageLivraisons.map(l => getClientInfo(l.commande).nom).filter(Boolean))].length > 1 ? 's' : ''}
                                        </p>

                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Schéma temporel du voyage */}
                        <div className="bg-white/70 dark:bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 border border-white/50 dark:border-slate-700 mb-4">
                            <div className="flex justify-between items-center mb-4">
                                <h4 className="font-semibold text-slate-800 dark:text-white flex items-center">
                                    <ClockIcon className="w-5 h-5 text-slate-600 dark:text-slate-400 mr-2" />
                                    Planning du voyage
                                </h4>
                                <div className="bg-gradient-to-r from-purple-100 to-pink-100 dark:from-purple-900/30 dark:to-pink-900/30 rounded-xl px-4 py-2 border border-purple-200 dark:border-purple-800">
                                    <p className="text-xs text-purple-600 dark:text-purple-400 font-medium">Durée totale estimée</p>
                                    <p className="text-lg font-bold text-purple-800 dark:text-purple-200">
                                        {(() => {
                                            const avgTimePerDelivery = 20; // 20 minutes par livraison
                                            const travelTime = voyageLivraisons.length * 10; // 10 min de trajet entre chaque point
                                            const totalMinutes = (voyageLivraisons.length * avgTimePerDelivery) + travelTime + 30; // +30min pour retour
                                            const hours = Math.floor(totalMinutes / 60);
                                            const minutes = totalMinutes % 60;
                                            return hours > 0 ? `${hours}h ${minutes}min` : `${minutes}min`;
                                        })()}
                                    </p>
                                </div>
                            </div>
                            <div className="relative">
                                {/* Ligne de temps */}
                                <div className="absolute left-8 top-8 bottom-8 w-0.5 bg-gradient-to-b from-green-400 via-blue-400 to-red-400 dark:from-green-600 dark:via-blue-600 dark:to-red-600"></div>
                                
                                <div className="space-y-6">
                                    {/* Départ */}
                                    <div className="flex items-center space-x-4">
                                        <div className="h-4 w-4 bg-green-500 rounded-full border-2 border-white dark:border-slate-800 shadow-lg z-10"></div>
                                        <div className="flex-1 bg-green-50 dark:bg-green-900/20 rounded-xl p-4 border border-green-200 dark:border-green-800">
                                            <div className="flex justify-between items-center">
                                                <div>
                                                    <h5 className="font-semibold text-green-800 dark:text-green-300 flex items-center">
                                                        <svg className="w-4 h-4 text-green-600 dark:text-green-400 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                                                        </svg>
                                                        Départ
                                                    </h5>
                                                    <p className="text-sm text-green-600 dark:text-green-400">Entrepôt principal</p>
                                                </div>
                                                <div className="text-right">
                                                    <p className="font-bold text-green-800 dark:text-green-200">
                                                        {currentVoyage.heureDepart 
                                                            ? new Date(currentVoyage.heureDepart).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
                                                            : isPending ? 'À définir' : 'Démarré'
                                                        }
                                                    </p>
                                                    <p className="text-xs text-green-600 dark:text-green-400">
                                                        {currentVoyage.heureDepart 
                                                            ? new Date(currentVoyage.heureDepart).toLocaleDateString('fr-FR')
                                                            : new Date().toLocaleDateString('fr-FR')
                                                        }
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Livraisons en cours */}
                                    <div className="flex items-center space-x-4">
                                        <div className="h-4 w-4 bg-blue-500 rounded-full border-2 border-white dark:border-slate-800 shadow-lg z-10 animate-pulse"></div>
                                        <div className="flex-1 bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 border border-blue-200 dark:border-blue-800">
                                            <div className="flex justify-between items-center">
                                                <div>
                                                    <h5 className="font-semibold text-blue-800 dark:text-blue-300 flex items-center">
                                                        <TruckIcon className="w-4 h-4 text-blue-600 dark:text-blue-400 mr-1" />
                                                        En cours
                                                    </h5>
                                                    <p className="text-sm text-blue-600 dark:text-blue-400">
                                                        {livraisonsRestantes.length} livraison{livraisonsRestantes.length > 1 ? 's' : ''} restante{livraisonsRestantes.length > 1 ? 's' : ''}
                                                    </p>
                                                </div>
                                                <div className="text-right">
                                                    <p className="font-bold text-blue-800 dark:text-blue-200">
                                                        {currentTime.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                                                    </p>
                                                    <p className="text-xs text-blue-600 dark:text-blue-400">Maintenant</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Temps restant estimé */}
                                    {!isPending && livraisonsRestantes.length > 0 && (
                                        <div className="flex items-center space-x-4">
                                            <div className="h-4 w-4 bg-orange-500 rounded-full border-2 border-white dark:border-slate-800 shadow-lg z-10"></div>
                                            <div className="flex-1 bg-orange-50 dark:bg-orange-900/20 rounded-xl p-4 border border-orange-200 dark:border-orange-800">
                                                <div className="flex justify-between items-center">
                                                    <div>
                                                        <h5 className="font-semibold text-orange-800 dark:text-orange-300 flex items-center">
                                                            <ClockIcon className="w-4 h-4 text-orange-600 dark:text-orange-400 mr-1" />
                                                            Temps restant
                                                        </h5>
                                                        <p className="text-sm text-orange-600 dark:text-orange-400">
                                                            Pour terminer toutes les livraisons
                                                        </p>
                                                    </div>
                                                    <div className="text-right">
                                                        <p className="font-bold text-orange-800 dark:text-orange-200">
                                                            {getEstimatedTime()}
                                                        </p>
                                                        <p className="text-xs text-orange-600 dark:text-orange-400">Estimation</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* Arrivée prévue */}
                                    <div className="flex items-center space-x-4">
                                        <div className="h-4 w-4 bg-red-500 rounded-full border-2 border-white dark:border-slate-800 shadow-lg z-10"></div>
                                        <div className="flex-1 bg-red-50 dark:bg-red-900/20 rounded-xl p-4 border border-red-200 dark:border-red-800">
                                            <div className="flex justify-between items-center">
                                                <div>
                                                    <h5 className="font-semibold text-red-800 dark:text-red-300 flex items-center">
                                                        <svg className="w-4 h-4 text-red-600 dark:text-red-400 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                                                        </svg>
                                                        Arrivée prévue
                                                    </h5>
                                                    <p className="text-sm text-red-600 dark:text-red-400">Retour à l'entrepôt</p>
                                                </div>
                                                <div className="text-right">
                                                    <p className="font-bold text-red-800 dark:text-red-200">
                                                        {(() => {
                                                            if (currentVoyage.heureArrivee) {
                                                                return new Date(currentVoyage.heureArrivee).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
                                                            }
                                                            // Calcul estimation basée sur le temps restant
                                                            const avgTimePerDelivery = 20; // 20 minutes par livraison
                                                            const travelTime = livraisonsRestantes.length * 10; // 10 min de trajet
                                                            const totalMinutes = (livraisonsRestantes.length * avgTimePerDelivery) + travelTime + 30; // +30min pour retour
                                                            const estimatedEnd = new Date(Date.now() + totalMinutes * 60000);
                                                            return estimatedEnd.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
                                                        })()}
                                                    </p>
                                                    <p className="text-xs text-red-600">
                                                        {currentVoyage.heureArrivee 
                                                            ? new Date(currentVoyage.heureArrivee).toLocaleDateString('fr-FR')
                                                            : 'Estimation'
                                                        }
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Liste des points de vente */}
                        <div className="bg-white/70 backdrop-blur-sm rounded-2xl p-6 border border-white/50 mb-4">
                            <h4 className="font-semibold text-slate-800 mb-4 flex items-center">
                                <MapIcon className="w-5 h-5 text-slate-600 mr-2" />
                                Itinéraire - Points de vente
                            </h4>
                            <div className="space-y-3">
                                {(() => {
                                    // Grouper les livraisons par client
                                    const clientGroups = {};
                                    voyageLivraisons.forEach(l => {
                                        const info = getClientInfo(l.commande);
                                        const id = info.id || 'unknown';
                                        if (!clientGroups[id]) {
                                            clientGroups[id] = { info, livraisons: [] };
                                        }
                                        clientGroups[id].livraisons.push(l);
                                    });

                                    const groups = Object.values(clientGroups);
                                    return groups.length > 0 ? groups.map((group, index) => {
                                        const { info, livraisons: livraisonsPoint } = group;
                                        const livraisonsTerminees = livraisonsPoint.filter(l => l.statut === 'LIVREE').length;
                                        const isCompleted = livraisonsTerminees === livraisonsPoint.length;
                                        const isInProgress = livraisonsPoint.some(l => l.statut === 'EN_COURS');
                                        
                                        return (
                                            <div key={info.id || index} className={`flex items-center space-x-4 p-4 rounded-xl border-2 transition-all ${
                                                isCompleted 
                                                    ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800' 
                                                    : isInProgress 
                                                        ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 shadow-md' 
                                                        : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
                                            }`}>
                                                <div className="flex-shrink-0">
                                                    <div className={`h-10 w-10 rounded-full flex items-center justify-center font-bold text-white ${
                                                        isCompleted 
                                                            ? 'bg-green-500' 
                                                            : isInProgress 
                                                                 ? 'bg-blue-500 animate-pulse' 
                                                                 : 'bg-slate-400'
                                                    }`}>
                                                        {isCompleted ? '✓' : index + 1}
                                                    </div>
                                                </div>
                                                <div className="flex-1">
                                                    <div className="flex justify-between items-start">
                                                        <div>
                                                            <h5 className={`font-semibold ${
                                                                isCompleted 
                                                                    ? 'text-green-800' 
                                                                    : isInProgress 
                                                                        ? 'text-blue-800' 
                                                                        : 'text-slate-700 dark:text-white'
                                                            }`}>
                                                                {info.nom}
                                                            </h5>
                                                            <p className={`text-sm ${
                                                                isCompleted 
                                                                    ? 'text-green-600' 
                                                                    : isInProgress 
                                                                        ? 'text-blue-600' 
                                                                        : 'text-slate-500 dark:text-slate-400'
                                                            }`}>
                                                                {info.adresse}
                                                            </p>
                                                            {info.telephone && (
                                                                <p className={`text-xs ${
                                                                    isCompleted 
                                                                        ? 'text-green-500 dark:text-green-400' 
                                                                        : isInProgress 
                                                                            ? 'text-blue-500 dark:text-blue-400' 
                                                                            : 'text-slate-400 dark:text-slate-500'
                                                                }`}>
                                                                    📞 {info.telephone}
                                                                </p>
                                                            )}
                                                        </div>
                                                        <div className="text-right">
                                                            <div className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                                                                isCompleted 
                                                                    ? 'bg-green-100 text-green-800' 
                                                                    : isInProgress 
                                                                        ? 'bg-blue-100 text-blue-800' 
                                                                        : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                                                            }`}>
                                                                {livraisonsTerminees}/{livraisonsPoint.length} livraison{livraisonsPoint.length > 1 ? 's' : ''}
                                                            </div>
                                                            <p className={`text-xs mt-1 ${
                                                                isCompleted 
                                                                    ? 'text-green-600 dark:text-green-400' 
                                                                    : isInProgress 
                                                                        ? 'text-blue-600 dark:text-blue-400' 
                                                                        : 'text-slate-500 dark:text-slate-400'
                                                            }`}>
                                                                {isCompleted 
                                                                    ? '✅ Terminé' 
                                                                    : isInProgress 
                                                                        ? 'En cours' 
                                                                        : 'En attente'
                                                                }
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    }) : (
                                        <div className="text-center py-8 text-slate-500">
                                            <div className="h-16 w-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                                <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                                </svg>
                                            </div>
                                            <p>Aucun point de vente assigné</p>
                                        </div>
                                    );
                                })()}
                            </div>
                        </div>
                    </div>

                    {!isPending && (
                        <div className="space-y-4">
                            {/* Barre de progression améliorée */}
                            <div className="bg-white/70 backdrop-blur-sm rounded-2xl p-4 border border-white/50">
                                <div className="flex justify-between text-sm mb-3 font-medium text-slate-700">
                                    <span>Progression du voyage</span>
                                    <span className="text-lg font-bold text-slate-800">{progressPercentage}%</span>
                                </div>
                                <div className="w-full bg-slate-200 rounded-full h-4 p-0.5">
                                    <div 
                                        className="bg-gradient-to-r from-emerald-400 to-emerald-500 h-3 rounded-full transition-all duration-1000 ease-out" 
                                        style={{ width: `${progressPercentage}%` }}
                                    ></div>
                                </div>

                                <div className="mt-4 grid grid-cols-4 gap-2 text-sm">
                                    <div className="text-center bg-green-50 dark:bg-green-900/20 rounded-xl p-3 border border-green-100 dark:border-green-800">
                                        <div className="font-bold text-2xl text-green-600 dark:text-green-400">{livraisonsLivrees.length}</div>
                                        <div className="text-green-700 dark:text-green-300 font-medium">Livrées</div>
                                    </div>
                                    <div className="text-center bg-blue-50 dark:bg-blue-900/20 rounded-xl p-3 border border-blue-100 dark:border-blue-800">
                                        <div className="font-bold text-2xl text-blue-600 dark:text-blue-400">{livraisonsEnCours.length}</div>
                                        <div className="text-blue-700 dark:text-blue-300 font-medium">En cours</div>
                                    </div>
                                    <div className="text-center bg-orange-50 dark:bg-orange-900/20 rounded-xl p-3 border border-orange-100 dark:border-orange-800">
                                        <div className="font-bold text-2xl text-orange-600 dark:text-orange-400">{livraisonsRestantes.length}</div>
                                        <div className="text-orange-700 dark:text-orange-300 font-medium">Restantes</div>
                                    </div>
                                    <div className="text-center bg-red-50 dark:bg-red-900/20 rounded-xl p-3 border border-red-100 dark:border-red-800">
                                        <div className="font-bold text-2xl text-red-600 dark:text-red-400">{livraisonsEchec.length}</div>
                                        <div className="text-red-700 dark:text-red-300 font-medium">Échecs</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Statistiques Rapides */}
            {!isPending && showQuickStats && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-white rounded-2xl p-4 shadow-soft border border-slate-100">
                        <div className="flex items-center space-x-3">
                            <div className="h-10 w-10 bg-green-100 rounded-xl flex items-center justify-center">
                                <CheckCircleIcon className="w-5 h-5 text-green-600" />
                            </div>
                            <div>
                                <div className="text-2xl font-bold text-slate-900">{livraisonsLivrees.length}</div>
                                <div className="text-xs text-slate-500">Livrées</div>
                            </div>
                        </div>
                    </div>
                    <div className="bg-white rounded-2xl p-4 shadow-soft border border-slate-100">
                        <div className="flex items-center space-x-3">
                            <div className="h-10 w-10 bg-blue-100 rounded-xl flex items-center justify-center">
                                <PlayIcon className="w-5 h-5 text-blue-600" />
                            </div>
                            <div>
                                <div className="text-2xl font-bold text-slate-900">{livraisonsEnCours.length}</div>
                                <div className="text-xs text-slate-500">En cours</div>
                            </div>
                        </div>
                    </div>
                    <div className="bg-white rounded-2xl p-4 shadow-soft border border-slate-100">
                        <div className="flex items-center space-x-3">
                            <div className="h-10 w-10 bg-orange-100 rounded-xl flex items-center justify-center">
                                <ClockIcon className="w-5 h-5 text-orange-600" />
                            </div>
                            <div>
                                <div className="text-2xl font-bold text-slate-900">{livraisonsRestantes.length}</div>
                                <div className="text-xs text-slate-500">Restantes</div>
                            </div>
                        </div>
                    </div>
                    <div className="bg-white rounded-2xl p-4 shadow-soft border border-slate-100">
                        <div className="flex items-center space-x-3">
                            <div className="h-10 w-10 bg-red-100 rounded-xl flex items-center justify-center">
                                <ExclamationTriangleIcon className="w-5 h-5 text-red-600" />
                            </div>
                            <div>
                                <div className="text-2xl font-bold text-slate-900">{livraisonsEchec.length}</div>
                                <div className="text-xs text-slate-500">Échecs</div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Zone d'Actions Rapides avec Design Clair */}
            <div className="space-y-4">
                {isPending ? (
                    <div className="space-y-4">
                        <div className="flex flex-col sm:flex-row gap-3">
                            <button
                                onClick={() => onDemarrerVoyage(currentVoyage._id)}
                                className="flex-1 py-5 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-2xl font-bold text-lg shadow-lg shadow-blue-200 transition-all active:scale-95 flex items-center justify-center space-x-3"
                            >
                                <PlayIcon className="w-7 h-7" />
                                <span>DÉMARRER</span>
                            </button>
                            <button
                                onClick={() => onOpenDetails && onOpenDetails(currentVoyage)}
                                className="flex-1 py-5 bg-white dark:bg-slate-800 border-2 border-blue-500 text-blue-600 dark:text-blue-400 rounded-2xl font-bold text-lg shadow-sm hover:shadow-md transition-all active:scale-95 flex items-center justify-center space-x-3"
                            >
                                <MapIcon className="w-7 h-7" />
                                <span>CONSULTER</span>
                            </button>
                        </div>
                        
                        {/* Informations pré-voyage */}
                        <div className="bg-blue-50 rounded-2xl p-4 border border-blue-200">
                            <div className="flex items-start space-x-3">
                                <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                                    <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                </div>
                                <div className="flex-1">
                                    <h4 className="font-semibold text-blue-900 mb-1">Prêt à démarrer</h4>
                                    <p className="text-sm text-blue-700">
                                        {voyageLivraisons.length} livraison(s) vous attendent.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <button
                            onClick={() => onTerminerVoyage(currentVoyage._id)}
                            className="py-4 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-2xl font-bold text-lg shadow-lg shadow-orange-200 transition-all active:scale-95 flex items-center justify-center space-x-3"
                        >
                            <StopIcon className="w-6 h-6" />
                            <span>TERMINER LE VOYAGE</span>
                        </button>
                        
                        <button
                            onClick={() => setShowQuickStats(!showQuickStats)}
                            className="py-4 bg-white hover:bg-slate-50 text-slate-700 border-2 border-slate-200 hover:border-slate-300 rounded-2xl font-bold text-lg transition-all active:scale-95 flex items-center justify-center space-x-3 shadow-sm"
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                            </svg>
                            <span>{showQuickStats ? 'Masquer Stats' : 'Voir Stats'}</span>
                        </button>
                    </div>
                )}
            </div>

            {/* Actions Rapides pour Livraisons */}
            {!isPending && livraisonsEnCours.length > 0 && (
                <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-2xl p-4 border border-amber-200">
                    <div className="flex items-center justify-between mb-3">
                        <h4 className="font-semibold text-amber-900 flex items-center">
                            <PlayIcon className="w-4 h-4 mr-2" />
                            Livraison en cours
                        </h4>
                        <span className="bg-amber-100 text-amber-800 text-xs font-medium px-2 py-1 rounded-full">
                            {livraisonsEnCours.length} active(s)
                        </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {livraisonsEnCours.slice(0, 1).map(livraison => {
                            const clientInfo = getClientInfo(livraison.commande);
                            return (
                                <div key={livraison._id} className="space-y-2">
                                    <p className="font-medium text-amber-900 text-sm">
                                        {clientInfo.nom}
                                    </p>
                                    <div className="flex space-x-2">
                                        {clientInfo.adresse && (
                                            <button
                                                onClick={() => onNavigate(clientInfo)}
                                                className="flex-1 flex items-center justify-center space-x-1 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-xs font-medium"
                                            >
                                                <MapIcon className="w-3 h-3" />
                                                <span>GPS</span>
                                            </button>
                                        )}
                                        {clientInfo.telephone && (
                                            <button
                                                onClick={() => onCall(clientInfo.telephone)}
                                                className="flex-1 flex items-center justify-center space-x-1 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-xs font-medium"
                                            >
                                                <PhoneIcon className="w-3 h-3" />
                                                <span>Appel</span>
                                            </button>
                                        )}
                                        <button
                                            onClick={() => onChangeStatus(livraison._id, 'LIVREE')}
                                            className="flex-1 flex items-center justify-center space-x-1 px-3 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors text-xs font-medium"
                                        >
                                            <CheckCircleIcon className="w-3 h-3" />
                                            <span>OK</span>
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Section Livraisons Améliorée */}
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                        <svg className="w-6 h-6 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                        </svg>
                        Livraisons assignées
                    </h3>
                    <div className="flex items-center space-x-2">
                        <span className="bg-slate-200 text-slate-700 text-xs font-bold px-3 py-1 rounded-full">
                            {voyageLivraisons.length} totales
                        </span>
                        {progressPercentage > 0 && (
                            <span className="bg-green-100 text-green-700 text-xs font-bold px-3 py-1 rounded-full">
                                {progressPercentage}% terminé
                            </span>
                        )}
                    </div>
                </div>

                {/* Filtres rapides */}
                {voyageLivraisons.length > 3 && (
                    <div className="flex space-x-2 overflow-x-auto pb-2">
                        <button className="flex-shrink-0 px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                            Toutes ({voyageLivraisons.length})
                        </button>
                        {livraisonsEnCours.length > 0 && (
                            <button className="flex-shrink-0 px-3 py-1 bg-orange-100 text-orange-700 rounded-full text-xs font-medium">
                                En cours ({livraisonsEnCours.length})
                            </button>
                        )}
                        {livraisonsRestantes.length > 0 && (
                            <button className="flex-shrink-0 px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-xs font-medium">
                                En attente ({livraisonsRestantes.length - livraisonsEnCours.length})
                            </button>
                        )}
                        {livraisonsLivrees.length > 0 && (
                            <button className="flex-shrink-0 px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">
                                Livrées ({livraisonsLivrees.length})
                            </button>
                        )}
                    </div>
                )}

                {voyageLivraisons.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
                        <div className="h-16 w-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                            </svg>
                        </div>
                        <h4 className="font-semibold text-slate-700 mb-2">Aucune livraison</h4>
                        <p className="text-slate-500 text-sm">
                            Aucune livraison n'est attachée à ce voyage pour le moment.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {/* Prochaine livraison en évidence */}
                        {livraisonsRestantes.length > 0 && (
                            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-4 border-2 border-blue-200">
                                <div className="flex items-center justify-between mb-3">
                                    <h4 className="font-semibold text-blue-900 flex items-center">
                                        <span className="h-6 w-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-bold mr-2">
                                            {livraisonsEnCours.length > 0 ? 'EN COURS' : 'SUIVANT'}
                                        </span>
                                        {livraisonsEnCours.length > 0 ? 'Livraison en cours' : 'Prochaine livraison'}
                                    </h4>
                                </div>
                                <LivraisonCard
                                    livraison={livraisonsEnCours[0] || livraisonsRestantes[0]}
                                    index={0}
                                    onNavigate={onNavigate}
                                    onCall={onCall}
                                    onChangeStatus={onChangeStatus}
                                    onOpenEchecModal={onOpenEchecModal}
                                />
                            </div>
                        )}

                        {/* Toutes les livraisons */}
                        <div className="space-y-4">
                            {voyageLivraisons
                                .sort((a, b) => {
                                    const statusPriority = { 'EN_COURS': 1, 'EN_ATTENTE': 2, 'LIVREE': 3, 'ECHEC': 4, 'ANNULEE': 5 };
                                    return (statusPriority[a.statut] || 99) - (statusPriority[b.statut] || 99);
                                })
                                .map((livraison, index) => (
                                    <LivraisonCard
                                        key={livraison._id}
                                        livraison={livraison}
                                        index={index}
                                        onNavigate={onNavigate}
                                        onCall={onCall}
                                        onChangeStatus={onChangeStatus}
                                        onOpenEchecModal={onOpenEchecModal}
                                    />
                                ))}
                        </div>

                        {/* Résumé en bas */}
                        {voyageLivraisons.length > 5 && (
                            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
                                <div className="text-center">
                                    <h4 className="font-semibold text-slate-700 mb-2">Résumé du voyage</h4>
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                        <div>
                                            <div className="font-bold text-lg text-green-600">{livraisonsLivrees.length}</div>
                                            <div className="text-slate-600">Livrées</div>
                                        </div>
                                        <div>
                                            <div className="font-bold text-lg text-blue-600">{livraisonsEnCours.length}</div>
                                            <div className="text-slate-600">En cours</div>
                                        </div>
                                        <div>
                                            <div className="font-bold text-lg text-orange-600">{livraisonsRestantes.length}</div>
                                            <div className="text-slate-600">Restantes</div>
                                        </div>
                                        <div>
                                            <div className="font-bold text-lg text-red-600">{livraisonsEchec.length}</div>
                                            <div className="text-slate-600">Échecs</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
