import { Heart, Plus, ChevronLeft, ChevronRight } from 'lucide-react';
import Img from './Img';

const money = (n) =>
  new Intl.NumberFormat('en', {
    style: 'currency',
    currency: import.meta.env.VITE_CURRENCY || 'USD',
  }).format(Number(n));

function Arrow({ label, disabled, onClick, children }) {
  return (
    <button
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid h-9 w-9 place-items-center rounded-full border border-line bg-white text-ink transition-colors duration-150 hover:border-brand disabled:opacity-40 disabled:hover:border-line"
    >
      {children}
    </button>
  );
}

function Card({ p, wished, onWish, onAdd }) {
  return (
    <article className="flex flex-col rounded-xl border border-line bg-white p-3 transition-colors duration-150 hover:border-brand md:p-4">
      <div className="relative aspect-square overflow-hidden rounded-lg bg-sand-deep">
        <Img src={p.image_url} alt={p.name} className="h-full w-full" />
        <button
          aria-label={wished ? `Remove ${p.name} from wishlist` : `Add ${p.name} to wishlist`}
          aria-pressed={wished}
          onClick={() => onWish(p.id)}
          className={`absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-white/90 transition-colors duration-150 hover:text-brand ${wished ? 'text-brand' : 'text-muted'}`}
        >
          <Heart size={18} strokeWidth={1.75} fill={wished ? 'currentColor' : 'none'} />
        </button>
      </div>
      <h3 className="mt-3 text-[15px] font-semibold leading-snug">{p.name}</h3>
      <p className="text-[12px] text-muted">{p.subtitle}</p>
      <div className="mt-auto flex items-center justify-between pt-3">
        <span className="text-[14px] font-bold text-brand">{money(p.price)}</span>
        <button
          aria-label={`Add ${p.name} to cart`}
          onClick={onAdd}
          className="inline-flex items-center gap-1 rounded-full bg-brand px-3 py-1.5 text-[13px] font-semibold tracking-[0.01em] text-white transition-colors duration-150 hover:bg-brand-hover"
        >
          <Plus size={14} strokeWidth={2} aria-hidden="true" /> Add
        </button>
      </div>
    </article>
  );
}

export default function ProductGrid({ title, items, total, page, pageSize, loading, error, wished, onWish, onAdd, onPage }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <section id="products" className="mt-10 scroll-mt-20 pb-16">
      <div className="flex items-center justify-between">
        <h2 className="text-[18px] font-bold md:text-[22px]">{title}</h2>
        {pages > 1 && (
          <div className="flex gap-2">
            <Arrow label="Previous products" disabled={page === 0} onClick={() => onPage(page - 1)}>
              <ChevronLeft size={18} strokeWidth={1.75} />
            </Arrow>
            <Arrow label="Next products" disabled={page >= pages - 1} onClick={() => onPage(page + 1)}>
              <ChevronRight size={18} strokeWidth={1.75} />
            </Arrow>
          </div>
        )}
      </div>

      {error ? (
        <p className="mt-5 rounded-xl border border-line bg-white p-6 text-[14px] text-muted">{error}</p>
      ) : !loading && items.length === 0 ? (
        <p className="mt-5 rounded-xl border border-line bg-white p-6 text-[14px] text-muted">
          No products match. Clear the search or pick another category.
        </p>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
          {loading
            ? Array.from({ length: pageSize }, (_, i) => (
                <div key={i} className="aspect-[3/4] animate-pulse rounded-xl border border-line bg-white" />
              ))
            : items.map((p) => (
                <Card key={p.id} p={p} wished={wished.has(p.id)} onWish={onWish} onAdd={onAdd} />
              ))}
        </div>
      )}
    </section>
  );
}
