import { createContext, useCallback, useContext, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { BASE } from '../lib';

const Ctx = createContext(null);
export const useRider = () => useContext(Ctx);
const KEY = 'ahm_rider';

const read = () => {
  try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; }
};

export function RiderRoot() {
  const [session, setSession] = useState(read);
  const login = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} setSession(s); };
  const logout = () => { try { localStorage.removeItem(KEY); } catch {} setSession(null); };
  return <Ctx.Provider value={{ session, login, logout }}><Outlet /></Ctx.Provider>;
}

export function RequireRider({ children }) {
  const { session } = useRider();
  const loc = useLocation();
  return session ? children : <Navigate to="/rider/login" replace state={{ from: loc.pathname }} />;
}

export function useRiderApi() {
  const { session, logout } = useRider();
  return useCallback(
    async (method, path, body) => {
      const res = await fetch(`${BASE}/api/rider${path}`, {
        method,
        headers: { Authorization: `Bearer ${session?.token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) { logout(); throw new Error(data.error || 'Please sign in.'); }
      if (!res.ok) throw new Error(data.error || 'Something went wrong.');
      return data;
    },
    [session, logout]
  );
}
