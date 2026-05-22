import axios from 'axios';

const API_URL = (process.env.REACT_APP_API_URL || 'http://localhost:5000/api') + '/messages';

const messagingService = {
  getConversations: async () => {
    const response = await axios.get(`${API_URL}/conversations`, { withCredentials: true });
    return response.data;
  },

  getMessages: async (conversationId, skip = 0, limit = 50) => {
    const response = await axios.get(`${API_URL}/conversations/${conversationId}/messages`, {
      params: { skip, limit },
      withCredentials: true
    });
    return response.data;
  },

  getOrCreateConversation: async (participantId, participantModel = 'Utilisateur') => {
    const response = await axios.post(`${API_URL}/conversations`, {
      participantId,
      participantModel
    }, { withCredentials: true });
    return response.data;
  },

  getAvailableStaff: async () => {
    const response = await axios.get(`${API_URL}/conversations/support/available-staff`, { withCredentials: true });
    return response.data;
  },

  initSupportChat: async (topic = 'Général') => {
    const response = await axios.post(`${API_URL}/conversations/support/init`, { topic }, { withCredentials: true });
    return response.data;
  },
  
  checkSupportChat: async () => {
    try {
      const response = await axios.get(`${API_URL}/conversations/support/check`, { withCredentials: true });
      return response.data;
    } catch (error) {
      return null;
    }
  },

  closeSupportChat: async (conversationId) => {
    const response = await axios.post(`${API_URL}/conversations/support/close`, { conversationId }, { withCredentials: true });
    return response.data;
  },

  rateSupportChat: async (conversationId, rating) => {
    const response = await axios.post(`${API_URL}/conversations/support/${conversationId}/rate`, { rating }, { withCredentials: true });
    return response.data;
  },

  getContacts: async () => {
    const response = await axios.get(`${API_URL}/contacts`, { withCredentials: true });
    return response.data;
  },

  markAsRead: async (conversationId) => {
    const response = await axios.patch(`${API_URL}/conversations/${conversationId}/read`, {}, { withCredentials: true });
    return response.data;
  },

  getSupportConversations: async () => {
    const response = await axios.get(`${API_URL}/conversations/support`, { withCredentials: true });
    return response.data;
  },

  uploadMedia: async (file) => {
    const formData = new FormData();
    formData.append('media', file);
    const response = await axios.post(`${API_URL}/upload`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      withCredentials: true
    });
    return response.data;
  }
};

export default messagingService;
