import axios from 'axios';
import { mockAxiosAdapter } from './mockAdapter';

// Switch this to false and set VITE_API_URL when pointing to a real backend server
const USE_MOCK_API = true;

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
  ...(USE_MOCK_API ? { adapter: mockAxiosAdapter } : {}),
});

// Attach auth token automatically if the user is signed in
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function getApiErrorMessage(error) {
  return (
    error?.response?.data?.message ||
    error?.message ||
    'Something went wrong. Please try again.'
  );
}

export default apiClient;
