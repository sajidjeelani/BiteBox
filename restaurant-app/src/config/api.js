import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const TOKEN_KEY = 'bitebox_vendor_token';
export const API_URL_KEY = 'bitebox_vendor_api_url';
export const DEFAULT_API_BASE_URL = 'http://localhost:8000/api/v1';

let currentBaseUrl = DEFAULT_API_BASE_URL;

export const api = axios.create({
  baseURL: currentBaseUrl,
  timeout: 15000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

export function getApiBaseUrl() {
  return currentBaseUrl;
}

export async function loadApiBaseUrl() {
  try {
    const saved = await AsyncStorage.getItem(API_URL_KEY);
    if (saved && saved.startsWith('http')) {
      currentBaseUrl = saved.replace(/\/+$/, '');
      api.defaults.baseURL = currentBaseUrl;
    }
  } catch {
    // keep default
  }
  return currentBaseUrl;
}

export async function setApiBaseUrl(url) {
  const cleaned = String(url || '').trim().replace(/\/+$/, '');
  if (!cleaned) return currentBaseUrl;
  currentBaseUrl = cleaned;
  api.defaults.baseURL = cleaned;
  try {
    await AsyncStorage.setItem(API_URL_KEY, cleaned);
  } catch {
    // ignore storage errors
  }
  return currentBaseUrl;
}

api.interceptors.request.use(async (config) => {
  config.baseURL = currentBaseUrl;
  const token = await AsyncStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function formatPrice(amount) {
  const num = Number(amount || 0);
  return `Rs. ${num.toLocaleString('en-PK', { maximumFractionDigits: 0 })}`;
}

export function getApiErrorMessage(err) {
  const data = err?.response?.data;
  if (data?.errors && typeof data.errors === 'object') {
    const firstKey = Object.keys(data.errors)[0];
    const firstErr = data.errors[firstKey];
    if (Array.isArray(firstErr) && firstErr[0]) return firstErr[0];
    if (typeof firstErr === 'string') return firstErr;
  }
  if (data?.message) return data.message;
  if (err?.message) return err.message;
  return 'Something went wrong. Please check your connection.';
}

export default api;
