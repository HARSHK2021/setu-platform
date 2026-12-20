import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('setu_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (e) => {
    if (e.response && e.response.status === 401 && localStorage.getItem('setu_token')) {
      localStorage.removeItem('setu_token');
      if (!window.location.pathname.startsWith('/login')) window.location.href = '/login';
    }
    return Promise.reject(e);
  }
);

export const errMsg = (e) => (e.response && e.response.data && e.response.data.message) || e.message || 'Something went wrong';
export default api;
