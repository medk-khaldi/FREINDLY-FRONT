import axios from 'axios';

const API_URL = `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/favoris`;

const favorisService = {
  toggleFavori: async (produitId) => {
    const response = await axios.post(`${API_URL}/toggle`, { produitId }, { withCredentials: true });
    return response.data;
  },

  getFavoris: async () => {
    const response = await axios.get(API_URL, { withCredentials: true });
    return response.data;
  }
};

export default favorisService;
