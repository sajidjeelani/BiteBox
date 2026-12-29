import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api, { TOKEN_KEY, initApiBaseUrl } from '../config/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);
  const [currencySymbol, setCurrencySymbol] = useState('Rs.');

  const refreshSettings = async () => {
    try {
      const res = await api.get('/business-settings');
      const sym = res.data?.data?.currency_symbol;
      if (sym) setCurrencySymbol(sym);
    } catch {
      // keep default
    }
  };

  const bootstrap = async () => {
    await initApiBaseUrl();
    await refreshSettings();
    try {
      const token = await AsyncStorage.getItem(TOKEN_KEY);
      if (token) {
        const res = await api.get('/auth/me');
        setUser(res.data?.data?.user || res.data?.data || null);
      }
    } catch {
      await AsyncStorage.removeItem(TOKEN_KEY);
      setUser(null);
    } finally {
      setBooting(false);
    }
  };

  useEffect(() => {
    bootstrap();
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    const data = res.data?.data || {};
    if (data.token) {
      await AsyncStorage.setItem(TOKEN_KEY, data.token);
    }
    setUser(data.user || null);
    return data.user;
  };

  const register = async (payload) => {
    const res = await api.post('/auth/register', payload);
    const data = res.data?.data || {};
    if (data.token) {
      await AsyncStorage.setItem(TOKEN_KEY, data.token);
    }
    setUser(data.user || null);
    return data.user;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore
    }
    await AsyncStorage.removeItem(TOKEN_KEY);
    setUser(null);
  };

  const refreshUser = async () => {
    try {
      const res = await api.get('/auth/me');
      const u = res.data?.data?.user || res.data?.data || null;
      setUser(u);
      return u;
    } catch {
      return null;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        booting,
        currencySymbol,
        login,
        register,
        logout,
        refreshUser,
        refreshSettings,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
