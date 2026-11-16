import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { BASE } from './lib';

const Ctx = createContext(null);
export const AccountContext = Ctx;
export const useAccount = () => useContext(Ctx);
const KEY = 'ahm_customer';

const readToken = () => {
  try { return localStorage.getItem(KEY) || ''; } catch { return ''; }
};

export function AccountProvider({ children }) {
  const [token, setToken] = useState(readToken);
  const [profile, setProfile] = useState(null);
  const [ready, setReady] = useState(!readToken());

  const logout = useCallback(() => {
    try { localStorage.removeItem(KEY); } catch {}
    setToken('');
    setProfile(null);
  }, []);

  const api = useCallback(
    async (method, path, body) => {
      const res = await fetch(`${BASE}/api${path}`, {
        method,
        headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401 && token) logout();
      if (!res.ok) throw new Error(data.error || 'Something went wrong. Try again.');
      return data;
    },
    [token, logout]
  );

  useEffect(() => {
    if (!token) { setReady(true); return; }
    api('GET', '/me').then(setProfile).catch(() => {}).finally(() => setReady(true));
  }, [token]);

  const signIn = ({ token: t, profile: p }) => {
    try { localStorage.setItem(KEY, t); } catch {}
    setToken(t);
    setProfile(p);
    setReady(true);
  };
  const refresh = useCallback(() => api('GET', '/me').then((p) => { setProfile(p); return p; }), [api]);

  return <Ctx.Provider value={{ token, profile, ready, api, signIn, logout, refresh, setProfile }}>{children}</Ctx.Provider>;
}

// Wrap a page so only signed-in customers can open it.
export function RequireCustomer({ children }) {
  const { profile, ready } = useAccount();
  const loc = useLocation();
  if (!ready) return <div className="mx-auto max-w-[1280px] px-4 py-12 text-muted md:px-8">Loading...</div>;
  if (!profile) return <Navigate to="/login" replace state={{ from: loc.pathname + loc.search }} />;
  return children;
}
