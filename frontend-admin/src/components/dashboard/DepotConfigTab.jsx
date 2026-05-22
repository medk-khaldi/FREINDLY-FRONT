import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { BuildingOfficeIcon, MapPinIcon, GlobeAltIcon, SparklesIcon } from '@heroicons/react/24/outline';
import configService from '../../services/configService';

// Standardize Leaflet icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom Icon for Depot Central
const createDepotIcon = () => {
  return L.divIcon({
    className: 'depot-marker-icon',
    html: `
      <div style="
        width: 34px; height: 34px; border-radius: 10px;
        background: #4f46e5; border: 2.5px solid white;
        box-shadow: 0 4px 14px rgba(79, 70, 229, 0.4);
        display: flex; align-items: center; justify-content: center;
        color: white; font-size: 16px;
      ">
        🏢
      </div>
    `,
    iconSize: [34, 34],
    iconAnchor: [17, 17]
  });
};

// Map click listener component
function MapClickHandler({ onMapClick }) {
  useMapEvents({
    click(e) {
      onMapClick(e.latlng.lat, e.latlng.lng);
    }
  });
  return null;
}

export default function DepotConfigTab({ showMessage }) {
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

  const [nom, setNom] = useState('Dépôt Central de Tunis');
  const [adresse, setAdresse] = useState('Tunis, Tunisie');
  const [latitude, setLatitude] = useState(36.8065);
  const [longitude, setLongitude] = useState(10.1815);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [mapStyle, setMapStyle] = useState('google_streets');

  // Load depot configuration from DB on mount
  useEffect(() => {
    const loadConfig = async () => {
      try {
        setIsFetching(true);
        const config = await configService.getConfig('DEPOT_CENTRAL');
        if (config && config.value) {
          setNom(config.value.nom || 'Dépôt Central de Tunis');
          setAdresse(config.value.adresse || 'Tunis, Tunisie');
          setLatitude(Number(config.value.latitude) || 36.8065);
          setLongitude(Number(config.value.longitude) || 10.1815);
        }
      } catch (err) {
        console.error('❌ Failed to fetch depot config:', err);
      } finally {
        setIsFetching(false);
      }
    };
    loadConfig();
  }, []);

  const handleMapClick = (lat, lng) => {
    setLatitude(Number(lat.toFixed(6)));
    setLongitude(Number(lng.toFixed(6)));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!nom.trim() || !adresse.trim()) {
      showMessage('❌ Le nom et l\'adresse sont obligatoires');
      return;
    }
    if (isNaN(latitude) || isNaN(longitude)) {
      showMessage('❌ Coordonnées invalides');
      return;
    }

    try {
      setIsLoading(true);
      await configService.updateConfig({
        key: 'DEPOT_CENTRAL',
        value: {
          nom: nom.trim(),
          adresse: adresse.trim(),
          latitude: Number(latitude),
          longitude: Number(longitude)
        },
        description: 'Coordonnées dynamiques du dépôt central principal'
      });
      showMessage('✨ Configuration du Dépôt Central enregistrée avec succès !');
    } catch (err) {
      console.error('❌ Save error:', err);
      showMessage('❌ Erreur lors de l\'enregistrement de la configuration');
    } finally {
      setIsLoading(false);
    }
  };

  if (isFetching) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-600"></div>
        <p className="mt-4 text-sm font-bold text-slate-500">Chargement de la configuration...</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in">
      {/* Header Info Block */}
      <div className="bg-gradient-to-br from-indigo-600 to-brand-700 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 -mt-8 -mr-8 h-48 w-48 bg-white/10 rounded-full blur-3xl text-indigo-400"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-6">
            <div className="h-16 w-16 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center border border-white/30 shrink-0">
              <BuildingOfficeIcon className="w-10 h-10 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-black tracking-tight">Configuration du Dépôt Central</h2>
              <p className="text-indigo-100 text-sm font-bold opacity-90">Paramétrez le point de départ et de retour par défaut des livraisons</p>
            </div>
          </div>
          <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl px-5 py-3 flex items-center gap-3 self-start md:self-auto">
            <SparklesIcon className="w-5 h-5 text-indigo-200 animate-pulse" />
            <span className="text-xs font-black tracking-wider uppercase text-indigo-100">100% Dynamique</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left column: Form panel */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-800 rounded-3xl p-6 md:p-8 border border-slate-100 dark:border-slate-700/50 shadow-soft flex flex-col justify-between">
          <form onSubmit={handleSave} className="space-y-6">
            <div className="p-4 bg-indigo-50 dark:bg-indigo-900/20 border-l-4 border-indigo-500 rounded-r-xl">
              <p className="text-xs text-indigo-800 dark:text-indigo-300 font-bold leading-relaxed">
                💡 **Astuce PFE :** Vous pouvez taper manuellement les coordonnées ci-dessous, ou **cliquer directement n'importe où sur la carte** de droite pour positionner instantanément votre entrepôt !
              </p>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] px-1">
                  Nom du Dépôt
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <BuildingOfficeIcon className="h-5 w-5 text-slate-400" />
                  </div>
                  <input
                    type="text"
                    className="w-full pl-11 pr-4 py-3.5 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-bold text-slate-900 dark:text-white"
                    placeholder="Ex: Dépôt Central de Tunis"
                    value={nom}
                    onChange={(e) => setNom(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] px-1">
                  Adresse physique
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <MapPinIcon className="h-5 w-5 text-slate-400" />
                  </div>
                  <input
                    type="text"
                    className="w-full pl-11 pr-4 py-3.5 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-bold text-slate-900 dark:text-white"
                    placeholder="Ex: Tunis, Tunisie"
                    value={adresse}
                    onChange={(e) => setAdresse(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] px-1">
                    Latitude
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                      <GlobeAltIcon className="h-4 w-4 text-slate-400" />
                    </div>
                    <input
                      type="number"
                      step="0.000001"
                      className="w-full pl-10 pr-3 py-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-mono font-bold text-sm text-slate-900 dark:text-white"
                      value={latitude}
                      onChange={(e) => setLatitude(Number(e.target.value))}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] px-1">
                    Longitude
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                      <GlobeAltIcon className="h-4 w-4 text-slate-400" />
                    </div>
                    <input
                      type="number"
                      step="0.000001"
                      className="w-full pl-10 pr-3 py-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-mono font-bold text-sm text-slate-900 dark:text-white"
                      value={longitude}
                      onChange={(e) => setLongitude(Number(e.target.value))}
                      required
                    />
                  </div>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-4 py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest rounded-2xl shadow-lg shadow-indigo-600/20 active:scale-[0.98] transition-all disabled:opacity-50"
            >
              {isLoading ? 'Enregistrement...' : 'Enregistrer la Configuration'}
            </button>
          </form>
        </div>

        {/* Right column: Interactive Map picker */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-800 rounded-3xl p-4 border border-slate-100 dark:border-slate-700/50 shadow-soft relative overflow-hidden h-[480px]">
          
          {/* Floating Map Style Selector */}
          <div className="absolute top-6 right-6 z-[1000] bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-3 py-2 rounded-2xl shadow-xl border border-slate-100/80 dark:border-slate-800/85 flex items-center gap-1.5 transition-all">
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
            center={[latitude, longitude]}
            zoom={10}
            scrollWheelZoom={true}
            style={{ height: '100%', width: '100%', borderRadius: '1.25rem', zIndex: 0 }}
          >
            <TileLayer 
              key={mapStyle} // Forces Leaflet to reload when the URL changes
              url={MAP_STYLES[mapStyle].url} 
              attribution={MAP_STYLES[mapStyle].attribution} 
            />
            <MapClickHandler onMapClick={handleMapClick} />
            
            <Marker position={[latitude, longitude]} icon={createDepotIcon()}>
              <Popup>
                <div className="p-1">
                  <h4 className="font-bold text-xs">🏢 {nom}</h4>
                  <p className="text-[10px] text-slate-400 mt-1">{adresse}</p>
                  <p className="text-[9px] font-mono text-indigo-600 mt-0.5">{latitude}, {longitude}</p>
                </div>
              </Popup>
            </Marker>
          </MapContainer>
        </div>
      </div>
    </div>
  );
}
