import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? '' : 'http://localhost:5000');

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('eb_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const getErrorMessage = (error, fallback = 'Something went wrong') => {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    fallback
  );
};

export const authAPI = {
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  verifyOtp: (payload) => api.post('/auth/verifyotp', payload),
  resendOtp: (payload) => api.post('/auth/resend-otp', payload),
};

export const eventsAPI = {
  getAll: (params) => api.get('/api/events', { params }),
  getById: (id) => api.get(`/api/events/${id}`),
  create: (payload) => api.post('/api/events', payload),
  update: (id, payload) => api.put(`/api/events/${id}`, payload),
  remove: (id) => api.delete(`/api/events/${id}`),
};

export const bookingsAPI = {
  sendOtp: () => api.post('/api/bookings/send-otp'),
  create: (payload) => api.post('/api/bookings', payload),
  getMine: () => api.get('/api/bookings/my'),
  getAll: () => api.get('/api/bookings'),
  confirm: (id, paymentStatus) =>
    api.put(`/api/bookings/${id}/confirm`, { paymentStatus }),
  cancel: (id) => api.delete(`/api/bookings/${id}`),
};

export default api;
