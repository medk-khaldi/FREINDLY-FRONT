import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const configService = {
  getConfig: async (key) => {
    const response = await axios.get(`${API_URL}/config/${key}`, { withCredentials: true });
    return response.data;
  },

  getAllConfigs: async () => {
    const response = await axios.get(`${API_URL}/config`, { withCredentials: true });
    return response.data;
  },

  updateConfig: async (configData) => {
    const response = await axios.post(`${API_URL}/config`, configData, { withCredentials: true });
    return response.data;
  }
};

export default configService;
