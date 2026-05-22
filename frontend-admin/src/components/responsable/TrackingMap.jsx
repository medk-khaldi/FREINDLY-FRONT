import React, { useState, useEffect } from 'react';
import trackingService from '../../services/trackingService';

const TrackingMap = () => {
    const [activePositions, setActivePositions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [lastUpdate, setLastUpdate] = useState(null);

    const loadActivePositions = async () => {
        try {
            setError(null);
            const response = await trackingService.getActivePositions();
            // response = { success, count, data: [ DriverTracking documents ] }
            setActivePositions(response.data || []);
            setLastUpdate(new Date());
        } catch (err) {
            console.error('Erreur chargement positions:', err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        // Charger les positions initiales
        loadActivePositions();

        // Actualiser toutes les 30 secondes
        const interval = setInterval(loadActivePositions, 30000);

        return () => clearInterval(interval);
    }, []);

    // position = DriverTracking document: { currentLocation: { lat, lng }, lastUpdate, chauffeurId, status }
    const openInMaps = (position) => {
        const lat = position.currentLocation?.lat;
        const lng = position.currentLocation?.lng;
        if (!lat || !lng) return;
        const url = `https://www.google.com/maps?q=${lat},${lng}`;
        window.open(url, '_blank');
    };

    const getTimeAgo = (timestamp) => {
        const now = new Date();
        const time = new Date(timestamp);
        const diffMs = now - time;
        const diffMins = Math.floor(diffMs / (1000 * 60));
        
        if (diffMins < 1) return 'À l\'instant';
        if (diffMins < 60) return `Il y a ${diffMins} min`;
        
        const diffHours = Math.floor(diffMins / 60);
        return `Il y a ${diffHours}h ${diffMins % 60}min`;
    };

    const getStatusColor = (timestamp) => {
        const now = new Date();
        const time = new Date(timestamp);
        const diffMins = Math.floor((now - time) / (1000 * 60));
        
        if (diffMins < 5) return 'bg-green-500'; // Très récent
        if (diffMins < 15) return 'bg-yellow-500'; // Récent
        return 'bg-red-500'; // Ancien
    };

    if (loading) {
        return (
            <div className="bg-white rounded-xl shadow-soft p-6">
                <div className="flex items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    <span className="ml-3 text-slate-600">Chargement des positions GPS...</span>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-xl shadow-soft">
            {/* Header */}
            <div className="p-6 border-b border-slate-100">
                <div className="flex items-center justify-between">
                    <div>
                        <h3 className="text-lg font-semibold text-slate-900">Tracking GPS Chauffeurs</h3>
                        <p className="text-sm text-slate-500">
                            {activePositions.length} chauffeur(s) actif(s)
                            {lastUpdate && (
                                <span className="ml-2">• Mis à jour {lastUpdate.toLocaleTimeString('fr-FR')}</span>
                            )}
                        </p>
                    </div>
                    <button
                        onClick={loadActivePositions}
                        className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
                        disabled={loading}
                    >
                        🔄 Actualiser
                    </button>
                </div>
            </div>

            {/* Content */}
            <div className="p-6">
                {error && (
                    <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                        <div className="flex items-center">
                            <svg className="w-5 h-5 text-red-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <span className="text-red-700 text-sm">{error}</span>
                        </div>
                    </div>
                )}

                {activePositions.length === 0 ? (
                    <div className="text-center py-12">
                        <div className="text-slate-400 text-6xl mb-4">📍</div>
                        <h4 className="text-lg font-medium text-slate-900 mb-2">Aucun chauffeur actif</h4>
                        <p className="text-slate-500">Aucune position GPS récente détectée</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {activePositions.map((position, index) => {
                            // Données du modèle DriverTracking
                            const lat = position.currentLocation?.lat;
                            const lng = position.currentLocation?.lng;
                            const lastUpd = position.lastUpdate;
                            const username = position.chauffeurId?.utilisateur?.username || 'Chauffeur inconnu';
                            const voyage = position.voyageId;

                            return (
                                <div key={position._id || index} className="border border-slate-200 rounded-lg p-4 hover:bg-slate-50 transition-colors">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center space-x-4">
                                            {/* Status Indicator */}
                                            <div className={`h-3 w-3 rounded-full ${getStatusColor(lastUpd)}`}></div>
                                            
                                            {/* Chauffeur Info */}
                                            <div>
                                                <h4 className="font-medium text-slate-900">{username}</h4>
                                                <div className="text-sm text-slate-500 space-y-1">
                                                    <div className="flex items-center space-x-4">
                                                        {lat != null && lng != null ? (
                                                            <span>📍 {lat.toFixed(6)}, {lng.toFixed(6)}</span>
                                                        ) : (
                                                            <span className="text-amber-500">⚠ Position non disponible</span>
                                                        )}
                                                    </div>
                                                    <div className="flex items-center space-x-4">
                                                        <span>🕒 {getTimeAgo(lastUpd)}</span>
                                                        {voyage && (
                                                            <span>🚛 Voyage {typeof voyage === 'object' ? (voyage.id_formate || voyage.statut) : voyage}</span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Actions */}
                                        <div className="flex items-center space-x-2">
                                            <button
                                                onClick={() => openInMaps(position)}
                                                disabled={!lat || !lng}
                                                className="px-3 py-2 bg-blue-100 text-blue-700 text-sm font-medium rounded-lg hover:bg-blue-200 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                                                title="Voir sur Google Maps"
                                            >
                                                🗺️ Maps
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
};

export default TrackingMap;