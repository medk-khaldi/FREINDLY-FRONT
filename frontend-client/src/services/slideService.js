import axios from 'axios';

const API_URL = `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/slides`;

const slideService = {
  getActiveSlides: async () => {
    const response = await axios.get(`${API_URL}/active`);
    return response.data;
  }
};

export default slideService;
