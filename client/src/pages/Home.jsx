import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Hero, SearchStrip, Categories, TrustStrip, FollowStrip } from '../components/Sections';
import ProductGrid from '../components/Products';
import { getCategories, getProducts } from '../api';

const PAGE_SIZE = 8;

export default function Home() {
  const [sp, setSp] = useSearchParams();
  const filter = sp.get('c') || 'all';
  const q = sp.get('q') || '';
  const page = Number(sp.get('p')) || 0;
  const sort = sp.get('s') || 'newest';
  const min = sp.get('min') || '';
  const max = sp.get('max') || '';

  const [categories, setCategories] = useState([]);
  const [data, setData] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const setParams = (patch) => {
    const n = new URLSearchParams(sp);
    Object.entries(patch).forEach(([k, v]) => (v ? n.set(k, v) : n.delete(k)));
    setSp(n, { replace: true });
  };

  useEffect(() => {
    getCategories().then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    let live = true;
    setLoading(true);
    setError('');
    const t = setTimeout(() => {
      getProducts({ filter, q: q.trim(), limit: PAGE_SIZE, offset: page * PAGE_SIZE, sort, min, max })
        .then((d) => live && setData(d))
        .catch(() => live && setError('Products could not be loaded. Check that the server is running on port 5000.'))
        .finally(() => live && setLoading(false));
    }, q || min || max ? 250 : 0);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [filter, q, page, sort, min, max]);

  const applyFilter = (f) => setParams({ c: f === 'all' ? '' : f, q: '', p: '' });
  const pickCategory = (slug) => {
    applyFilter(slug);
    document.getElementById('products')?.scrollIntoView();
  };

  const title = q.trim()
    ? `Results for "${q.trim()}"`
    : filter === 'all'
    ? 'Recently Added Items'
    : filter === 'deals'
    ? 'Daily Deals'
    : categories.find((c) => c.slug === filter)?.name || 'Products';

  return (
    <>
      <Hero />
      <SearchStrip
        q={q}
        onQuery={(v) => setParams({ q: v, p: '' })}
        filter={filter}
        onFilter={applyFilter}
        categories={categories}
      />
      <div className="mx-auto max-w-[1280px] px-4 md:px-8">
        <ProductGrid
          title={title}
          items={data.items}
          total={data.total}
          page={page}
          pageSize={PAGE_SIZE}
          loading={loading}
          error={error}
          onPage={(n) => setParams({ p: n ? String(n) : '' })}
          sort={sort}
          min={min}
          max={max}
          onFilter={(patch) => setParams({ ...patch, p: '' })}
          empty={filter === 'deals' && !q.trim() ? <>No deals right now. Special offers appear here, so check back soon. <Link to="/#products" className="font-semibold text-brand underline">See all products</Link></> : null}
        />
        <Categories categories={categories} onPick={pickCategory} />
        <div className="pb-16"><TrustStrip /><FollowStrip /></div>
      </div>
    </>
  );
}
