import axios from 'axios';

const API = axios.create({ baseURL: '/api' });

API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token') || sessionStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data) => API.post('/register', data),
  login: (data) => API.post('/login', data),
  forgotPassword: (data) => API.post('/forgot-password', data),
  logout: () => API.post('/logout'),
  getProfile: () => API.get('/profile'),
  updateProfile: (data) => API.put('/profile', data),
};

export const dashboardAPI = {
  getStats: () => API.get('/dashboard'),
};

export const datasetAPI = {
  upload: (formData) => API.post('/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  get: () => API.get('/dataset'),
  updateTarget: (data) => API.put('/dataset', data),
  delete: () => API.delete('/dataset'),
};

export const modelAPI = {
  train: (data) => API.post('/train', data),
  getAll: () => API.get('/accuracy'),
  getModels: () => API.get('/models'),
  delete: (id) => API.delete(`/models/${id}`),
  download: (id) => API.get(`/models/${id}/download`, { responseType: 'blob' }),
  getAlgorithms: () => API.get('/algorithms'),
};

export const predictionAPI = {
  predict: (data) => API.post('/predict', data),
  predictBatch: (data) => API.post('/predict-batch', data),
  getHistory: (params) => API.get('/history', { params }),
  delete: (id) => API.delete(`/prediction/${id}`),
  deleteAll: () => API.delete('/history/delete-all'),
};

export const reportAPI = {
  downloadCSV: () => API.get('/download/csv', { responseType: 'blob' }),
  downloadExcel: () => API.get('/download/excel', { responseType: 'blob' }),
  downloadPDF: () => API.get('/download/pdf', { responseType: 'blob' }),
};

export const adminAPI = {
  getUsers: () => API.get('/admin/users'),
  deleteUser: (id) => API.delete(`/admin/users/${id}`),
  getLogs: () => API.get('/admin/logs'),
  getStats: () => API.get('/admin/stats'),
};

export default API;
