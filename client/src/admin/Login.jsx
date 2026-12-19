import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Notice, field, primaryBtn } from '../components/ui';
import { BASE } from '../lib';
import { useAdmin } from './Auth';

export default function Login() {
  const { session, login } = useAdmin();
  const nav = useNavigate();
  const { state } = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  if (session) return <Navigate to="/admin/products" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      const res = await fetch(`${BASE}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not sign in.');
      login(data);
      nav(state?.from || '/admin/products', { replace: true });
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen place-items-center bg-cream px-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-xl border border-line bg-white p-6">
        <h1 className="text-[22px] font-bold">Admin sign in</h1>
        <div className="mt-5">
          <label htmlFor="em" className="mb-1 block text-[13px] font-semibold">Email</label>
          <input id="em" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
        </div>
        <div className="mt-4">
          <label htmlFor="pw" className="mb-1 block text-[13px] font-semibold">Password</label>
          <input id="pw" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
        </div>
        {err && <Notice tone="error">{err}</Notice>}
        <button disabled={busy} className={`${primaryBtn} mt-5 w-full`}>{busy ? 'Signing in' : 'Sign in'}</button>
      </form>
    </div>
  );
}
