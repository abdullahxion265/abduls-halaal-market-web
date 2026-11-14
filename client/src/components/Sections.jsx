import { Search } from 'lucide-react';
import Img from './Img';
import { IMG } from '../images';

const PILLS = [
  { label: 'Groceries', value: 'groceries' },
  { label: 'Electronics', value: 'electronics' },
  { label: 'Home & Living', value: 'home-living' },
  { label: 'Daily Deals', value: 'deals' },
];

const pill = 'inline-flex rounded-full px-6 py-2.5 text-[13px] font-semibold tracking-[0.01em] transition-colors duration-150';

export function Hero() {
  const [a, b, c] = IMG.hero;
  const tile = 'h-full w-full rounded-2xl shadow-[0_12px_28px_rgba(0,0,0,0.22)]';
  return (
    <section className="bg-brand">
      <div className="mx-auto grid min-h-[360px] max-w-[1280px] items-center gap-8 px-4 py-10 md:grid-cols-[55fr_45fr] md:px-8 md:py-0">
        <div className="text-white">
          <h1 className="text-[28px] font-bold leading-[1.15] tracking-[-0.02em] md:text-[32px] lg:text-[40px]">
            Shop Everything for Everyone.
          </h1>
          <p className="mt-3 text-[15px] text-white/85">Find Your Favorites Here.</p>
          <a href="#products" className={`${pill} mt-6 bg-white text-brand hover:bg-sand`}>Shop Now</a>
        </div>
        <div className="grid h-[240px] grid-cols-5 grid-rows-2 gap-3 md:h-[300px]">
          <div className="col-span-3 row-span-2"><Img {...a} className={tile} /></div>
          <div className="col-span-2"><Img {...b} className={tile} /></div>
          <div className="col-span-2"><Img {...c} className={tile} /></div>
        </div>
      </div>
    </section>
  );
}

export function SearchStrip({ q, onQuery, filter, onFilter }) {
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
            className="w-full rounded-full border border-line bg-white py-2 pl-10 pr-4 text-[14px] outline-none placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
        </label>
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {PILLS.map((p) => {
            const active = filter === p.value;
            return (
              <button
                key={p.value}
                aria-pressed={active}
                onClick={() => onFilter(active ? 'all' : p.value)}
                className={`shrink-0 rounded-full border px-4 py-1.5 text-[13px] font-semibold tracking-[0.01em] transition-colors duration-150 ${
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

export function Promo() {
  const [a, b, c] = IMG.promo;
  const tile = 'h-full w-full rounded-lg';
  return (
    <section className="mt-6 grid items-center gap-8 rounded-xl bg-sand p-6 md:grid-cols-2 md:p-10">
      <div>
        <h2 className="max-w-md text-[24px] font-bold leading-[1.15] tracking-[-0.02em] md:text-[32px]">
          Shop Everything for Everyone. Find Your Favorites Here.
        </h2>
        <a href="#products" className={`${pill} mt-6 bg-brand text-white hover:bg-brand-hover`}>Shop Now</a>
      </div>
      <div className="grid h-[240px] grid-cols-2 grid-rows-2 gap-3 md:h-[280px]">
        <div className="row-span-2"><Img {...a} className={tile} /></div>
        <div><Img {...b} className={tile} /></div>
        <div><Img {...c} className={tile} /></div>
      </div>
    </section>
  );
}

export function Categories({ categories, onPick }) {
  if (!categories.length) return null;
  return (
    <section id="categories" className="mt-10 scroll-mt-20">
      <h2 className="text-[18px] font-bold md:text-[22px]">Top Categories</h2>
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
