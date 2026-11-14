import { BASE } from './lib';

async function request(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Try again.');
  return data;
}

export const getConfig = () => request('GET', '/api/config');
export const getCategories = () => request('GET', '/api/categories');
export const getProduct = (slug) => request('GET', `/api/products/${encodeURIComponent(slug)}`);
export const getDelivery = (city, origins) =>
  request('GET', `/api/delivery?city=${encodeURIComponent(city)}&origins=${encodeURIComponent(origins)}`);
export const createOrder = (body) => request('POST', '/api/orders', body);
export const getOrder = (orderNo, phone) =>
  request('GET', `/api/orders/${encodeURIComponent(orderNo)}?phone=${encodeURIComponent(phone)}`);
export const submitPayment = (orderNo, body) =>
  request('POST', `/api/orders/${encodeURIComponent(orderNo)}/payment`, body);

export function getProducts({ filter = 'all', q, limit, offset, ids, sort, min, max }) {
  const p = new URLSearchParams({ limit, offset });
  if (sort && sort !== 'newest') p.set('sort', sort);
  if (min) p.set('min', min);
  if (max) p.set('max', max);
  if (q) p.set('q', q);
  if (ids) p.set('ids', ids);
  if (filter === 'deals') p.set('deal', '1');
  else if (filter !== 'all') p.set('category', filter);
  return request('GET', `/api/products?${p}`);
}

export const getVariants = (ids) => request('GET', `/api/variants?ids=${ids.join(',')}`);
