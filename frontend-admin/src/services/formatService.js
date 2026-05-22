import axios from 'axios';

const API_URL = `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/formats`;

// Configure axios to include cookies with requests
axios.defaults.withCredentials = true;

// Récupérer tous les formats
export const getAllFormats = async () => {
  const response = await axios.get(API_URL, {
    withCredentials: true
  });
  return response.data;
};

// Créer un nouveau format
export const createFormat = async (formatData) => {
  const response = await axios.post(API_URL, formatData, {
    withCredentials: true
  });
  return response.data;
};

// Mettre à jour un format
export const updateFormat = async (id, formatData) => {
  const response = await axios.put(`${API_URL}/${id}`, formatData, {
    withCredentials: true
  });
  return response.data;
};

// Supprimer un format
export const deleteFormat = async (id) => {
  const response = await axios.delete(`${API_URL}/${id}`, {
    withCredentials: true
  });
  return response.data;
};

// Mettre à jour les lots d'un format
export const updateFormatLots = async (formatId, lots) => {
  const response = await axios.patch(`${API_URL}/${formatId}/lots`, { lots }, {
    withCredentials: true
  });
  return response.data;
};
