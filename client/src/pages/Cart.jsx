import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import Img from '../components/Img';
import { Page, Notice, Stepper, primaryBtn } from '../components/ui';
import { useStore } from '../store';
import { useAccount } from '../account';
import { money } from '../lib';

export default function Cart() {
  const { items, setQty, remove, subtotal, refresh, notice, dismissNotice, shop } = useStore();
  const { profile, ready } = useAccount();
  useEffect(() => { refresh(); }, []);
  if (ready && !profile) {
    return (
      <Page>
        <h1 className="text-[22px] font-bold md:text-[28px]">Your cart</h1>
        <Notice>Sign in to order online. <Link to="/login" state={{ from: '/cart' }} className="font-semibold text-brand underline">Sign in</Link> or <Link to="/register" className="font-semibold text-brand underline">create an account</Link>. Not in our delivery areas? Tap Book on WhatsApp on any product.</Notice>
      </Page>
    );
  }

  return (
    <Page>
      <h1 className="text-[22px] font-bold md:text-[28px]">Your cart</h1>
      {notice && <Notice>{notice} <button onClick={dismissNotice} className="font-semibold text-brand underline">Dismiss</button></Notice>}
      {!items.length ? (
        <Notice>Your cart is empty. <Link to="/" className="font-semibold text-brand underline">Browse products</Link></Notice>
      ) : (
        <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_340px]">
          <ul className="divide-y divide-line rounded-xl border border-line bg-white">
            {items.map((i) => (
              <li key={i.variantId} className="flex gap-4 p-4">
                <Link to={`/product/${i.slug}`} className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-sand-deep">
                  <Img src={i.image} alt="" className="h-full w-full" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="flex justify-between gap-3">
                    <div>
                      <Link to={`/product/${i.slug}`} className="text-[15px] font-semibold hover:text-brand">{i.name}</Link>
                      <p className="text-[12px] text-muted">{i.label}</p>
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

          <aside className="h-fit rounded-xl border border-line bg-white p-5">
            <div className="flex items-center justify-between text-[15px]">
              <span>Subtotal</span>
              <span className="font-bold">{money(subtotal)}</span>
            </div>
            <p className="mt-3 text-[12px] text-muted">
              {shop.deliveryFee > 0 ? `Delivery fee: ${money(shop.deliveryFee)}.` : 'No delivery fee for now.'} You pay once the rider has your parcel.
            </p>
            <Link to="/checkout" className={`${primaryBtn} mt-5 w-full`}>Go to checkout</Link>
          </aside>
        </div>
      )}
    </Page>
  );
}
