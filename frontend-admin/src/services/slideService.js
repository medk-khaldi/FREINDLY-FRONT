import axios from 'axios';

const API_URL = `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/slides`;

const slideService = {
  getAllSlides: async () => {
    const response = await axios.get(API_URL, { withCredentials: true });
    return response.data;
  },

  createSlide: async (formData) => {
    const response = await axios.post(API_URL, formData, {
      withCredentials: true,
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },

  updateSlide: async (id, formData) => {
    const response = await axios.put(`${API_URL}/${id}`, formData, {
      withCredentials: true,
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },

  deleteSlide: async (id) => {
    const response = await axios.delete(`${API_URL}/${id}`, { withCredentials: true });
    return response.data;
  },

  toggleStatus: async (id) => {
    const response = await axios.patch(`${API_URL}/${id}/toggle`, {}, { withCredentials: true });
    return response.data;
  },

  reorderSlides: async (orders) => {
    const response = await axios.put(`${API_URL}/reorder`, { orders }, { withCredentials: true });
    return response.data;
  }
};

export default slideService;
