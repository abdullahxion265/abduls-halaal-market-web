import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Check, Phone } from 'lucide-react';
import { toast } from 'sonner';
import { Chip, MapSkeleton, Notice, Page, primaryBtn } from '../components/ui';
import { useAccount } from '../account';
import { money } from '../lib';
import { PAYMENT_TEXT, STATUS_TEXT, statusTone } from '../status';

const TrackMap = lazy(() => import('../maps/TrackMap'));

function Steps({ o }) {
  const done = o.status === 'completed' ? 4 : o.status === 'with_rider' ? (o.rider_confirmed_at ? 3 : 2) : 1;
  const names = ['Order placed', 'Rider picked it up', 'Rider delivered', 'Completed'];
  return (
    <ol className="grid gap-2 sm:grid-cols-4">
      {names.map((n, i) => (
        <li key={n} className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-[13px] ${i < done ? 'border-brand bg-white font-semibold text-brand' : 'border-line bg-cream text-muted'}`}>
          <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full ${i < done ? 'bg-brand text-white' : 'bg-line'}`}>{i < done ? <Check size={12} strokeWidth={3} aria-hidden="true" /> : i + 1}</span>
          {n}
        </li>
      ))}
    </ol>
  );
}

export default function MyOrder() {
  const { id } = useParams();
  const { api } = useAccount();
  const [sp, setSp] = useSearchParams();
  const [o, setO] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api('GET', `/me/orders/${id}`).then((d) => { setO(d); setErr(''); }).catch((e) => setErr(e.message)), [api, id]);
  useEffect(() => { load(); }, [load]);

  // Coming back from PayChangu: ask the server to confirm the payment with PayChangu.
  useEffect(() => {
    const paidBack = sp.get('paid') === '1';
    const failedBack = sp.get('pay') === 'failed';
    if (!paidBack && !failedBack) return;
    api('POST', `/me/orders/${id}/pay/verify`)
      .then((r) => (r.paid
        ? toast.success('Payment received. Thank you!')
        : failedBack
        ? toast.error('The payment was not completed. You can try again with Pay now.', { duration: 8000 })
        : toast('We are still confirming your payment. This page updates by itself.')))
      .then(load)
      .catch(() => {})
      .finally(() => setSp({}, { replace: true }));
  }, []);

  // Keep the page live while the order is moving (rider position, payment, delivery).
  useEffect(() => {
    if (!o || !['pending', 'with_rider'].includes(o.status)) return;
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, [o?.status, load]);

  const act = async (fn, okMsg) => {
    setBusy(true);
    try {
      const r = await fn();
      if (okMsg) toast.success(okMsg);
      return r;
    } catch (e) {
      toast.error(e.message, { duration: 7000 });
    } finally {
      setBusy(false);
      load();
    }
  };

  const payNow = async () => {
    setBusy(true);
    try {
      const r = await api('POST', `/me/orders/${id}/pay`);
      if (r.checkout_url) window.location.href = r.checkout_url;
      else { toast.success('Payment received. Thank you!'); load(); }
    } catch (e) {
      toast.error(e.message, { duration: 7000 });
    } finally {
      setBusy(false);
    }
  };

  if (err && !o) return <Page><Notice tone="error">{err}</Notice><Link to="/orders" className="mt-4 inline-block font-semibold text-brand underline">My orders</Link></Page>;
  if (!o) return <Page><p className="text-muted">Loading...</p></Page>;

  const online = o.payment_method === 'online';
  const onRoad = o.status === 'with_rider';
  const stale = o.rider?.last_seen && Date.now() - new Date(o.rider.last_seen).getTime() > 120000;
  const canConfirm = onRoad && !o.buyer_confirmed_at && (!online || o.payment_status === 'paid');

  return (
    <Page>
      <Link to="/orders" className="text-[13px] font-semibold text-brand underline">My orders</Link>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[22px] font-bold md:text-[28px]">Order {o.order_no}</h1>
        <div className="flex gap-2"><Chip tone={statusTone(o.status)}>{STATUS_TEXT[o.status]}</Chip><Chip tone={o.payment_status === 'paid' ? 'good' : undefined}>{PAYMENT_TEXT[o.payment_status]}</Chip></div>
      </div>

      {o.status !== 'cancelled' && <div className="mt-5"><Steps o={o} /></div>}
      {o.status === 'cancelled' && <Notice>This order was cancelled{o.cancel_note ? ` (${o.cancel_note.toLowerCase()})` : ''}. You are welcome to place a new order.</Notice>}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          {o.status === 'pending' && (
            <Notice>Waiting for a rider to pick up your order. As soon as one does, you will see the rider on the map here{online ? ' and a Pay now button' : ''}.</Notice>
          )}

          {onRoad && (
            <section className="rounded-xl border border-line bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[16px] font-bold">Your rider{o.rider ? `: ${o.rider.name}` : ''}</h2>
                {o.rider?.phone && <a href={`tel:+${o.rider.phone}`} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-brand px-4 text-[13px] font-semibold text-brand hover:bg-sand"><Phone size={16} strokeWidth={1.75} aria-hidden="true" /> Call rider</a>}
              </div>
              {o.dest_lat != null && (
                <div className="mt-3">
                  <Suspense fallback={<MapSkeleton />}><TrackMap dest={{ lat: o.dest_lat, lng: o.dest_lng }} rider={o.rider ? { ...o.rider } : null} /></Suspense>
                  <p className="mt-2 text-[12px] text-muted">
                    {o.rider?.lat == null ? 'Waiting for the rider to share their position.' : stale ? 'The rider position is a few minutes old.' : 'Live position, updates every few seconds.'}
                  </p>
                </div>
              )}
            </section>
          )}

          <section className="rounded-xl border border-line bg-white p-5">
            <h2 className="text-[16px] font-bold">Payment</h2>
            {o.payment_status === 'paid' ? (
              <p className="mt-2 flex items-center gap-2 text-[14px] font-semibold text-brand"><Check size={16} strokeWidth={2.5} aria-hidden="true" /> Paid {money(o.total)}</p>
            ) : online ? (
              onRoad ? (
                <>
                  <p className="mt-2 text-[14px]">Your rider has your parcel. Pay <strong>{money(o.total)}</strong> now by mobile money or card. The rider hands the parcel over once this shows as Paid.</p>
                  <button disabled={busy} onClick={payNow} className={`${primaryBtn} mt-4`}>{busy ? 'Opening payment...' : `Pay ${money(o.total)} now`}</button>
                </>
              ) : (
                <p className="mt-2 text-[14px] text-muted">You pay online after a rider picks up your parcel. A Pay now button appears here at that moment.</p>
              )
            ) : (
              <p className="mt-2 text-[14px]">Pay <strong>{money(o.total)}</strong> in cash to the rider when your parcel arrives.</p>
            )}
          </section>

          {onRoad && (
            <section className="rounded-xl border border-line bg-white p-5">
              <h2 className="text-[16px] font-bold">Parcel delivered?</h2>
              <p className="mt-1 text-[14px] text-muted">The order is completed when you and the rider have both pressed Parcel delivered.</p>
              <ul className="mt-3 space-y-1 text-[14px]">
                <li>Rider: {o.rider_confirmed_at ? <strong className="text-brand">confirmed</strong> : 'not yet'}</li>
                <li>You: {o.buyer_confirmed_at ? <strong className="text-brand">confirmed</strong> : 'not yet'}</li>
              </ul>
              {!o.buyer_confirmed_at && (
                <button
                  disabled={busy || !canConfirm}
                  onClick={() => window.confirm('Press OK only if you have your parcel in your hands.') && act(() => api('POST', `/me/orders/${id}/received`), 'Thanks for confirming')}
                  className={`${primaryBtn} mt-4`}
                >
                  Parcel delivered
                </button>
              )}
              {!o.buyer_confirmed_at && online && o.payment_status !== 'paid' && <p className="mt-2 text-[12px] text-muted">Pay first, then confirm when the parcel arrives.</p>}
            </section>
          )}
          {o.status === 'completed' && <Notice>Delivered and completed. Thank you for shopping with Abdul's Halaal Market.</Notice>}
          {o.status === 'pending' && (
            <button disabled={busy} onClick={() => window.confirm('Cancel this order?') && act(() => api('POST', `/me/orders/${id}/cancel`), 'Order cancelled')} className="inline-flex min-h-11 items-center text-[13px] font-semibold text-red-800 underline">Cancel this order</button>
          )}
        </div>

        <aside className="h-fit space-y-4 rounded-xl border border-line bg-white p-5">
          <h2 className="text-[16px] font-bold">Items</h2>
          <ul className="divide-y divide-line text-[14px]">
            {o.items.map((i, n) => (
              <li key={n} className="flex justify-between gap-3 py-2"><span>{i.name} <span className="text-muted">({i.variant_label}) x {i.qty}</span></span><span className="font-semibold">{money(i.unit_price * i.qty)}</span></li>
            ))}
          </ul>
          <div className="space-y-1 border-t border-line pt-3 text-[14px]">
            <div className="flex justify-between"><span>Items</span><span>{money(o.subtotal)}</span></div>
            <div className="flex justify-between"><span>Delivery</span><span>{o.delivery_fee > 0 ? money(o.delivery_fee) : 'Free'}</span></div>
            <div className="flex justify-between text-[15px] font-bold"><span>Total</span><span className="text-brand">{money(o.total)}</span></div>
          </div>
          <div className="border-t border-line pt-3 text-[14px]">
            <p className="font-semibold">Delivering to</p>
            <p className="text-muted">{o.address}{o.landmark ? `, near ${o.landmark}` : ''}<br />{o.city}</p>
          </div>
        </aside>
      </div>
    </Page>
  );
}
