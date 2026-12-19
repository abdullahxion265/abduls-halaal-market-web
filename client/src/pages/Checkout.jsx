import { Suspense, lazy, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { MapSkeleton, Notice, Page, field, primaryBtn } from '../components/ui';
import { useAccount } from '../account';
import { useStore } from '../store';
import { fmtDist, haversine, zoneFor } from '../geo';
import { money } from '../lib';
import { track } from '../pixel';

const MapPicker = lazy(() => import('../maps/MapPicker'));
const Label = ({ htmlFor, children }) => <label htmlFor={htmlFor} className="mb-1 block text-[13px] font-semibold">{children}</label>;

export default function Checkout() {
  const { items, subtotal, clear, shop, zones, refresh, notice, dismissNotice } = useStore();
  const { profile, api, refresh: refreshProfile } = useAccount();
  const nav = useNavigate();
  const [pin, setPin] = useState(profile.default_lat != null ? { lat: profile.default_lat, lng: profile.default_lng } : null);
  const [address, setAddress] = useState(profile.address || '');
  const [landmark, setLandmark] = useState(profile.landmark || '');
  const [notes, setNotes] = useState('');
  const [save, setSave] = useState(true);
  const [pay, setPay] = useState('online');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const hub = shop.hubCity || 'Blantyre';
  const blocked = items.filter((i) => i.origin !== hub);
  const zone = pin ? zoneFor(pin.lat, pin.lng, zones.active) : null;
  const nearest = pin && !zone && zones.active.length
    ? zones.active.map((z) => ({ z, d: haversine(pin.lat, pin.lng, z.center_lat, z.center_lng) - z.radius_m })).sort((a, b) => a.d - b.d)[0]
    : null;
  const fee = shop.deliveryFee || 0;
  const total = subtotal + fee;
  const need = Math.max(0, profile.cod_unlock_at - profile.paid_orders);

  useEffect(() => { refresh(); }, []);
  useEffect(() => { if (items.length) track('InitiateCheckout', { value: subtotal, currency: 'MWK', num_items: items.length }); }, []);

  if (!items.length) {
    return (
      <Page>
        <h1 className="text-[22px] font-bold md:text-[28px]">Checkout</h1>
        <Notice>Your cart is empty. <Link to="/" className="font-semibold text-brand underline">Browse products</Link></Notice>
      </Page>
    );
  }
  if (!profile.zone_active) {
    return (
      <Page>
        <h1 className="text-[22px] font-bold md:text-[28px]">Checkout</h1>
        <Notice>We do not deliver to {profile.zone_name} yet. Tap Book on WhatsApp on a product and we will arrange it with you.</Notice>
      </Page>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const r = await api('POST', '/me/orders', {
        items: items.map((i) => ({ variantId: i.variantId, qty: i.qty })),
        lat: pin.lat, lng: pin.lng, address, landmark, notes, paymentMethod: pay, saveLocation: save,
      });
      track('Purchase', { value: total, currency: 'MWK' });
      toast.success(`Order ${r.orderNo} placed`);
      nav(`/orders/${r.id}`, { replace: true });
      clear();
      refreshProfile().catch(() => {});
    } catch (e2) {
      setError(e2.message);
      toast.error(e2.message, { duration: 8000 });
    } finally {
      setBusy(false);
    }
  };

  const radio = (active, disabled) =>
    `flex items-start gap-3 rounded-xl border bg-white p-4 ${active ? 'border-brand' : 'border-line'} ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-brand'}`;
  const ready = pin && zone && address.trim().length >= 5 && !blocked.length;

  return (
    <Page>
      <h1 className="text-[22px] font-bold md:text-[28px]">Checkout</h1>
      {notice && <Notice>{notice} <button onClick={dismissNotice} className="font-semibold text-brand underline">Dismiss</button></Notice>}
      {blocked.length > 0 && (
        <Notice tone="error">
          {blocked.map((i) => i.name).join(', ')} {blocked.length > 1 ? 'are' : 'is'} kept outside {hub}, so a rider cannot deliver {blocked.length > 1 ? 'them' : 'it'} yet. Remove {blocked.length > 1 ? 'them' : 'it'} from your cart or book on WhatsApp.
        </Notice>
      )}

      <form onSubmit={submit} className="mt-6 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          <section>
            <h2 className="text-[18px] font-bold">Where should the rider bring it?</h2>
            <div className="mt-4">
              <Suspense fallback={<MapSkeleton className="h-80" />}>
                <MapPicker value={pin} onChange={setPin} zones={zones.active} className="h-80" />
              </Suspense>
              {!pin && <p className="mt-2 text-[13px] font-semibold text-amber-800">Place the pin to continue.</p>}
              {pin && zone && <p className="mt-2 text-[13px] font-semibold text-brand">Delivery area: {zone.name}</p>}
              {pin && !zone && nearest && <p className="mt-2 text-[13px] font-semibold text-red-800">This pin is about {fmtDist(nearest.d)} outside {nearest.z.name}. Move the pin, or tap Use my current location if you are at your door. Not in our area? Book on WhatsApp.</p>}
            </div>
            <div className="mt-5 grid gap-4">
              <div><Label htmlFor="a">Address</Label><input id="a" required value={address} onChange={(e) => setAddress(e.target.value)} className={field} /></div>
              <div><Label htmlFor="l">Nearest landmark</Label><input id="l" placeholder="For example, behind the clinic" value={landmark} onChange={(e) => setLandmark(e.target.value)} className={field} /></div>
              <div><Label htmlFor="n">Note for the rider (optional)</Label><input id="n" value={notes} onChange={(e) => setNotes(e.target.value)} className={field} /></div>
              <label className="flex min-h-11 items-center gap-2 text-[14px]"><input type="checkbox" checked={save} onChange={(e) => setSave(e.target.checked)} className="accent-[var(--color-brand)]" /> Save this as my delivery location</label>
            </div>
          </section>

          <section>
            <h2 className="text-[18px] font-bold">Payment</h2>
            <div className="mt-4 grid gap-3">
              <label className={radio(pay === 'online', false)}>
                <input type="radio" name="pay" checked={pay === 'online'} onChange={() => setPay('online')} className="mt-1 accent-[var(--color-brand)]" />
                <span>
                  <span className="block text-[14px] font-semibold">Pay online when the rider has your parcel</span>
                  <span className="text-[13px] text-muted">Mobile money or card, through PayChangu. You pay nothing now. A Pay now button appears on your order page once a rider picks your parcel up, and the rider hands it over after payment shows as Paid.</span>
                </span>
              </label>
              <label className={radio(pay === 'cod', !profile.cod_unlocked)}>
                <input type="radio" name="pay" disabled={!profile.cod_unlocked} checked={pay === 'cod'} onChange={() => setPay('cod')} className="mt-1 accent-[var(--color-brand)]" />
                <span>
                  <span className="block text-[14px] font-semibold">Cash on delivery</span>
                  <span className="text-[13px] text-muted">
                    {profile.cod_unlocked ? 'Pay cash to the rider when your parcel arrives.' : `Unlocks after ${profile.cod_unlock_at} completed, paid orders. You have ${profile.paid_orders}; ${need} to go.`}
                  </span>
                </span>
              </label>
            </div>
          </section>
        </div>

        <aside className="h-fit rounded-xl border border-line bg-white p-5 lg:sticky lg:top-24">
          <h2 className="text-[18px] font-bold">Order summary</h2>
          <ul className="mt-4 divide-y divide-line text-[14px]">
            {items.map((i) => (
              <li key={i.variantId} className="flex justify-between gap-3 py-2">
                <span>{i.name} <span className="text-muted">({i.label}) x {i.qty}</span></span>
                <span className="font-semibold">{money(i.price * i.qty)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 space-y-1 border-t border-line pt-3 text-[14px]">
            <div className="flex justify-between"><span>Items</span><span>{money(subtotal)}</span></div>
            <div className="flex justify-between"><span>Delivery</span><span>{fee > 0 ? money(fee) : 'Free for now'}</span></div>
            <div className="flex justify-between text-[15px] font-bold"><span>Total</span><span className="text-brand">{money(total)}</span></div>
          </div>
          {error && <Notice tone="error">{error}</Notice>}
          <button type="submit" disabled={busy || !ready} className={`${primaryBtn} mt-5 w-full`}>{busy ? 'Placing order...' : 'Place order'}</button>
          {!ready && <p className="mt-2 text-[12px] text-muted">Place the pin inside a delivery area and fill in your address to continue.</p>}
        </aside>
      </form>
    </Page>
  );
}
