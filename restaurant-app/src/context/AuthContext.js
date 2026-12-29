import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api, { loadApiBaseUrl, TOKEN_KEY } from '../config/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [restaurant, setRestaurant] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadRestaurant = async () => {
    try {
      const res = await api.get('/vendor/restaurant');
      const data = res.data?.data;
      if (data) setRestaurant(data);
    } catch {
      // silent
    }
  };

  const bootstrap = async () => {
    try {
      await loadApiBaseUrl();
      const token = await AsyncStorage.getItem(TOKEN_KEY);
      if (!token) {
        setUser(null);
        setRestaurant(null);
        return;
      }
      const res = await api.get('/auth/me');
      const me = res.data?.data;
      if (me && me.role === 'vendor') {
        setUser(me);
        await loadRestaurant();
      } else {
        await AsyncStorage.removeItem(TOKEN_KEY);
        setUser(null);
        setRestaurant(null);
      }
    } catch {
      await AsyncStorage.removeItem(TOKEN_KEY);
      setUser(null);
      setRestaurant(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    bootstrap();
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password, device_name: 'bitebox-restaurant-app' });
    const data = res.data?.data;
    const token = data?.token;
    const me = data?.user;

    if (!me || me.role !== 'vendor') {
      throw new Error('Access denied: Only registered Restaurant / Vendor accounts can sign in here.');
    }

    await AsyncStorage.setItem(TOKEN_KEY, token);
    setUser(me);
    await loadRestaurant();
    return me;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore
    }
    await AsyncStorage.removeItem(TOKEN_KEY);
    setUser(null);
    setRestaurant(null);
  };

  const toggleOpen = async () => {
    const nextOpen = !Boolean(restaurant?.is_open);
    const res = await api.patch('/vendor/restaurant/status', { is_open: nextOpen });
    const updated = res.data?.data;
    setRestaurant((prev) =>
      prev ? { ...prev, is_open: typeof updated?.is_open === 'boolean' ? updated.is_open : nextOpen } : prev
    );
    return nextOpen;
  };

  return (
    <AuthContext.Provider value={{ user, restaurant, setRestaurant, loadRestaurant, loading, login, logout, toggleOpen }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
