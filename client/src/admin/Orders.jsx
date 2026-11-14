import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Notice, field, primaryBtn } from '../components/ui';
import { money, waLink } from '../lib';
import { useApi } from './Auth';

const STATUS = { pending: 'Received', confirmed: 'Confirmed', packed: 'Packed', out_for_delivery: 'Out for delivery', delivered: 'Delivered', cancelled: 'Cancelled' };
const PAYMENT = { unpaid: 'Unpaid', pending: 'Verify payment', paid: 'Paid' };
const METHOD = { cod: 'Cash on delivery', mobile_money: 'Mobile money' };
const PAGE = 25;

const Chip = ({ children, warn }) => (
  <span className={`rounded-full border px-3 py-1 text-[12px] font-semibold ${warn ? 'border-amber-400 bg-amber-50 text-amber-900' : 'border-line-strong bg-white'}`}>{children}</span>
);

export function OrdersList() {
  const api = useApi();
  const [f, setF] = useState({ status: '', payment: '', q: '' });
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ items: [], total: 0, counts: { pending: 0, verify: 0 } });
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
        <Chip warn={data.counts.pending > 0}>{data.counts.pending} new</Chip>
        <Chip warn={data.counts.verify > 0}>{data.counts.verify} payments to verify</Chip>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <input aria-label="Search orders" placeholder="Search order no, name or phone" value={f.q} onChange={set('q')} className={field} />
        <select aria-label="Order status" value={f.status} onChange={set('status')} className={field}>
          <option value="">All statuses</option>
          {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select aria-label="Payment status" value={f.payment} onChange={set('payment')} className={field}>
          <option value="">All payments</option>
          {Object.entries(PAYMENT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      {err && <Notice tone="error">{err}</Notice>}
      <div className="mt-5 overflow-x-auto rounded-xl border border-line bg-white">
        <table className="w-full text-left text-[14px]">
          <thead className="border-b border-line text-[12px] text-muted">
            <tr>{['Order', 'Customer', 'Total', 'Payment', 'Status', 'Placed'].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-line">
            {data.items.map((o) => (
              <tr key={o.id} className="hover:bg-cream">
                <td className="px-4 py-3"><Link to={`/admin/orders/${o.id}`} className="font-semibold text-brand underline">{o.order_no}</Link></td>
                <td className="px-4 py-3">{o.customer_name}<br /><span className="text-[12px] text-muted">{o.phone}, {o.city}</span></td>
                <td className="px-4 py-3 font-semibold">{money(o.subtotal)}</td>
                <td className="px-4 py-3">{METHOD[o.payment_method]}<br /><span className={`text-[12px] ${o.payment_status === 'pending' ? 'font-semibold text-amber-800' : 'text-muted'}`}>{PAYMENT[o.payment_status]}</span></td>
                <td className="px-4 py-3">{STATUS[o.status]}</td>
                <td className="px-4 py-3 text-muted">{new Date(o.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
            {!data.items.length && <tr><td colSpan={6} className="px-4 py-8 text-center text-muted">No orders match.</td></tr>}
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
  const [fee, setFee] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () =>
    api('GET', `/orders/${id}`)
      .then((d) => { setO(d); setStatus(d.status); setPayment(d.payment_status); setFee(d.transport_fee == null ? '' : String(Number(d.transport_fee))); })
      .catch((e) => setErr(e.message));
  useEffect(() => { load(); }, [id]);

  const save = async () => {
    setBusy(true); setMsg(''); setErr('');
    try {
      await api('PATCH', `/orders/${id}`, { status, payment_status: payment, transport_fee: fee === '' ? null : Number(fee) });
      await load();
      setMsg('Saved.');
    } catch (e) {
      setErr(e.message);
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
      <p className="text-[14px] text-muted">Placed {new Date(o.created_at).toLocaleString()}</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className="rounded-xl border border-line bg-white p-5">
            <h2 className="text-[16px] font-bold">Customer</h2>
            <p className="mt-2 text-[14px]">
              {o.customer_name}<br />
              <a href={`tel:${o.phone}`} className="text-brand underline">{o.phone}</a>
              {' '}<a href={waLink(o.phone)} target="_blank" rel="noopener noreferrer" className="text-brand underline">WhatsApp</a>
              {o.email && <><br />{o.email}</>}
            </p>
            <p className="mt-3 text-[14px]">{o.address}, {o.city}</p>
            {o.notes && <p className="mt-3 text-[14px]"><span className="font-semibold">Notes:</span> {o.notes}</p>}
          </section>

          <section className="rounded-xl border border-line bg-white p-5">
            <h2 className="text-[16px] font-bold">Delivery</h2>
            <div className="mt-2 text-[14px]">{o.delivery_note.split('\n').map((l) => <p key={l}>{l}</p>)}</div>
          </section>

          <section className="rounded-xl border border-line bg-white p-5">
            <h2 className="text-[16px] font-bold">Items</h2>
            <ul className="mt-3 divide-y divide-line text-[14px]">
              {o.items.map((i, n) => (
                <li key={n} className="flex justify-between gap-3 py-2">
                  <span>{i.name} <span className="text-muted">({i.variant_label}) x {i.qty}</span></span>
                  <span className="font-semibold">{money(i.unit_price * i.qty)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex justify-between border-t border-line pt-3 text-[15px]"><span>Total</span><span className="font-bold text-brand">{money(o.subtotal)}</span></div>
          </section>
        </div>

        <aside className="h-fit space-y-4 rounded-xl border border-line bg-white p-5">
          <div>
            <h2 className="text-[16px] font-bold">Payment</h2>
            <p className="mt-2 text-[14px]">
              {METHOD[o.payment_method]}
              {o.payment_ref && <><br />{o.payment_provider === 'airtel' ? 'Airtel Money' : 'TNM Mpamba'} reference: <strong>{o.payment_ref}</strong></>}
              {o.payment_method === 'mobile_money' && !o.payment_ref && <><br /><span className="text-muted">No reference sent yet.</span></>}
            </p>
          </div>
          <div>
            <label htmlFor="ps" className="mb-1 block text-[13px] font-semibold">Payment status</label>
            <select id="ps" value={payment} onChange={(e) => setPayment(e.target.value)} className={field}>
              {Object.entries(PAYMENT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="os" className="mb-1 block text-[13px] font-semibold">Order status</label>
            <select id="os" value={status} disabled={cancelled} onChange={(e) => setStatus(e.target.value)} className={field}>
              {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            {status === 'cancelled' && !cancelled && <p className="mt-1 text-[12px] text-muted">Cancelling returns the items to stock. This cannot be undone.</p>}
            {cancelled && <p className="mt-1 text-[12px] text-muted">Cancelled orders cannot be reopened.</p>}
          </div>
          {o.cancel_note && <p className="text-[12px] text-muted">{o.cancel_note}</p>}
          <div>
            <label htmlFor="tf" className="mb-1 block text-[13px] font-semibold">Transport cost confirmed with customer (MK)</label>
            <input id="tf" type="number" min="0" step="1" inputMode="numeric" value={fee} onChange={(e) => setFee(e.target.value)} placeholder="Not set yet" className={field} />
            <p className="mt-1 text-[12px] text-muted">Shown to the customer on their order page.</p>
          </div>
          <button disabled={busy} onClick={save} className={`${primaryBtn} w-full`}>{busy ? 'Saving' : 'Save changes'}</button>
          {msg && <p className="text-[13px] font-semibold text-brand" role="status">{msg}</p>}
          {err && <Notice tone="error">{err}</Notice>}
        </aside>
      </div>
    </>
  );
}
