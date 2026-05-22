import axios from 'axios';

const API_URL = `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/avis`;

const avisService = {
  // Public
  getByProduct: async (produitId, sort = 'recent') => {
    const response = await axios.get(`${API_URL}/produit/${produitId}?sort=${sort}`);
    return response.data;
  },

  getStats: async (produitId) => {
    const response = await axios.get(`${API_URL}/produit/${produitId}/stats`);
    return response.data;
  },

  // Protected
  getMyReview: async (produitId) => {
    const response = await axios.get(`${API_URL}/produit/${produitId}/mine`, { withCredentials: true });
    return response.data;
  },

  create: async (data) => {
    const response = await axios.post(API_URL, data, { withCredentials: true });
    return response.data;
  },

  update: async (id, data) => {
    const response = await axios.put(`${API_URL}/${id}`, data, { withCredentials: true });
    return response.data;
  },

  delete: async (id) => {
    const response = await axios.delete(`${API_URL}/${id}`, { withCredentials: true });
    return response.data;
  }
};

export default avisService;
