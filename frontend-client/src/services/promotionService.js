import axios from 'axios';

const API_URL = `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/promotions`;

const promotionService = {
  createPromotion: async (promoData) => {
    const response = await axios.post(API_URL, promoData, { withCredentials: true });
    return response.data;
  },

  getAllPromotions: async () => {
    const response = await axios.get(API_URL, { withCredentials: true });
    return response.data;
  },

  deletePromotion: async (id) => {
    const response = await axios.delete(`${API_URL}/${id}`, { withCredentials: true });
    return response.data;
  },

  toggleStatus: async (id) => {
    const response = await axios.patch(`${API_URL}/${id}/toggle`, {}, { withCredentials: true });
    return response.data;
  },
  
  updatePromotion: async (id, promoData) => {
    const response = await axios.put(`${API_URL}/${id}`, promoData, { withCredentials: true });
    return response.data;
  }
};

export default promotionService;
