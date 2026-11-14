import { useEffect, useState } from 'react';
import Header from './components/Header';
import { Hero, SearchStrip, Promo, Categories } from './components/Sections';
import ProductGrid from './components/Products';
import { getCategories, getProducts } from './api';

const PAGE_SIZE = 8;

export default function App() {
  const [categories, setCategories] = useState([]);
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cart, setCart] = useState(0);
  const [wished, setWished] = useState(() => new Set());

  useEffect(() => {
    getCategories().then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    let live = true;
    setLoading(true);
    setError('');
    const t = setTimeout(() => {
      getProducts({ filter, q: q.trim(), limit: PAGE_SIZE, offset: page * PAGE_SIZE })
        .then((d) => live && setData(d))
        .catch(() => live && setError('Products could not be loaded. Check that the server is running on port 5000.'))
        .finally(() => live && setLoading(false));
    }, q ? 250 : 0);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [filter, q, page]);

  const applyFilter = (f) => {
    setFilter(f);
    setQ('');
    setPage(0);
  };
  const applyQuery = (v) => {
    setQ(v);
    setPage(0);
  };
  const pickCategory = (slug) => {
    applyFilter(slug);
    document.getElementById('products')?.scrollIntoView();
  };
  const toggleWish = (id) =>
    setWished((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const title = q.trim()
    ? `Results for "${q.trim()}"`
    : filter === 'all'
    ? 'Recently Added Items'
    : filter === 'deals'
    ? 'Daily Deals'
    : categories.find((c) => c.slug === filter)?.name || 'Products';

  return (
    <>
      <Header cart={cart} wishCount={wished.size} onFilter={applyFilter} />
      <main>
        <Hero />
        <SearchStrip q={q} onQuery={applyQuery} filter={filter} onFilter={applyFilter} />
        <div className="mx-auto max-w-[1280px] px-4 md:px-8">
          <Promo />
          <Categories categories={categories} onPick={pickCategory} />
          <ProductGrid
            title={title}
            items={data.items}
            total={data.total}
            page={page}
            pageSize={PAGE_SIZE}
            loading={loading}
            error={error}
            wished={wished}
            onWish={toggleWish}
            onAdd={() => setCart((n) => n + 1)}
            onPage={setPage}
          />
        </div>
      </main>
    </>
  );
}
