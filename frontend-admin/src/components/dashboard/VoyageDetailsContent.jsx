import React, { useState, useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  MapIcon,
  ClipboardDocumentListIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  SparklesIcon,
  ClockIcon,
  InboxIcon,
  CalendarDaysIcon,
  ScaleIcon,
  UserIcon,
  TruckIcon,
  MapPinIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
import { getFormattedLivraisonCode, getFormattedVoyageCode, getFormattedCommandeCode } from '../../utils/codeUtils';
import { getClientInfo } from '../../utils/clientInfoUtils';
import { reordonnerStops } from '../../services/voyageService';
import configService from '../../services/configService';

// Fix default Leaflet icons to avoid load issues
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

// Premium custom numbered stop marker div icon
const createStopIcon = (index, status) => {
  const color = status === 'ARRIVE' || status === 'LIVRE' ? '#10b981' : '#f59e0b';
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

// Central Depot Building marker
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

// Hook to dynamically fit all markers in view
const FitBounds = ({ positions }) => {
  const map = useMap();
  useEffect(() => {
    if (positions.length > 0 && map && map._container && document.body.contains(map._container)) {
      // Check if Leaflet map pane is positioned correctly before calling fitBounds
      if (map._container._leaflet_pos !== undefined) {
        try {
          map.fitBounds(positions, { padding: [50, 50], maxZoom: 15 });
        } catch (e) {
          console.error("Leaflet fitBounds error:", e);
        }
      } else {
        // If not yet positioned (e.g. inside a hidden tab/modal), retry once after a short delay
        const timer = setTimeout(() => {
          if (map && map._container && map._container._leaflet_pos !== undefined && document.body.contains(map._container)) {
            try { map.fitBounds(positions, { padding: [50, 50], maxZoom: 15 }); } catch (e) {}
          }
        }, 150);
        return () => clearTimeout(timer);
      }
    }
  }, [positions, map]);
  return null;
};

export default function VoyageDetailsContent({ voyage, onUpdate, onSelectLivraison }) {
  const [activeTab, setActiveTab] = useState('general');
  const [depotCoords, setDepotCoords] = useState({ latitude: 36.8065, longitude: 10.1815, nom: "Dépôt Central de Tunis", adresse: "Tunis, Tunisie" });
  const [isUpdating, setIsUpdating] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const fetchDepot = async () => {
      try {
        const config = await configService.getConfig('DEPOT_CENTRAL');
        if (config && config.value) {
          const { nom, adresse, latitude, longitude } = config.value;
          setDepotCoords({
            latitude: Number(latitude) || 36.8065,
            longitude: Number(longitude) || 10.1815,
            nom: nom || "Dépôt Central de Tunis",
            adresse: adresse || "Tunis, Tunisie"
          });
        }
      } catch (err) {
        console.error("Failed to load dynamic depot in VoyageDetailsContent:", err);
      }
    };
    fetchDepot();
  }, []);
  const MAP_STYLES = {
    google_streets: {
      name: 'Google Streets',
      url: 'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
      attribution: '&copy; Google Maps'
    },
    google_satellite: {
      name: 'Google Satellite',
      url: 'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
      attribution: '&copy; Google Maps'
    }
  };

  const [successMessage, setSuccessMessage] = useState('');
  const [livraisonsPage, setLivraisonsPage] = useState(1);
  const [mapStyle, setMapStyle] = useState('google_streets');

  // Clears feedback messages after a few seconds
  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => setSuccessMessage(''), 3000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  useEffect(() => {
    if (errorMessage) {
      const timer = setTimeout(() => setErrorMessage(''), 5000);
      return () => clearTimeout(timer);
    }
  }, [errorMessage]);

  // Decode the optimal polyline
  const routeCoordinates = useMemo(() => {
    if (voyage?.optimizedRoute?.polyline) {
      return decodePolyline(voyage.optimizedRoute.polyline);
    }
    return [];
  }, [voyage?.optimizedRoute?.polyline]);

  // Prepare map markers
  const stopsList = useMemo(() => {
    if (!voyage?.stops) return [];
    
    // Sort raw stops by order
    const rawStops = [...voyage.stops].sort((a, b) => (a.ordre || 0) - (b.ordre || 0));
    
    // Dynamically match each stop with populated livraison details to get correct addresses and coords!
    return rawStops.map(stop => {
      const livraison = voyage.livraisons?.find(l => (l._id || l).toString() === stop.livraison?.toString());
      if (livraison) {
        const clientInfo = getClientInfo(livraison.commande);
        
        // Extract latitude and longitude using consolidated logic
        let lat = clientInfo.latitude;
        let lng = clientInfo.longitude;
        
        return {
          ...stop,
          nom: clientInfo.nom,
          adresse: clientInfo.adresse,
          latitude: lat || stop.latitude,
          longitude: lng || stop.longitude
        };
      }
      return stop;
    });
  }, [voyage?.stops, voyage?.livraisons]);

  const mapPositions = useMemo(() => {
    const positions = [[depotCoords.latitude, depotCoords.longitude]]; // Central Depot
    stopsList.forEach(stop => {
      if (stop.latitude && stop.longitude) {
        positions.push([stop.latitude, stop.longitude]);
      }
    });
    return positions;
  }, [stopsList, depotCoords]);

  // Local TSP Nearest Neighbor Optimizer
  const optimizeLocalTSP = async () => {
    if (!stopsList || stopsList.length <= 1) return;
    setIsUpdating(true);
    setErrorMessage('');
    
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
          if (dist < minDistance) {
            minDistance = dist;
            closestIndex = i;
          }
        }

        const nextStop = unvisited.splice(closestIndex, 1)[0];
        sorted.push(nextStop);
        currentLoc = nextStop;
      }

      // Format payload for backend: [{ stopId, ordre }]
      const payload = sorted.map((stop, index) => ({
        stopId: stop._id,
        ordre: index + 1
      }));

      const res = await reordonnerStops(voyage._id, payload);
      setSuccessMessage('✨ Itinéraire optimisé automatiquement avec succès !');
      if (onUpdate && res.voyage) {
        onUpdate(res.voyage);
      }
    } catch (err) {
      console.error(err);
      setErrorMessage(err.response?.data?.message || 'Erreur lors du calcul TSP local.');
    } finally {
      setIsUpdating(false);
    }
  };

  // Shift stops indices up/down manually
  const shiftStop = async (index, direction) => {
    if (isUpdating) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= stopsList.length) return;

    setIsUpdating(true);
    setErrorMessage('');

    try {
      const updatedList = [...stopsList];
      // Swap elements
      const temp = updatedList[index];
      updatedList[index] = updatedList[targetIndex];
      updatedList[targetIndex] = temp;

      // Construct payload with correct updated orders
      const payload = updatedList.map((stop, idx) => ({
        stopId: stop._id,
        ordre: idx + 1
      }));

      const res = await reordonnerStops(voyage._id, payload);
      setSuccessMessage('✅ Arrêt réordonné avec succès !');
      if (onUpdate && res.voyage) {
        onUpdate(res.voyage);
      }
    } catch (err) {
      console.error(err);
      setErrorMessage(err.response?.data?.message || 'Erreur lors du réordonnancement manuel.');
    } finally {
      setIsUpdating(false);
    }
  };

  // Status badges configurations
  const getVoyageStatusBadge = (status) => {
    const configs = {
      TERMINE: 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/50',
      EN_COURS: 'bg-blue-50 dark:bg-blue-950/20 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800/50',
      PLANIFIE: 'bg-indigo-50 dark:bg-indigo-950/20 text-indigo-700 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800/50',
      EN_ATTENTE: 'bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/50',
      ANNULE: 'bg-red-50 dark:bg-red-950/20 text-red-700 dark:text-red-400 border-red-200 dark:border-red-800/50',
    };
    return configs[status] || 'bg-slate-50 text-slate-700 border-slate-200';
  };

  const getStopStatusBadge = (status) => {
    switch (status) {
      case 'LIVRE':
      case 'LIVREE':
      case 'ARRIVE':
        return <span className="px-2 py-0.5 text-[9px] font-black text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-150 rounded-full">ARRIVÉ</span>;
      case 'EN_COURS':
        return <span className="px-2 py-0.5 text-[9px] font-black text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/20 border border-blue-150 rounded-full">EN COURS</span>;
      case 'ECHEC':
        return <span className="px-2 py-0.5 text-[9px] font-black text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/20 border border-red-150 rounded-full">ÉCHEC</span>;
      case 'PARTIELLE':
        return <span className="px-2 py-0.5 text-[9px] font-black text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/20 border border-indigo-150 rounded-full">PARTIELLE</span>;
      case 'ANNULEE':
        return <span className="px-2 py-0.5 text-[9px] font-black text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full">ANNULÉE</span>;
      default:
        return <span className="px-2 py-0.5 text-[9px] font-black text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/20 border border-amber-150 rounded-full">EN ATTENTE</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Alert Banners */}
      {successMessage && (
        <div className="bg-emerald-50 dark:bg-emerald-900/20 text-emerald-800 dark:text-emerald-300 p-4 rounded-2xl border border-emerald-100 dark:border-emerald-800/50 flex items-center gap-3 transition-all animate-fade-in shadow-soft">
          <CheckCircleIcon className="w-5 h-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0 animate-bounce" />
          <p className="text-xs font-semibold">{successMessage}</p>
        </div>
      )}
      {errorMessage && (
        <div className="bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-300 p-4 rounded-2xl border border-red-100 dark:border-red-800/50 flex items-center gap-3 transition-all animate-fade-in shadow-soft">
          <ExclamationTriangleIcon className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0" />
          <p className="text-xs font-semibold">{errorMessage}</p>
        </div>
      )}

      {/* Modern Tabs Selector */}
      <div className="flex border-b border-slate-100 dark:border-slate-800 pb-1">
        <button
          onClick={() => setActiveTab('general')}
          className={`flex items-center gap-2 px-5 py-3 text-xs font-black uppercase tracking-wider transition-all border-b-2 rounded-t-xl ${
            activeTab === 'general'
              ? 'border-brand-500 text-brand-600 dark:text-brand-400 bg-brand-50/30 dark:bg-brand-900/10'
              : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/30'
          }`}
        >
          <ClipboardDocumentListIcon className="w-4 h-4" />
          Général & Livraisons
        </button>
        <button
          onClick={() => setActiveTab('optimization')}
          className={`flex items-center gap-2 px-5 py-3 text-xs font-black uppercase tracking-wider transition-all border-b-2 rounded-t-xl ${
            activeTab === 'optimization'
              ? 'border-brand-500 text-brand-600 dark:text-brand-400 bg-brand-50/30 dark:bg-brand-900/10'
              : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/30'
          }`}
        >
          <MapIcon className="w-4 h-4" />
          Itinéraire & Optimisation (TSP)
        </button>
      </div>

      {/* Tab 1: General Info & Table */}
      {activeTab === 'general' && (
        <div className="space-y-6 animate-fade-in">
          {/* General Metadata Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-5 bg-slate-50 dark:bg-slate-800/30 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-soft">
            <div className="space-y-1">
              <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1.5"><InboxIcon className="w-3.5 h-3.5" /> Code Voyage</p>
              <p className="font-mono font-black text-sm text-blue-600 dark:text-blue-400">{getFormattedVoyageCode(voyage)}</p>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1.5"><CheckCircleIcon className="w-3.5 h-3.5" /> Statut</p>
              <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wide border shadow-sm ${getVoyageStatusBadge(voyage.statut)}`}>
                {voyage.statut || 'EN_ATTENTE'}
              </span>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1.5"><UserIcon className="w-3.5 h-3.5" /> Chauffeur</p>
              <p className="font-bold text-xs text-slate-900 dark:text-slate-100">{voyage.chauffeur?.utilisateur?.username || 'N/A'}</p>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1.5"><TruckIcon className="w-3.5 h-3.5" /> Camion Assigné</p>
              <p className="font-bold text-xs text-slate-900 dark:text-slate-100 truncate">{voyage.camion?.immatriculation || 'N/A'}</p>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1.5"><CalendarDaysIcon className="w-3.5 h-3.5" /> Départ Prévu</p>
              <p className="font-bold text-xs text-slate-700 dark:text-slate-300">
                {voyage.date_depart ? new Date(voyage.date_depart).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Non défini'}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1.5"><ClockIcon className="w-3.5 h-3.5" /> Arrivée Prévue</p>
              <p className="font-bold text-xs text-slate-700 dark:text-slate-300">
                {voyage.date_arrivee_prevue ? new Date(voyage.date_arrivee_prevue).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Non définie'}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1.5"><ScaleIcon className="w-3.5 h-3.5" /> Charge Utile</p>
              <p className="font-bold text-xs text-slate-700 dark:text-slate-300">
                {voyage.livraisons?.reduce((acc, liv) => acc + (liv.poids_total || 0), 0).toLocaleString()} kg / {voyage.camion?.capacite || 0} kg
              </p>
            </div>
            {voyage.date_depart_reelle && (
              <div className="space-y-1">
                <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">Départ Réel</p>
                <p className="font-bold text-xs text-blue-600 dark:text-blue-400">{new Date(voyage.date_depart_reelle).toLocaleString('fr-FR')}</p>
              </div>
            )}
            {voyage.date_arrivee_reelle && (
              <div className="space-y-1">
                <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">Arrivée Réelle</p>
                <p className="font-bold text-xs text-emerald-600 dark:text-emerald-400">{new Date(voyage.date_arrivee_reelle).toLocaleString('fr-FR')}</p>
              </div>
            )}
          </div>

          {/* Shipments Table List */}
          {voyage.livraisons && voyage.livraisons.length > 0 ? (
            <div className="space-y-3">
              <h4 className="font-black text-xs text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-brand-500 rounded-full animate-ping"></span>
                Liste des Livraisons ({voyage.livraisons.length})
              </h4>
              <div className="border border-slate-100 dark:border-slate-800 rounded-3xl overflow-hidden shadow-soft bg-white dark:bg-slate-900/50 transition-colors">
                <div className="overflow-x-auto">
                  <table className="w-full divide-y divide-slate-100 dark:divide-slate-800 table-fixed">
                    <thead className="bg-slate-50 dark:bg-slate-800/50">
                      <tr>
                        <th className="w-[20%] px-4 py-3 text-left text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">ID Livraison</th>
                        <th className="w-[35%] px-4 py-3 text-left text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">Client / PDV</th>
                        <th className="w-[20%] px-4 py-3 text-left text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">Statut</th>
                        <th className="w-[25%] px-4 py-3 text-center text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">Détails</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 dark:divide-slate-800 bg-white dark:bg-slate-900/10">
                      {(() => {
                        const limit = 5;
                        const start = (livraisonsPage - 1) * limit;
                        const paginated = voyage.livraisons.slice(start, start + limit);
                        return paginated.map((livraison) => {
                          const clientInfo = getClientInfo(livraison.commande);
                          return (
                            <tr key={livraison._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-all">
                              <td className="px-4 py-3 text-xs font-mono font-bold text-brand-600 dark:text-brand-400">
                                {getFormattedLivraisonCode(livraison)}
                              </td>
                              <td className="px-4 py-3 text-xs">
                                <div className="space-y-0.5 truncate">
                                  <p className="font-bold text-slate-900 dark:text-slate-100">{clientInfo.nom}</p>
                                  <p className="text-[10px] text-slate-400 dark:text-slate-500">{clientInfo.adresse}</p>
                                </div>
                              </td>
                              <td className="px-4 py-3 text-xs">
                                {getStopStatusBadge(livraison.statut)}
                              </td>
                              <td className="px-4 py-3 text-center">
                                <button
                                  type="button"
                                  onClick={() => onSelectLivraison && onSelectLivraison({ ...livraison, voyage })}
                                  className="px-3.5 py-1.5 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 rounded-xl text-[10px] font-black uppercase tracking-wider border border-blue-100 dark:border-blue-800/50 hover:bg-blue-100 dark:hover:bg-blue-900/40 hover:scale-105 active:scale-95 transition-all shadow-sm"
                                >
                                  Voir Détails
                                </button>
                              </td>
                            </tr>
                          );
                        });
                      })()}
                    </tbody>
                  </table>
                </div>

                {/* Pagination bar */}
                {voyage.livraisons.length > 5 && (
                  <div className="flex items-center justify-between px-4 py-3 bg-slate-50 dark:bg-slate-800/30 border-t border-slate-100 dark:border-slate-800">
                    <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase">
                      Page {livraisonsPage} sur {Math.ceil(voyage.livraisons.length / 5)}
                    </span>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setLivraisonsPage(prev => Math.max(1, prev - 1))}
                        disabled={livraisonsPage === 1}
                        className="px-3 py-1.5 text-[10px] font-black uppercase text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl hover:bg-slate-50 disabled:opacity-40 transition-colors"
                      >
                        Précédent
                      </button>
                      <button
                        onClick={() => setLivraisonsPage(prev => Math.min(Math.ceil(voyage.livraisons.length / 5), prev + 1))}
                        disabled={livraisonsPage === Math.ceil(voyage.livraisons.length / 5)}
                        className="px-3 py-1.5 text-[10px] font-black uppercase text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl hover:bg-slate-50 disabled:opacity-40 transition-colors"
                      >
                        Suivant
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="text-center py-8 bg-slate-50 dark:bg-slate-800/10 border border-slate-100 dark:border-slate-800 rounded-3xl">
              <ClipboardDocumentListIcon className="w-10 h-10 mx-auto text-slate-350 dark:text-slate-600 mb-2" />
              <p className="text-xs text-slate-400 dark:text-slate-500 font-semibold">Aucune livraison n'est assignée à ce voyage.</p>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Route Optimization & Sequence timeline & Leaflet Map */}
      {activeTab === 'optimization' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-in">
          {/* Left Column: Timelines & Controls (5 Cols on large) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-black text-xs text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                Séquence d'arrêts ({stopsList.length})
              </h4>
              {(voyage.statut === 'EN_ATTENTE' || voyage.statut === 'PLANIFIE') && stopsList.length > 1 && (
                <button
                  onClick={optimizeLocalTSP}
                  disabled={isUpdating}
                  className="flex items-center gap-1.5 px-3.5 py-2 text-[10px] font-black uppercase tracking-wider text-white bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl shadow-md shadow-blue-500/15 hover:shadow-lg hover:shadow-blue-500/25 active:scale-95 disabled:scale-100 disabled:opacity-50 transition-all"
                  title="Calculer l'itinéraire optimal le plus court (Traveling Salesperson Problem)"
                >
                  <SparklesIcon className="w-4 h-4 animate-pulse" />
                  {isUpdating ? 'Optimisation...' : 'Optimiser (TSP)'}
                </button>
              )}
            </div>

            {stopsList.length > 0 ? (
              <div className="relative border border-slate-100 dark:border-slate-800 rounded-3xl p-5 bg-white dark:bg-slate-900/30 max-h-[500px] overflow-y-auto custom-scrollbar shadow-soft">
                {/* Visual Timeline thread */}
                <div className="absolute left-[33px] top-6 bottom-6 w-0.5 bg-gradient-to-b from-blue-400/80 via-indigo-400/80 to-emerald-400/80 dark:from-blue-600/40 dark:via-indigo-600/40 dark:to-emerald-600/40"></div>

                <div className="space-y-5 relative">
                  {/* Start Depot Node */}
                  <div className="flex gap-4">
                    <div className="w-7 h-7 rounded-full bg-blue-50 dark:bg-blue-950/20 border-2 border-blue-500 flex items-center justify-center text-xs shadow-md z-10">
                      🏢
                    </div>
                    <div className="flex-1 space-y-0.5 pt-0.5">
                      <p className="text-[11px] font-black text-blue-600 dark:text-blue-400 uppercase tracking-wider">Point de Départ</p>
                      <p className="font-black text-xs text-slate-800 dark:text-slate-200">Dépôt Central de Tunis</p>
                      <p className="text-[10px] text-slate-400 dark:text-slate-500">Tunis, Tunisie</p>
                    </div>
                  </div>

                  {/* Stop sequence items */}
                  {stopsList.map((stop, index) => {
                    const isFirst = index === 0;
                    const isLast = index === stopsList.length - 1;
                    const canMove = voyage.statut === 'EN_ATTENTE' || voyage.statut === 'PLANIFIE';

                    return (
                      <div key={stop._id} className="flex gap-4 group">
                        <div className="z-10">
                          {/* Circle stop badge */}
                          {createStopIcon(index + 1, stop.statut).options.html ? (
                            <div
                              dangerouslySetInnerHTML={{
                                __html: createStopIcon(index + 1, stop.statut).options.html
                              }}
                            />
                          ) : (
                            <div className="w-7 h-7 rounded-full bg-slate-100 border border-slate-300 flex items-center justify-center text-[10px] font-black">{index + 1}</div>
                          )}
                        </div>

                        <div className="flex-1 bg-slate-50/40 dark:bg-slate-800/10 hover:bg-slate-50 dark:hover:bg-slate-800/20 border border-slate-100 dark:border-slate-800/50 rounded-2xl p-3.5 space-y-2 transition-all group-hover:-translate-y-0.5 shadow-sm">
                          <div className="flex items-start justify-between gap-2">
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">Arrêt #{index + 1}</span>
                                {getStopStatusBadge(stop.statut)}
                              </div>
                              <p className="font-black text-xs text-slate-800 dark:text-slate-100 leading-tight">{stop.nom || 'Client/PDV'}</p>
                              <p className="text-[10px] text-slate-400 dark:text-slate-500 leading-tight">{stop.adresse || 'Adresse non configurée'}</p>
                            </div>

                            {/* Up / Down Reorder buttons */}
                            {canMove && stopsList.length > 1 && (
                              <div className="flex flex-col gap-1">
                                <button
                                  onClick={() => shiftStop(index, 'up')}
                                  disabled={isFirst || isUpdating}
                                  className="p-1 rounded-md text-slate-400 hover:text-blue-600 hover:bg-white dark:hover:bg-slate-800 border border-transparent hover:border-slate-100 disabled:opacity-30 disabled:hover:text-slate-400 disabled:hover:bg-transparent disabled:hover:border-transparent transition-all"
                                  title="Monter cet arrêt dans la tournée"
                                >
                                  <ArrowUpIcon className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => shiftStop(index, 'down')}
                                  disabled={isLast || isUpdating}
                                  className="p-1 rounded-md text-slate-400 hover:text-blue-600 hover:bg-white dark:hover:bg-slate-800 border border-transparent hover:border-slate-100 disabled:opacity-30 disabled:hover:text-slate-400 disabled:hover:bg-transparent disabled:hover:border-transparent transition-all"
                                  title="Descendre cet arrêt dans la tournée"
                                >
                                  <ArrowDownIcon className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Planned ETA */}
                          {stop.plannedArrival && (
                            <div className="flex items-center gap-1.5 text-[10px] text-slate-400 dark:text-slate-500 font-bold border-t border-slate-100/50 dark:border-slate-800/50 pt-2">
                              <ClockIcon className="w-3.5 h-3.5 text-blue-500 flex-shrink-0" />
                              <span>ETA Prévue : <strong className="text-slate-700 dark:text-slate-350">{new Date(stop.plannedArrival).toLocaleString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</strong></span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {/* Return Depot Node */}
                  <div className="flex gap-4">
                    <div className="w-7 h-7 rounded-full bg-emerald-50 dark:bg-emerald-950/20 border-2 border-emerald-500 flex items-center justify-center text-xs shadow-md z-10">
                      🏢
                    </div>
                    <div className="flex-1 space-y-0.5 pt-0.5">
                      <p className="text-[11px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Fin de Tournée</p>
                      <p className="font-black text-xs text-slate-800 dark:text-slate-200">Retour Entrepôt Central</p>
                      <p className="text-[10px] text-slate-400 dark:text-slate-500">{depotCoords.adresse}</p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 bg-slate-50 dark:bg-slate-800/10 border border-slate-100 dark:border-slate-800 rounded-3xl">
                <MapPinIcon className="w-10 h-10 mx-auto text-slate-350 dark:text-slate-600 mb-2" />
                <p className="text-xs text-slate-400 dark:text-slate-500 font-semibold">Aucun arrêt configuré pour ce voyage.</p>
              </div>
            )}
          </div>

          {/* Right Column: Leaflet Interactive Itinerary Map Preview (7 Cols on large) */}
          <div className="lg:col-span-7 flex flex-col gap-3">
            <h4 className="font-black text-xs text-slate-400 dark:text-slate-500 uppercase tracking-widest">
              Aperçu cartographique du tracé
            </h4>
            <div className="relative h-[480px] w-full border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-soft">
              
              {/* Floating Map Style Selector */}
              <div className="absolute bottom-4 right-4 z-[1000] bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-2.5 py-1.5 rounded-xl shadow-lg border border-slate-100 dark:border-slate-800 flex items-center gap-1 transition-all">
                <span className="text-[8px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider px-1">Carte :</span>
                {Object.entries(MAP_STYLES).map(([key, style]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setMapStyle(key)}
                    className={`px-2 py-1 rounded-lg text-[8px] font-black tracking-wider uppercase transition-all duration-200 ${
                      mapStyle === key
                        ? 'bg-indigo-600 text-white shadow-md'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {key === 'google_streets' && '🏢 Plan'}
                    {key === 'google_satellite' && '🛰️ Satellite'}
                  </button>
                ))}
              </div>

              <MapContainer
                center={[depotCoords.latitude, depotCoords.longitude]}
                zoom={12}
                scrollWheelZoom={true}
                style={{ height: '100%', width: '100%', zIndex: 0 }}
              >
                <TileLayer 
                  key={mapStyle} // Forces dynamic reload when style changes
                  url={MAP_STYLES[mapStyle].url} 
                  attribution={MAP_STYLES[mapStyle].attribution} 
                  maxZoom={19} 
                />

                {/* Central Depot Marker */}
                <Marker position={[depotCoords.latitude, depotCoords.longitude]} icon={createDepotIcon()}>
                  <Popup>
                    <div className="p-1">
                      <h4 className="font-bold text-xs">🏢 {depotCoords.nom}</h4>
                      <p className="text-[10px] text-slate-400 mt-1">{depotCoords.adresse}</p>
                    </div>
                  </Popup>
                </Marker>

                {/* Client Stops Markers */}
                {stopsList.map((stop, idx) => {
                  if (!stop.latitude || !stop.longitude) return null;
                  return (
                    <Marker
                      key={stop._id}
                      position={[stop.latitude, stop.longitude]}
                      icon={createStopIcon(idx + 1, stop.statut)}
                    >
                      <Popup>
                        <div className="p-1 space-y-1">
                          <h4 className="font-bold text-xs text-slate-900">Arrêt #{idx + 1} - {stop.nom}</h4>
                          <p className="text-[10px] text-slate-400">{stop.adresse}</p>
                          <p className="text-[9px] font-black uppercase text-brand-600 bg-brand-50 px-2 py-0.5 rounded w-fit">
                            Statut : {stop.statut}
                          </p>
                        </div>
                      </Popup>
                    </Marker>
                  );
                })}

                {/* Draw Route Polyline calculated by ORS */}
                {routeCoordinates.length > 0 ? (
                  <Polyline
                    positions={routeCoordinates}
                    pathOptions={{
                      color: '#4f46e5', // Deep indigo
                      weight: 5,
                      opacity: 0.8,
                      lineJoin: 'round',
                      dashArray: voyage.statut === 'EN_COURS' ? '8, 8' : 'none'
                    }}
                  />
                ) : stopsList.length > 0 ? (
                  // Fallback: draw straight dashed lines connecting the stops to depot
                  <Polyline
                    positions={[[depotCoords.latitude, depotCoords.longitude], ...stopsList.map(s => [s.latitude, s.longitude]), [depotCoords.latitude, depotCoords.longitude]]}
                    pathOptions={{
                      color: '#6366f1',
                      weight: 3.5,
                      opacity: 0.5,
                      dashArray: '5, 10',
                    }}
                  />
                ) : null}

                {/* Auto focus map bounds on markers */}
                <FitBounds positions={mapPositions} />
              </MapContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
