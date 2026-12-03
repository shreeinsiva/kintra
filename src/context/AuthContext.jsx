import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { authService } from '../services/authService';
import { UNAUTHORIZED_EVENT, USE_MOCK } from '../services/api';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  const refreshUser = useCallback(async () => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const data = await authService.getMe();
      setUser(data?.user || data || null);
    } catch (err) {
      setUser(null);
      // 401 is expected when logged out; only record non-401 network/server failures
      if (err?.status && err.status !== 401) {
        setAuthError(err.message);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  // Listen for 401 events emitted by the Axios interceptor
  useEffect(() => {
    function handleUnauthorized(event) {
      setUser(null);
      setAuthError(event?.detail?.message || 'Your session expired. Please sign in again.');
    }

    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
  }, []);

  const login = useCallback(async (credentials) => {
    setAuthError(null);
    const data = await authService.login(credentials);
    const signedInUser = data?.user || data;
    setUser(signedInUser);
    return data;
  }, []);

  const register = useCallback(async (payload) => {
    setAuthError(null);
    return authService.register(payload);
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
      setAuthError(null);
    }
  }, []);

  const updateLocalUser = useCallback((patch) => {
    setUser((prev) => (prev ? { ...prev, ...patch } : prev));
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      authError,
      isMockMode: USE_MOCK,
      login,
      register,
      logout,
      refreshUser,
      updateLocalUser,
    }),
    [user, isLoading, authError, login, register, logout, refreshUser, updateLocalUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
