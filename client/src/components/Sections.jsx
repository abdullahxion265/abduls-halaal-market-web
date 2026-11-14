import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Search, Smartphone, Truck } from 'lucide-react';
import Img from './Img';
import { getProducts } from '../api';

const pill = 'inline-flex min-h-11 items-center rounded-full px-6 text-[13px] font-semibold tracking-[0.01em] transition-colors duration-150';

// The hero shows your newest products with photos, so it updates itself when you add products in the admin.
export function Hero() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    getProducts({ limit: 6, offset: 0 })
      .then((d) => setItems(d.items.filter((p) => p.image_url).slice(0, 3)))
      .catch(() => {});
  }, []);
  const n = items.length;
  const tile = 'h-full w-full rounded-2xl shadow-[0_12px_28px_rgba(0,0,0,0.22)]';
  const span = (i) =>
    i === 0 ? (n === 1 ? 'col-span-5 row-span-2' : 'col-span-3 row-span-2') : n === 2 ? 'col-span-2 row-span-2' : 'col-span-2';

  return (
    <section className="bg-brand">
      <div className="mx-auto grid min-h-[360px] max-w-[1280px] items-center gap-8 px-4 py-10 md:grid-cols-[55fr_45fr] md:px-8 md:py-0">
        <div className="text-white">
          <h1 className="text-[28px] font-bold leading-[1.15] tracking-[-0.02em] md:text-[32px] lg:text-[40px]">
            Halaal dates, fresh fruit and staples, delivered across Malawi.
          </h1>
          <p className="mt-3 max-w-md text-[15px] text-white/85">
            Order online and pay by mobile money, or cash on delivery in Blantyre.
          </p>
          <a href="#products" className={`${pill} mt-6 bg-white text-brand hover:bg-sand`}>Shop Now</a>
        </div>
        {n > 0 && (
          <div className="grid h-[150px] grid-cols-5 grid-rows-2 gap-3 md:h-[300px]">
            {items.map((p, i) => (
              <Link key={p.id} to={`/product/${p.slug}`} aria-label={p.name} className={span(i)}>
                <Img src={p.image_url} alt="" className={tile} />
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function SearchStrip({ q, onQuery, filter, onFilter, categories = [], hasDeals = false }) {
  const pills = [
    ...categories.map((c) => ({ label: c.name, value: c.slug })),
    ...(hasDeals ? [{ label: 'Daily Deals', value: 'deals' }] : []),
  ];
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
  { icon: MapPin, title: 'Stocked in Blantyre and Ntcheu', text: 'Every product page shows where it ships from.' },
  { icon: Smartphone, title: 'Pay by mobile money', text: 'Airtel Money or TNM Mpamba. Cash on delivery for home delivery in Blantyre.' },
  { icon: Truck, title: 'Delivery across Malawi', text: 'Home delivery in Blantyre, courier everywhere else.' },
];

export function TrustStrip() {
  return (
    <section className="mt-12 grid gap-6 rounded-xl bg-sand p-6 pb-6 md:grid-cols-3 md:p-10">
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
