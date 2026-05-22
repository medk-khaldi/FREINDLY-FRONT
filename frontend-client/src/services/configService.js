import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

let allConfigsPromise = null;
const configCache = {};

const configService = {
  getConfig: async (key) => {
    if (!configCache[key]) {
      configCache[key] = axios.get(`${API_URL}/config/${key}`, { withCredentials: true })
        .then(res => res.data)
        .catch(err => {
          delete configCache[key]; // Reset cache on error
          throw err;
        });
    }
    return configCache[key];
  },

  getAllConfigs: async () => {
    if (!allConfigsPromise) {
      allConfigsPromise = axios.get(`${API_URL}/config`, { withCredentials: true })
        .then(res => res.data)
        .catch(err => {
          allConfigsPromise = null; // Reset cache on error
          throw err;
        });
    }
    return allConfigsPromise;
  },

  updateConfig: async (configData) => {
    const response = await axios.post(`${API_URL}/config`, configData, { withCredentials: true });
    // Invalidate caches
    allConfigsPromise = null;
    delete configCache[configData.key];
    return response.data;
  }
};

export default configService;
