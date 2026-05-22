import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const pdvStatsService = {
  /**
   * Get all PDVs
   */
  getAllPDVs: async () => {
    const response = await axios.get(`${API_URL}/pdv-stats`, { withCredentials: true });
    return response.data;
  },

  /**
   * Get all PDVs with stats
   */
  getAllPDVsWithStats: async () => {
    const response = await axios.get(`${API_URL}/pdv-stats/all-with-stats`, { withCredentials: true });
    return response.data;
  },

  /**
   * Get stats for a specific PDV
   */
  getPDVStats: async (id) => {
    const response = await axios.get(`${API_URL}/pdv-stats/${id}`, { withCredentials: true });
    return response.data;
  },

  /**
   * Get delivery history for a specific PDV
   */
  getPDVHistory: async (id) => {
    const response = await axios.get(`${API_URL}/pdv-stats/${id}/history`, { withCredentials: true });
    return response.data;
  },

  /**
   * Update PDV profile (Ranking, Limit, etc.)
   */
  updatePDVProfile: async (id, data) => {
    const response = await axios.patch(`${API_URL}/pdv-stats/${id}`, data, { withCredentials: true });
    return response.data;
  },

  /**
   * Force recalculate stats
   */
  recalculateStats: async (id) => {
    const response = await axios.post(`${API_URL}/pdv-stats/${id}/recalculate`, {}, { withCredentials: true });
    return response.data;
  }
};

export default pdvStatsService;
