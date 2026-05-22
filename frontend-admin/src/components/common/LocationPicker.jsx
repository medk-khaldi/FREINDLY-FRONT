import { MapContainer, TileLayer, Marker, useMapEvents, useMap, LayersControl } from 'react-leaflet';
import L from 'leaflet';
import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';

// Fix for default marker icons in Leaflet + React
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconUrl: markerIcon,
    iconRetinaUrl: markerIcon2x,
    shadowUrl: markerShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41], // This ensures the tip of the marker is exactly on the coordinate
    popupAnchor: [1, -34],
    tooltipAnchor: [16, -28],
    shadowSize: [41, 41]
});

/**
 * Sub-component to handle map clicks and marker placement
 */
function LocationMarker({ position, setPosition }) {
    const map = useMap();

    // Fix map rendering issues when used inside modals
    useEffect(() => {
        const timer = setTimeout(() => {
            map.invalidateSize();
        }, 100);
        return () => clearTimeout(timer);
    }, [map]);

    useEffect(() => {
        if (position) {
            map.setView(position, map.getZoom());
        }
    }, [position, map]);

    useMapEvents({
        click(e) {
            setPosition(e.latlng);
        },
    });

    return position === null ? null : (
        <Marker position={position}></Marker>
    );
}

/**
 * Main LocationPicker component with Search, Import and Advanced Map Layers
 */
