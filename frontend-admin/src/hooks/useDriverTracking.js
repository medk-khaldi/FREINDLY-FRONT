import { useState, useEffect, useCallback, useRef } from 'react';
import io from 'socket.io-client';

const SOCKET_URL = process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000';

/**
 * Hook pour gérer le suivi GPS côté chauffeur
 * @param {string} token - Token JWT d'authentification
 * @param {string} voyageId - ID du voyage en cours (optionnel)
 * @param {boolean} active - Si le tracking doit être actif
 */
const useDriverTracking = (token, voyageId, active = false) => {
  const [isTracking, setIsTracking] = useState(false);
  const [gpsStatus, setGpsStatus] = useState('idle'); // idle, active, error, denied
  const [lastPosition, setLastPosition] = useState(null);
  const [error, setError] = useState(null);
  
  const socketRef = useRef(null);
  const watchIdRef = useRef(null);

  const stopTracking = useCallback(() => {
    if (watchIdRef.current) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    setIsTracking(false);
    setGpsStatus('idle');
  }, []);

  const startTracking = useCallback(() => {
    if (!navigator.geolocation) {
      setError("La géolocalisation n'est pas supportée par votre navigateur");
      setGpsStatus('error');
      return;
    }

    // 1. Initialiser le Socket
    const socket = io(SOCKET_URL, {
      ...(token ? { auth: { token } } : {}), // Support optionnel du token
      withCredentials: true,
      transports: ['websocket']
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('🛰️ Driver Socket connected');
      setIsTracking(true);
      setGpsStatus('active');
    });

    socket.on('connect_error', (err) => {
      console.error('❌ Socket connection error:', err.message);
      setError(`Erreur de connexion temps réel: ${err.message}`);
      setGpsStatus('error');
    });

    // 2. Commencer à surveiller la position
    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const newPos = { lat: latitude, lng: longitude };
        
        setLastPosition(newPos);
        setError(null);

        // Envoyer la position au serveur via Socket
        if (socket.connected) {
          socket.emit('driverLocationUpdate', {
            lat: latitude,
            lng: longitude,
            voyageId
          });
        }
      },
      (err) => {
        console.error('📍 GPS Error:', err);
        let msg = "Erreur GPS";
        if (err.code === 1) {
          msg = "Permission GPS refusée";
          setGpsStatus('denied');
        } else {
          setGpsStatus('error');
        }
        setError(msg);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  }, [token, voyageId]);

  useEffect(() => {
    if (active) {
      startTracking();
    } else {
      stopTracking();
    }

    return () => stopTracking();
  }, [active, startTracking, stopTracking]);

  return { isTracking, gpsStatus, lastPosition, error };
};

export default useDriverTracking;
