import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Page, Notice, field, primaryBtn } from '../components/ui';
import { getOrder, submitPayment } from '../api';
import { useStore } from '../store';
import { money, rememberOrder, recallPhone, waLink } from '../lib';

const STATUS = { pending: 'Received', confirmed: 'Confirmed', packed: 'Packed', out_for_delivery: 'Out for delivery', delivered: 'Delivered', cancelled: 'Cancelled' };
const PAYMENT = { unpaid: 'Unpaid', pending: 'Verifying payment', paid: 'Paid' };
const Chip = ({ children }) => <span className="rounded-full border border-line-strong bg-white px-3 py-1 text-[12px] font-semibold">{children}</span>;

export default function Order() {
  const { orderNo } = useParams();
  const { state } = useLocation();
  const { shop } = useStore();
  const [phone, setPhone] = useState(state?.phone || recallPhone(orderNo));
  const [o, setO] = useState(null);
  const [err, setErr] = useState('');
  const [provider, setProvider] = useState('airtel');
  const [ref, setRef] = useState('');
  const [busy, setBusy] = useState(false);

  const load = (ph) =>
    getOrder(orderNo, ph)
      .then((d) => { setO(d); setErr(''); rememberOrder(orderNo, ph); })
      .catch((e) => setErr(e.message));

  useEffect(() => { if (phone) load(phone); }, [orderNo]);

  const sendRef = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      await submitPayment(orderNo, { phone, provider, reference: ref });
      await load(phone);
      toast.success('Payment reference sent. We will verify it and confirm your order.');
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  if (!o) {
    return (
      <Page>
        <h1 className="text-[22px] font-bold md:text-[28px]">Order {orderNo}</h1>
        <form onSubmit={(e) => { e.preventDefault(); load(phone); }} className="mt-5 max-w-sm">
          <label htmlFor="ph" className="mb-1 block text-[13px] font-semibold">Phone number used for this order</label>
          <input id="ph" type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} className={field} />
          {err && <Notice tone="error">{err}</Notice>}
          <button className={`${primaryBtn} mt-4`}>View order</button>
        </form>
      </Page>
    );
  }

  const unpaidMomo = o.payment_method === 'mobile_money' && o.payment_status === 'unpaid' && o.status !== 'cancelled';
  const deadline = new Date(new Date(o.created_at).getTime() + (shop.unpaidHours || 24) * 3600000).toLocaleString();

  return (
    <Page>
      <h1 className="text-[22px] font-bold md:text-[28px]">Order {o.order_no}</h1>
      <p className="mt-1 text-[14px] text-muted">Placed {new Date(o.created_at).toLocaleString()}. Keep this order number; you need it with your phone number to track the order.</p>
      <div className="mt-4 flex flex-wrap gap-2"><Chip>{STATUS[o.status]}</Chip><Chip>{PAYMENT[o.payment_status]}</Chip></div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          {o.status === 'cancelled' && (
            <Notice>This order was cancelled{o.payment_status === 'unpaid' ? ' because payment was not received in time' : ''}. You are welcome to place a new order.</Notice>
          )}
          {unpaidMomo && (
            <section className="rounded-xl border border-brand bg-white p-5">
              <h2 className="text-[18px] font-bold">Pay {money(o.subtotal)} by mobile money</h2>
              <p className="mt-1 text-[13px] text-muted">Pay before {deadline}. Unpaid orders are cancelled automatically after that.</p>
              <div className="mt-3 space-y-1 text-[14px]">
                {shop.airtel && <p>Airtel Money: <strong>{shop.airtel}</strong></p>}
                {shop.mpamba && <p>TNM Mpamba: <strong>{shop.mpamba}</strong></p>}
                {shop.accountName && <p>Account name: <strong>{shop.accountName}</strong></p>}
              </div>
              <p className="mt-3 text-[13px] text-muted">After you pay, enter the transaction reference from the confirmation message. We confirm your order once the payment is verified.</p>
              <form onSubmit={sendRef} className="mt-4 grid gap-3 sm:grid-cols-[auto_1fr_auto]">
                <select aria-label="Network you paid with" value={provider} onChange={(e) => setProvider(e.target.value)} className={field}>
                  <option value="airtel">Airtel Money</option>
                  <option value="mpamba">TNM Mpamba</option>
                </select>
                <input aria-label="Transaction reference" required value={ref} onChange={(e) => setRef(e.target.value)} placeholder="Transaction reference" className={field} />
                <button disabled={busy} className={primaryBtn}>{busy ? 'Sending' : 'Send reference'}</button>
              </form>
              {err && <Notice tone="error">{err}</Notice>}
            </section>
          )}
          {o.payment_method === 'mobile_money' && o.payment_status === 'pending' && (
            <Notice>We received your payment reference <strong>{o.payment_ref}</strong> and will confirm once the payment is verified.</Notice>
          )}
          {o.payment_method === 'cod' && <Notice>Pay {money(o.subtotal)} in cash when your order arrives.</Notice>}

          <section>
            <h2 className="text-[18px] font-bold">Delivery</h2>
            <div className="mt-3 rounded-xl border border-line bg-sand p-4 text-[14px]">
              {o.delivery_note.split('\n').map((l) => <p key={l}>{l}</p>)}
            </div>
            <p className="mt-3 text-[14px]">{o.customer_name}, {o.phone}<br />{o.address}, {o.city}</p>
          </section>
        </div>

        <aside className="h-fit rounded-xl border border-line bg-white p-5">
          <h2 className="text-[18px] font-bold">Items</h2>
          <ul className="mt-4 divide-y divide-line text-[14px]">
            {o.items.map((i, n) => (
              <li key={n} className="flex justify-between gap-3 py-2">
                <span>{i.name} <span className="text-muted">({i.variant_label}) x {i.qty}</span></span>
                <span className="font-semibold">{money(i.unit_price * i.qty)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex justify-between border-t border-line pt-3 text-[15px]">
            <span>Total</span><span className="font-bold text-brand">{money(o.subtotal)}</span>
          </div>
          <p className="mt-3 text-[13px] text-muted">
            {o.transport_fee != null ? `Transport cost confirmed: ${money(o.transport_fee)}, paid separately.` : 'Transport is not included. We will contact you to confirm the transport cost before dispatch.'}
          </p>
          {shop.whatsapp && (
            <a
              href={waLink(shop.whatsapp, `Hello Abdul's Halaal Market, I placed order ${o.order_no} for ${money(o.subtotal)}.`)}
              target="_blank" rel="noopener noreferrer"
              className="mt-5 inline-flex w-full items-center justify-center rounded-full border border-brand px-6 py-2.5 text-[13px] font-semibold text-brand transition-colors duration-150 hover:bg-sand"
            >
              Message us on WhatsApp about this order
            </a>
          )}
          <Link to="/" className="mt-5 inline-block text-[13px] font-semibold text-brand underline">Continue shopping</Link>
        </aside>
      </div>
    </Page>
  );
}
