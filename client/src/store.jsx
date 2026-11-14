import { createContext, useContext, useEffect, useState } from 'react';
import { getConfig } from './api';

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

const load = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};
const save = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
};

export function StoreProvider({ children }) {
  const [items, setItems] = useState(() => load('ahm_cart', []));
  const [wished, setWished] = useState(() => new Set(load('ahm_wish', [])));
  const [shop, setShop] = useState({ name: "Abdul's Halaal Market", cities: [], hasDeals: false, airtel: '', mpamba: '', accountName: '' });

  useEffect(() => { save('ahm_cart', items); }, [items]);
  useEffect(() => { save('ahm_wish', [...wished]); }, [wished]);
  useEffect(() => { getConfig().then(setShop).catch(() => {}); }, []);

  const add = (line, qty = 1) =>
    setItems((prev) => {
      const max = line.stock ?? 99;
      const i = prev.findIndex((x) => x.variantId === line.variantId);
      if (i >= 0) {
        const next = [...prev];
        next[i] = { ...next[i], ...line, qty: Math.min(next[i].qty + qty, max) };
        return next;
      }
      return [...prev, { ...line, qty: Math.min(qty, max) }];
    });
  const setQty = (variantId, qty) =>
    setItems((prev) => prev.map((x) => (x.variantId === variantId ? { ...x, qty: Math.max(1, Math.min(qty, x.stock ?? 99)) } : x)));
  const remove = (variantId) => setItems((prev) => prev.filter((x) => x.variantId !== variantId));
  const clear = () => setItems([]);
  const toggleWish = (id) =>
    setWished((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const count = items.reduce((n, x) => n + x.qty, 0);
  const subtotal = items.reduce((n, x) => n + x.price * x.qty, 0);

  return (
    <Ctx.Provider value={{ items, add, setQty, remove, clear, count, subtotal, wished, toggleWish, shop }}>
      {children}
    </Ctx.Provider>
  );
}