export default function LocationPicker({ initialPosition, onChange }) {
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

    const defaultCenter = [36.8065, 10.1815]; // Tunisia (Tunis)
    
    const normalizedPosition = initialPosition?.lat ? initialPosition : 
                              (initialPosition?.latitude ? { lat: initialPosition.latitude, lng: initialPosition.longitude } : null);

    const [position, setPosition] = useState(normalizedPosition);
    const [mapCenter, setMapCenter] = useState(normalizedPosition || defaultCenter);
    const [mapStyle, setMapStyle] = useState('google_streets');
    const [searchQuery, setSearchQuery] = useState('');
    const [suggestions, setSuggestions] = useState([]);
    const [isSearching, setIsSearching] = useState(false);
    const [searchMessage, setSearchMessage] = useState(null);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const searchRef = useRef(null);

    // Auto-close suggestions when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (searchRef.current && !searchRef.current.contains(event.target)) {
                setShowSuggestions(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSetPosition = async (latlng) => {
        setPosition(latlng);
        setShowSuggestions(false); // Ensure suggestions close on click/selection
        
        if (onChange) {
            if (latlng) {
                let governorate = '';
                let city = '';
                
                try {
                    const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
                    const response = await axios.get(`${apiUrl}/geocoding/reverse`, {
                        params: { lat: latlng.lat, lon: latlng.lng }
                    });
                    if (response.data) {
                        governorate = response.data.governorate;
                        city = response.data.city;
                    }
                } catch (err) {
                    console.error("Reverse geocoding error:", err);
                }

                onChange({
                    latitude: latlng.lat,
                    longitude: latlng.lng,
                    governorate: governorate,
                    city: city
                });
            } else {
                // Pass empty strings to prevent .toString() crashes in parent components
                onChange({ latitude: "", longitude: "" });
            }
        }
    };

    /**
     * Debounced search for suggestions
     */
    useEffect(() => {
        const query = searchQuery.trim();
        if (query.length < 3) {
            setSuggestions([]);
            setShowSuggestions(false);
            return;
        }

        // Don't autocomplete if it looks like a URL or coordinates
        if (query.includes('http') || /^(-?\d+\.\d+)[,\s]+(-?\d+\.\d+)$/.test(query)) {
            return;
        }

        const timeoutId = setTimeout(async () => {
            setIsSearching(true);
            try {
                const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
                const response = await axios.get(`${apiUrl}/geocoding/search`, {
                    params: { 
                        q: query,
                        lat: mapCenter.lat || mapCenter[0],
                        lon: mapCenter.lng || mapCenter[1]
                    }
                });

                if (response.data && response.data.features) {
                    setSuggestions(response.data.features.slice(0, 5));
                    
                    // Only automatically show if the search bar is focused
                    const isFocused = document.activeElement?.placeholder?.includes("Rechercher");
                    if (isFocused) {
                        setShowSuggestions(true);
                    }
                }
            } catch (error) {
                console.error('Autocomplete error:', error);
            } finally {
                setIsSearching(false);
            }
        }, 400);

        return () => clearTimeout(timeoutId);
    }, [searchQuery, mapCenter]);

    /**
     * Extracts coordinates from a Google Maps URL
     */
    const parseGoogleMapsUrl = (url) => {
        const standardRegex = /@(-?\d+\.\d+),(-?\d+\.\d+)/;
        const match = url.match(standardRegex);
        if (match) return { lat: parseFloat(match[1]), lng: parseFloat(match[2]) };
        
        const queryRegex = /[?&](?:q|query|ll)=(-?\d+\.\d+),(-?\d+\.\d+)/;
        const queryMatch = url.match(queryRegex);
        if (queryMatch) return { lat: parseFloat(queryMatch[1]), lng: parseFloat(queryMatch[2]) };
        
        return null;
    };

    const handleSelectSuggestion = (feature) => {
        const [lng, lat] = feature.geometry.coordinates;
        const name = feature.properties.name || feature.properties.city || feature.properties.street || "Lieu choisi";
        
        handleSetPosition({ lat, lng });
        setSearchQuery(name);
        setSuggestions([]);
        setShowSuggestions(false);
        setSearchMessage({ type: 'success', text: `✅ ${name}` });
    };

    const handleSearch = async (e) => {
        if (e) e.preventDefault();
        const query = searchQuery.trim();
        if (!query) return;

        setShowSuggestions(false);
        setIsSearching(true);
        setSearchMessage(null);

        try {
            // 1. Check for Direct Coordinates (e.g. "36.8, 10.1")
            const coordRegex = /^(-?\d+\.\d+)[,\s]+(-?\d+\.\d+)$/;
            const coordMatch = query.match(coordRegex);
            if (coordMatch) {
                const coords = { lat: parseFloat(coordMatch[1]), lng: parseFloat(coordMatch[2]) };
                handleSetPosition(coords);
                setSearchMessage({ type: 'success', text: '🎯 Coordonnées appliquées !' });
                return;
            }

            // 2. Check for Google Maps URL
            if (query.includes('google.com/maps') || query.includes('maps.app.goo.gl')) {
                const coords = parseGoogleMapsUrl(query);
                if (coords) {
                    handleSetPosition(coords);
                    setSearchMessage({ type: 'success', text: '📍 Importé de Google Maps !' });
                } else {
                    setSearchMessage({ type: 'error', text: '❌ Lien invalide ou sans coordonnées.' });
                }
            } 
            // 3. Manual Search
            else {
                const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
                const response = await axios.get(`${apiUrl}/geocoding/search`, {
                    params: { 
                        q: query,
                        lat: mapCenter.lat || mapCenter[0],
                        lon: mapCenter.lng || mapCenter[1]
                    }
                });

                if (response.data && response.data.features && response.data.features.length > 0) {
                    const feature = response.data.features[0];
                    handleSelectSuggestion(feature);
                } else {
                    setSearchMessage({ type: 'error', text: '🔎 Lieu non trouvé. Essayez d\'être plus précis.' });
                }
            }
        } catch (error) {
            console.error('Search error:', error);
            setSearchMessage({ type: 'error', text: '🌐 Erreur lors de la recherche.' });
        } finally {
            setIsSearching(false);
        }
    };

    /**
     * Helper to stay in sync with map center for proximity bias
     */
    function MapCenterHandler() {
        const map = useMapEvents({
            moveend: () => {
                setMapCenter(map.getCenter());
            },
        });
        return null;
    }

    return (
        <div className="space-y-3">
            {/* Search Bar & Autocomplete */}
            <div className="relative group/search" ref={searchRef}>
                <div className="flex gap-2">
                    <div className="relative flex-1">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            {isSearching ? (
                                <div className="h-4 w-4 border-2 border-brand-500/30 border-t-brand-500 rounded-full animate-spin" />
                            ) : (
                                <svg className="h-4 w-4 text-slate-400 group-focus-within/search:text-brand-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                            )}
                        </div>
                        <input
                            type="text"
                            placeholder="Rechercher (ex: Tunisianet, Mall...)"
                            className="block w-full pl-10 pr-3 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm placeholder-slate-400 focus:ring-2 focus:ring-brand-500 transition-all font-medium shadow-sm hover:border-slate-300 dark:hover:border-slate-600"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            onFocus={() => { if (suggestions.length > 0) setShowSuggestions(true); }}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleSearch();
                                }
                            }}
                        />

                        {/* Suggestions Dropdown */}
                        {showSuggestions && suggestions.length > 0 && (
                            <div className="absolute z-[1000] top-full mt-1.5 left-0 right-0 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                                {suggestions.map((feature, idx) => (
                                    <button
                                        key={idx}
                                        type="button"
                                        onClick={() => handleSelectSuggestion(feature)}
                                        className="w-full px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-700/50 flex items-start gap-3 transition-colors border-b last:border-0 border-slate-100 dark:border-slate-700/50"
                                    >
                                        <div className="mt-0.5 p-1 bg-brand-50 dark:bg-brand-900/30 rounded-md">
                                            <svg className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                            </svg>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
                                                {feature.properties.name || "Lieu sans nom"}
                                            </p>
                                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate font-medium">
                                                {[feature.properties.city, feature.properties.country].filter(Boolean).join(', ')}
                                            </p>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>


            </div>

            {/* Map Container */}
            <div className="h-[340px] w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-soft z-0 relative group">
                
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
                    center={normalizedPosition || defaultCenter} 
                    zoom={13} 
                    style={{ height: '100%', width: '100%' }}
                    scrollWheelZoom={true}
                >
                    <TileLayer 
                        key={mapStyle} // Forces dynamic reload when style changes
                        url={MAP_STYLES[mapStyle].url} 
                        attribution={MAP_STYLES[mapStyle].attribution} 
                        maxZoom={19} 
                    />
                    
                    <MapCenterHandler />
                    <LocationMarker position={position} setPosition={handleSetPosition} />
                </MapContainer>
            </div>

            {/* Legend / Status */}
            <div className="flex items-center justify-between py-2.5 px-3.5 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-100 dark:border-slate-700">
                {position ? (
                    <>
                        <div className="flex items-center gap-2">
                            <span className="h-2 w-2 bg-brand-500 rounded-full animate-pulse"></span>
                            <p className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300">
                                {position.lat.toFixed(6)}, {position.lng.toFixed(6)}
                            </p>
                        </div>
                        <button onClick={() => handleSetPosition(null)} className="text-[10px] font-bold text-rose-500 hover:text-rose-600 uppercase tracking-wider">Réinitialiser</button>
                    </>
                ) : (
                    <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-2">
                        <svg className="w-4 h-4 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        </svg>
                        Aucune position sélectionnée
                    </p>
                )}
            </div>
        </div>
    );
}
