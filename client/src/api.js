const BASE = import.meta.env.VITE_API_URL || '';

async function get(path) {
  const res = await fetch(BASE + path);
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json();
}

export const getCategories = () => get('/api/categories');

export function getProducts({ filter, q, limit, offset }) {
  const p = new URLSearchParams({ limit, offset });
  if (q) p.set('q', q);
  if (filter === 'deals') p.set('deal', '1');
  else if (filter !== 'all') p.set('category', filter);
  return get(`/api/products?${p}`);
}
