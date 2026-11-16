import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, MapPin, MessageCircle, Search, Smartphone, Tag } from 'lucide-react';
import Img from './Img';
import { getProducts } from '../api';
import { money } from '../lib';
import { FollowLinks } from './Footer';

const pill = 'inline-flex min-h-11 items-center rounded-full px-6 text-[13px] font-semibold tracking-[0.01em] transition-colors duration-150';

function Slide({ p }) {
  const prices = p.variants.map((v) => v.price);
  const from = prices.length ? Math.min(...prices) : 0;
  const to = prices.length ? Math.max(...prices) : 0;
  const href = `/product/${p.slug}`;
  return (
    <article className="w-full shrink-0 snap-center overflow-hidden rounded-2xl bg-white text-ink">
      <Link to={href} aria-label={`${p.name}, view product`} className="block">
        <div className="h-36 overflow-hidden bg-sand sm:h-48">
          {p.image_url ? (
            <Img src={p.image_url} alt="" className="h-full w-full" />
          ) : (
            <div className="grid h-full place-items-center p-6 text-center text-[22px] font-bold tracking-[-0.02em] text-brand">{p.name}</div>
          )}
        </div>
      </Link>
      <div className="flex items-center justify-between gap-3 p-4">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1 rounded-full bg-sand px-2.5 py-0.5 text-[11px] font-semibold text-brand">
            {p.is_deal ? <><Tag size={12} strokeWidth={2} aria-hidden="true" /> Daily deal</> : 'New arrival'}
          </span>
          <h3 className="mt-1 truncate text-[16px] font-semibold">{p.name}</h3>
          <p className="text-[14px] font-bold text-brand">{to > from ? 'From ' : ''}{money(from)}</p>
        </div>
        <Link to={href} className={`${pill} shrink-0 bg-brand text-white hover:bg-brand-hover`}>Shop Now</Link>
      </div>
    </article>
  );
}

