import { useEffect, useRef, useCallback } from 'react';
import io from 'socket.io-client';

const SOCKET_URL = process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000';

// Debounce delay in ms — groups rapid events into a single handler call
const DEBOUNCE_MS = 1000;

/**
 * Hook to manage real-time updates for the admin and warehouse manager dashboards.
 * Includes built-in debounce: if 50 orders arrive in 1 second, the handler
 * fires only ONCE after the burst, not 50 times.
 * @param {Object} eventHandlers - Map of socket event names to callback functions.
 */
const useDashboardSocket = (eventHandlers = {}) => {
  const socketRef = useRef(null);
  const handlersRef = useRef(eventHandlers);
  const debounceTimers = useRef({});

  // Keep handlers up-to-date without triggering useEffect reconnection
  useEffect(() => {
    handlersRef.current = eventHandlers;
  }, [eventHandlers]);

  useEffect(() => {
    // Connect to the /dashboard namespace
    const socket = io(`${SOCKET_URL}/dashboard`, {
      withCredentials: true,
      transports: ['websocket'],
      query: { tokenType: 'staff' }
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('📡 Dashboard Socket connected successfully');
    });

    socket.on('connect_error', (err) => {
      console.error('❌ Dashboard Socket connection error:', err.message);
    });

    // Define listeners wrapper that delegates to the latest handlers
    const eventNames = [
      'new_order',
      'order_status_changed',
      'new_delivery',
      'delivery_status_changed',
      'voyage_created',
      'voyage_started',
      'voyage_finished',
      'voyage_cancelled',
      'voyage_updated',
      'voyage_assigned'
    ];

    eventNames.forEach((eventName) => {
      socket.on(eventName, (...args) => {
        const handler = handlersRef.current[eventName];
        if (handler && typeof handler === 'function') {
          // Clear any pending debounce timer for this event type
          if (debounceTimers.current[eventName]) {
            clearTimeout(debounceTimers.current[eventName]);
          }
          // Set a new debounce timer — handler fires only after DEBOUNCE_MS of silence
          debounceTimers.current[eventName] = setTimeout(() => {
            console.log(`🔔 Socket Event (debounced): ${eventName}`);
            handler(...args);
            delete debounceTimers.current[eventName];
          }, DEBOUNCE_MS);
        }
      });
    });

    // Cleanup on unmount
    return () => {
      // Clear all debounce timers
      Object.values(debounceTimers.current).forEach(clearTimeout);
      debounceTimers.current = {};
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, []); // Reconnects only on mount/unmount

  return socketRef;
};

export default useDashboardSocket;
