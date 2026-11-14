import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Page, Notice, field, primaryBtn } from '../components/ui';
import { createOrder, getDelivery } from '../api';
import { useStore } from '../store';
import { money, rememberOrder } from '../lib';
import { track } from '../pixel';

export default function Checkout() {
  const { items, subtotal, clear, shop, refresh, notice, dismissNotice } = useStore();
  const nav = useNavigate();
  const [f, setF] = useState({ name: '', phone: '', email: '', city: '', address: '', notes: '' });
  const [pay, setPay] = useState('mobile_money');
  const [lines, setLines] = useState([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const origins = [...new Set(items.map((i) => i.origin))].join(',');
  const codOk = lines.length > 0 && lines.every((l) => l.method === 'home');

  useEffect(() => {
    if (!f.city) return setLines([]);
    getDelivery(f.city, origins).then(setLines).catch(() => setLines([]));
  }, [f.city, origins]);

  useEffect(() => { refresh(); }, []);

  useEffect(() => {
    if (items.length) track('InitiateCheckout', { value: subtotal, currency: 'MWK', num_items: items.length });
  }, []);

  useEffect(() => {
    if (!codOk && pay === 'cod') setPay('mobile_money');
  }, [codOk, pay]);

  if (!items.length) {
    return (
      <Page>
        <h1 className="text-[22px] font-bold md:text-[28px]">Checkout</h1>
        <Notice>Your cart is empty. <Link to="/" className="font-semibold text-brand underline">Browse products</Link></Notice>
      </Page>
    );
  }

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      const { orderNo } = await createOrder({
        customer: f,
        paymentMethod: pay,
        items: items.map((i) => ({ variantId: i.variantId, qty: i.qty })),
      });
      rememberOrder(orderNo, f.phone);
      track('Purchase', { value: subtotal, currency: 'MWK' });
      nav(`/order/${orderNo}`, { replace: true, state: { phone: f.phone } });
      clear();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  const Label = ({ children, htmlFor }) => <label htmlFor={htmlFor} className="mb-1 block text-[13px] font-semibold">{children}</label>;
  const radio = (active, disabled) =>
    `flex cursor-pointer items-start gap-3 rounded-xl border bg-white p-4 ${active ? 'border-brand' : 'border-line'} ${disabled ? 'cursor-not-allowed opacity-50' : 'hover:border-brand'}`;

  return (
    <Page>
      <h1 className="text-[22px] font-bold md:text-[28px]">Checkout</h1>
      {notice && <Notice>{notice} <button onClick={dismissNotice} className="font-semibold text-brand underline">Dismiss</button></Notice>}
      <form onSubmit={submit} className="mt-6 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          <section>
            <h2 className="text-[18px] font-bold">Your details</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div><Label htmlFor="name">Full name</Label><input id="name" required autoComplete="name" value={f.name} onChange={set('name')} className={field} /></div>
              <div><Label htmlFor="phone">Phone number</Label><input id="phone" required type="tel" autoComplete="tel" value={f.phone} onChange={set('phone')} className={field} /></div>
              <div className="sm:col-span-2"><Label htmlFor="email">Email (optional)</Label><input id="email" type="email" autoComplete="email" value={f.email} onChange={set('email')} className={field} /></div>
            </div>
          </section>

          <section>
            <h2 className="text-[18px] font-bold">Delivery</h2>
            <div className="mt-4 grid gap-4">
              <div>
                <Label htmlFor="city">Where are you?</Label>
                <select id="city" required value={f.city} onChange={set('city')} className={field}>
                  <option value="">Choose a city or area</option>
                  {shop.cities.map((c) => <option key={c} value={c}>{c === 'Other' ? 'Other (anywhere in Malawi)' : c}</option>)}
                </select>
              </div>
              {lines.length > 0 && (
                <div className="rounded-xl border border-line bg-sand p-4 text-[14px]">
                  {lines.map((l) => <p key={l.origin}>{l.text}</p>)}
                </div>
              )}
              <div><Label htmlFor="address">Delivery address</Label><textarea id="address" required rows={3} value={f.address} onChange={set('address')} placeholder="Area, street, landmark, or the courier depot you collect from" className={field} /></div>
              <div><Label htmlFor="notes">Notes (optional)</Label><input id="notes" value={f.notes} onChange={set('notes')} className={field} /></div>
            </div>
          </section>

          <section>
            <h2 className="text-[18px] font-bold">Payment</h2>
            <div className="mt-4 grid gap-3">
              <label className={radio(pay === 'mobile_money', false)}>
                <input type="radio" name="pay" checked={pay === 'mobile_money'} onChange={() => setPay('mobile_money')} className="mt-1 accent-[var(--color-brand)]" />
                <span><span className="block text-[14px] font-semibold">Mobile money</span><span className="text-[13px] text-muted">{`Airtel Money or TNM Mpamba. You get the number to pay on the next screen. Unpaid orders are cancelled after ${shop.unpaidHours} hours.`}</span></span>
              </label>
              <label className={radio(pay === 'cod', !codOk)}>
                <input type="radio" name="pay" disabled={!codOk} checked={pay === 'cod'} onChange={() => setPay('cod')} className="mt-1 accent-[var(--color-brand)]" />
                <span><span className="block text-[14px] font-semibold">Cash on delivery</span><span className="text-[13px] text-muted">Only for home delivery in Blantyre. Pay when your order arrives.</span></span>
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
          <div className="mt-3 flex justify-between border-t border-line pt-3 text-[15px]">
            <span>Total</span><span className="font-bold text-brand">{money(subtotal)}</span>
          </div>
          <p className="mt-3 rounded-lg bg-sand p-3 text-[12px]">Transport is not included in this total. We confirm the exact transport cost with you by phone or WhatsApp before we dispatch.</p>
          {err && <Notice tone="error">{err}</Notice>}
          <button type="submit" disabled={busy} className={`${primaryBtn} mt-5 w-full`}>{busy ? 'Placing order' : 'Place order'}</button>
        </aside>
      </form>
    </Page>
  );
}
