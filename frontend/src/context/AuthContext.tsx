import React, { createContext, useContext, useEffect, useState } from 'react';
import { clearProjectDrafts, enableProjectDrafts } from '../services/projectDrafts.js';
import { User } from '../types/index.js';
import { api, getAuthToken, setAuthToken, removeAuthToken } from '../services/api.js';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const USER_STORAGE_KEY = 'nexusgate_user';

const readCachedUser = (): User | null => {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  login: () => {},
  logout: () => {},
  refreshUser: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => (getAuthToken() ? readCachedUser() : null));
  const [loading, setLoading] = useState<boolean>(() => Boolean(getAuthToken() && !readCachedUser()));

  const refreshUser = async () => {
    try {
      const token = getAuthToken();
      if (!token) {
        localStorage.removeItem(USER_STORAGE_KEY);
        setUser(null);
        setLoading(false);
        return;
      }
      const data = await api.getMe();
      if (data.success && data.user) {
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.user));
        setUser(data.user);
      }
    } catch (err: any) {
      // Only clear auth on explicit 401/403 (keep cached user on transient server/network hiccups)
      if (err?.status === 401 || err?.status === 403) {
        const cached = readCachedUser();
        if (cached) void clearProjectDrafts(cached.id).catch(() => {});
        removeAuthToken();
        localStorage.removeItem(USER_STORAGE_KEY);
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = (token: string, userData: User) => {
    if (user && user.id !== userData.id) void clearProjectDrafts(user.id).catch(() => {});
    enableProjectDrafts(userData.id);
    setAuthToken(token);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(userData));
    setUser(userData);
  };

  const logout = () => {
    if (user) void clearProjectDrafts(user.id).catch(() => {});
    removeAuthToken();
    localStorage.removeItem(USER_STORAGE_KEY);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
