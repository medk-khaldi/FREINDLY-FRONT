import axios from 'axios';

const API_URL = `${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/system-activity`;

// Configure axios to include cookies with requests
axios.defaults.withCredentials = true;

export const getActivityLogs = async (params = {}) => {
    try {
        const queryParams = new URLSearchParams();
        
        Object.keys(params).forEach(key => {
            if (params[key] !== undefined && params[key] !== null && params[key] !== '') {
                queryParams.append(key, params[key]);
            }
        });
        
        const response = await axios.get(`${API_URL}?${queryParams.toString()}`, {
            withCredentials: true
        });
        return response.data;
    } catch (error) {
        console.error('Error fetching activity logs:', error);
        throw error;
    }
};

export const getActivityStats = async () => {
    try {
        const response = await axios.get(`${API_URL}/stats`, {
            withCredentials: true
        });
        return response.data;
    } catch (error) {
        console.error('Error fetching activity stats:', error);
        throw error;
    }
};

export const logActivity = async (action, resource, resourceId = null, details = null) => {
    try {
        const response = await axios.post(API_URL, {
            action,
            resource,
            resourceId,
            details
        }, {
            withCredentials: true
        });
        return response.data;
    } catch (error) {
        console.error('Error logging activity:', error);
        // Don't throw error for logging failures to avoid disrupting main operations
    }
};