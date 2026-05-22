import axios from 'axios';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const codePromoService = {
  getAll: async () => {
    const res = await axios.get(`${API_BASE}/code-promo/admin`, { withCredentials: true });
    return res.data;
  },
  create: async (data) => {
    const res = await axios.post(`${API_BASE}/code-promo/admin`, data, { withCredentials: true });
    return res.data;
  },
  update: async (id, data) => {
    const res = await axios.put(`${API_BASE}/code-promo/admin/${id}`, data, { withCredentials: true });
    return res.data;
  },
  delete: async (id) => {
    const res = await axios.delete(`${API_BASE}/code-promo/admin/${id}`, { withCredentials: true });
    return res.data;
  }
};

export default codePromoService;
