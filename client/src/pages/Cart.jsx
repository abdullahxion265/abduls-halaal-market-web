import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, Trash2, Truck } from 'lucide-react';
import Img from '../components/Img';
import { Page, Notice, Stepper, field, primaryBtn } from '../components/ui';
import { useStore } from '../store';
import { money, waCart } from '../lib';
import { track } from '../pixel';

const load = () => {
  try {
    return JSON.parse(localStorage.getItem('ahm_cust')) || {};
  } catch {
    return {};
  }
};

const ARRANGE = 'arrange';

export default function Cart() {
  const { items, setQty, remove, clear, subtotal, refresh, notice, dismissNotice, shop } = useStore();
  const [name, setName] = useState(() => load().name || '');
  const [district, setDistrict] = useState(() => load().district || '');
  const [area, setArea] = useState(() => load().area || '');
  const [notes, setNotes] = useState('');
  const [choice, setChoice] = useState({}); // dispatch district -> courier id, or ARRANGE

  useEffect(() => { refresh(); }, []);
  useEffect(() => {
    try { localStorage.setItem('ahm_cust', JSON.stringify({ name, district, area })); } catch {}
  }, [name, district, area]);

  // One parcel per dispatch district. A courier is offered only if it carries every item in the parcel
  // and delivers to the shopper's district.
  const groups = useMemo(() => {
    const by = new Map();
    for (const i of items) {
      const k = i.origin || 'Other';
      if (!by.has(k)) by.set(k, []);
      by.get(k).push(i);
    }
    return [...by].map(([origin, list]) => {
      const offers = district
        ? shop.couriers.filter((c) => c.districts.includes(district) && list.every((i) => (i.couriers || []).includes(c.id)))
        : [];
      const want = choice[origin];
      const courier = want === ARRANGE ? null : offers.find((c) => c.id === want) || offers[0] || null;
      return { origin, items: list, offers, courier };
    });
  }, [items, district, choice, shop.couriers]);

  const href = waCart(shop.whatsapp, groups, subtotal, { name, district, area, notes });

  return (
    <Page>
      <h1 className="text-[22px] font-bold md:text-[28px]">Your cart</h1>
      {notice && <Notice>{notice} <button onClick={dismissNotice} className="font-semibold text-brand underline">Dismiss</button></Notice>}
      {!items.length ? (
        <Notice>Your cart is empty. <Link to="/" className="font-semibold text-brand underline">Browse products</Link></Notice>
      ) : (
        <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_360px]">
          <div className="space-y-8">
            <ul className="h-fit divide-y divide-line rounded-xl border border-line bg-white">
              {items.map((i) => (
                <li key={i.variantId} className="flex gap-4 p-4">
                  <Link to={`/product/${i.slug}`} className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-sand-deep">
                    <Img src={i.image} alt="" className="h-full w-full" />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <div className="flex justify-between gap-3">
                      <div>
                        <Link to={`/product/${i.slug}`} className="text-[15px] font-semibold hover:text-brand">{i.name}</Link>
                        <p className="text-[12px] text-muted">{i.label} · dispatched from {i.origin}</p>
                        {i.note && <p className="text-[12px] text-muted">{i.note}</p>}
                      </div>
                      <p className="text-[14px] font-bold">{money(i.price * i.qty)}</p>
                    </div>
                    <div className="flex items-center justify-between">
                      <Stepper value={i.qty} max={i.stock ?? 99} onChange={(n) => setQty(i.variantId, n)} />
                      <button aria-label={`Remove ${i.name} from cart`} onClick={() => remove(i.variantId)} className="grid h-11 w-11 place-items-center rounded-full text-muted hover:text-ink">
                        <Trash2 size={18} strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <section className="rounded-xl border border-line bg-white p-5" aria-labelledby="delivery-h">
              <h2 id="delivery-h" className="flex items-center gap-2 text-[16px] font-bold"><Truck size={18} strokeWidth={1.75} aria-hidden="true" /> Delivery</h2>
              <div className="mt-4 max-w-sm">
                <label htmlFor="cd" className="mb-1 block text-[13px] font-semibold">Your district</label>
                <select id="cd" value={district} onChange={(e) => { setDistrict(e.target.value); setChoice({}); }} className={field}>
                  <option value="">Choose your district</option>
                  {shop.districts.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>

              {!district ? (
                <p className="mt-4 text-[13px] text-muted">Choose your district to see which couriers can reach you.</p>
              ) : (
                <div className="mt-5 space-y-5">
                  {groups.map((g) => (
                    <fieldset key={g.origin} className="rounded-lg border border-line p-4">
                      <legend className="px-1 text-[14px] font-semibold">Parcel from {g.origin} <span className="font-normal text-muted">({g.items.length} {g.items.length === 1 ? 'item' : 'items'})</span></legend>
                      {g.offers.length ? (
                        <div className="space-y-1">
                          {g.offers.map((c) => (
                            <label key={c.id} className="flex min-h-11 cursor-pointer items-center gap-3 text-[14px]">
                              <input type="radio" name={`p-${g.origin}`} checked={g.courier?.id === c.id} onChange={() => setChoice((s) => ({ ...s, [g.origin]: c.id }))} className="accent-[var(--color-brand)]" />
                              {c.name}
                            </label>
                          ))}
                          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[14px]">
                            <input type="radio" name={`p-${g.origin}`} checked={!g.courier} onChange={() => setChoice((s) => ({ ...s, [g.origin]: ARRANGE }))} className="accent-[var(--color-brand)]" />
                            <span>Arrange with us <span className="text-muted">(local delivery or pickup)</span></span>
                          </label>
                        </div>
                      ) : (
                        <p className="text-[13px] text-muted">
                          No courier we use can carry {g.items.length > 1 ? 'all of these items' : 'this item'} to {district}. We will arrange delivery with you on WhatsApp.
                        </p>
                      )}
                    </fieldset>
                  ))}
                </div>
              )}
            </section>
          </div>

          <aside className="h-fit rounded-xl border border-line bg-white p-5">
            <div className="flex items-center justify-between text-[15px]">
              <span>Total</span>
              <span className="font-bold">{money(subtotal)}</span>
            </div>
            <p className="mt-2 text-[12px] text-muted">
              Delivery cost is not included. You pay nothing here: we confirm the delivery cost and how to pay with you on WhatsApp.
            </p>

            <div className="mt-5 space-y-3">
              <div>
                <label htmlFor="cn" className="mb-1 block text-[13px] font-semibold">Your name <span className="font-normal text-muted">(optional)</span></label>
                <input id="cn" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={field} />
              </div>
              <div>
                <label htmlFor="ca" className="mb-1 block text-[13px] font-semibold">Town, area or landmark <span className="font-normal text-muted">(optional)</span></label>
                <input id="ca" value={area} onChange={(e) => setArea(e.target.value)} placeholder="For example Machinjiri" className={field} />
              </div>
              <div>
                <label htmlFor="cm" className="mb-1 block text-[13px] font-semibold">Note <span className="font-normal text-muted">(optional)</span></label>
                <textarea id="cm" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className={field} />
              </div>
            </div>

            {district ? (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => track('InitiateCheckout', { value: subtotal, currency: 'MWK', num_items: items.length })}
                className={`${primaryBtn} mt-5 w-full gap-2`}
              >
                <MessageCircle size={16} strokeWidth={1.75} aria-hidden="true" /> Send order on WhatsApp
              </a>
            ) : (
              <>
                <button disabled className={`${primaryBtn} mt-5 w-full gap-2`}>
                  <MessageCircle size={16} strokeWidth={1.75} aria-hidden="true" /> Send order on WhatsApp
                </button>
                <p className="mt-2 text-[12px] text-muted">Choose your district under Delivery to continue.</p>
              </>
            )}
            <button onClick={() => window.confirm('Remove everything from your cart?') && clear()} className="mt-3 inline-flex min-h-11 w-full items-center justify-center text-[13px] font-semibold text-muted underline">
              Clear cart
            </button>
          </aside>
        </div>
      )}
    </Page>
  );
}
