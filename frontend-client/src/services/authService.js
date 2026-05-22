import axios from "axios";

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
const CLIENT_AUTH_URL = `${API_BASE}/client/auth`;

// Login client (Marketplace)
export const login = async (email, password) => {
  try {
    const response = await axios.post(`${CLIENT_AUTH_URL}/login`, { email, password });
    return response.data;
  } catch (err) {
    throw err;
  }
};

// Register client
export const register = async (userData) => {
  try {
    const response = await axios.post(`${CLIENT_AUTH_URL}/register`, userData);
    return response.data;
  } catch (err) {
    throw err;
  }
};

// Verify email
export const verifyEmail = async (email, code) => {
  try {
    const response = await axios.post(`${CLIENT_AUTH_URL}/verify-email`, { email, code });
    return response.data;
  } catch (err) {
    throw err;
  }
};

// Resend verification code
export const resendCode = async (email) => {
  try {
    const response = await axios.post(`${CLIENT_AUTH_URL}/resend-code`, { email });
    return response.data;
  } catch (err) {
    throw err;
  }
};

// Register PDV
export const registerPDV = async (userData) => {
  try {
    const response = await axios.post(`${API_BASE}/pdv/auth/register`, userData);
    return response.data;
  } catch (err) {
    throw err;
  }
};

// Obtenir l'utilisateur client actuel via session (Cookie)
export const getMe = async () => {
  try {
    const response = await axios.get(`${CLIENT_AUTH_URL}/me`);
    return response.data;
  } catch (err) {
    return null;
  }
};

// Logout client
export const logout = async () => {
  try {
    await axios.post(`${CLIENT_AUTH_URL}/logout`);
  } catch (error) {
    console.error("Erreur logout client:", error);
  }
};

// Forgot Password
export const forgotPassword = async (email) => {
  try {
    const response = await axios.post(`${CLIENT_AUTH_URL}/forgot-password`, { email });
    return response.data;
  } catch (err) {
    throw err;
  }
};

// Verify Reset Code
export const verifyResetCode = async (email, code) => {
  try {
    const response = await axios.post(`${CLIENT_AUTH_URL}/verify-reset-code`, { email, code });
    return response.data;
  } catch (err) {
    throw err;
  }
};

// Reset Password
export const resetPassword = async (email, code, newPassword) => {
  try {
    const response = await axios.post(`${CLIENT_AUTH_URL}/reset-password`, { email, code, newPassword });
    return response.data;
  } catch (err) {
    throw err;
  }
};

// Obtenir le profil client
export const getProfile = async () => {
  const response = await axios.get(`${CLIENT_AUTH_URL}/profile`);
  return response.data;
};

// Mettre à jour le profil client
export const updateProfile = async (profileData) => {
  const response = await axios.put(`${CLIENT_AUTH_URL}/profile`, profileData);
  return response.data;
};

// Mettre à jour le panier dans la BD
export const updateCart = async (cartItems) => {
  const response = await axios.put(`${CLIENT_AUTH_URL}/cart`, { cartItems });
  return response.data;
};
