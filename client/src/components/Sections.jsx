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
    <section className="relative overflow-hidden bg-brand text-white">
      <img
        src="/hero-bg.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-80"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#23533A]/90 via-[#23533A]/55 to-[#23533A]/15" />

      <div className="relative z-10 mx-auto grid min-h-[380px] max-w-[1280px] items-center gap-8 px-4 py-10 md:grid-cols-12 md:px-8 md:py-14">
        <div className="md:col-span-7">
          <h1 className="text-[28px] font-bold leading-[1.15] tracking-[-0.02em] drop-shadow-sm md:text-[36px] lg:text-[42px]">
            Halaal food and everyday essentials, delivered to your door.
          </h1>

          <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-white/95 drop-shadow-sm">
            Rider delivery in Machinjiri, Blantyre, with more areas opening soon. Anywhere else in Malawi, book on WhatsApp.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <a href="#products" className={`${pill} bg-white text-brand shadow-sm hover:bg-sand`}>
              Shop Now
            </a>
            <a
              href="#categories"
              className={`${pill} border border-white/35 bg-[#23533A]/60 text-white backdrop-blur-xs hover:bg-[#23533A]/80`}
            >
              Browse Categories
            </a>
          </div>
        </div>

        {slides.length > 0 && (
          <div className="flex flex-col gap-3 md:col-span-5">
            <span className="inline-block w-fit rounded-full bg-[#23533A]/75 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-white backdrop-blur-xs">
              Featured Deals & New Arrivals
            </span>
            {slides.map((p) => {
              const prices = p.variants?.map((v) => v.price) || [];
              const from = prices.length ? Math.min(...prices) : 0;
              const to = prices.length ? Math.max(...prices) : 0;

              return (
                <Link
                  key={p.id}
                  to={`/product/${p.slug}`}
                  className="group flex items-center gap-3.5 rounded-2xl border border-white/15 bg-white p-3 text-ink shadow-md transition-transform duration-150 hover:-translate-y-0.5"
                >
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-sand">
                    {p.image_url ? (
                      <Img src={p.image_url} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <div className="grid h-full place-items-center px-1 text-center text-[11px] font-bold leading-tight text-brand">
                        {p.name}
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <span className="inline-flex items-center gap-1 rounded-full bg-sand px-2 py-0.5 text-[10px] font-semibold text-brand">
                      {p.is_deal ? (
                        <>
                          <Tag size={10} strokeWidth={2} /> Daily deal
                        </>
                      ) : (
                        'New arrival'
                      )}
                    </span>
                    <h3 className="mt-1 truncate text-[14px] font-semibold text-ink">{p.name}</h3>
                    <p className="text-[13px] font-bold text-brand">
                      {to > from ? 'From ' : ''}
                      {money(from)}
                    </p>
                  </div>

                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-cream text-brand transition-colors group-hover:bg-brand group-hover:text-white">
                    <ChevronRight size={16} strokeWidth={2} />
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export function SearchStrip({ q, onQuery, filter, onFilter, categories = [] }) {
  const trackRef = useRef(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const pills = [
    { label: 'Daily Deals', value: 'deals', isDeal: true },
    ...categories.map((c) => ({ label: c.name, value: c.slug })),
  ];

  const syncArrows = () => {
    const el = trackRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 4);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  useEffect(() => {
    syncArrows();
    window.addEventListener('resize', syncArrows);
    return () => window.removeEventListener('resize', syncArrows);
  }, [categories.length]);

  const nudge = (dir) => {
    trackRef.current?.scrollBy({ left: dir * 220, behavior: 'smooth' });
  };

  return (
    <div className="border-b border-line bg-cream">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-3 px-4 py-3 md:flex-row md:items-center md:px-8">
        <label className="relative block w-full shrink-0 md:w-72 lg:w-80">
          <Search
            size={16}
            strokeWidth={1.75}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={q}
            onChange={(e) => onQuery(e.target.value)}
            placeholder="Search products"
            aria-label="Search products"
            className="min-h-11 w-full rounded-full border border-line bg-white py-2 pl-10 pr-4 text-[14px] outline-none placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
        </label>

        <div className="relative flex min-w-0 flex-1 items-center">
          {canLeft && (
            <div className="pointer-events-none absolute inset-y-0 left-0 z-10 flex items-center bg-gradient-to-r from-cream via-cream/90 to-transparent pr-4">
              <button
                type="button"
                onClick={() => nudge(-1)}
                aria-label="Scroll categories left"
                className="pointer-events-auto grid h-8 w-8 place-items-center rounded-full border border-line bg-white text-ink shadow-xs hover:border-brand hover:text-brand"
              >
                <ChevronLeft size={16} />
              </button>
            </div>
          )}

          <div
            ref={trackRef}
            onScroll={syncArrows}
            className="no-scrollbar flex gap-2 overflow-x-auto scroll-smooth py-0.5"
          >
            {pills.map((p) => {
              const active = filter === p.value;
              return (
                <button
                  key={p.value}
                  aria-pressed={active}
                  onClick={() => onFilter(active ? 'all' : p.value)}
                  className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-[13px] font-semibold tracking-[0.01em] transition-colors duration-150 ${
                    active
                      ? 'border-brand bg-brand text-white'
                      : 'border-line-strong bg-white/70 text-ink hover:border-brand hover:bg-white'
                  }`}
                >
                  {p.isDeal && <Tag size={13} strokeWidth={2} aria-hidden="true" />}
                  {p.label}
                </button>
              );
            })}
          </div>

          {canRight && (
            <div className="pointer-events-none absolute inset-y-0 right-0 z-10 flex items-center bg-gradient-to-l from-cream via-cream/90 to-transparent pl-4">
              <button
                type="button"
                onClick={() => nudge(1)}
                aria-label="Scroll categories right"
                className="pointer-events-auto grid h-8 w-8 place-items-center rounded-full border border-line bg-white text-ink shadow-xs hover:border-brand hover:text-brand"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function Categories({ categories, onPick }) {
  if (!categories.length) return null;
  return (
    <section id="categories" className="mt-14 scroll-mt-20">
      <h2 className="text-[18px] font-bold md:text-[22px] text-ink">Shop by category</h2>
      <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => onPick(c.slug)}
            className="group relative overflow-hidden rounded-2xl text-left aspect-[16/11] bg-sand-deep shadow-sm transition-transform duration-200 hover:-translate-y-1"
          >
            <Img
              src={c.image_url}
              alt=""
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.06]"
            />
            {/* Dark gradient overlay for text legibility */}
            <div className="absolute inset-0 bg-gradient-to-t from-brand/90 via-brand/30 to-transparent transition-opacity group-hover:opacity-95" />

            {/* Category Name Tag at Bottom */}
            <div className="absolute inset-x-0 bottom-0 p-5 flex items-center justify-between text-white">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-sand/80 block mb-0.5">Explore</span>
                <p className="text-[16px] font-bold tracking-tight">{c.name}</p>
              </div>
              <span className="grid h-8 w-8 place-items-center rounded-full bg-white/20 text-white backdrop-blur-xs transition-colors group-hover:bg-white group-hover:text-brand">
                &rarr;
              </span>
            </div>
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
    <section className="mt-12 rounded-2xl bg-brand p-6 text-white md:p-10">
      <div className="grid gap-8 md:grid-cols-3">
        {POINTS.map(({ icon: Icon, title, text }) => (
          <div key={title} className="flex items-start gap-4">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sand text-brand">
              <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-[15px] font-bold text-white">{title}</h3>
              <p className="mt-1.5 text-[14px] leading-relaxed text-white/80">{text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function FollowStrip() {
  return (
    <section className="mt-6 flex flex-col justify-between gap-4 rounded-2xl border border-line bg-cream p-6 sm:flex-row sm:items-center">
      <div className="flex items-start gap-3.5 sm:items-center">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand text-white">
          <MessageCircle size={20} strokeWidth={1.75} aria-hidden="true" />
        </div>
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-brand">
            Community Updates
          </span>
          <h3 className="text-[16px] font-bold text-ink">Follow us</h3>
          <p className="mt-0.5 text-[14px] text-muted">
            New stock, daily deals and delivery areas are posted here first.
          </p>
        </div>
      </div>
      <FollowLinks tone="dark" />
    </section>
  );
}