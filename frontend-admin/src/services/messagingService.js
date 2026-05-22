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

  initSupportChat: async () => {
    const response = await axios.post(`${API_URL}/conversations/support/init`, {}, { withCredentials: true });
    return response.data;
  },

  closeSupportChat: async (conversationId) => {
    const response = await axios.post(`${API_URL}/conversations/support/close`, { conversationId }, { withCredentials: true });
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
