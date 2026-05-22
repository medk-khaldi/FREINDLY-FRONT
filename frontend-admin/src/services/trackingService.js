import axios from 'axios';

const API_URL = `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/driver-tracking`;

// Service pour le tracking GPS des chauffeurs
export const trackingService = {
    // Démarrer le tracking GPS
    startTracking: (chauffeurId, onPositionUpdate, onTrackingStopped) => {
        console.log('🚀 [TRACKING] Démarrage du tracking GPS');
        console.log(`   Chauffeur ID: ${chauffeurId}`);
        
        if (!navigator.geolocation) {
            console.error('❌ [TRACKING] Géolocalisation non supportée');
            throw new Error('La géolocalisation n\'est pas supportée par ce navigateur');
        }

        const options = {
            enableHighAccuracy: true,
            timeout: 15000, // Augmenté à 15 secondes
            maximumAge: 0 // Toujours demander une position fraîche (pas de cache)
        };

        console.log('⚙️ [TRACKING] Configuration GPS:', options);

        let consecutiveErrors = 0;
        const maxConsecutiveErrors = 3;

        // Fonction pour obtenir et envoyer la position
        const sendCurrentPosition = async () => {
            console.log('📡 [TRACKING] Demande de position GPS...');
            
            navigator.geolocation.getCurrentPosition(
                async (position) => {
                    consecutiveErrors = 0; // Reset du compteur d'erreurs
                    
                    const positionData = {
                        chauffeurId,
                        lat: position.coords.latitude,
                        lng: position.coords.longitude,
                        time: new Date(),
                        accuracy: position.coords.accuracy
                    };
                    
                    console.log('📍 [TRACKING] Position obtenue:', {
                        lat: positionData.lat.toFixed(6),
                        lng: positionData.lng.toFixed(6),
                        accuracy: `${positionData.accuracy}m`,
                        time: positionData.time.toLocaleTimeString('fr-FR')
                    });
                    
                    try {
                        // Envoyer au serveur
                        const result = await trackingService.sendPosition(positionData);
                        
                        // Vérifier si le serveur demande l'arrêt du tracking
                        if (result.shouldStopTracking) {
                            console.log('🛑 [TRACKING] Arrêt automatique du tracking demandé par le serveur');
                            clearInterval(trackingInterval);
                            if (onTrackingStopped) {
                                onTrackingStopped(result.message || 'Voyage terminé - tracking arrêté automatiquement');
                            }
                            return;
                        }
                        
                        // Callback pour l'interface
                        if (onPositionUpdate) {
                            onPositionUpdate({ ...positionData, success: true });
                        }
                    } catch (error) {
                        console.error('❌ [TRACKING] Erreur envoi position:', error.message);
                        consecutiveErrors++;
                        
                        // Si trop d'erreurs consécutives, arrêter le tracking
                        if (consecutiveErrors >= maxConsecutiveErrors) {
                            console.error('🛑 [TRACKING] Trop d\'erreurs consécutives, arrêt du tracking');
                            clearInterval(trackingInterval);
                            if (onTrackingStopped) {
                                onTrackingStopped(`Erreur de communication: ${error.message}`);
                            }
                            return;
                        }
                        
                        // Signaler l'erreur mais continuer le tracking
                        if (onPositionUpdate) {
                            onPositionUpdate({ 
                                ...positionData, 
                                error: true, 
                                errorMessage: error.message 
                            });
                        }
                    }
                },
                (error) => {
                    console.error('❌ [TRACKING] Erreur géolocalisation:', {
                        code: error.code,
                        message: error.message
                    });
                    
                    consecutiveErrors++;
                    
                    let errorMessage = 'Erreur GPS inconnue';
                    switch (error.code) {
                        case error.PERMISSION_DENIED:
                            errorMessage = 'Permission GPS refusée';
                            break;
                        case error.POSITION_UNAVAILABLE:
                            errorMessage = 'Position GPS indisponible';
                            break;
                        case error.TIMEOUT:
                            errorMessage = 'Timeout GPS';
                            break;
                    }
                    
                    // Si trop d'erreurs GPS consécutives, arrêter le tracking
                    if (consecutiveErrors >= maxConsecutiveErrors) {
                        console.error('🛑 [TRACKING] Trop d\'erreurs GPS consécutives, arrêt du tracking');
                        clearInterval(trackingInterval);
                        if (onTrackingStopped) {
                            onTrackingStopped(`Erreur GPS: ${errorMessage}`);
                        }
                        return;
                    }
                    
                    // Signaler l'erreur GPS
                    if (onPositionUpdate) {
                        onPositionUpdate({ 
                            error: true, 
                            errorMessage: errorMessage,
                            gpsError: true
                        });
                    }
                },
                options
            );
        };

        // Première position immédiate
        sendCurrentPosition();

        // Puis envoyer la position toutes les 30 secondes
        const trackingInterval = setInterval(sendCurrentPosition, 30000);

        console.log('✅ [TRACKING] Tracking démarré avec succès');
        console.log('   Fréquence: toutes les 30 secondes');
        console.log('   Gestion d\'erreurs: arrêt après 3 erreurs consécutives');
        
        return trackingInterval;
    },

    // Arrêter le tracking
    stopTracking: (trackingInterval) => {
        console.log('🛑 [TRACKING] Arrêt du tracking GPS');
        if (trackingInterval) {
            clearInterval(trackingInterval);
            console.log('✅ [TRACKING] Tracking arrêté avec succès');
        } else {
            console.log('⚠️ [TRACKING] Aucun tracking actif à arrêter');
        }
    },

    // Envoyer la position au serveur
    sendPosition: async (positionData) => {
        try {
            console.log('📤 [TRACKING] Envoi position au serveur:', {
                chauffeurId: positionData.chauffeurId,
                coords: `${positionData.lat.toFixed(6)}, ${positionData.lng.toFixed(6)}`,
                accuracy: `${positionData.accuracy}m`,
                time: positionData.time.toLocaleTimeString('fr-FR')
            });
            
            const response = await axios.post(`${API_URL}/position`, positionData, {
                withCredentials: true,
                timeout: 10000 // Timeout de 10 secondes
            });
            
            console.log('✅ [TRACKING] Position envoyée avec succès:', response.data.message);
            
            // Vérifier si le serveur demande l'arrêt du tracking
            if (response.data.stopTracking) {
                console.log('🛑 [TRACKING] Serveur demande l\'arrêt du tracking:', response.data.message);
                return { ...response.data, shouldStopTracking: true };
            }
            
            return response.data;
        } catch (error) {
            console.error('❌ [TRACKING] Erreur envoi position:', {
                status: error.response?.status,
                message: error.response?.data?.message || error.message,
                code: error.code
            });
            
            // Distinguer les types d'erreurs
            if (error.code === 'ECONNABORTED') {
                throw new Error('Timeout - Vérifiez votre connexion internet');
            } else if (error.response?.status === 401) {
                throw new Error('Session expirée - Veuillez vous reconnecter');
            } else if (error.response?.status === 400) {
                throw new Error(error.response.data.message || 'Données GPS invalides');
            } else if (!navigator.onLine) {
                throw new Error('Pas de connexion internet');
            } else {
                throw new Error(error.response?.data?.message || 'Erreur de communication avec le serveur');
            }
        }
    },

    // Obtenir la position actuelle une seule fois
    getCurrentPosition: () => {
        console.log('📍 [TRACKING] Demande position actuelle...');
        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                console.error('❌ [TRACKING] Géolocalisation non supportée');
                reject(new Error('Géolocalisation non supportée'));
                return;
            }

            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const posData = {
                        lat: position.coords.latitude,
                        lng: position.coords.longitude,
                        accuracy: position.coords.accuracy
                    };
                    console.log('✅ [TRACKING] Position actuelle obtenue:', {
                        lat: posData.lat.toFixed(6),
                        lng: posData.lng.toFixed(6),
                        accuracy: `${posData.accuracy}m`
                    });
                    resolve(posData);
                },
                (error) => {
                    console.error('❌ [TRACKING] Erreur position actuelle:', error.message);
                    reject(error);
                },
                {
                    enableHighAccuracy: true,
                    timeout: 10000,
                    maximumAge: 60000
                }
            );
        });
    },

    // Obtenir les positions d'un chauffeur
    getChauffeurPositions: async (chauffeurId, options = {}) => {
        try {
            console.log('📊 [TRACKING] Récupération positions chauffeur:', chauffeurId);
            
            const params = new URLSearchParams();
            if (options.limit) params.append('limit', options.limit);
            if (options.startDate) params.append('startDate', options.startDate);
            if (options.endDate) params.append('endDate', options.endDate);

            const response = await axios.get(`${API_URL}/chauffeur/${chauffeurId}?${params}`, {
                withCredentials: true,
                timeout: 15000 // Augmenté à 15 secondes
            });
            
            console.log(`✅ [TRACKING] ${response.data.count || 0} position(s) récupérée(s)`);
            return response.data;
        } catch (error) {
            console.error('❌ [TRACKING] Erreur récupération positions:', error.response?.data?.message || error.message);
            
            // Retourner une structure vide plutôt qu'une erreur pour éviter les crashes
            if (error.code === 'ECONNABORTED') {
                console.log('⚠️ [TRACKING] Timeout - retour de données vides');
                return { success: false, count: 0, data: [], message: 'Timeout de récupération' };
            }
            
            return { success: false, count: 0, data: [], message: error.response?.data?.message || 'Erreur de récupération' };
        }
    },

    // Obtenir la dernière position d'un chauffeur
    getLastPosition: async (chauffeurId) => {
        try {
            console.log('📍 [TRACKING] Récupération dernière position chauffeur:', chauffeurId);
            
            const response = await axios.get(`${API_URL}/chauffeur/${chauffeurId}/last`, {
                withCredentials: true,
                timeout: 10000
            });
            
            console.log('✅ [TRACKING] Dernière position récupérée');
            return response.data;
        } catch (error) {
            if (error.response?.status === 404) {
                console.log('ℹ️ [TRACKING] Aucune position trouvée pour ce chauffeur');
                return { success: false, message: 'Aucune position trouvée' };
            }
            console.error('❌ [TRACKING] Erreur dernière position:', error.response?.data?.message || error.message);
            throw new Error(error.response?.data?.message || 'Erreur lors de la récupération de la dernière position');
        }
    },

    // Obtenir toutes les positions actives
    getActivePositions: async () => {
        try {
            console.log('🌍 [TRACKING] Récupération positions actives...');
            
            const response = await axios.get(`${API_URL}/active`, {
                withCredentials: true,
                timeout: 15000
            });
            
            // Le backend renvoie un tableau direct, pas { data: [] }
            const data = Array.isArray(response.data) ? response.data : (response.data?.data || []);
            console.log(`✅ [TRACKING] ${data.length} chauffeur(s) actif(s) trouvé(s)`);
            return { success: true, count: data.length, data };
        } catch (error) {
            console.error('❌ [TRACKING] Erreur positions actives:', error.response?.data?.message || error.message);
            
            if (error.code === 'ECONNABORTED') {
                console.log('⚠️ [TRACKING] Timeout - retour de données vides');
                return { success: false, count: 0, data: [], message: 'Timeout de récupération' };
            }
            
            return { success: false, count: 0, data: [], message: error.response?.data?.message || 'Erreur de récupération' };
        }
    },

    // Ouvrir Google Maps avec navigation
    openGoogleMaps: (destination, origin = null) => {
        let url = 'https://www.google.com/maps/dir/';
        
        if (origin) {
            url += `${origin.lat},${origin.lng}/`;
        }
        
        url += encodeURIComponent(destination);
        
        window.open(url, '_blank');
    }
};

export default trackingService;