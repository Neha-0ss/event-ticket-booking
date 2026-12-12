import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, setAuthToken, setUnauthorizedHandler } from '../api/client';
import { AuthContext } from './authContext';

const STORAGE_KEY = 'tickethub.session';

function loadSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => {
    const saved = loadSession();
    setAuthToken(saved?.token ?? null);
    return saved;
  });

  const saveSession = useCallback((next) => {
    setAuthToken(next?.token ?? null);
    setSession(next);
    try {
      if (next) localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Storage unavailable: the session simply lasts until the page is reloaded.
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => saveSession(null));
  }, [saveSession]);

  const login = useCallback(
    async (email, password) => saveSession(await api.post('/auth/login', { email, password })),
    [saveSession],
  );

  const register = useCallback(
    async (name, email, password) =>
      saveSession(await api.post('/auth/register', { name, email, password })),
    [saveSession],
  );

  const logout = useCallback(() => saveSession(null), [saveSession]);

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      isAuthenticated: Boolean(session),
      isAdmin: session?.user?.role === 'admin',
      login,
      register,
      logout,
    }),
    [session, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}