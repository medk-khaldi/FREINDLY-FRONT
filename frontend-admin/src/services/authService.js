import axios from "axios";

const API_URL = (process.env.REACT_APP_API_URL?.endsWith('/api') ? process.env.REACT_APP_API_URL : (process.env.REACT_APP_API_URL || 'http://localhost:5000/api')) + '/auth';

// 🔹 Login normal
export const login = async (email, password) => {
  try {
    const response = await axios.post(`${API_URL}/login`, { email, password });

    if (response.data.user) {
      // ✅ Sécurité : Ne plus rien stocker dans localStorage (HttpOnly cookie uniquement)
      // On efface d'anciennes traces éventuelles
      localStorage.removeItem("user");
      localStorage.removeItem("token");
      
      // Réinitialiser les onglets actifs lors de la connexion
      localStorage.removeItem('responsableDashboard_activeTab');
      localStorage.removeItem('chauffeurDashboard_activeTab');
      localStorage.removeItem('adminDashboard_activeTab');
    }

    return response.data;
  } catch (err) {
    throw err;
  }
};

// 🔹 Login admin / superviseur
export const loginAdmin = async (email, password) => {
  try {
    const response = await axios.post(`${API_URL}/login-admin`, { email, password });

    if (response.data.user) {
      // ✅ Sécurité : Ne plus rien stocker dans localStorage
      localStorage.removeItem("user");
      localStorage.removeItem("token");
      
      // Réinitialiser les onglets actifs lors de la connexion
      localStorage.removeItem('responsableDashboard_activeTab');
      localStorage.removeItem('chauffeurDashboard_activeTab');
      localStorage.removeItem('adminDashboard_activeTab');
    }

    return response.data;
  } catch (err) {
    throw err;
  }
};

// 🔹 Obtenir l'utilisateur actuel via session (Cookie)
export const getMe = async () => {
  try {
    const response = await axios.get(`${API_URL}/me`);
    return response.data;
  } catch (err) {
    return null;
  }
};

// 🔹 Register
export const register = async (username, email, password, role = null) => {
  try {
    const response = await axios.post(`${API_URL}/register`, { username, email, password, role });
    return response.data;
  } catch (err) {
    throw err;
  }
};

// 🔹 Logout
export const logout = async () => {
  try {
    await axios.post(`${API_URL}/logout`);
  } catch (error) {
    console.error("Erreur lors du logout cote serveur", error);
  } finally {
    // ✅ Nettoyage radical du localStorage
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    localStorage.removeItem('responsableDashboard_activeTab');
    localStorage.removeItem('chauffeurDashboard_activeTab');
    localStorage.removeItem('adminDashboard_activeTab');
  }
};

// 🔹 Fonction legacy pour compatibilité (sera remplacée par useAuth)
export const getCurrentUser = () => {
  // On ne peut plus obtenir l'utilisateur de manière synchrone via localStorage
  // Pour éviter des cassures massives immédiates, on simule une réponse vide
  // Les composants devront migrer vers getMe() ou un AuthProvider
  return null;
};
