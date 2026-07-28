import axios from 'axios';

const API_BASE_URL = 'http://localhost:5299'; // replace with your actual Gateway port

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
});

// Automatically attach the JWT token to every request, if we have one
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});