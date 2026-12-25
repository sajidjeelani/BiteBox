import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('bitebox_token') || null);
  const [user, setUser] = useState(() => {
    try {
      if (!localStorage.getItem('bitebox_token')) {
        localStorage.removeItem('bitebox_user');
        return null;
      }
      const saved = localStorage.getItem('bitebox_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('bitebox_token')));

  const refreshProfile = useCallback(async () => {
    if (!localStorage.getItem('bitebox_token')) {
      setUser(null);
      setToken(null);
      localStorage.removeItem('bitebox_user');
      setLoading(false);
      return;
    }
    try {
      const res = await api.get('/auth/me');
      if (res.data?.success && res.data.data) {
        setUser(res.data.data);
        localStorage.setItem('bitebox_user', JSON.stringify(res.data.data));
      }
    } catch {
      setUser(null);
      setToken(null);
      localStorage.removeItem('bitebox_token');
      localStorage.removeItem('bitebox_user');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
      setToken(null);
      localStorage.removeItem('bitebox_token');
      localStorage.removeItem('bitebox_user');
    };
    window.addEventListener('bitebox:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('bitebox:unauthorized', handleUnauthorized);
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', {
      email,
      password,
      device_name: 'bitebox-web',
    });
    const { user: authUser, token: authToken } = res.data.data;
    setUser(authUser);
    setToken(authToken);
    localStorage.setItem('bitebox_token', authToken);
    localStorage.setItem('bitebox_user', JSON.stringify(authUser));
    return authUser;
  };

  const register = async (payload) => {
    const res = await api.post('/auth/register', payload);
    const { user: authUser, token: authToken } = res.data.data;
    setUser(authUser);
    setToken(authToken);
    localStorage.setItem('bitebox_token', authToken);
    localStorage.setItem('bitebox_user', JSON.stringify(authUser));
    return authUser;
  };

  const logout = async () => {
    try {
      if (token) {
        await api.post('/auth/logout');
      }
    } catch {
      // Ignore logout network errors and clear local session anyway
    } finally {
      setUser(null);
      setToken(null);
      localStorage.removeItem('bitebox_token');
      localStorage.removeItem('bitebox_user');
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
