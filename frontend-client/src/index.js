import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import 'leaflet/dist/leaflet.css';
import App from './App';
import reportWebVitals from './reportWebVitals';
import axios from 'axios';

// Config globale Axios pour Cookies
axios.defaults.withCredentials = true;

// Intercepteur global de réponses Axios pour des messages d'erreur clairs et conviviaux
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      if (error.response.status === 429) {
        // Trop de requêtes (Rate limit)
        error.message = error.response.data?.message || "Trop de requêtes effectuées, veuillez réessayer plus tard.";
      } else if (error.response.data?.message) {
        // Message d'erreur spécifique envoyé par le backend
        error.message = error.response.data.message;
      } else if (error.response.data?.error) {
        error.message = error.response.data.error;
      }
    } else if (error.request) {
      // Le serveur n'a pas répondu
      error.message = "Impossible de contacter le serveur. Veuillez vérifier votre connexion.";
    }
    return Promise.reject(error);
  }
);

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

reportWebVitals();
