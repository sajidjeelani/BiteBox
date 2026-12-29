import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const TOKEN_KEY = 'bitebox_rider_token';
export const API_URL_KEY = 'bitebox_rider_api_url';

// Default API URL points to local Laravel API on port 8000.
// On an Android emulator or physical phone over Wi-Fi, update the Server URL from the Login screen.
export const DEFAULT_API_URL = 'http://localhost:8000/api/v1';

let currentBaseUrl = DEFAULT_API_URL;

const api = axios.create({
  baseURL: currentBaseUrl,
  timeout: 15000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

export async function loadApiBaseUrl() {
  try {
    const saved = await AsyncStorage.getItem(API_URL_KEY);
    if (saved) {
      currentBaseUrl = saved.replace(/\/+$/, '');
      api.defaults.baseURL = currentBaseUrl;
    }
  } catch {
    // keep default
  }
  return currentBaseUrl;
}

export async function setApiBaseUrl(nextUrl) {
  const cleaned = String(nextUrl || '').trim().replace(/\/+$/, '');
  currentBaseUrl = cleaned || DEFAULT_API_URL;
  api.defaults.baseURL = currentBaseUrl;
  await AsyncStorage.setItem(API_URL_KEY, currentBaseUrl);
  return currentBaseUrl;
}

export function getApiBaseUrl() {
  return currentBaseUrl;
}

api.interceptors.request.use(async (config) => {
  try {
    const token = await AsyncStorage.getItem(TOKEN_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // ignore
  }
  return config;
});

export function getApiErrorMessage(err) {
  if (err?.response?.data?.errors) {
    const firstKey = Object.keys(err.response.data.errors)[0];
    const val = err.response.data.errors[firstKey];
    if (Array.isArray(val) && val[0]) return val[0];
  }
  return (
    err?.response?.data?.message ||
    err?.message ||
    'Network error. Please check your server URL and connection.'
  );
}

export function formatPrice(amount) {
  const num = Number(amount || 0);
  return `Rs. ${num.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
}

export default api;
