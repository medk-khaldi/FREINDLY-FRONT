import React, { useState, useMemo, useEffect } from "react";
import { formatIdBadge } from "../../utils/idFormatter";
import { 
    MapIcon, 
    PhoneIcon, 
    CubeIcon, 
    ClipboardDocumentListIcon,
    SparklesIcon,
    ClockIcon,
    ArrowUpIcon,
    ArrowDownIcon,
    MapPinIcon
} from "@heroicons/react/24/outline";
import { getImageUrl } from "../../utils/imageUtils";
import { getClientInfo } from "../../utils/clientInfoUtils";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { reordonnerStops } from '../../services/voyageService';
import configService from '../../services/configService';

// Fix default Leaflet icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Polyline precision-5 decoder
const decodePolyline = (str, precision = 5) => {
    if (!str) return [];
    let index = 0, lat = 0, lng = 0, coordinates = [], shift = 0, result = 0, byte = null;
    const factor = Math.pow(10, precision);
    while (index < str.length) {
        byte = null; shift = 0; result = 0;
        do {
            byte = str.charCodeAt(index++) - 63;
            result |= (byte & 0x1f) << shift;
            shift += 5;
        } while (byte >= 0x20);
        let dlat = ((result & 1) ? ~(result >> 1) : (result >> 1));
        lat += dlat;
        byte = null; shift = 0; result = 0;
        do {
            byte = str.charCodeAt(index++) - 63;
            result |= (byte & 0x1f) << shift;
            shift += 5;
        } while (byte >= 0x20);
        let dlng = ((result & 1) ? ~(result >> 1) : (result >> 1));
        lng += dlng;
        coordinates.push([lat / factor, lng / factor]);
    }
    return coordinates;
};

const createStopIcon = (index, status) => {
    const color = status === 'ARRIVE' || status === 'LIVRE' || status === 'LIVREE' ? '#10b981' : '#f59e0b';
    return L.divIcon({
        className: 'custom-stop-icon',
        html: `
            <div style="
                width: 28px; height: 28px; border-radius: 50%;
                background: ${color}; border: 3px solid white;
                box-shadow: 0 4px 10px rgba(0,0,0,0.18);
                display: flex; align-items: center; justify-content: center;
                color: white; font-weight: 800; font-size: 12px;
                font-family: sans-serif;
            ">
                ${index}
            </div>
        `,
        iconSize: [28, 28],
        iconAnchor: [14, 14]
    });
};

