import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const DEFAULT_API_BASE_URL = 'http://localhost:8000/api/v1';
export const TOKEN_KEY = 'bitebox_customer_token';
export const API_URL_KEY = 'bitebox_customer_api_url';

const api = axios.create({
  baseURL: DEFAULT_API_BASE_URL,
  timeout: 15000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

let currentBaseUrl = DEFAULT_API_BASE_URL;

export async function initApiBaseUrl() {
  try {
    const saved = await AsyncStorage.getItem(API_URL_KEY);
    if (saved && saved.trim()) {
      currentBaseUrl = saved.trim().replace(/\/+$/, '');
      api.defaults.baseURL = currentBaseUrl;
    }
  } catch {
    // ignore
  }
  return currentBaseUrl;
}

export function getApiBaseUrl() {
  return currentBaseUrl;
}

export async function setApiBaseUrl(url) {
  const clean = (url || DEFAULT_API_BASE_URL).trim().replace(/\/+$/, '');
  currentBaseUrl = clean;
  api.defaults.baseURL = clean;
  try {
    await AsyncStorage.setItem(API_URL_KEY, clean);
  } catch {
    // ignore
  }
  return clean;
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

export function formatPrice(amount, symbol = 'Rs.') {
  const num = Number(amount || 0);
  if (Number.isNaN(num)) return `${symbol} 0`;
  return `${symbol} ${num.toLocaleString('en-PK', { maximumFractionDigits: 0 })}`;
}

export function getApiErrorMessage(err) {
  if (err?.response?.data?.message) return err.response.data.message;
  if (err?.response?.data?.errors) {
    const first = Object.values(err.response.data.errors)[0];
    if (Array.isArray(first) && first[0]) return first[0];
  }
  return err?.message || 'Something went wrong. Please try again.';
}

export default api;
