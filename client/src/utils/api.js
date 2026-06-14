const getApiUrl = () => {
  // If running in development, target the Express local backend on port 5050
  if (import.meta.env.DEV) {
    return 'http://localhost:5050/api';
  }
  // Fallback for relative paths in case of production deployment
  return '/api';
};

import axios from 'axios';

const api = axios.create({
  baseURL: getApiUrl(),
  headers: {
    'Content-Type': 'application/json'
  }
});

// Intercept request to add JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default api;
export { getApiUrl };
