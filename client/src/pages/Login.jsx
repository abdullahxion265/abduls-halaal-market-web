import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Notice, Page, field, primaryBtn } from '../components/ui';
import { useAccount } from '../account';
import { useStore } from '../store';
import { waLink } from '../lib';

export default function Login() {
  const { api, signIn, profile } = useAccount();
  const { shop } = useStore();
  const nav = useNavigate();
  const { state } = useLocation();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (profile) return <Navigate to={state?.from || '/account'} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const data = await api('POST', '/auth/login', { phone, password });
      signIn(data);
      toast.success(`Welcome back, ${data.profile.name.split(' ')[0]}`);
      nav(state?.from || '/', { replace: true });
    } catch (e2) {
      setError(e2.message);
      toast.error(e2.message, { duration: 7000 });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page>
      <div className="mx-auto max-w-sm">
        <h1 className="text-[22px] font-bold md:text-[28px]">Sign in</h1>
        <form onSubmit={submit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="ph" className="mb-1 block text-[13px] font-semibold">Phone number</label>
            <input id="ph" type="tel" required autoComplete="username" placeholder="0999 123 456" value={phone} onChange={(e) => setPhone(e.target.value)} className={field} />
          </div>
          <div>
            <label htmlFor="pw" className="mb-1 block text-[13px] font-semibold">Password</label>
            <input id="pw" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
          </div>
          {error && <Notice tone="error">{error}</Notice>}
          <button disabled={busy} className={`${primaryBtn} w-full`}>{busy ? 'Signing in...' : 'Sign in'}</button>
        </form>
        <p className="mt-4 text-[14px] text-muted">
          New here? <Link to="/register" state={state} className="font-semibold text-brand underline">Create an account</Link>
        </p>
        <p className="mt-2 text-[13px] text-muted">
          Forgot your password?{' '}
          <a href={waLink(shop.whatsapp, `Hello Abdul's Halaal Market, I forgot my password. My phone number is ${phone || '...'}.`)} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand underline">Message us on WhatsApp</a>{' '}
          and we will reset it.
        </p>
      </div>
    </Page>
  );
}
