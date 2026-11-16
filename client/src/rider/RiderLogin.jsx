import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { field, primaryBtn } from '../components/ui';
import { BASE } from '../lib';
import { useRider } from './RiderAuth';

export default function RiderLogin() {
  const { session, login } = useRider();
  const nav = useNavigate();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  if (session) return <Navigate to="/rider" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch(`${BASE}/api/rider/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone, password }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not sign in.');
      login(data);
      nav('/rider', { replace: true });
    } catch (e2) {
      toast.error(e2.message, { duration: 7000 });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen place-items-center bg-cream px-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-xl border border-line bg-white p-6">
        <p className="text-[12px] font-semibold uppercase tracking-wide text-brand">Abdul's Halaal Market</p>
        <h1 className="text-[22px] font-bold">Rider sign in</h1>
        <div className="mt-5">
          <label htmlFor="rp" className="mb-1 block text-[13px] font-semibold">Phone number</label>
          <input id="rp" type="tel" required autoComplete="username" value={phone} onChange={(e) => setPhone(e.target.value)} className={field} />
        </div>
        <div className="mt-4">
          <label htmlFor="rw" className="mb-1 block text-[13px] font-semibold">Password</label>
          <input id="rw" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
        </div>
        <button disabled={busy} className={`${primaryBtn} mt-5 w-full`}>{busy ? 'Signing in...' : 'Sign in'}</button>
      </form>
    </div>
  );
}
