import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { mockAxiosAdapter } from './mockAdapter';

// Switch this to false and set API_BASE_URL when pointing to a real backend server
const USE_MOCK_API = true;
const API_BASE_URL = 'http://localhost:5000/api';

const apiClient = axios.create({
  baseURL: USE_MOCK_API ? '/api' : API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
  ...(USE_MOCK_API ? { adapter: mockAxiosAdapter } : {}),
});

// Attach auth token automatically if the user is signed in
apiClient.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('auth_token');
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