const createDepotIcon = () => {
    return L.divIcon({
        className: 'custom-depot-icon',
        html: `
            <div style="
                width: 32px; height: 32px; border-radius: 50%;
                background: #3b82f6; border: 3px solid white;
                box-shadow: 0 4px 12px rgba(59,130,246,0.4);
                display: flex; align-items: center; justify-content: center;
                color: white; font-size: 15px;
            ">
                🏢
            </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16]
    });
};

const FitBounds = ({ positions }) => {
    const map = useMap();
    useEffect(() => {
        if (positions.length > 0 && map) {
            try {
                map.fitBounds(positions, { padding: [50, 50], maxZoom: 15 });
            } catch (e) {
                console.error("Leaflet fitBounds error:", e);
            }
        }
    }, [positions, map]);
    return null;
};

export default function VoyageDetailsModal({ 
    voyage, 
    livraisons, 
    isOpen, 
    onClose,
    onNavigate,
    onCall,
    onUpdate
}) {
    const [activeTab, setActiveTab] = useState('details');
    const [isUpdating, setIsUpdating] = useState(false);
    const [depotCoords, setDepotCoords] = useState({ latitude: 36.8065, longitude: 10.1815, nom: "Dépôt Central de Tunis", adresse: "Tunis, Tunisie" });
    const [mapStyle, setMapStyle] = useState('google_streets');

    useEffect(() => {
        const fetchDepot = async () => {
            try {
                const config = await configService.getConfig('DEPOT_CENTRAL');
                if (config?.value) {
                    setDepotCoords({
                        latitude: Number(config.value.latitude) || 36.8065,
                        longitude: Number(config.value.longitude) || 10.1815,
                        nom: config.value.nom || "Dépôt Central de Tunis",
                        adresse: config.value.adresse || "Tunis, Tunisie"
                    });
                }
            } catch (err) {
                console.error("Failed to load depot coords:", err);
            }
        };
        if (isOpen) fetchDepot();
    }, [isOpen]);

    const MAP_STYLES = {
        google_streets: { url: 'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', attribution: '&copy; Google Maps' },
        google_satellite: { url: 'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', attribution: '&copy; Google Maps' }
    };

    const routeCoordinates = useMemo(() => {
        return voyage?.optimizedRoute?.polyline ? decodePolyline(voyage.optimizedRoute.polyline) : [];
    }, [voyage?.optimizedRoute?.polyline]);

    const stopsList = useMemo(() => {
        if (!voyage?.stops) return [];
        const rawStops = [...voyage.stops].sort((a, b) => (a.ordre || 0) - (b.ordre || 0));
        return rawStops.map(stop => {
            const livraison = livraisons.find(l => (l._id || l).toString() === stop.livraison?.toString());
            if (livraison) {
                const clientInfo = getClientInfo(livraison.commande);
                return {
                    ...stop,
                    nom: clientInfo.nom,
                    adresse: clientInfo.adresse,
                    latitude: clientInfo.latitude || stop.latitude,
                    longitude: clientInfo.longitude || stop.longitude
                };
            }
            return stop;
        });
    }, [voyage?.stops, livraisons]);

    const mapPositions = useMemo(() => {
        const positions = [[depotCoords.latitude, depotCoords.longitude]];
        stopsList.forEach(stop => {
            if (stop.latitude && stop.longitude) positions.push([stop.latitude, stop.longitude]);
        });
        return positions;
    }, [stopsList, depotCoords]);

    const optimizeLocalTSP = async () => {
        if (!stopsList || stopsList.length <= 1) return;
        setIsUpdating(true);
        try {
            const depot = { latitude: depotCoords.latitude, longitude: depotCoords.longitude };
            let unvisited = [...stopsList];
            let currentLoc = depot;
            let sorted = [];

            const getDistance = (loc1, loc2) => {
                const latDiff = loc1.latitude - loc2.latitude;
                const lngDiff = loc1.longitude - loc2.longitude;
                return Math.sqrt(latDiff * latDiff + lngDiff * lngDiff);
            };

            while (unvisited.length > 0) {
                let closestIndex = 0;
                let minDistance = Infinity;
                for (let i = 0; i < unvisited.length; i++) {
                    const dist = getDistance(currentLoc, unvisited[i]);
                    if (dist < minDistance) { minDistance = dist; closestIndex = i; }
                }
                const nextStop = unvisited.splice(closestIndex, 1)[0];
                sorted.push(nextStop);
                currentLoc = nextStop;
            }

            const payload = sorted.map((stop, index) => ({ stopId: stop._id, ordre: index + 1 }));
            const res = await reordonnerStops(voyage._id, payload);
            if (onUpdate && res.voyage) onUpdate(res.voyage);
        } catch (err) {
            console.error("TSP Optimization error:", err);
        } finally {
            setIsUpdating(false);
        }
    };

    const shiftStop = async (index, direction) => {
        if (isUpdating) return;
        const targetIndex = direction === 'up' ? index - 1 : index + 1;
        if (targetIndex < 0 || targetIndex >= stopsList.length) return;
        setIsUpdating(true);
        try {
            const updatedList = [...stopsList];
            [updatedList[index], updatedList[targetIndex]] = [updatedList[targetIndex], updatedList[index]];
            const payload = updatedList.map((stop, idx) => ({ stopId: stop._id, ordre: idx + 1 }));
            const res = await reordonnerStops(voyage._id, payload);
            if (onUpdate && res.voyage) onUpdate(res.voyage);
        } catch (err) {
            console.error("Reorder error:", err);
        } finally {
            setIsUpdating(false);
        }
    };
    if (!isOpen || !voyage) return null;

    return (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all duration-300">
            <div className="bg-white dark:bg-slate-900 dark:text-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
                {/* Header */}
                <div className="bg-gradient-to-r from-brand-600 to-brand-700 text-white px-4 py-3 sm:px-6 sm:py-5 flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                        <div className="h-12 w-12 bg-white/20 rounded-xl flex items-center justify-center">
                            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                            </svg>
                        </div>
                        <div>
                            <h3 className="text-xl font-bold">Détails du Voyage</h3>
                            <p className="text-sm text-white/80 font-mono">{formatIdBadge(voyage, 'voyage')}</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="h-10 w-10 rounded-xl bg-white/20 hover:bg-white/30 flex items-center justify-center transition-all active:scale-95"
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Tabs Selector */}
                <div className="flex border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 z-20">
                    <button
                        onClick={() => setActiveTab('details')}
                        className={`flex-1 flex items-center justify-center gap-2 py-4 text-xs font-black uppercase tracking-wider transition-all border-b-2 ${
                            activeTab === 'details'
                            ? 'border-brand-500 text-brand-600 dark:text-brand-400 bg-brand-50/10'
                            : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/30'
                        }`}
                    >
                        <ClipboardDocumentListIcon className="w-4 h-4" />
                        Détails & Livraisons
                    </button>
                    <button
                        onClick={() => setActiveTab('map')}
                        className={`flex-1 flex items-center justify-center gap-2 py-4 text-xs font-black uppercase tracking-wider transition-all border-b-2 ${
                            activeTab === 'map'
                            ? 'border-brand-500 text-brand-600 dark:text-brand-400 bg-brand-50/10'
                            : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/30'
                        }`}
                    >
                        <MapIcon className="w-4 h-4" />
                        Carte & Optimisation
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 custom-scrollbar">
                    {activeTab === 'details' ? (
                        <div className="animate-fade-in">
                            {/* Informations du voyage */}
                            <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-3 sm:p-5 mb-6">
                                <h4 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center">
                                    <svg className="w-5 h-5 mr-2 text-brand-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    Informations du voyage
                                </h4>
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                    <div>
                                        <p className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-black mb-1">Camion</p>
                                        <p className="font-bold text-slate-900 dark:text-white text-sm">{voyage.camion?.immatriculation || 'N/A'}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-black mb-1">Capacité</p>
                                        <p className="font-bold text-slate-900 dark:text-white text-sm">{voyage.camion?.capacite || 'N/A'} kg</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-black mb-1">Statut</p>
                                        <span className={`inline-flex px-2 py-0.5 text-[10px] font-black rounded-full border ${
                                            voyage.statut === 'EN_ATTENTE' ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800' :
                                            voyage.statut === 'EN_COURS' ? 'bg-brand-50 dark:bg-brand-900/20 text-brand-700 dark:text-brand-300 border-brand-200 dark:border-brand-800' :
                                            'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
                                        }`}>
                                            {voyage.statut}
                                        </span>
                                    </div>
                                    <div>
                                        <p className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-black mb-1">Départ</p>
                                        <p className="font-bold text-slate-900 dark:text-white text-sm">{new Date(voyage.date_depart).toLocaleDateString()}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-black mb-1">Livraisons</p>
                                        <p className="font-bold text-slate-900 dark:text-white text-sm">{livraisons.length}</p>
                                    </div>
                                </div>
                            </div>

                            {/* Liste des livraisons */}
                            <div>
                                <h4 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center">
                                    <svg className="w-5 h-5 mr-2 text-brand-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                                    </svg>
                                    Livraisons ({livraisons.length})
                                </h4>

                                {livraisons.length === 0 ? (
                                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 text-center">
                                        <p className="text-amber-800">Aucune livraison assignée à ce voyage</p>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {livraisons.map((livraison, index) => {
                                            const cmd = livraison.commande;
                                            const clientInfo = getClientInfo(cmd);
                                            
                                            return (
                                                <div key={livraison._id} className="bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-xl p-3 sm:p-5 hover:border-brand-300 transition-all shadow-sm">
                                                    <div className="flex items-start justify-between mb-4">
                                                        <div className="flex items-start space-x-3">
                                                            <div className="h-10 w-10 rounded-full bg-brand-100 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300 flex items-center justify-center font-black text-lg flex-shrink-0">
                                                                {index + 1}
                                                            </div>
                                                            <div>
                                                                <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded inline-block mb-1">
                                                                    {formatIdBadge(livraison, 'livraison')}
                                                                </p>
                                                                <h5 className="font-black text-slate-900 dark:text-white text-base leading-tight">{clientInfo.nom}</h5>
                                                                <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest mt-0.5">{clientInfo.label}</p>
                                                            </div>
                                                        </div>
                                                        <span className={`px-2 py-0.5 text-[10px] font-black rounded-full border ${
                                                            livraison.statut === 'LIVREE' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                                                            livraison.statut === 'ECHEC' ? 'bg-red-50 text-red-700 border-red-200' :
                                                            'bg-amber-50 text-amber-700 border-amber-200'
                                                        }`}>
                                                            {livraison.statut}
                                                        </span>
                                                    </div>

                                                    <div className="bg-slate-50 dark:bg-slate-900/50 rounded-lg p-3 mb-4 border border-slate-100 dark:border-slate-700">
                                                        <div className="flex items-start mb-3">
                                                            <MapPinIcon className="w-4 h-4 text-slate-400 mr-2 shrink-0 mt-0.5" />
                                                            <p className="text-xs font-bold text-slate-700 dark:text-slate-300">{clientInfo.adresse}</p>
                                                        </div>
                                                        
                                                        <div className="flex gap-2">
                                                            {clientInfo.adresse && (
                                                                <button
                                                                    onClick={() => onNavigate(clientInfo)}
                                                                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 bg-brand-600 text-white rounded-lg hover:bg-brand-700 transition-all text-xs font-black active:scale-95 shadow-md shadow-brand-500/20"
                                                                >
                                                                    <MapIcon className="w-4 h-4" />
                                                                    Naviguer
                                                                </button>
                                                            )}
                                                            {clientInfo.telephone && (
                                                                <button
                                                                    onClick={() => onCall(clientInfo.telephone)}
                                                                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-all text-xs font-black active:scale-95 shadow-md shadow-emerald-500/20"
                                                                >
                                                                    <PhoneIcon className="w-4 h-4" />
                                                                    Appeler
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>

                                                    {cmd?.lignesCommande?.length > 0 && (
                                                        <div className="space-y-2">
                                                            {cmd.lignesCommande.map((ligne, idx) => {
                                                                const hasLot = !!ligne.lot;
                                                                const lotUnits = ligne.lot?.quantite_unitaire || 1;
                                                                const qte = hasLot ? (ligne.quantite_lots || Math.floor(ligne.quantite / lotUnits)) : ligne.quantite;

                                                                return (
                                                                    <div key={idx} className="flex items-center gap-3 bg-slate-900/40 p-3 rounded-xl border border-slate-700/50 transition-all hover:bg-slate-900/60 shadow-sm">
                                                                        {/* Image */}
                                                                        <div className="w-12 h-12 rounded-lg bg-slate-800 flex-shrink-0 overflow-hidden border border-slate-700/50 flex items-center justify-center">
                                                                            {(ligne.produit?.image || ligne.image) ? (
                                                                                <img 
                                                                                    src={getImageUrl(ligne.produit?.image || ligne.image)} 
                                                                                    alt={ligne.nom_produit || ligne.produit?.nom} 
                                                                                    className="w-full h-full object-cover"
                                                                                />
                                                                            ) : (
                                                                                <CubeIcon className="w-6 h-6 text-slate-600" />
                                                                            )}
                                                                        </div>
                                                                        
                                                                        {/* Text: [Qte] [Name](X[Units]) */}
                                                                        <div className="flex-1 min-w-0">
                                                                            <span className="text-sm font-bold text-slate-100 flex items-center flex-wrap gap-1">
                                                                                <span className="text-base text-white">{qte}</span>
                                                                                <span className="truncate">{ligne.nom_produit || ligne.produit?.nom}</span>
                                                                                {hasLot && (
                                                                                    <span className="text-slate-400 font-medium">(X{lotUnits})</span>
                                                                                )}
                                                                            </span>
                                                                        </div>
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-in h-full">
                            {/* Left: Stop timeline & Optimization */}
                            <div className="lg:col-span-5 space-y-4">
                                <div className="flex items-center justify-between">
                                    <h4 className="font-black text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-widest">Séquence d'arrêts</h4>
                                    {(voyage.statut === 'EN_ATTENTE' || voyage.statut === 'PLANIFIE') && stopsList.length > 1 && (
                                        <button
                                            onClick={optimizeLocalTSP}
                                            disabled={isUpdating}
                                            className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-white bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl shadow-md active:scale-95 disabled:opacity-50"
                                        >
                                            <SparklesIcon className="w-3.5 h-3.5 animate-pulse" />
                                            {isUpdating ? 'Calcul...' : 'Optimiser (TSP)'}
                                        </button>
                                    )}
                                </div>

                                <div className="relative border border-slate-100 dark:border-slate-800 rounded-2xl p-4 bg-white dark:bg-slate-900 shadow-soft max-h-[400px] overflow-y-auto custom-scrollbar">
                                    <div className="absolute left-[29px] top-4 bottom-4 w-0.5 bg-gradient-to-b from-blue-400/50 to-emerald-400/50"></div>
                                    <div className="space-y-4 relative">
                                        <div className="flex gap-3">
                                            <div className="w-6 h-6 rounded-full bg-blue-500 border-2 border-white flex items-center justify-center text-[10px] shadow-sm z-10 text-white">🏠</div>
                                            <div className="pt-0.5"><p className="font-black text-[10px] text-blue-600 uppercase">Départ</p><p className="font-bold text-[11px] text-slate-800 dark:text-slate-200">Dépôt Central</p></div>
                                        </div>

                                        {stopsList.map((stop, index) => (
                                            <div key={stop._id} className="flex gap-3 group">
                                                <div dangerouslySetInnerHTML={{ __html: createStopIcon(index + 1, stop.statut).options.html }} className="z-10" />
                                                <div className="flex-1 bg-slate-50/50 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-700/50 rounded-xl p-2.5 transition-all">
                                                    <div className="flex justify-between items-start">
                                                        <div>
                                                            <p className="font-black text-[10px] text-slate-800 dark:text-white leading-tight mb-0.5">{stop.nom}</p>
                                                            <p className="text-[9px] text-slate-400 leading-tight">{stop.adresse}</p>
                                                        </div>
                                                        {(voyage.statut === 'EN_ATTENTE' || voyage.statut === 'PLANIFIE') && (
                                                            <div className="flex flex-col gap-0.5 shrink-0 ml-2">
                                                                <button onClick={() => shiftStop(index, 'up')} disabled={index === 0 || isUpdating} className="p-0.5 text-slate-400 hover:text-blue-600 disabled:opacity-20"><ArrowUpIcon className="w-3 h-3" /></button>
                                                                <button onClick={() => shiftStop(index, 'down')} disabled={index === stopsList.length - 1 || isUpdating} className="p-0.5 text-slate-400 hover:text-blue-600 disabled:opacity-20"><ArrowDownIcon className="w-3 h-3" /></button>
                                                            </div>
                                                        )}
                                                    </div>
                                                    {stop.plannedArrival && (
                                                        <div className="flex items-center gap-1 mt-1.5 pt-1.5 border-t border-slate-100/50 dark:border-slate-800/50 text-[9px] font-bold text-slate-400">
                                                            <ClockIcon className="w-3 h-3 text-blue-500" />
                                                            ETA: <span className="text-slate-600 dark:text-slate-300">{new Date(stop.plannedArrival).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        ))}

                                        <div className="flex gap-3">
                                            <div className="w-6 h-6 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center text-[10px] shadow-sm z-10 text-white">🏁</div>
                                            <div className="pt-0.5"><p className="font-black text-[10px] text-emerald-600 uppercase">Retour</p><p className="font-bold text-[11px] text-slate-800 dark:text-slate-200">Dépôt Central</p></div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Right: Map */}
                            <div className="lg:col-span-7 flex flex-col gap-3 min-h-[400px]">
                                <div className="flex items-center justify-between">
                                    <h4 className="font-black text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-widest">Aperçu cartographique</h4>
                                    <div className="flex gap-2">
                                        <button onClick={() => setMapStyle('google_streets')} className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest transition-all ${mapStyle === 'google_streets' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>Plan</button>
                                        <button onClick={() => setMapStyle('google_satellite')} className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest transition-all ${mapStyle === 'google_satellite' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>Satellite</button>
                                    </div>
                                </div>
                                <div className="flex-1 relative border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-soft overflow-hidden">
                                    <MapContainer center={[depotCoords.latitude, depotCoords.longitude]} zoom={12} scrollWheelZoom={true} style={{ height: '100%', width: '100%', zIndex: 0 }}>
                                        <TileLayer key={mapStyle} url={MAP_STYLES[mapStyle].url} attribution={MAP_STYLES[mapStyle].attribution} />
                                        <Marker position={[depotCoords.latitude, depotCoords.longitude]} icon={createDepotIcon()}><Popup><div className="p-1 font-bold text-xs">{depotCoords.nom}</div></Popup></Marker>
                                        {stopsList.map((stop, idx) => stop.latitude && stop.longitude && (
                                            <Marker key={stop._id} position={[stop.latitude, stop.longitude]} icon={createStopIcon(idx + 1, stop.statut)}>
                                                <Popup><div className="p-1 font-bold text-xs">{stop.nom}</div></Popup>
                                            </Marker>
                                        ))}
                                        {routeCoordinates.length > 0 ? (
                                            <Polyline positions={routeCoordinates} pathOptions={{ color: '#4f46e5', weight: 4, opacity: 0.8, lineJoin: 'round' }} />
                                        ) : stopsList.length > 0 && (
                                            <Polyline positions={[[depotCoords.latitude, depotCoords.longitude], ...stopsList.map(s => [s.latitude, s.longitude]), [depotCoords.latitude, depotCoords.longitude]]} pathOptions={{ color: '#6366f1', weight: 2, opacity: 0.5, dashArray: '5, 10' }} />
                                        )}
                                        <FitBounds positions={mapPositions} />
                                    </MapContainer>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="border-t border-slate-200 dark:border-slate-700 px-6 py-4 bg-slate-50 dark:bg-slate-800 flex justify-between items-center">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{activeTab === 'details' ? 'Vision Liste' : 'Vision Carte'}</p>
                    <button
                        onClick={onClose}
                        className="px-8 py-2 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-white text-xs font-black uppercase tracking-widest rounded-xl transition-all active:scale-95"
                    >
                        Fermer
                    </button>
                </div>
            </div>
        </div>
    );
}
