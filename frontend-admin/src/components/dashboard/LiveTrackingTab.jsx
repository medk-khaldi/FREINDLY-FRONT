import React, { useState, useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, Polyline } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import axios from 'axios';
import configService from '../../services/configService';
import useSupervisorTracking from '../../hooks/useSupervisorTracking';
import { getClientInfo } from '../../utils/clientInfoUtils';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import {
  TruckIcon,
  MapPinIcon,
  ClockIcon,
  SignalIcon,
  ExclamationCircleIcon,
  ArrowPathIcon,
  PlusIcon,
  MinusIcon,
  ArrowsPointingOutIcon
} from '@heroicons/react/24/outline';

// Fix default Leaflet icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Polyline decoder utility
const decodePolyline = (str, precision = 5) => {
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

// Premium numbered stop marker icon factory
const createStopIcon = (index, status) => {
  const color = status === 'ARRIVE' || status === 'LIVRE' ? '#10b981' : '#f59e0b';
  return L.divIcon({
    className: 'custom-stop-icon',
    html: `
      <div style="
        width: 26px; height: 26px; border-radius: 50%;
        background: ${color}; border: 2.5px solid white;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        display: flex; align-items: center; justify-content: center;
        color: white; font-weight: 900; font-size: 11px;
        font-family: sans-serif;
      ">
        ${index}
      </div>
    `,
    iconSize: [26, 26],
    iconAnchor: [13, 13]
  });
};

// Premium animated driver icon
const createDriverIcon = (status, name = '') => {
  const configs = {
    online:     { color: '#10b981', glow: 'rgba(16,185,129,0.5)',  label: 'En ligne' },
    delivering: { color: '#6366f1', glow: 'rgba(99,102,241,0.5)', label: 'Livraison' },
    offline:    { color: '#94a3b8', glow: 'rgba(148,163,184,0.2)', label: 'Hors-ligne' },
  };
  const cfg = configs[status] || configs.offline;
  const isActive = status === 'online' || status === 'delivering';
  const initial = name.charAt(0).toUpperCase() || '?';

  return L.divIcon({
    className: 'custom-driver-icon',
    html: `
      <style>
        @keyframes ping { 75%,100% { transform: scale(2.2); opacity: 0; } }
        @keyframes float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
      </style>
      <div style="position:relative; width:44px; height:56px; animation: float 3s ease-in-out infinite;">
        ${isActive ? `<div style="
          position:absolute; top:0; left:0;
          width:44px; height:44px; border-radius:50%;
          background:${cfg.glow};
          animation: ping 2s cubic-bezier(0,0,0.2,1) infinite;
        "></div>` : ''}
        <div style="
          position:relative;
          width:44px; height:44px; border-radius:50%;
          background: linear-gradient(145deg, ${cfg.color}ee, ${cfg.color});
          display:flex; align-items:center; justify-content:center;
          color:white; font-weight:900; font-size:15px; font-family:sans-serif;
          border:3px solid white;
          box-shadow: 0 8px 24px ${cfg.glow}, 0 2px 8px rgba(0,0,0,0.15);
          z-index:1;
        ">${initial}</div>
        <div style="
          position:absolute; bottom:0; left:50%; transform:translateX(-50%);
          width:0; height:0;
          border-left:7px solid transparent;
          border-right:7px solid transparent;
          border-top:10px solid ${cfg.color};
          filter:drop-shadow(0 3px 4px ${cfg.glow});
        "></div>
      </div>
    `,
    iconSize: [44, 56],
    iconAnchor: [22, 56],
    popupAnchor: [0, -58],
  });
};

// Fit all markers in view
const FitBounds = ({ positions }) => {
  const map = useMap();
  useEffect(() => {
    if (positions.length > 0) {
      try {
        map.fitBounds(positions, { padding: [60, 60], maxZoom: 14 });
      } catch {}
    }
  }, []);
  return null;
};

// Recenter on selected driver
const RecenterMap = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    if (center) map.flyTo(center, 15, { animate: true, duration: 1.2 });
  }, [center, map]);
  return null;
};

// Custom zoom controls
const ZoomControls = () => {
  const map = useMap();
  return (
    <div className="absolute right-4 bottom-24 z-[1000] flex flex-col gap-1.5">
      <button
        onClick={() => map.zoomIn()}
        className="w-9 h-9 bg-white rounded-xl shadow-lg border border-slate-100 flex items-center justify-center text-slate-600 hover:bg-slate-50 hover:text-blue-600 transition-all"
      >
        <PlusIcon className="w-4 h-4" />
      </button>
      <button
        onClick={() => map.zoomOut()}
        className="w-9 h-9 bg-white rounded-xl shadow-lg border border-slate-100 flex items-center justify-center text-slate-600 hover:bg-slate-50 hover:text-blue-600 transition-all"
      >
        <MinusIcon className="w-4 h-4" />
      </button>
    </div>
  );
};

// Status badge helper
const StatusBadge = ({ status }) => {
  const cfg = {
    online:     { bg: 'bg-emerald-50',  text: 'text-emerald-700', dot: 'bg-emerald-500', label: 'En ligne' },
    delivering: { bg: 'bg-indigo-50',   text: 'text-indigo-700',  dot: 'bg-indigo-500',  label: 'En livraison' },
    offline:    { bg: 'bg-slate-100',   text: 'text-slate-500',   dot: 'bg-slate-400',   label: 'Hors-ligne' },
  }[status] || { bg: 'bg-slate-100', text: 'text-slate-500', dot: 'bg-slate-400', label: status };

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wide ${cfg.bg} ${cfg.text}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot} ${status !== 'offline' ? 'animate-pulse' : ''}`}></span>
      {cfg.label}
    </span>
  );
};

const LiveTrackingTab = () => {
  const { drivers, loading, error, refresh } = useSupervisorTracking();
  const [selectedDriverId, setSelectedDriverId] = useState(null);
  const [depotCoords, setDepotCoords] = useState({ lat: 36.8065, lng: 10.1815, nom: "Dépôt Central de Tunis", adresse: "Tunis, Tunisie" });
  const [mapCenter, setMapCenter] = useState([36.8065, 10.1815]);
  const [selectedVoyage, setSelectedVoyage] = useState(null);
  const [loadingVoyage, setLoadingVoyage] = useState(false);

  useEffect(() => {
    const fetchDepot = async () => {
      try {
        const config = await configService.getConfig('DEPOT_CENTRAL');
        if (config && config.value) {
          const { nom, adresse, latitude, longitude } = config.value;
          const latVal = Number(latitude) || 36.8065;
          const lngVal = Number(longitude) || 10.1815;
          setDepotCoords({
            lat: latVal,
            lng: lngVal,
            nom: nom || "Dépôt Central de Tunis",
            adresse: adresse || "Tunis, Tunisie"
          });
          setMapCenter([latVal, lngVal]);
        }
      } catch (err) {
        console.error("Failed to load dynamic depot in LiveTracking:", err);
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

  const [mapStyle, setMapStyle] = useState('google_streets');

  const driversList = Object.values(drivers);
  const onlineCount    = driversList.filter(d => d.status === 'online').length;
  const deliveringCount = driversList.filter(d => d.status === 'delivering').length;
  const offlineCount   = driversList.filter(d => d.status === 'offline').length;

  const selectedDriver = driversList.find(d => d.chauffeurId?._id === selectedDriverId);

  // Fetch detailed voyage when selected driver's active mission changes
  useEffect(() => {
    const fetchVoyageDetails = async () => {
      const voyageId = selectedDriver?.voyageId?._id || selectedDriver?.voyageId;
      if (voyageId && typeof voyageId === 'string') {
        try {
          setLoadingVoyage(true);
          const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
          const response = await axios.get(`${API_URL}/voyages/${voyageId}`, {
            withCredentials: true
          });
          setSelectedVoyage(response.data);
        } catch (err) {
          console.error("❌ Failed to fetch voyage details:", err);
          setSelectedVoyage(null);
        } finally {
          setLoadingVoyage(false);
        }
      } else if (selectedDriver?.voyageId && typeof selectedDriver.voyageId === 'object') {
        setSelectedVoyage(selectedDriver.voyageId);
      } else {
        setSelectedVoyage(null);
      }
    };

    fetchVoyageDetails();
  }, [selectedDriverId, selectedDriver?.voyageId]);

  const allPositions = driversList
    .filter(d => d.currentLocation)
    .map(d => [d.currentLocation.lat, d.currentLocation.lng]);

  const stopsList = useMemo(() => {
    if (!selectedVoyage?.stops) return [];
    
    // Sort raw stops by order
    const rawStops = [...selectedVoyage.stops].sort((a, b) => (a.ordre || 0) - (b.ordre || 0));
    
    // Dynamically match each stop with populated livraison details to get correct addresses and coords!
    return rawStops.map(stop => {
      const livraison = selectedVoyage.livraisons?.find(l => (l._id || l).toString() === stop.livraison?.toString());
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
  }, [selectedVoyage?.stops, selectedVoyage?.livraisons]);

  const handleSelectDriver = (driver) => {
    if (driver.currentLocation) {
      setSelectedDriverId(driver.chauffeurId._id);
      setMapCenter([driver.currentLocation.lat, driver.currentLocation.lng]);
    }
  };

  if (loading && driversList.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[600px] bg-white dark:bg-slate-800 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-700">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin"></div>
          <SignalIcon className="w-6 h-6 text-indigo-600 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-pulse" />
        </div>
        <p className="mt-6 text-slate-500 font-semibold text-sm">Initialisation du suivi live...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row gap-5 h-[calc(100vh-180px)] min-h-[620px]">

      {/* ── Sidebar ── */}
      <div className="w-full lg:w-80 flex flex-col bg-white dark:bg-slate-800 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden">

        {selectedDriverId && selectedDriver ? (
          /* ── Selected Driver Monitor Details ── */
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            {/* Header */}
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
              <button 
                onClick={() => {
                  setSelectedDriverId(null);
                  setSelectedVoyage(null);
                }} 
                className="inline-flex items-center gap-1 text-xs font-black text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300 transition-colors"
              >
                ← Retour
              </button>
              <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">Détails Chauffeur</h4>
            </div>

            {/* Profile Summary */}
            <div className="p-5 border-b border-slate-50 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center text-white text-lg font-black shadow-md shrink-0">
                  {(selectedDriver.chauffeurId.utilisateur?.username || 'C').charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-black text-slate-900 dark:text-white truncate">
                    {selectedDriver.chauffeurId.utilisateur?.username || 'Chauffeur'}
                  </h3>
                  <div className="flex items-center gap-2 mt-1">
                    <StatusBadge status={selectedDriver.status} />
                    {selectedDriver.speed > 0 && (
                      <span className="text-[10px] font-bold text-slate-500 bg-slate-100 dark:bg-slate-700 px-1.5 py-0.5 rounded-md">
                        ⚡ {Math.round(selectedDriver.speed)} km/h
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Content Scroll Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              
              {/* Live Alert Banner */}
              {selectedDriver.isOffRoute && (
                <div className="bg-rose-50 border border-rose-100 dark:bg-rose-950/20 dark:border-rose-900/40 p-3.5 rounded-2xl flex items-center gap-3 text-rose-700 dark:text-rose-400 animate-pulse">
                  <ExclamationCircleIcon className="w-6 h-6 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-black uppercase tracking-wider">Hors Itinéraire</p>
                    <p className="text-[10px] font-bold mt-0.5 leading-normal opacity-90">
                      Véhicule dévié de {selectedDriver.deviationDistance}m par rapport au trajet ORS optimisé.
                    </p>
                  </div>
                </div>
              )}

              {/* Active Voyage Summary */}
              {selectedDriver.status === 'delivering' ? (
                loadingVoyage ? (
                  <div className="flex flex-col items-center justify-center py-12">
                    <div className="w-8 h-8 border-2 border-indigo-100 border-t-indigo-600 rounded-full animate-spin"></div>
                    <p className="text-xs text-slate-400 font-bold mt-3">Chargement du voyage...</p>
                  </div>
                ) : selectedVoyage ? (
                  <div className="space-y-4">
                    {/* Stats Card */}
                    <div className="bg-slate-50 dark:bg-slate-700/30 border border-slate-100 dark:border-slate-700 p-4 rounded-2xl space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Voyage</span>
                        <span className="text-xs font-black text-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 dark:text-indigo-400 px-2.5 py-1 rounded-lg">
                          {selectedVoyage.id_formate || 'En cours'}
                        </span>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-3 pt-1">
                        <div>
                          <p className="text-[9px] font-bold text-slate-400 uppercase">Distance Totale</p>
                          <p className="text-sm font-black text-slate-700 dark:text-slate-200 mt-0.5">
                            {selectedVoyage.optimizedRoute?.distance 
                              ? (selectedVoyage.optimizedRoute.distance / 1000).toFixed(1) + ' km' 
                              : '-- km'}
                          </p>
                        </div>
                        <div>
                          <p className="text-[9px] font-bold text-slate-400 uppercase">Retard Cumulé</p>
                          <p className={`text-sm font-black mt-0.5 ${
                            (selectedVoyage.delay || 0) > 0 ? 'text-rose-600' : 'text-emerald-600'
                          }`}>
                            {selectedVoyage.delay ? `+${selectedVoyage.delay} min` : 'À l\'heure'}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* stops list Timeline */}
                    <div className="space-y-3">
                      <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider pl-1">Arrêts et ETAs</h4>
                      
                      <div className="relative border-l-2 border-indigo-50 dark:border-slate-700 pl-4 ml-3 space-y-6 py-2">
                        {/* Start Depot */}
                        <div className="relative">
                          <div className="absolute -left-[25px] top-0.5 w-4 h-4 rounded-full bg-blue-500 border-2 border-white dark:border-slate-800 shadow-sm flex items-center justify-center">
                            <span className="w-1.5 h-1.5 rounded-full bg-white"></span>
                          </div>
                          <div>
                            <p className="text-xs font-black text-slate-800 dark:text-white">Dépôt Central (Départ)</p>
                            <p className="text-[10px] font-bold text-slate-400 mt-0.5">Tunis, Tunisie</p>
                          </div>
                        </div>

                        {/* Customer stops */}
                        {stopsList && stopsList.map((stop, index) => {
                          const isArrived = stop.statut === 'ARRIVE';
                          const color = isArrived ? 'bg-emerald-500' : 'bg-amber-500';
                          return (
                            <div key={stop._id || index} className="relative">
                              {/* Sequence bullet */}
                              <div className={`absolute -left-[28px] top-0 w-[22px] h-[22px] rounded-full ${color} border-2 border-white dark:border-slate-800 shadow-sm flex items-center justify-center text-white text-[9px] font-black`}>
                                {stop.ordre || (index + 1)}
                              </div>
                              <div className="flex items-start justify-between gap-2 pl-1.5">
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-black text-slate-800 dark:text-white truncate">
                                    {stop.nom || 'Client/PDV'}
                                  </p>
                                  <p className="text-[10px] font-medium text-slate-400 dark:text-slate-500 truncate mt-0.5">
                                    {stop.adresse}
                                  </p>
                                </div>
                                <div className="text-right shrink-0">
                                  <p className="text-xs font-black text-slate-700 dark:text-slate-200">
                                    {stop.plannedArrival ? format(new Date(stop.plannedArrival), 'HH:mm', { locale: fr }) : '--:--'}
                                  </p>
                                  <span className={`inline-block text-[9px] font-extrabold uppercase mt-0.5 tracking-wider ${
                                    isArrived ? 'text-emerald-500' : 'text-amber-500'
                                  }`}>
                                    {isArrived ? 'Arrivé' : 'Attente'}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}

                        {/* End leg (Return Depot) */}
                        <div className="relative">
                          <div className="absolute -left-[25px] top-0.5 w-4 h-4 rounded-full bg-slate-400 border-2 border-white dark:border-slate-800 shadow-sm flex items-center justify-center">
                            <span className="w-1.5 h-1.5 rounded-full bg-white"></span>
                          </div>
                          <div>
                            <p className="text-xs font-black text-slate-600 dark:text-slate-400">Dépôt Central (Retour)</p>
                            <p className="text-[10px] font-bold text-slate-400 mt-0.5">Fin de tournée</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-6 text-slate-400 text-xs font-bold">
                    Aucun détail de voyage disponible.
                  </div>
                )
              ) : (
                <div className="text-center py-10">
                  <ClockIcon className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                  <p className="text-xs font-bold text-slate-400">Chauffeur en attente de mission.</p>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* ── Fleet List View (Default) ── */
          <div className="flex flex-col h-full overflow-hidden">
            {/* Header */}
            <div className="px-5 pt-5 pb-4 border-b border-slate-100 dark:border-slate-700">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="font-black text-slate-900 dark:text-white text-base">Flotte Live</h3>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Temps réel</span>
                  </div>
                </div>
                <button onClick={refresh} className="p-2 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-xl transition-colors text-slate-400 hover:text-slate-700">
                  <ArrowPathIcon className="w-4 h-4" />
                </button>
              </div>

              {/* Mini stats row */}
              <div className="grid grid-cols-3 gap-2">
                {[
                  { count: onlineCount,    label: 'En ligne',    color: 'text-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
                  { count: deliveringCount, label: 'Mission',    color: 'text-indigo-600',  bg: 'bg-indigo-50 dark:bg-indigo-900/20' },
                  { count: offlineCount,   label: 'Hors-ligne', color: 'text-slate-500',   bg: 'bg-slate-50 dark:bg-slate-900/30' },
                ].map(s => (
                  <div key={s.label} className={`${s.bg} rounded-2xl p-2.5 text-center`}>
                    <p className={`text-xl font-black ${s.color}`}>{s.count}</p>
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wide mt-0.5 leading-tight">{s.label}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Driver list scrollarea */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {driversList.length === 0 ? (
                <div className="text-center py-12 px-4">
                  <SignalIcon className="w-10 h-10 text-slate-200 dark:text-slate-600 mx-auto mb-3" />
                  <p className="text-sm font-bold text-slate-400">Aucun chauffeur connecté</p>
                </div>
              ) : (
                [...driversList]
                  .sort((a, b) => {
                    const order = { delivering: 0, online: 1, offline: 2 };
                    return (order[a.status] ?? 3) - (order[b.status] ?? 3);
                  })
                  .map((driver) => {
                    const isSelected = selectedDriverId === driver.chauffeurId._id;
                    const name = driver.chauffeurId.utilisateur?.username || 'Chauffeur';
                    const initial = name.charAt(0).toUpperCase();
                    const dotColor = { online: 'bg-emerald-500', delivering: 'bg-indigo-500', offline: 'bg-slate-300' }[driver.status] || 'bg-slate-300';

                    return (
                      <button
                        key={driver.chauffeurId._id}
                        onClick={() => handleSelectDriver(driver)}
                        className={`w-full flex items-center gap-3 p-3.5 rounded-2xl border transition-all duration-200 text-left ${
                          isSelected
                            ? 'bg-indigo-50 border-indigo-200 dark:bg-indigo-900/20 dark:border-indigo-700 shadow-sm'
                            : 'bg-white border-slate-100 dark:bg-slate-800 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 hover:border-slate-200'
                        }`}
                      >
                        <div className={`relative w-10 h-10 rounded-xl flex items-center justify-center text-white font-black text-sm shrink-0 ${
                          driver.status === 'delivering' ? 'bg-indigo-500' :
                          driver.status === 'online' ? 'bg-emerald-500' : 'bg-slate-300'
                        }`}>
                          {initial}
                          <span className={`absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${dotColor} ${driver.status !== 'offline' ? 'animate-pulse' : ''}`}></span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-black text-slate-900 dark:text-white truncate">{name}</p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            {driver.voyageId && (
                              <span className="text-[10px] font-bold text-indigo-500 bg-indigo-50 dark:bg-indigo-900/20 px-1.5 py-0.5 rounded-md">
                                {typeof driver.voyageId === 'object' ? driver.voyageId.id_formate || 'Mission' : 'Mission'}
                              </span>
                            )}
                            {!driver.currentLocation && (
                              <span className="text-[10px] text-slate-400 font-medium">Pas de position</span>
                            )}
                          </div>
                        </div>
                        {isSelected && (
                          <div className="w-1.5 h-8 bg-indigo-500 rounded-full shrink-0"></div>
                        )}
                      </button>
                    );
                  })
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── Map ── */}
      <div className="flex-1 rounded-3xl overflow-hidden relative shadow-sm border border-slate-100 dark:border-slate-700">

        {/* Stats bar overlay */}
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[1000] flex items-center gap-2 bg-white/95 backdrop-blur-md border border-slate-100 rounded-2xl px-4 py-2.5 shadow-xl">
          <div className="flex items-center gap-2 pr-3 border-r border-slate-100">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-xs font-black text-slate-700">{onlineCount} <span className="text-slate-400 font-medium">en ligne</span></span>
          </div>
          <div className="flex items-center gap-2 px-3 border-r border-slate-100">
            <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></span>
            <span className="text-xs font-black text-slate-700">{deliveringCount} <span className="text-slate-400 font-medium">en livraison</span></span>
          </div>
          <div className="flex items-center gap-2 pl-3">
            <span className="w-2 h-2 rounded-full bg-slate-300"></span>
            <span className="text-xs font-black text-slate-700">{offlineCount} <span className="text-slate-400 font-medium">hors-ligne</span></span>
          </div>
        </div>

        {/* Floating Map Style Selector */}
        <div className="absolute bottom-6 right-4 z-[1000] bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-3 py-2 rounded-2xl shadow-xl border border-slate-100/80 dark:border-slate-800/85 flex items-center gap-1.5 transition-all">
          <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest px-1">Carte :</span>
          {Object.entries(MAP_STYLES).map(([key, style]) => (
            <button
              key={key}
              type="button"
              onClick={() => setMapStyle(key)}
              className={`px-3 py-1.5 rounded-xl text-[9px] font-black tracking-wider uppercase transition-all duration-200 ${
                mapStyle === key
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {key === 'google_streets' && '🏢 Google Streets'}
              {key === 'google_satellite' && '🛰️ Satellite'}
            </button>
          ))}
        </div>

        <MapContainer
          center={mapCenter}
          zoom={12}
          style={{ height: '100%', width: '100%', zIndex: 1 }}
          zoomControl={false}
        >
          <TileLayer 
            key={mapStyle} // Forces Leaflet to reload when the URL changes
            url={MAP_STYLES[mapStyle].url} 
            attribution={MAP_STYLES[mapStyle].attribution} 
            maxZoom={19} 
          />
          <RecenterMap center={selectedDriverId ? mapCenter : null} />
          {allPositions.length > 0 && !selectedDriverId && <FitBounds positions={allPositions} />}

          {driversList
            .filter(d => d.currentLocation)
            .map((driver) => {
              const name = driver.chauffeurId.utilisateur?.username || 'Chauffeur';
              const statusColor = { online: '#10b981', delivering: '#6366f1', offline: '#94a3b8' }[driver.status] || '#94a3b8';

              return (
                <Marker
                  key={driver.chauffeurId._id}
                  position={[driver.currentLocation.lat, driver.currentLocation.lng]}
                  icon={createDriverIcon(driver.status, name)}
                  eventHandlers={{ click: () => handleSelectDriver(driver) }}
                >
                  <Popup className="custom-leaflet-popup" maxWidth={240}>
                    <div style={{ fontFamily: 'sans-serif', minWidth: '200px', padding: '4px' }}>
                      {/* Header */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                        <div style={{
                          width: '38px', height: '38px', borderRadius: '12px',
                          background: `linear-gradient(135deg, ${statusColor}dd, ${statusColor})`,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          color: 'white', fontWeight: 900, fontSize: '16px'
                        }}>
                          {name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p style={{ margin: 0, fontWeight: 900, fontSize: '14px', color: '#0f172a' }}>{name}</p>
                          <span style={{
                            display: 'inline-block', marginTop: '3px',
                            padding: '2px 8px', borderRadius: '20px', fontSize: '10px', fontWeight: 800,
                            background: driver.status === 'online' ? '#ecfdf5' : driver.status === 'delivering' ? '#eef2ff' : '#f1f5f9',
                            color: driver.status === 'online' ? '#059669' : driver.status === 'delivering' ? '#4f46e5' : '#64748b'
                          }}>
                            {driver.status === 'online' ? '● En ligne' : driver.status === 'delivering' ? '● En livraison' : '● Hors-ligne'}
                          </span>
                        </div>
                      </div>

                      {/* Info rows */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#f8fafc', borderRadius: '10px', padding: '8px 10px' }}>
                          <span style={{ fontSize: '14px' }}>📍</span>
                          <div>
                            <p style={{ margin: 0, fontSize: '10px', color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase' }}>Position</p>
                            <p style={{ margin: 0, fontSize: '11px', color: '#475569', fontWeight: 600, fontFamily: 'monospace' }}>
                              {driver.currentLocation.lat.toFixed(4)}, {driver.currentLocation.lng.toFixed(4)}
                            </p>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#f8fafc', borderRadius: '10px', padding: '8px 10px' }}>
                          <span style={{ fontSize: '14px' }}>🕐</span>
                          <div>
                            <p style={{ margin: 0, fontSize: '10px', color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase' }}>Mise à jour</p>
                            <p style={{ margin: 0, fontSize: '12px', color: '#475569', fontWeight: 700 }}>
                              {format(new Date(driver.lastUpdate), 'HH:mm:ss', { locale: fr })}
                            </p>
                          </div>
                        </div>

                        {driver.voyageId && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#eef2ff', borderRadius: '10px', padding: '8px 10px' }}>
                            <span style={{ fontSize: '14px' }}>🚚</span>
                            <div>
                              <p style={{ margin: 0, fontSize: '10px', color: '#818cf8', fontWeight: 700, textTransform: 'uppercase' }}>Mission active</p>
                              <p style={{ margin: 0, fontSize: '12px', color: '#4f46e5', fontWeight: 800 }}>
                                {typeof driver.voyageId === 'object' ? driver.voyageId.id_formate || 'En cours' : 'En cours'}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </Popup>
                </Marker>
              );
            })}

          {/* Tracé de l'itinéraire OpenRouteService (ORS) */}
          {selectedVoyage && selectedVoyage.optimizedRoute && selectedVoyage.optimizedRoute.polyline && (
            <Polyline
              positions={decodePolyline(selectedVoyage.optimizedRoute.polyline)}
              color="#6366f1"
              weight={6}
              opacity={0.85}
              dashArray="12, 6"
            />
          )}

          {/* Marqueur du Dépôt Central de départ */}
          {selectedVoyage && (
            <Marker
              position={[depotCoords.lat, depotCoords.lng]}
              icon={L.divIcon({
                className: 'depot-marker',
                html: `
                  <div style="
                    width: 30px; height: 30px; border-radius: 8px;
                    background: #3b82f6; border: 2.5px solid white;
                    box-shadow: 0 4px 12px rgba(0,0,0,0.25);
                    display: flex; align-items: center; justify-content: center;
                    color: white; font-size: 14px;
                  ">
                    🏢
                  </div>
                `,
                iconSize: [30, 30],
                iconAnchor: [15, 15]
              })}
            >
              <Popup>
                <div style={{ fontFamily: 'sans-serif', padding: '4px' }}>
                  <p style={{ margin: '0 0 2px 0', fontWeight: 900, fontSize: '13px', color: '#1e3a8a' }}>🏢 {depotCoords.nom}</p>
                  <p style={{ margin: 0, fontSize: '11px', color: '#64748b' }}>{depotCoords.adresse} (Départ & Retour)</p>
                </div>
              </Popup>
            </Marker>
          )}

          {stopsList && stopsList.length > 0 &&
            stopsList.map((stop, idx) => {
              if (!stop.latitude || !stop.longitude) return null;
              return (
                <Marker
                  key={stop._id || idx}
                  position={[stop.latitude, stop.longitude]}
                  icon={createStopIcon(stop.ordre || (idx + 1), stop.statut)}
                >
                  <Popup>
                    <div style={{ fontFamily: 'sans-serif', minWidth: '180px', padding: '4px' }}>
                      <p style={{ margin: '0 0 4px 0', fontWeight: 900, fontSize: '13px', color: '#0f172a' }}>
                        Arrêt {stop.ordre || (idx + 1)} : {stop.nom || 'Client/PDV'}
                      </p>
                      <p style={{ margin: '0 0 8px 0', fontSize: '11px', color: '#64748b', lineHeight: '1.4' }}>
                        📍 {stop.adresse}
                      </p>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', background: '#f8fafc', borderRadius: '8px', padding: '6px 8px' }}>
                        <span style={{ fontSize: '10px', fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase' }}>ETA Estimée</span>
                        <span style={{ fontSize: '13px', fontWeight: 900, color: '#4f46e5' }}>
                          {stop.plannedArrival ? format(new Date(stop.plannedArrival), 'HH:mm', { locale: fr }) : 'En attente'}
                        </span>
                      </div>
                      <span style={{
                        display: 'block', width: '100%', textAlign: 'center', marginTop: '8px',
                        padding: '4px 0', borderRadius: '6px', fontSize: '10px', fontWeight: 800, textTransform: 'uppercase',
                        background: stop.statut === 'ARRIVE' ? '#d1fae5' : '#fef3c7',
                        color: stop.statut === 'ARRIVE' ? '#065f46' : '#92400e'
                      }}>
                        {stop.statut === 'ARRIVE' ? 'Arrivé' : 'En attente'}
                      </span>
                    </div>
                  </Popup>
                </Marker>
              );
            })
          }

          {/* Custom zoom inside map */}
          <ZoomControls />
        </MapContainer>

        {/* Error overlay */}
        {error && (
          <div className="absolute top-16 left-1/2 -translate-x-1/2 z-[1000] bg-rose-50 border border-rose-200 text-rose-700 px-4 py-2.5 rounded-2xl shadow-lg flex items-center gap-2">
            <ExclamationCircleIcon className="w-5 h-5" />
            <span className="text-sm font-bold">{error}</span>
          </div>
        )}

        {/* Legend */}
        <div className="absolute bottom-6 left-5 z-[1000] bg-white/95 backdrop-blur-md border border-slate-100 px-4 py-3 rounded-2xl shadow-xl flex flex-col gap-2">
          {[
            { color: 'bg-emerald-500', ring: 'ring-emerald-500/20', label: 'Disponible' },
            { color: 'bg-indigo-500',  ring: 'ring-indigo-500/20',  label: 'En livraison' },
            { color: 'bg-slate-300',   ring: 'ring-slate-300/20',   label: 'Hors-ligne' },
          ].map(l => (
            <div key={l.label} className="flex items-center gap-2.5">
              <span className={`h-2.5 w-2.5 rounded-full ${l.color} ring-4 ${l.ring}`}></span>
              <span className="text-[11px] font-bold text-slate-600">{l.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default LiveTrackingTab;
