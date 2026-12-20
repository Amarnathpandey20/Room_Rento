import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  apiFetch,
  clearAuthSession,
  getStoredToken,
  getStoredUser,
  isPersistentSession,
  saveAuthSession
} from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(getStoredToken);
  const [user, setUser] = useState(getStoredUser);
  const [stats, setStats] = useState({ savedCount: 0, bookingsCount: 0, listingsCount: 0 });
  const [loading, setLoading] = useState(Boolean(getStoredToken()));

  const refreshProfile = useCallback(async () => {
    const activeToken = getStoredToken();
    if (!activeToken) {
      setToken('');
      setUser(null);
      setStats({ savedCount: 0, bookingsCount: 0, listingsCount: 0 });
      setLoading(false);
      return;
    }

    try {
      const data = await apiFetch('/api/auth/me');
      setToken(activeToken);
      setUser(data.user);
      if (data.stats) setStats(data.stats);
      saveAuthSession(activeToken, data.user, isPersistentSession());
    } catch (err) {
      if (err.status === 401) {
        clearAuthSession();
        setToken('');
        setUser(null);
        setStats({ savedCount: 0, bookingsCount: 0, listingsCount: 0 });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const login = async (email, password, remember = true) => {
    const data = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: { email, password }
    });
    saveAuthSession(data.token, data.user, remember);
    setToken(data.token);
    setUser(data.user);
    return data;
  };

  const register = async (name, email, password) => {
    const data = await apiFetch('/api/auth/register', {
      method: 'POST',
      body: { name, email, password }
    });
    saveAuthSession(data.token, data.user, true);
    setToken(data.token);
    setUser(data.user);
    return data;
  };

  const updateProfile = async (name) => {
    const data = await apiFetch('/api/auth/me', {
      method: 'PATCH',
      body: { name }
    });
    const activeToken = getStoredToken();
    if (activeToken && data.user) {
      saveAuthSession(activeToken, data.user, isPersistentSession());
      setUser(data.user);
    }
    return data;
  };

  const logout = () => {
    clearAuthSession();
    setToken('');
    setUser(null);
    setStats({ savedCount: 0, bookingsCount: 0, listingsCount: 0 });
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        stats,
        loading,
        isAuthenticated: Boolean(token && user),
        isAdmin: Boolean(token && user?.role === 'admin'),
        login,
        register,
        updateProfile,
        logout,
        refreshProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
