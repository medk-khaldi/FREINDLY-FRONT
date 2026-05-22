import { useState, useEffect } from 'react';
import { trackingService } from '../../services/trackingService';

export default function TrackingMap({ chauffeurs }) {
    const [activePositions, setActivePositions] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        loadActivePositions();
        
        // Actualiser toutes les 30 secondes
        const interval = setInterval(loadActivePositions, 30000);
        return () => clearInterval(interval);
    }, []);

    const loadActivePositions = async () => {
        setLoading(true);
        try {
            console.log('🗺️ [TrackingMap] Loading active positions...');
            const response = await trackingService.getActivePositions();
            // response = { success, count, data: [ DriverTracking documents ] }
            console.log('📊 [TrackingMap] Response:', response);
            
            // Chaque position est un document DriverTracking:
            // { currentLocation: { lat, lng }, lastUpdate, chauffeurId, voyageId, status }
            const positions = response.data || [];
            console.log('📍 [TrackingMap] Positions count:', positions.length);
            setActivePositions(positions);
        } catch (error) {
            console.error('❌ [TrackingMap] Error loading active positions:', error);
            setActivePositions([]);
        } finally {
            setLoading(false);
        }
    };

    const openAllInMaps = () => {
        if (activePositions.length === 0) return;
        
        // Créer une URL Google Maps avec tous les points
        const validPositions = activePositions.filter(p => p.currentLocation?.lat && p.currentLocation?.lng);
        const waypoints = validPositions.map(pos => `${pos.currentLocation.lat},${pos.currentLocation.lng}`).join('|');
        const url = `https://www.google.com/maps/dir/${waypoints}`;
        window.open(url, '_blank');
    };

    // Calcul de la précision moyenne (non disponible dans DriverTracking, on affiche N/A)
    const hasValidLocations = activePositions.filter(p => p.currentLocation?.lat && p.currentLocation?.lng);

    return (
        <div className="bg-white rounded-2xl shadow-soft border border-slate-100 p-6">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-slate-900 flex items-center">
                    🗺️ Carte des chauffeurs actifs
                </h3>
                <div className="flex items-center space-x-3">
                    <div className="flex items-center space-x-2 text-sm text-slate-600">
                        <div className="h-2 w-2 bg-green-500 rounded-full animate-pulse"></div>
                        <span>{activePositions.length} actif{activePositions.length > 1 ? 's' : ''}</span>
                    </div>
                    {hasValidLocations.length > 0 && (
                        <button
                            onClick={openAllInMaps}
                            className="px-3 py-1 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
                        >
                            Voir tout sur Google Maps
                        </button>
                    )}
                </div>
            </div>

            {loading ? (
                <div className="flex justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600"></div>
                </div>
            ) : activePositions.length > 0 ? (
                <div className="space-y-4">
                    {/* Résumé des positions */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="bg-green-50 rounded-lg p-4 text-center">
                            <div className="text-2xl font-bold text-green-700">{activePositions.length}</div>
                            <div className="text-sm text-green-600">Chauffeurs actifs</div>
                        </div>
                        <div className="bg-purple-50 rounded-lg p-4 text-center">
                            <div className="text-2xl font-bold text-purple-700">
                                {activePositions.length > 0
                                    ? `${Math.round((Date.now() - Math.min(...activePositions.map(p => new Date(p.lastUpdate)))) / 60000)}min`
                                    : '--'
                                }
                            </div>
                            <div className="text-sm text-purple-600">Dernière mise à jour</div>
                        </div>
                    </div>

                    {/* Liste des chauffeurs avec positions */}
                    <div className="space-y-2">
                        <h4 className="font-medium text-slate-900">Positions détaillées</h4>
                        {activePositions.map((position) => {
                            // Champs corrects du modèle DriverTracking
                            const lat = position.currentLocation?.lat;
                            const lng = position.currentLocation?.lng;
                            const lastUpd = position.lastUpdate;
                            const username = position.chauffeurId?.utilisateur?.username || 'Chauffeur inconnu';

                            return (
                                <div key={position._id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                                    <div className="flex items-center space-x-3">
                                        <div className="h-3 w-3 bg-green-500 rounded-full animate-pulse"></div>
                                        <div>
                                            <div className="font-medium text-slate-900">{username}</div>
                                            <div className="text-xs text-slate-500">
                                                {lat != null && lng != null ? (
                                                    <>📍 {lat.toFixed(4)}, {lng.toFixed(4)}</>
                                                ) : (
                                                    <span className="text-amber-500">⚠ Position non disponible</span>
                                                )}
                                                {lastUpd && (
                                                    <> • 🕒 {new Date(lastUpd).toLocaleTimeString('fr-FR')}</>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => {
                                            if (lat && lng) {
                                                window.open(`https://www.google.com/maps?q=${lat},${lng}`, '_blank');
                                            }
                                        }}
                                        disabled={!lat || !lng}
                                        className="px-3 py-1 bg-blue-600 text-white text-xs rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                                    >
                                        Carte
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                </div>
            ) : (
                <div className="text-center py-12 text-slate-500">
                    <div className="text-6xl mb-4">🗺️</div>
                    <h4 className="text-lg font-medium text-slate-700 mb-2">Aucun chauffeur actif</h4>
                    <p className="text-sm">Les chauffeurs apparaîtront ici quand ils démarreront le tracking GPS</p>
                </div>
            )}
        </div>
    );
}