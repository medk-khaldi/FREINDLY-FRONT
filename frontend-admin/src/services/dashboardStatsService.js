import axios from "axios";

const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000/api";

const dashboardStatsService = {
  getStats: async () => {
    try {
      const response = await axios.get(`${API_URL}/dashboard/stats`, {
        withCredentials: true
      });
      return response.data;
    } catch (error) {
      console.error("Erreur lors de la récupération des stats dashboard:", error);
      throw error;
    }
  }
};

export default dashboardStatsService;
