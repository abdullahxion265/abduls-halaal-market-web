import { createContext, useCallback, useContext, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { BASE } from '../lib';
import AdminLayout from './AdminLayout';

const Ctx = createContext(null);
export const useAdmin = () => useContext(Ctx);

const read = () => {
  try {
    return JSON.parse(sessionStorage.getItem('ahm_admin'));
  } catch {
    return null;
  }
};

export function AdminRoot() {
  const [session, setSession] = useState(read);
  const login = (s) => {
    try { sessionStorage.setItem('ahm_admin', JSON.stringify(s)); } catch {}
    setSession(s);
  };
  const logout = () => {
    try { sessionStorage.removeItem('ahm_admin'); } catch {}
    setSession(null);
  };
  return (
    <Ctx.Provider value={{ session, login, logout }}>
      <Outlet />
    </Ctx.Provider>
  );
}

export function RequireAdmin() {
  const { session } = useAdmin();
  const loc = useLocation();
  return session ? <AdminLayout /> : <Navigate to="/admin/login" replace state={{ from: loc.pathname }} />;
}

// Session lives in sessionStorage: it ends when the tab closes, and the token expires after 8 hours.
export function useApi() {
  const { session, logout } = useAdmin();
  return useCallback(
    async (method, path, body) => {
      const isForm = body instanceof FormData;
      const res = await fetch(`${BASE}/api/admin${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${session?.token}`,
          ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}),
        },
        body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        logout();
        throw new Error(data.error || 'Please sign in.');
      }
      if (!res.ok) throw new Error(data.error || 'Something went wrong.');
      return data;
    },
    [session, logout]
  );
}
