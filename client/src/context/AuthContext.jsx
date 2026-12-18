import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api, { TOKEN_KEY, unwrap } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(null);
  // While a saved token is being checked, protected pages wait instead of redirecting.
  const [checking, setChecking] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const saveSession = useCallback(({ token: t, user: u }) => {
    localStorage.setItem(TOKEN_KEY, t);
    setToken(t);
    setUser(u);
  }, []);

  useEffect(() => {
    window.addEventListener('auth:logout', logout);
    return () => window.removeEventListener('auth:logout', logout);
  }, [logout]);

  // Restore the user for a token saved from an earlier visit.
  useEffect(() => {
    if (!token || user) {
      setChecking(false);
      return;
    }
    unwrap(api.get('/auth/me'))
      .then((data) => setUser(data.user))
      .catch(() => logout())
      .finally(() => setChecking(false));
  }, [token, user, logout]);

  const login = useCallback(
    async (email, password) => saveSession(await unwrap(api.post('/auth/login', { email, password }))),
    [saveSession]
  );
  const register = useCallback(
    async (name, email, password) => saveSession(await unwrap(api.post('/auth/register', { name, email, password }))),
    [saveSession]
  );

  const value = useMemo(
    () => ({ token, user, checking, isAuthenticated: Boolean(token), login, register, logout }),
    [token, user, checking, login, register, logout]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
