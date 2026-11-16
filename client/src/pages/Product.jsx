import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Info, MapPin, MessageCircle } from 'lucide-react';
import { toast } from 'sonner';
import Img from '../components/Img';
import { Page, Notice, Stepper, primaryBtn } from '../components/ui';
import { getProduct } from '../api';
import { useStore } from '../store';
import { useOrdering } from '../ordering';
import { money, waBook } from '../lib';
import { track } from '../pixel';

export default function Product() {
  const { slug } = useParams();
  const { add, shop } = useStore();
  const { canOrder, reason } = useOrdering();
  const nav = useNavigate();
  const [p, setP] = useState(null);
  const [err, setErr] = useState('');
  const [vid, setVid] = useState(null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [shot, setShot] = useState(0);

  useEffect(() => {
    setP(null);
    setErr('');
    setAdded(false);
    setShot(0);
    getProduct(slug)
      .then((d) => {
        setP(d);
        setVid((d.variants.find((v) => v.stock > 0) || d.variants[0])?.id ?? null);
        setQty(1);
        track('ViewContent', { content_ids: [String(d.id)], content_name: d.name, content_type: 'product', value: Math.min(...d.variants.map((x) => x.price)), currency: 'MWK' });
      })
      .catch((e) => setErr(e.message));
  }, [slug]);

  if (err) return <Page><Notice tone="error">{err}. <Link to="/" className="font-semibold underline">Back to the shop</Link></Notice></Page>;
  if (!p) return <Page><div className="aspect-[4/3] animate-pulse rounded-xl border border-line bg-white md:aspect-[2/1]" /></Page>;

  const v = p.variants.find((x) => x.id === vid);
  const soldOut = !v || v.stock < 1;
  const pics = p.images?.length ? p.images : [p.image_url];
  const orderable = canOrder(p.origin);
  const why = reason(p.origin);

  const onAdd = () => {
    add({
      variantId: v.id, productId: p.id, slug: p.slug, name: p.name, label: v.label, price: v.price,
      image: p.image_url, origin: p.origin, note: p.note, stock: v.stock,
    }, qty);
    track('AddToCart', { content_ids: [String(p.id)], content_type: 'product', value: v.price * qty, currency: 'MWK' });
    toast.success(`${p.name} (${v.label}) added to cart`, { action: { label: 'View cart', onClick: () => nav('/cart') } });
    setAdded(true);
  };

  return (
    <Page>
      <nav className="text-[12px] text-muted" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-brand">Home</Link>
        <span className="mx-1.5">/</span>
        <Link to={`/?c=${p.category}#products`} className="hover:text-brand">{p.category_name}</Link>
      </nav>

      <div className="mt-5 grid gap-8 md:grid-cols-2 md:gap-12">
        <div>
          <div className="aspect-square overflow-hidden rounded-xl border border-line bg-sand-deep">
            <Img key={pics[shot]} src={pics[shot]} alt={p.name} className="h-full w-full" />
          </div>
          {pics.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {pics.map((u, n) => (
                <button key={u} onClick={() => setShot(n)} aria-label={`Show photo ${n + 1}`} aria-pressed={n === shot}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border ${n === shot ? 'border-brand' : 'border-line'}`}>
                  <Img src={u} alt="" className="h-full w-full" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <h1 className="text-[28px] font-bold leading-[1.15] tracking-[-0.02em] md:text-[32px]">{p.name}</h1>
          <p className="mt-1 text-[15px] text-muted">{p.subtitle}</p>
          <p className="mt-4 text-[22px] font-bold text-brand">{v ? money(v.price) : 'Unavailable'}</p>

          {p.variants.length > 1 && (
            <div className="mt-5">
              <p className="text-[13px] font-semibold">Choose an option</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {p.variants.map((x) => (
                  <button
                    key={x.id}
                    aria-pressed={x.id === vid}
                    disabled={x.stock < 1}
                    onClick={() => { setVid(x.id); setQty(1); setAdded(false); }}
                    className={`min-h-11 rounded-full border px-5 text-[13px] font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40 ${
                      x.id === vid ? 'border-brand bg-brand text-white' : 'border-line-strong text-ink hover:border-brand'
                    }`}
                  >
                    {x.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {v && !soldOut && <Stepper value={qty} max={v.stock} onChange={(n) => { setQty(n); setAdded(false); }} />}
            {orderable ? (
              <>
                <button disabled={soldOut} onClick={onAdd} className={primaryBtn}>
                  {soldOut ? 'Sold out' : added ? 'Added to cart' : 'Add to cart'}
                </button>
                {added && <Link to="/cart" className="inline-flex min-h-11 items-center text-[13px] font-semibold text-brand underline">View cart</Link>}
              </>
            ) : (
              <a
                href={waBook(shop.whatsapp, p.name, v ? `${v.label}${qty > 1 ? ` x${qty}` : ''}` : '', v ? v.price * qty : 0)}
                target="_blank"
                rel="noopener noreferrer"
                className={`${primaryBtn} gap-2`}
              >
                <MessageCircle size={16} strokeWidth={1.75} aria-hidden="true" /> Book on WhatsApp
              </a>
            )}
          </div>
          {v && v.stock > 0 && v.stock <= 5 && <p className="mt-2 text-[12px] text-muted">Only {v.stock} left.</p>}

          {!orderable && (
            <p className="mt-4 rounded-lg bg-sand p-3 text-[13px]">
              {why === 'guest' && (<>Online ordering is for registered customers in our delivery areas. <Link to="/register" className="font-semibold text-brand underline">Create an account</Link> or <Link to="/login" className="font-semibold text-brand underline">sign in</Link>, or book this on WhatsApp.</>)}
              {why === 'zone' && 'We do not deliver to your area yet. Book this on WhatsApp and we will arrange it with you.'}
              {why === 'origin' && `This item is kept outside ${shop.hubCity}, so a rider cannot deliver it yet. Book it on WhatsApp and we will arrange it.`}
            </p>
          )}

          <ul className="mt-6 space-y-2 border-t border-line pt-5 text-[14px] text-muted">
            <li className="flex items-center gap-2"><MapPin size={16} strokeWidth={1.75} aria-hidden="true" /> Kept in {p.origin}</li>
            {p.note && <li className="flex items-center gap-2"><Info size={16} strokeWidth={1.75} aria-hidden="true" /> {p.note}</li>}
          </ul>
          {p.description && <p className="mt-5 max-w-prose text-[15px] leading-relaxed">{p.description}</p>}
        </div>
      </div>
    </Page>
  );
}
