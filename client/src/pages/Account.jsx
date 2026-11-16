import { Suspense, lazy, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { MapSkeleton, Page, field, primaryBtn } from '../components/ui';
import { useAccount } from '../account';
import { useStore } from '../store';

const MapPicker = lazy(() => import('../maps/MapPicker'));
const Label = ({ id, children }) => <label htmlFor={id} className="mb-1 block text-[13px] font-semibold">{children}</label>;

export default function Account() {
  const { profile, api, setProfile, logout } = useAccount();
  const { zones } = useStore();
  const [f, setF] = useState({ name: profile.name, email: profile.email || '', address: profile.address, landmark: profile.landmark || '' });
  const [pin, setPin] = useState(profile.default_lat != null ? { lat: profile.default_lat, lng: profile.default_lng } : null);
  const [busy, setBusy] = useState(false);
  const [pw, setPw] = useState({ current: '', next: '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const need = Math.max(0, profile.cod_unlock_at - profile.paid_orders);
  const pct = Math.min(100, Math.round((profile.paid_orders / profile.cod_unlock_at) * 100));

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      setProfile(await api('PUT', '/me', { ...f, default_lat: pin?.lat ?? null, default_lng: pin?.lng ?? null }));
      toast.success('Account saved');
    } catch (e2) {
      toast.error(e2.message, { duration: 7000 });
    } finally {
      setBusy(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    try {
      await api('PUT', '/me/password', pw);
      setPw({ current: '', next: '' });
      toast.success('Password changed');
    } catch (e2) {
      toast.error(e2.message, { duration: 7000 });
    }
  };

  return (
    <Page>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold md:text-[28px]">Hello, {profile.name.split(' ')[0]}</h1>
          <p className="text-[14px] text-muted">{profile.phone} in {profile.zone_name}</p>
        </div>
        <div className="flex gap-2">
          <Link to="/orders" className={primaryBtn}>My orders</Link>
          <button onClick={() => { logout(); toast('Signed out'); }} className="min-h-11 rounded-full border border-line-strong px-5 text-[13px] font-semibold hover:border-brand">Sign out</button>
        </div>
      </div>

      <section className="mt-6 rounded-xl border border-line bg-white p-5">
        <h2 className="text-[16px] font-bold">Cash on delivery</h2>
        {profile.cod_unlocked ? (
          <p className="mt-1 text-[14px]">Unlocked. You can now choose cash on delivery at checkout.</p>
        ) : (
          <>
            <p className="mt-1 text-[14px] text-muted">
              Complete {need} more paid order{need === 1 ? '' : 's'} to unlock cash on delivery ({profile.paid_orders} of {profile.cod_unlock_at} done).
            </p>
            <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-sand" role="progressbar" aria-valuenow={profile.paid_orders} aria-valuemin={0} aria-valuemax={profile.cod_unlock_at} aria-label="Orders towards cash on delivery">
              <div className="h-full rounded-full bg-brand transition-all duration-200" style={{ width: `${pct}%` }} />
            </div>
          </>
        )}
      </section>

      <form onSubmit={save} className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="space-y-4 rounded-xl border border-line bg-white p-5">
          <h2 className="text-[16px] font-bold">Your details</h2>
          <div><Label id="n">Full name</Label><input id="n" required value={f.name} onChange={set('name')} className={field} /></div>
          <div><Label id="e">Email (optional)</Label><input id="e" type="email" value={f.email} onChange={set('email')} className={field} /></div>
          <div><Label id="a">Delivery address</Label><input id="a" required value={f.address} onChange={set('address')} className={field} /></div>
          <div><Label id="l">Nearest landmark</Label><input id="l" value={f.landmark} onChange={set('landmark')} className={field} /></div>
          <button disabled={busy} className={primaryBtn}>{busy ? 'Saving...' : 'Save changes'}</button>
        </section>

        <section className="rounded-xl border border-line bg-white p-5">
          <h2 className="text-[16px] font-bold">Saved delivery location</h2>
          <p className="mb-3 mt-1 text-[13px] text-muted">Checkout starts from this pin, so you only move it when you are somewhere else.</p>
          <Suspense fallback={<MapSkeleton />}>
            <MapPicker value={pin} onChange={setPin} zones={zones.active} />
          </Suspense>
        </section>
      </form>

      <form onSubmit={changePassword} className="mt-6 max-w-md space-y-4 rounded-xl border border-line bg-white p-5">
        <h2 className="text-[16px] font-bold">Change password</h2>
        <div><Label id="cp">Current password</Label><input id="cp" type="password" required autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} className={field} /></div>
        <div><Label id="np">New password</Label><input id="np" type="password" required minLength={8} autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} className={field} /></div>
        <button className={primaryBtn}>Change password</button>
      </form>
    </Page>
  );
}