// Swipeable on touch (native scroll snap), with arrows and dots for mouse users.
export function DealsCarousel({ slides }) {
  const ref = useRef(null);
  const [i, setI] = useState(0);
  const go = (n) => {
    const el = ref.current;
    if (!el) return;
    const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left: n * el.clientWidth, behavior: calm ? 'auto' : 'smooth' });
  };
  const onScroll = () => {
    const el = ref.current;
    if (el && el.clientWidth) setI(Math.round(el.scrollLeft / el.clientWidth));
  };
  const arrow = 'grid h-11 w-11 place-items-center rounded-full border border-white/40 text-white transition-colors duration-150 hover:bg-brand-hover disabled:opacity-40';
  return (
    <div className="w-full md:max-w-md md:justify-self-end">
      <div
        ref={ref}
        onScroll={onScroll}
        role="region"
        aria-roledescription="carousel"
        aria-label="Daily deals and new arrivals"
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-2xl"
      >
        {slides.map((p) => <Slide key={p.id} p={p} />)}
      </div>
      {slides.length > 1 && (
        <div className="mt-2 flex items-center justify-between">
          <div className="flex">
            {slides.map((p, n) => (
              <button key={p.id} aria-label={`Show item ${n + 1} of ${slides.length}`} aria-current={n === i} onClick={() => go(n)} className="grid h-11 w-6 place-items-center">
                <span className={`h-2 rounded-full transition-all duration-200 ${n === i ? 'w-6 bg-white' : 'w-2 bg-white/40'}`} />
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button aria-label="Previous item" disabled={i === 0} onClick={() => go(i - 1)} className={arrow}><ChevronLeft size={18} strokeWidth={1.75} /></button>
            <button aria-label="Next item" disabled={i >= slides.length - 1} onClick={() => go(i + 1)} className={arrow}><ChevronRight size={18} strokeWidth={1.75} /></button>
          </div>
        </div>
      )}
    </div>
  );
}

// Up to 3 items: products ticked "Daily deal" first, then the newest products.
export function Hero() {
  const [slides, setSlides] = useState([]);
  useEffect(() => {
    Promise.all([getProducts({ filter: 'deals', limit: 3, offset: 0 }), getProducts({ limit: 6, offset: 0 })])
      .then(([deals, fresh]) => {
        const seen = new Set(deals.items.map((p) => p.id));
        setSlides([...deals.items, ...fresh.items.filter((p) => !seen.has(p.id))].slice(0, 3));
      })
      .catch(() => {});
  }, []);

  return (
    <section className="bg-brand">
      <div className="mx-auto grid min-h-[360px] max-w-[1280px] items-center gap-8 px-4 py-10 md:grid-cols-[55fr_45fr] md:px-8 md:py-8">
        <div className="text-white">
          <h1 className="text-[28px] font-bold leading-[1.15] tracking-[-0.02em] md:text-[32px] lg:text-[40px]">
            Halaal food and everyday essentials, delivered to your door.
          </h1>
          <p className="mt-3 max-w-md text-[15px] text-white/85">
            Rider delivery in Machinjiri, Blantyre, with more areas opening soon. Anywhere else in Malawi, book on WhatsApp.
          </p>
          <a href="#products" className={`${pill} mt-6 bg-white text-brand hover:bg-sand`}>Shop Now</a>
        </div>
        {slides.length > 0 && <DealsCarousel slides={slides} />}
      </div>
    </section>
  );
}

export function SearchStrip({ q, onQuery, filter, onFilter, categories = [] }) {
  const pills = [{ label: 'Daily Deals', value: 'deals' }, ...categories.map((c) => ({ label: c.name, value: c.slug }))];
  return (
    <div className="border-b border-line bg-cream">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-3 px-4 py-3 md:flex-row md:items-center md:justify-center md:px-8">
        <label className="relative block w-full md:w-80">
          <Search size={16} strokeWidth={1.75} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            type="search"
            value={q}
            onChange={(e) => onQuery(e.target.value)}
            placeholder="Search products"
            aria-label="Search products"
            className="min-h-11 w-full rounded-full border border-line bg-white py-2 pl-10 pr-4 text-[14px] outline-none placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
        </label>
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {pills.map((p) => {
            const active = filter === p.value;
            return (
              <button
                key={p.value}
                aria-pressed={active}
                onClick={() => onFilter(active ? 'all' : p.value)}
                className={`min-h-11 shrink-0 rounded-full border px-4 text-[13px] font-semibold tracking-[0.01em] transition-colors duration-150 ${
                  active ? 'border-brand bg-brand text-white' : 'border-line-strong text-ink hover:border-brand'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function Categories({ categories, onPick }) {
  if (!categories.length) return null;
  return (
    <section id="categories" className="mt-12 scroll-mt-20">
      <h2 className="text-[18px] font-bold md:text-[22px]">Shop by category</h2>
      <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
        {categories.map((c) => (
          <button key={c.id} onClick={() => onPick(c.slug)} className="group text-left">
            <div className="aspect-[16/10] overflow-hidden rounded-lg bg-sand-deep">
              <Img src={c.image_url} alt="" className="h-full w-full transition-transform duration-200 ease-out group-hover:scale-[1.03]" />
            </div>
            <p className="mt-3 text-[15px] font-bold">{c.name}</p>
          </button>
        ))}
      </div>
    </section>
  );
}

const POINTS = [
  { icon: MapPin, title: 'Delivered by a rider', text: 'Create an account, drop a pin on the map, and a motorbike rider brings your order. You can watch the rider come to you.' },
  { icon: Smartphone, title: 'Pay when the rider has your parcel', text: 'Pay securely by mobile money or card once the rider picks your order up. Cash on delivery unlocks after your first 3 orders.' },
  { icon: MessageCircle, title: 'Outside our areas? Book on WhatsApp', text: 'Tap Book on WhatsApp on any product and we will arrange it with you.' },
];

export function TrustStrip() {
  return (
    <section className="mt-12 grid gap-6 rounded-xl bg-sand p-6 md:grid-cols-3 md:p-10">
      {POINTS.map(({ icon: Icon, title, text }) => (
        <div key={title} className="flex gap-3">
          <Icon size={22} strokeWidth={1.75} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
          <div>
            <h3 className="text-[15px] font-semibold">{title}</h3>
            <p className="mt-1 text-[14px] text-muted">{text}</p>
          </div>
        </div>
      ))}
    </section>
  );
}

export function FollowStrip() {
  return (
    <section className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-white p-6">
      <div>
        <h3 className="text-[16px] font-bold">Follow us</h3>
        <p className="text-[14px] text-muted">New stock, daily deals and delivery areas are posted here first.</p>
      </div>
      <FollowLinks tone="dark" />
    </section>
  );
}
