import { useState, useEffect, useRef, useCallback } from 'react';
import io from 'socket.io-client';
import axios from 'axios';

const SOCKET_URL = process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000';
const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

/**
 * Hook pour les superviseurs pour suivre tous les chauffeurs en temps réel
 */
const useSupervisorTracking = () => {
  const [drivers, setDrivers] = useState({}); // { [chauffeurId]: trackingData }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const socketRef = useRef(null);

  // 1. Charger l'état initial (tous les chauffeurs actifs)
  const fetchActiveDrivers = useCallback(async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_URL}/driver-tracking/active`, {
        withCredentials: true
      });
      
      const initialDrivers = {};
      response.data.forEach(d => {
        initialDrivers[d.chauffeurId._id] = d;
      });
      
      setDrivers(initialDrivers);
      setError(null);
    } catch (err) {
      console.error('❌ Error fetching active drivers:', err);
      setError("Impossible de charger les chauffeurs actifs");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchActiveDrivers();

    // 2. Initialiser le Socket
    const socket = io(SOCKET_URL, {
      withCredentials: true,
      transports: ['websocket']
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('📡 Supervisor Socket connected');
    });

    // Recevoir la liste initiale via Socket (plus frais que l'API)
    socket.on('initialDrivers', (driversArray) => {
      console.log('📊 Received initial drivers list:', driversArray);
      const initialDrivers = {};
      driversArray.forEach(d => {
        if (d.chauffeurId?._id) {
          initialDrivers[d.chauffeurId._id] = d;
        }
      });
      setDrivers(prev => ({ ...prev, ...initialDrivers }));
    });

    // Écouter les mises à jour de position
    socket.on('updateDriverLocation', (data) => {
      console.log('📍 Received driver update:', data);
      setDrivers(prev => ({
        ...prev,
        [data.chauffeurId]: {
          ...(prev[data.chauffeurId] || {}),
          chauffeurId: prev[data.chauffeurId]?.chauffeurId || { _id: data.chauffeurId },
          currentLocation: data.location,
          lastUpdate: data.lastUpdate,
          voyageId: data.voyageId,
          status: 'online',
          speed: data.speed || 0,
          heading: data.heading || 0,
          isOffRoute: data.isOffRoute || false,
          deviationDistance: data.deviationDistance || 0
        }
      }));
    });

    // Écouter les chauffeurs qui passent en ligne
    socket.on('driverOnline', (data) => {
      console.log('🟢 Driver online:', data);
      const cId = data.chauffeurId?._id || data.chauffeurId;
      if (!cId) return;

      setDrivers(prev => ({
        ...prev,
        [cId]: {
          ...(prev[cId] || {}),
          chauffeurId: data.chauffeurId,
          status: 'online',
          utilisateurId: data.utilisateurId,
          voyageId: data.voyageId
        }
      }));
    });

    // Écouter les chauffeurs qui passent hors-ligne
    socket.on('driverOffline', (data) => {
      console.log('🔴 Driver offline:', data);
      setDrivers(prev => ({
        ...prev,
        [data.chauffeurId]: {
          ...(prev[data.chauffeurId] || {}),
          status: 'offline'
        }
      }));
    });

    socket.on('connect_error', (err) => {
      console.error('❌ Supervisor Socket connection error:', err.message);
      setError(`Erreur de connexion temps réel: ${err.message}`);
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [fetchActiveDrivers]);

  return { drivers, loading, error, refresh: fetchActiveDrivers };
};

export default useSupervisorTracking;
