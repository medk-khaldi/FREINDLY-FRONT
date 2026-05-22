import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const pointsService = {
  getMyPoints: async () => {
    const response = await axios.get(`${API_URL}/points/me`, { withCredentials: true });
    return response.data;
  },

  getAdminStats: async () => {
    const response = await axios.get(`${API_URL}/points/admin/stats`, { withCredentials: true });
    return response.data;
  }
};

export default pointsService;
