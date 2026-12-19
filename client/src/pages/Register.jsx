import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { BellRing, Check } from 'lucide-react';
import { toast } from 'sonner';
import { Notice, Page, field, primaryBtn } from '../components/ui';
import { useAccount } from '../account';
import { useStore } from '../store';
import { joinWaitlist } from '../api';

const NOT_LISTED = 'other';
const PERKS = [
  'Order online and have a rider bring it to your door',
  'Watch your rider come to you on the map',
  'Your address and map pin saved, so ordering takes seconds',
  'Order history with an Order again button',
  'Wishlist saved to your account, on any phone',
  'Cash on delivery unlocks after 3 completed, paid orders',
];

export default function Register() {
  const { zones } = useStore();
  const { api, signIn, profile } = useAccount();
  const nav = useNavigate();
  const { state } = useLocation();
  const [f, setF] = useState({ name: '', phone: '', email: '', password: '', zone_id: '', address: '', landmark: '' });
  const [wait, setWait] = useState({ zone_id: '', area_text: '' });
  const [joined, setJoined] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (profile) return <Navigate to="/account" replace />;

  const notListed = f.zone_id === NOT_LISTED;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (notListed) {
        await joinWaitlist({ name: f.name, phone: f.phone, email: f.email, zone_id: wait.zone_id || undefined, area_text: wait.area_text });
        setJoined(true);
      } else {
        const data = await api('POST', '/auth/register', { ...f, zone_id: Number(f.zone_id) });
        signIn(data);
        toast.success(`Welcome, ${data.profile.name.split(' ')[0]}. Your account is ready.`);
        nav(state?.from || '/', { replace: true });
      }
    } catch (e2) {
      setError(e2.message);
      toast.error(e2.message, { duration: 7000 });
    } finally {
      setBusy(false);
    }
  };

  const Label = ({ id, children }) => <label htmlFor={id} className="mb-1 block text-[13px] font-semibold">{children}</label>;

  if (joined) {
    return (
      <Page>
        <div className="mx-auto max-w-lg">
          <h1 className="text-[22px] font-bold md:text-[28px]">You are on the list</h1>
          <Notice>We will contact you on {f.phone}{f.email ? ` and ${f.email}` : ''} as soon as we deliver to your area. When we do, come back here to create your account. Meanwhile you can still tap Book on WhatsApp on any product.</Notice>
          <Link to="/" className={`${primaryBtn} mt-5`}>Back to the shop</Link>
        </div>
      </Page>
    );
  }

  return (
    <Page>
      <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
        <div>
          <h1 className="text-[22px] font-bold md:text-[28px]">Create your account</h1>
          <p className="mt-1 text-[14px] text-muted">Already registered? <Link to="/login" state={state} className="font-semibold text-brand underline">Sign in</Link></p>
          {error && <Notice tone="error">{error}</Notice>}
          <form onSubmit={submit} className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><Label id="n">Full name</Label><input id="n" required autoComplete="name" value={f.name} onChange={set('name')} className={field} /></div>
            <div><Label id="p">Phone number</Label><input id="p" required type="tel" autoComplete="tel" placeholder="0999 123 456" value={f.phone} onChange={set('phone')} className={field} /></div>
            <div><Label id="e">Email (optional)</Label><input id="e" type="email" autoComplete="email" value={f.email} onChange={set('email')} className={field} /></div>
            <div className="sm:col-span-2">
              <Label id="z">Which area do you live in?</Label>
              <select id="z" required value={f.zone_id} onChange={set('zone_id')} className={field}>
                <option value="">Choose your area</option>
                {zones.active.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
                <option value={NOT_LISTED}>My area is not listed</option>
              </select>
            </div>

            {notListed ? (
              <>
                <div className="sm:col-span-2 flex gap-3 rounded-xl bg-sand p-4 text-[14px]">
                  <BellRing size={20} strokeWidth={1.75} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                  <p>We are not delivering to your area yet, so we cannot open an account for you. Tell us where you are and we will contact you the day we start.</p>
                </div>
                <div className="sm:col-span-2">
                  <Label id="w">Your area</Label>
                  <select id="w" value={wait.zone_id} onChange={(e) => setWait({ ...wait, zone_id: e.target.value })} className={field}>
                    <option value="">Another area (type it below)</option>
                    {zones.upcoming.map((z) => <option key={z.id} value={z.id}>{z.name} (coming soon)</option>)}
                  </select>
                </div>
                {!wait.zone_id && (
                  <div className="sm:col-span-2"><Label id="wt">Area and town</Label><input id="wt" required placeholder="For example Area 25, Lilongwe" value={wait.area_text} onChange={(e) => setWait({ ...wait, area_text: e.target.value })} className={field} /></div>
                )}
                <div className="sm:col-span-2"><button disabled={busy} className={primaryBtn}>{busy ? 'Saving...' : 'Notify me when you deliver here'}</button></div>
              </>
            ) : (
              <>
                <div className="sm:col-span-2"><Label id="a">Address</Label><input id="a" required placeholder="Street, house number or place" value={f.address} onChange={set('address')} className={field} /></div>
                <div className="sm:col-span-2"><Label id="l">Nearest landmark (optional)</Label><input id="l" placeholder="For example, next to the church" value={f.landmark} onChange={set('landmark')} className={field} /></div>
                <div className="sm:col-span-2"><Label id="pw">Password</Label><input id="pw" required type="password" minLength={8} autoComplete="new-password" value={f.password} onChange={set('password')} className={field} /><p className="mt-1 text-[12px] text-muted">At least 8 characters. You pin your exact location on the map when you place your first order.</p></div>
                <div className="sm:col-span-2"><button disabled={busy} className={primaryBtn}>{busy ? 'Creating...' : 'Create account'}</button></div>
              </>
            )}
          </form>
        </div>

        <aside className="h-fit rounded-xl border border-line bg-white p-5">
          <h2 className="text-[16px] font-bold">Why create an account?</h2>
          <ul className="mt-3 space-y-3 text-[14px]">
            {PERKS.map((t) => (
              <li key={t} className="flex gap-2"><Check size={18} strokeWidth={2} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />{t}</li>
            ))}
          </ul>
        </aside>
      </div>
    </Page>
  );
}
