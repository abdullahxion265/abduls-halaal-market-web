import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Plus, Check, ChevronLeft, ChevronRight, MessageCircle } from 'lucide-react';
import { toast } from 'sonner';
import Img from './Img';
import { useStore } from '../store';
import { useOrdering } from '../ordering';
import { money, waBook } from '../lib';
import { track } from '../pixel';

function Arrow({ label, disabled, onClick, children }) {
  return (
    <button
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid h-11 w-11 place-items-center rounded-full border border-line bg-white text-ink transition-colors duration-150 hover:border-brand disabled:opacity-40 disabled:hover:border-line"
    >
      {children}
    </button>
  );
}

export function Card({ p }) {
  const { add, wished, toggleWish, shop } = useStore();
  const { canOrder } = useOrdering();
  const nav = useNavigate();
  const [added, setAdded] = useState(false);
  const single = p.variants.length === 1 ? p.variants[0] : null;
  const inStock = p.variants.some((v) => v.stock > 0);
  const from = p.variants.length ? Math.min(...p.variants.map((v) => v.price)) : 0;
  const to = p.variants.length ? Math.max(...p.variants.map((v) => v.price)) : 0;
  const isWished = wished.has(p.id);
  const btn = 'mt-2 inline-flex min-h-11 w-full items-center justify-center gap-1 rounded-full px-3 text-[13px] font-semibold tracking-[0.01em] transition-colors duration-150';

  const onAdd = () => {
    if (!single) return nav(`/product/${p.slug}`);
    add({
      variantId: single.id, productId: p.id, slug: p.slug, name: p.name, label: single.label,
      price: single.price, image: p.image_url, origin: p.origin, note: p.note, stock: single.stock,
    });
    track('AddToCart', { content_ids: [String(p.id)], content_type: 'product', value: single.price, currency: 'MWK' });
    toast.success(`${p.name} added to cart`, { action: { label: 'View cart', onClick: () => nav('/cart') } });
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };

  return (
    <article className="flex flex-col rounded-xl border border-line bg-white p-3 transition-colors duration-150 hover:border-brand md:p-4">
      <div className="relative aspect-square overflow-hidden rounded-lg bg-sand-deep">
        <Link to={`/product/${p.slug}`} aria-label={p.name} tabIndex={-1}>
          <Img src={p.image_url} alt="" className="h-full w-full" />
        </Link>
        <button
          aria-label={isWished ? `Remove ${p.name} from wishlist` : `Add ${p.name} to wishlist`}
          aria-pressed={isWished}
          onClick={() => { toggleWish(p.id); toast(isWished ? 'Removed from wishlist' : 'Saved to wishlist'); }}
          className={`group absolute right-0 top-0 grid h-11 w-11 place-items-center ${isWished ? 'text-brand' : 'text-muted'}`}
        >
          <span className="grid h-8 w-8 place-items-center rounded-full bg-white/90 transition-colors duration-150 group-hover:text-brand">
            <Heart size={18} strokeWidth={1.75} fill={isWished ? 'currentColor' : 'none'} />
          </span>
        </button>
      </div>
      <h3 className="mt-3 text-[15px] font-semibold leading-snug">
        <Link to={`/product/${p.slug}`} className="hover:text-brand">{p.name}</Link>
      </h3>
      <p className="text-[12px] text-muted">{p.subtitle}</p>
      <div className="mt-auto pt-3">
        <span className="text-[14px] font-bold text-brand">{to > from ? 'From ' : ''}{money(from)}</span>
        {!canOrder(p.origin) ? (
          <a
            href={waBook(shop.whatsapp, p.name, single?.label, from)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${btn} border border-brand text-brand hover:bg-sand`}
          >
            <MessageCircle size={14} strokeWidth={2} aria-hidden="true" /> Book on WhatsApp
          </a>
        ) : (
          <button
            disabled={!inStock}
            aria-label={single ? `Add ${p.name} to cart` : `Choose options for ${p.name}`}
            onClick={onAdd}
            className={`${btn} bg-brand text-white hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-40`}
          >
            {!inStock ? 'Sold out' : added ? (<><Check size={14} strokeWidth={2} aria-hidden="true" /> Added</>) : single ? (<><Plus size={14} strokeWidth={2} aria-hidden="true" /> Add</>) : 'Options'}
          </button>
        )}
      </div>
    </article>
  );
}

function FilterBar({ sort, min, max, onFilter }) {
  const box = 'min-h-11 rounded-full border border-line-strong bg-white px-4 py-2 text-[13px] outline-none focus:border-brand';
  const dirty = sort !== 'newest' || min || max;
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <select aria-label="Sort products" value={sort} onChange={(e) => onFilter({ s: e.target.value === 'newest' ? '' : e.target.value })} className={box}>
        <option value="newest">Newest first</option>
        <option value="price_asc">Price: low to high</option>
        <option value="price_desc">Price: high to low</option>
      </select>
      <input aria-label="Minimum price in MK" type="number" min="0" inputMode="numeric" placeholder="Min price" value={min} onChange={(e) => onFilter({ min: e.target.value })} className={`${box} w-28`} />
      <input aria-label="Maximum price in MK" type="number" min="0" inputMode="numeric" placeholder="Max price" value={max} onChange={(e) => onFilter({ max: e.target.value })} className={`${box} w-28`} />
      {dirty && <button onClick={() => onFilter({ s: '', min: '', max: '' })} className="inline-flex min-h-11 items-center text-[13px] font-semibold text-brand underline">Clear</button>}
    </div>
  );
}

export default function ProductGrid({ title, items, total, page, pageSize, loading, error, onPage, sort, min, max, onFilter, empty }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <section id="products" className="mt-8 scroll-mt-20">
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

      {!error && <FilterBar sort={sort} min={min} max={max} onFilter={onFilter} />}

      {error ? (
        <p className="mt-5 rounded-xl border border-line bg-white p-6 text-[14px] text-muted">{error}</p>
      ) : !loading && items.length === 0 ? (
        <p className="mt-5 rounded-xl border border-line bg-white p-6 text-[14px] text-muted">
          {empty || 'No products match. Clear the search or pick another category.'}
        </p>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
          {loading
            ? Array.from({ length: pageSize }, (_, i) => (
                <div key={i} className="aspect-[3/4] animate-pulse rounded-xl border border-line bg-white" />
              ))
            : items.map((p) => <Card key={p.id} p={p} />)}
        </div>
      )}
    </section>
  );
}
