import React from 'react';

const TrackingStatus = ({ 
    trackingActive, 
    currentVoyageTracked, 
    onStartTracking, 
    onStopTracking, 
    voyageId,
    lastPosition,
    error 
}) => {
    if (!trackingActive) {
        return (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                        <div className="h-3 w-3 bg-slate-400 rounded-full"></div>
                        <div>
                            <p className="text-sm font-medium text-slate-700">GPS Inactif</p>
                            <p className="text-xs text-slate-500">Tracking GPS désactivé</p>
                        </div>
                    </div>
                    {voyageId && (
                        <button
                            onClick={() => onStartTracking(voyageId)}
                            className="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors"
                        >
                            Démarrer GPS
                        </button>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                    <div className="h-3 w-3 bg-green-500 rounded-full animate-pulse"></div>
                    <div>
                        <p className="text-sm font-medium text-green-800">GPS Actif</p>
                        <div className="flex items-center space-x-2 text-xs text-green-600">
                            {lastPosition && (
                                <>
                                    <span>📍 {lastPosition.lat?.toFixed(4)}, {lastPosition.lng?.toFixed(4)}</span>
                                    {lastPosition.accuracy && (
                                        <span>• ±{Math.round(lastPosition.accuracy)}m</span>
                                    )}
                                    {lastPosition.time && (
                                        <span>• {lastPosition.time.toLocaleTimeString('fr-FR')}</span>
                                    )}
                                </>
                            )}
                            {!lastPosition && <span>En attente de position...</span>}
                        </div>
                        {error && (
                            <div className="mt-1 text-xs text-amber-600 bg-amber-50 px-2 py-1 rounded">
                                ⚠ {error}
                            </div>
                        )}
                    </div>
                </div>
                <button
                    onClick={onStopTracking}
                    className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 transition-colors"
                >
                    Arrêter GPS
                </button>
            </div>
        </div>
    );
};

export default TrackingStatus;