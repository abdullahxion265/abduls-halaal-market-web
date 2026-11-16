import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Chip, Notice, field, primaryBtn } from '../components/ui';
import { money, waLink } from '../lib';
import { PAYMENT_TEXT, STATUS_TEXT } from '../status';
import { useApi } from './Auth';

const METHOD = { cod: 'Cash on delivery', online: 'Online (PayChangu)' };
const PAGE = 25;
const when = (d) => (d ? new Date(d).toLocaleString() : 'not yet');

export function OrdersList() {
  const api = useApi();
  const [f, setF] = useState({ status: '', payment: '', q: '' });
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ items: [], total: 0, counts: { waiting: 0, onroad: 0 } });
  const [err, setErr] = useState('');

  useEffect(() => {
    const t = setTimeout(() => {
      const p = new URLSearchParams({ limit: PAGE, offset: page * PAGE });
      Object.entries(f).forEach(([k, v]) => v && p.set(k, v));
      api('GET', `/orders?${p}`).then((d) => { setData(d); setErr(''); }).catch((e) => setErr(e.message));
    }, f.q ? 250 : 0);
    return () => clearTimeout(t);
  }, [f, page, api]);

  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setPage(0); };
  const pages = Math.max(1, Math.ceil(data.total / PAGE));

  return (
    <>
      <h1 className="text-[22px] font-bold md:text-[28px]">Orders</h1>
      <div className="mt-3 flex flex-wrap gap-2">
        <Chip tone={data.counts.waiting > 0 ? 'warn' : undefined}>{data.counts.waiting} waiting for a rider</Chip>
        <Chip>{data.counts.onroad} on the road</Chip>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <input aria-label="Search orders" placeholder="Search order no, name or phone" value={f.q} onChange={set('q')} className={field} />
        <select aria-label="Order status" value={f.status} onChange={set('status')} className={field}>
          <option value="">All statuses</option>
          {Object.entries(STATUS_TEXT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select aria-label="Payment status" value={f.payment} onChange={set('payment')} className={field}>
          <option value="">All payments</option>
          {Object.entries(PAYMENT_TEXT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      {err && <Notice tone="error">{err}</Notice>}
      <div className="mt-5 overflow-x-auto rounded-xl border border-line bg-white">
        <table className="w-full text-left text-[14px]">
          <thead className="border-b border-line text-[12px] text-muted">
            <tr>{['Order', 'Customer', 'Total', 'Payment', 'Status', 'Rider', 'Placed'].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-line">
            {data.items.map((o) => (
              <tr key={o.id} className="hover:bg-cream">
                <td className="px-4 py-3"><Link to={`/admin/orders/${o.id}`} className="font-semibold text-brand underline">{o.order_no}</Link></td>
                <td className="px-4 py-3">{o.customer_name}<br /><span className="text-[12px] text-muted">{o.phone}, {o.city}</span></td>
                <td className="px-4 py-3 font-semibold">{money(o.total)}</td>
                <td className="px-4 py-3">{METHOD[o.payment_method]}<br /><span className="text-[12px] text-muted">{PAYMENT_TEXT[o.payment_status]}</span></td>
                <td className="px-4 py-3">{STATUS_TEXT[o.status]}</td>
                <td className="px-4 py-3">{o.rider || <span className="text-muted">none</span>}</td>
                <td className="px-4 py-3 text-muted">{new Date(o.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
            {!data.items.length && <tr><td colSpan={7} className="px-4 py-8 text-center text-muted">No orders match.</td></tr>}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="mt-4 flex items-center justify-between text-[14px]">
          <button disabled={page === 0} onClick={() => setPage(page - 1)} className={primaryBtn}>Previous</button>
          <span className="text-muted">Page {page + 1} of {pages}</span>
          <button disabled={page >= pages - 1} onClick={() => setPage(page + 1)} className={primaryBtn}>Next</button>
        </div>
      )}
    </>
  );
}

export function OrderDetail() {
  const { id } = useParams();
  const api = useApi();
  const [o, setO] = useState(null);
  const [status, setStatus] = useState('');
  const [payment, setPayment] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () =>
    api('GET', `/orders/${id}`).then((d) => { setO(d); setStatus(d.status); setPayment(d.payment_status); }).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, [id]);

  const save = async () => {
    setBusy(true);
    try {
      await api('PATCH', `/orders/${id}`, { status, payment_status: payment });
      await load();
      toast.success('Order updated');
    } catch (e) {
      toast.error(e.message, { duration: 7000 });
    } finally {
      setBusy(false);
    }
  };

  if (!o) return err ? <Notice tone="error">{err}</Notice> : <p className="text-muted">Loading</p>;
  const cancelled = o.status === 'cancelled';

  return (
    <>
      <Link to="/admin/orders" className="text-[13px] font-semibold text-brand underline">All orders</Link>
      <h1 className="mt-2 text-[22px] font-bold md:text-[28px]">Order {o.order_no}</h1>
      <p className="text-[14px] text-muted">Placed {when(o.created_at)}</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className="rounded-xl border border-line bg-white p-5">
            <h2 className="text-[16px] font-bold">Customer</h2>
            <p className="mt-2 text-[14px]">
              {o.customer_name}<br />
              <a href={`tel:+${o.phone}`} className="text-brand underline">{o.phone}</a>{' '}
              <a href={waLink(o.phone)} target="_blank" rel="noopener noreferrer" className="text-brand underline">WhatsApp</a>
              {o.email && <><br />{o.email}</>}
            </p>
            <p className="mt-3 text-[14px]">{o.address}{o.landmark ? `, near ${o.landmark}` : ''}<br />{o.city}</p>
            {o.dest_lat != null && (
              <a href={`https://www.openstreetmap.org/?mlat=${o.dest_lat}&mlon=${o.dest_lng}#map=17/${o.dest_lat}/${o.dest_lng}`} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-[14px] font-semibold text-brand underline">Open the delivery pin on a map</a>
            )}
            {o.notes && <p className="mt-3 text-[14px]"><span className="font-semibold">Note:</span> {o.notes}</p>}
          </section>

          <section className="rounded-xl border border-line bg-white p-5">
            <h2 className="text-[16px] font-bold">Progress</h2>
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[14px]">
              <dt className="text-muted">Rider</dt><dd>{o.rider_name ? `${o.rider_name} (${o.rider_phone})` : 'none yet'}</dd>
              <dt className="text-muted">Picked up</dt><dd>{when(o.picked_up_at)}</dd>
              <dt className="text-muted">Paid</dt><dd>{when(o.paid_at)}</dd>
              <dt className="text-muted">Rider confirmed delivery</dt><dd>{when(o.rider_confirmed_at)}</dd>
              <dt className="text-muted">Buyer confirmed delivery</dt><dd>{when(o.buyer_confirmed_at)}</dd>
              <dt className="text-muted">Completed</dt><dd>{when(o.completed_at)}</dd>
            </dl>
          </section>

          <section className="rounded-xl border border-line bg-white p-5">
            <h2 className="text-[16px] font-bold">Items</h2>
            <ul className="mt-3 divide-y divide-line text-[14px]">
              {o.items.map((i, n) => (
                <li key={n} className="flex justify-between gap-3 py-2"><span>{i.name} <span className="text-muted">({i.variant_label}) x {i.qty}</span></span><span className="font-semibold">{money(i.unit_price * i.qty)}</span></li>
              ))}
            </ul>
            <div className="mt-3 flex justify-between border-t border-line pt-3 text-[15px]"><span>Total</span><span className="font-bold text-brand">{money(o.total)}</span></div>
          </section>

          {o.payments.length > 0 && (
            <section className="rounded-xl border border-line bg-white p-5">
              <h2 className="text-[16px] font-bold">PayChangu attempts</h2>
              <ul className="mt-2 divide-y divide-line text-[13px]">
                {o.payments.map((p) => (
                  <li key={p.tx_ref} className="py-2"><strong>{p.status}</strong>, {money(p.amount)}, {when(p.created_at)}<br /><span className="text-muted">{p.tx_ref}</span></li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="h-fit space-y-4 rounded-xl border border-line bg-white p-5">
          <div>
            <h2 className="text-[16px] font-bold">Payment</h2>
            <p className="mt-1 text-[14px]">{METHOD[o.payment_method]}</p>
          </div>
          <div>
            <label htmlFor="ps" className="mb-1 block text-[13px] font-semibold">Payment status</label>
            <select id="ps" value={payment} onChange={(e) => setPayment(e.target.value)} className={field}>
              {Object.entries(PAYMENT_TEXT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <p className="mt-1 text-[12px] text-muted">PayChangu payments mark themselves paid. Only change this if you checked your PayChangu dashboard.</p>
          </div>
          <div>
            <label htmlFor="os" className="mb-1 block text-[13px] font-semibold">Order status</label>
            <select id="os" value={status} disabled={cancelled} onChange={(e) => setStatus(e.target.value)} className={field}>
              <option value="pending">Waiting for a rider (release to the queue)</option>
              <option value="with_rider" disabled={o.status !== 'with_rider'}>With a rider</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
            {status === 'cancelled' && !cancelled && <p className="mt-1 text-[12px] text-muted">Cancelling returns the items to stock. This cannot be undone.</p>}
            {cancelled && <p className="mt-1 text-[12px] text-muted">{o.cancel_note || 'Cancelled'}. Cancelled orders cannot be reopened.</p>}
          </div>
          <button disabled={busy} onClick={save} className={`${primaryBtn} w-full`}>{busy ? 'Saving...' : 'Save changes'}</button>
        </aside>
      </div>
    </>
  );
}
