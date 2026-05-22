import { useState, useEffect } from 'react';
import {
    ClockIcon,
    TruckIcon,
    CheckCircleIcon,
    PhoneIcon,
    MapIcon,
    PlayIcon,
    StopIcon,
    ChevronDownIcon,
    ChevronUpIcon
} from '@heroicons/react/24/outline';
import LivraisonTable from "./LivraisonTable";
import { getClientInfo } from '../../utils/clientInfoUtils';


export default function SimplifiedActuelTab({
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
    const [showAllDeliveries, setShowAllDeliveries] = useState(false);
    const [showVoyageDetails, setShowVoyageDetails] = useState(false);

    // Update time every minute
    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentTime(new Date());
        }, 60000);
        return () => clearInterval(timer);
    }, []);

    // Find current voyage
    let currentVoyage = voyages.find(v => v.statut === 'EN_COURS');
    let isPending = false;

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
            <div className="flex flex-col items-center justify-center p-8 text-center space-y-6">
                <div className="h-24 w-24 bg-gradient-to-br from-blue-100 to-indigo-200 dark:from-blue-900/50 dark:to-indigo-900/50 rounded-full flex items-center justify-center border-4 border-blue-300 dark:border-blue-700">
                    <TruckIcon className="w-12 h-12 text-blue-600 dark:text-blue-400" />
                </div>
                <div className="space-y-2">
                    <h2 className="text-2xl font-bold text-slate-800">Aucun voyage en cours</h2>
                    <p className="text-slate-600">Profitez de votre pause !</p>
                    <div className="mt-4 p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
                        <div className="flex items-center justify-center space-x-2 text-slate-700 dark:text-slate-300">
                            <ClockIcon className="w-4 h-4" />
                            <span className="font-medium">
                                {currentTime.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        );
    }
    // Filter deliveries for current voyage
    const voyageLivraisons = livraisons.filter(l => {
        const voyageId = l.voyage?._id || l.voyage;
        return voyageId && voyageId.toString() === currentVoyage._id.toString();
    });

    const livraisonsEnCours = voyageLivraisons.filter(l => l.statut === 'EN_COURS');
    const livraisonsLivrees = voyageLivraisons.filter(l => l.statut === 'LIVREE');
    const livraisonsRestantes = voyageLivraisons.filter(l => l.statut !== 'LIVREE' && l.statut !== 'ECHEC');
    const livraisonsEchec = voyageLivraisons.filter(l => l.statut === 'ECHEC');

    // Get current/next delivery
    const currentDelivery = livraisonsEnCours[0] || livraisonsRestantes[0];
    const progressPercentage = voyageLivraisons.length > 0
        ? Math.round((livraisonsLivrees.length / voyageLivraisons.length) * 100)
        : 0;

    return (
        <div className="space-y-6 pb-20">
            {/* Main Status Card */}
            <div className="bg-white dark:bg-slate-900 rounded-lg shadow-sm p-4 border border-slate-200 dark:border-slate-800">
                {/* Status Header */}
                <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-3">
                        <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${isPending ? 'bg-amber-100 dark:bg-amber-900/30' : 'bg-emerald-100 dark:bg-emerald-900/30'
                            }`}>
                            <TruckIcon className={`w-5 h-5 ${isPending ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
                                }`} />
                        </div>
                        <div>
                            <h1 className="text-lg font-semibold text-slate-900 border-slate-200 dark:border-slate-800">
                                {currentVoyage.camion?.immatriculation || "Véhicule"}
                                <span className="ml-2 text-blue-600 dark:text-blue-400 font-medium text-sm">
                                    • {new Date(currentVoyage.date_depart).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })}
                                </span>
                            </h1>
                            <p className={`text-sm font-medium ${isPending ? 'text-amber-600' : 'text-emerald-600'
                                }`}>
                                {isPending ? 'Prêt à démarrer' : 'En cours'}
                            </p>
                        </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                        <div className="flex items-center space-x-2">
                             <button
                                onClick={() => onOpenDetails && onOpenDetails(currentVoyage)}
                                className="flex items-center space-x-1 bg-blue-50 dark:bg-blue-900/30 border border-blue-100 dark:border-blue-800 rounded px-2 py-1 text-blue-600 dark:text-blue-400 hover:bg-blue-100 transition-all active:scale-95"
                            >
                                <MapIcon className="w-3.5 h-3.5" />
                                <span className="font-bold text-[10px] uppercase">Carte</span>
                            </button>
                            <div className="text-base font-semibold text-slate-900 dark:text-white">
                                {currentTime.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                            </div>
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                            {currentTime.toLocaleDateString('fr-FR', { weekday: 'short' })}
                        </div>
                    </div>
                </div>

                {/* Progress Bar */}
                {!isPending && (
                    <div className="mb-3">
                        <div className="flex justify-between text-sm mb-2">
                            <span className="text-slate-600 dark:text-slate-400">Progression</span>
                            <span className="font-semibold text-slate-900 dark:text-white">{progressPercentage}%</span>
                        </div>
                        <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-2">
                            <div
                                className="bg-emerald-500 h-2 rounded-full transition-all duration-1000"
                                style={{ width: `${progressPercentage}%` }}
                            ></div>
                        </div>
                        <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mt-1">
                            <span>{livraisonsLivrees.length} livrées</span>
                            <span>{livraisonsRestantes.length} restantes</span>
                        </div>
                    </div>
                )}

                {/* Quick Stats */}
                <div className="grid grid-cols-3 gap-2 mb-3">
                    <div className="text-center p-2 bg-slate-50 dark:bg-slate-800 rounded-lg">
                        <div className="text-base font-semibold text-slate-900 dark:text-white">{voyageLivraisons.length}</div>
                        <div className="text-xs text-slate-600 dark:text-slate-400">Total</div>
                    </div>
                    <div className="text-center p-2 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg">
                        <div className="text-base font-semibold text-emerald-600 dark:text-emerald-400">{livraisonsLivrees.length}</div>
                        <div className="text-xs text-emerald-700 dark:text-emerald-300">Livrées</div>
                    </div>
                    <div className="text-center p-2 bg-amber-50 dark:bg-amber-900/30 rounded-lg">
                        <div className="text-base font-semibold text-amber-600 dark:text-amber-400">{livraisonsRestantes.length}</div>
                        <div className="text-xs text-amber-700 dark:text-amber-300">Restantes</div>
                    </div>
                </div>

                {/* Main Action Button */}
                {isPending ? (
                    <div className="flex gap-2">
                        <button
                            onClick={() => onDemarrerVoyage(currentVoyage._id)}
                            className="flex-1 py-3 bg-slate-700 hover:bg-slate-800 text-white rounded-lg font-semibold text-base transition-colors flex items-center justify-center space-x-2"
                        >
                            <PlayIcon className="w-5 h-5" />
                            <span>Démarrer</span>
                        </button>
                        <button
                            onClick={() => onOpenDetails && onOpenDetails(currentVoyage)}
                            className="flex-1 py-3 bg-white dark:bg-slate-800 border border-slate-700 dark:border-slate-600 text-slate-700 dark:text-white rounded-lg font-semibold text-base transition-colors flex items-center justify-center space-x-2 shadow-sm active:scale-95"
                        >
                            <MapIcon className="w-5 h-5" />
                            <span>Consulter</span>
                        </button>
                    </div>
                ) : (
                    livraisonsRestantes.length === 0 && (
                        <button
                            onClick={() => onTerminerVoyage(currentVoyage._id)}
                            className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold text-base transition-colors flex items-center justify-center space-x-2 shadow-md active:scale-95"
                        >
                            <StopIcon className="w-5 h-5" />
                            <span>Terminer le voyage (Retour Dépôt)</span>
                        </button>
                    )
                )}
            </div>
            {/* Current/Next Delivery Focus */}
            {currentDelivery && (
                <div className="bg-white dark:bg-slate-900 rounded-lg shadow-sm p-4 border border-slate-200 dark:border-slate-800">
                    <div className="flex items-center justify-between mb-3">
                        <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center">
                            <div className="h-6 w-6 bg-slate-600 dark:bg-slate-700 text-white rounded-full flex items-center justify-center text-xs font-medium mr-2">
                                {livraisonsEnCours.length > 0 ? '▶' : '●'}
                            </div>
                            {livraisonsEnCours.length > 0 ? 'Livraison en cours' : 'Prochaine livraison'}
                        </h2>
                        {livraisonsEnCours.length > 0 && (
                            <span className="bg-slate-100 text-slate-700 text-xs font-medium px-2 py-1 rounded">
                                ACTIF
                            </span>
                        )}
                    </div>

                    {/* Current Delivery Info */}
                    <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-3 mb-3">
                        <div className="flex items-start justify-between">
                            {(() => {
                                const clientInfo = getClientInfo(currentDelivery.commande);
                                return (
                                    <div className="flex-1">
                                        <h3 className="font-medium text-slate-900 dark:text-white">
                                            {clientInfo.nom}
                                        </h3>
                                        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                                            {clientInfo.adresse || 'Adresse non disponible'}
                                        </p>
                                        {clientInfo.telephone && (
                                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                                                📞 {clientInfo.telephone}
                                            </p>
                                        )}
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                                            {clientInfo.label}
                                        </p>
                                    </div>
                                );
                            })()}
                            <div className="ml-3">

                                <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${currentDelivery.statut === 'EN_COURS'
                                        ? 'bg-blue-100 text-blue-700'
                                        : 'bg-amber-100 text-amber-700'
                                    }`}>
                                    {currentDelivery.statut === 'EN_COURS' ? 'En cours' : 'En attente'}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Quick Actions for Current Delivery */}
                    {(() => {
                        const clientInfo = getClientInfo(currentDelivery.commande);
                        return (
                            <div className="grid grid-cols-2 gap-2">
                                {clientInfo.adresse && (
                                    <button
                                        onClick={() => onNavigate(clientInfo)}
                                        className="flex items-center justify-center space-x-2 py-2 bg-slate-700 hover:bg-slate-800 text-white rounded-lg font-medium text-sm transition-colors"
                                    >
                                        <MapIcon className="w-4 h-4" />
                                        <span>Naviguer</span>
                                    </button>
                                )}
                                {clientInfo.telephone && (
                                    <button
                                        onClick={() => onCall(clientInfo.telephone)}
                                        className="flex items-center justify-center space-x-2 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium text-sm transition-colors"
                                    >
                                        <PhoneIcon className="w-4 h-4" />
                                        <span>Appeler</span>
                                    </button>
                                )}
                            </div>
                        );
                    })()}
                </div>
            )}

            {/* Collapsible Voyage Details */}
            {!isPending && (
                <div className="bg-white dark:bg-slate-900 rounded-lg shadow-sm border border-slate-200 dark:border-slate-800">
                    <button
                        onClick={() => setShowVoyageDetails(!showVoyageDetails)}
                        className="w-full flex items-center justify-between p-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                    >
                        <span className="font-medium text-slate-900 dark:text-white text-sm">Détails du voyage</span>
                        {showVoyageDetails ? (
                            <ChevronUpIcon className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                        ) : (
                            <ChevronDownIcon className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                        )}
                    </button>

                    {showVoyageDetails && (
                        <div className="px-3 pb-3 border-t border-slate-100">
                            <div className="grid grid-cols-2 gap-3 mt-3">
                                <div>
                                    <div className="text-xs text-slate-600 dark:text-slate-400">Véhicule</div>
                                    <div className="font-medium text-slate-900 dark:text-white text-sm">
                                        {currentVoyage.camion?.marque} {currentVoyage.camion?.modele}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-xs text-slate-600 dark:text-slate-400">Immatriculation</div>
                                    <div className="font-medium text-slate-900 dark:text-white text-sm">
                                        {currentVoyage.camion?.immatriculation}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}
            {/* Tableau des Livraisons */}
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                        Toutes les livraisons
                    </h3>
                    <span className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium px-2 py-1 rounded">
                        {voyageLivraisons.length} livraison{voyageLivraisons.length > 1 ? 's' : ''}
                    </span>
                </div>

                <LivraisonTable
                    livraisons={voyageLivraisons}
                    onNavigate={onNavigate}
                    onCall={onCall}
                    onChangeStatus={onChangeStatus}
                    onOpenEchecModal={onOpenEchecModal}
                />
            </div>

            {/* Emergency Info */}
            <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-3 border border-slate-200 dark:border-slate-700">
                <div className="text-center">
                    <div className="text-xs text-slate-600 dark:text-slate-400 mb-1">Besoin d'aide ?</div>
                    <div className="flex justify-center space-x-4">
                        <a href="tel:+33123456789" className="text-slate-700 dark:text-slate-300 font-medium text-sm hover:text-slate-900 dark:hover:text-white">
                            📞 Support: 01 23 45 67 89
                        </a>
                    </div>
                </div>
            </div>
        </div>
    );
}