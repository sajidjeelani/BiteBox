import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api, { loadApiBaseUrl, TOKEN_KEY } from '../config/api';
import {
  clearPushTokenOnServer,
  registerForPushNotificationsAsync,
  syncPushTokenWithServer,
} from '../utils/notifications';
import { sendCurrentLocationToServer } from '../utils/location';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const registerPush = async () => {
    const pushToken = await registerForPushNotificationsAsync();
    if (pushToken) {
      await syncPushTokenWithServer(pushToken);
    }
  };

  // Periodically send rider live GPS while logged in & online (for customer real-time ETA)
  useEffect(() => {
    if (!user?.id || !user?.is_online) return undefined;
    sendCurrentLocationToServer();
    const timer = setInterval(() => {
      sendCurrentLocationToServer();
    }, 15000);
    return () => clearInterval(timer);
  }, [user?.id, user?.is_online]);

  const bootstrap = async () => {
    try {
      await loadApiBaseUrl();
      const token = await AsyncStorage.getItem(TOKEN_KEY);
      if (!token) {
        setUser(null);
        return;
      }
      const res = await api.get('/auth/me');
      const me = res.data?.data;
      if (me && me.role === 'rider') {
        setUser(me);
        registerPush();
      } else {
        await AsyncStorage.removeItem(TOKEN_KEY);
        setUser(null);
      }
    } catch {
      await AsyncStorage.removeItem(TOKEN_KEY);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    bootstrap();
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    const data = res.data?.data;
    const token = data?.token;
    const me = data?.user;

    if (!me || me.role !== 'rider') {
      throw new Error('Access denied: Only registered Delivery Rider accounts can sign in here.');
    }

    await AsyncStorage.setItem(TOKEN_KEY, token);
    setUser(me);
    registerPush();
    return me;
  };

  const logout = async () => {
    try {
      await clearPushTokenOnServer();
      await api.post('/auth/logout');
    } catch {
      // ignore network errors on logout
    }
    await AsyncStorage.removeItem(TOKEN_KEY);
    setUser(null);
  };

  const toggleOnline = async () => {
    const res = await api.patch('/driver/toggle-online');
    const nextOnline = Boolean(res.data?.data?.is_online);
    setUser((prev) => (prev ? { ...prev, is_online: nextOnline } : prev));
    return nextOnline;
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, toggleOnline, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
