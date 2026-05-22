import axios from 'axios';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const codePromoService = {
  validate: async (code, cartTotal) => {
    try {
      const response = await axios.post(`${API_BASE}/code-promo/validate`, 
        { code, cartTotal },
        { withCredentials: true }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data?.message || "Erreur lors de la validation du code promo.";
    }
  }
};

export default codePromoService;
