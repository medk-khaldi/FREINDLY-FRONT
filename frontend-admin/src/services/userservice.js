import axios from "axios";

const API_URL = `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/users`;

// 🔹 Récupérer tous les utilisateurs (admin only)
export const getAllUsers = async (withDeleted = false) => {
  const response = await axios.get(`${API_URL}${withDeleted ? '?withDeleted=true' : ''}`, { withCredentials: true });
  return response.data;
};

// 🔹 Supprimer un utilisateur (soft delete)
export const deleteUser = async (userId) => {
  const response = await axios.delete(`${API_URL}/${userId}`, { withCredentials: true });
  return response.data;
};

// 🔹 Restaurer un utilisateur
export const restoreUser = async (userId) => {
  const response = await axios.patch(`${API_URL}/${userId}/restore`, {}, { withCredentials: true });
  return response.data;
};

// 🔹 Créer un utilisateur
export const createUser = async (username, email, password, role) => {
  const response = await axios.post(
    `${API_URL}/create`,
    { username, email, password, role },
    { withCredentials: true }
  );
  return response.data;
};

// 🔹 Assigner un rôle à un utilisateur
export const assignUserRole = async (userId, role) => {
  const response = await axios.patch(
    `${API_URL}/${userId}/assign-role`,
    { role },
    { withCredentials: true }
  );
  return response.data;
};

// 🔹 Mettre à jour un utilisateur
export const updateUser = async (userId, userData) => {
  const response = await axios.put(
    `${API_URL}/${userId}`,
    userData,
    { withCredentials: true }
  );
  return response.data;
};
// 🔹 Mettre à jour la photo de profil
export const updateProfileImage = async (formData) => {
  const response = await axios.put(
    `${API_URL}/profile/image`,
    formData,
    { 
      headers: { 'Content-Type': 'multipart/form-data' },
      withCredentials: true 
    }
  );
  return response.data;
};
