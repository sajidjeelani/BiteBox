import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'X-Client-Platform': 'web',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('bitebox_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const token = localStorage.getItem('bitebox_token');
      if (token) {
        localStorage.removeItem('bitebox_token');
        localStorage.removeItem('bitebox_user');
        window.dispatchEvent(new Event('bitebox:unauthorized'));
      }
    } else if (
      error.response?.status === 403 &&
      error.response?.data?.data?.web_portal_locked
    ) {
      window.dispatchEvent(
        new CustomEvent('bitebox:portal-locked', {
          detail: {
            package: error.response.data.data.package || 'Basic',
            message: error.response.data.message || '',
          },
        })
      );
    }
    return Promise.reject(error);
  }
);

export function getApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const data = error?.response?.data;
  if (data?.errors && typeof data.errors === 'object') {
    const firstKey = Object.keys(data.errors)[0];
    if (firstKey && Array.isArray(data.errors[firstKey]) && data.errors[firstKey][0]) {
      return data.errors[firstKey][0];
    }
  }
  return data?.message || error?.message || fallback;
}

export default api;
