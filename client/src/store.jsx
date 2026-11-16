import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { getConfig, getVariants, getZones } from './api';
import { useAccount } from './account';
import { money } from './lib';

const Ctx = createContext(null);
export const StoreContext = Ctx;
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
  const { profile, api } = useAccount();
  const [items, setItems] = useState(() => load('ahm_cart', []));
  const [wished, setWished] = useState(() => new Set(load('ahm_wish', [])));
  const [notice, setNotice] = useState('');
  const [zones, setZones] = useState({ active: [], upcoming: [] });
  const [shop, setShop] = useState({
    name: "Abdul's Halaal Market", cities: [], hubCity: 'Blantyre', deliveryFee: 0, codUnlockOrders: 3, hasDeals: false,
    paymentsReady: false, whatsapp: '0990852332', phone: '', email: '',
    social: { facebook: '', whatsappGroup: '', tiktok: '' },
  });
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const wishedRef = useRef(wished);
  wishedRef.current = wished;

  useEffect(() => { save('ahm_cart', items); }, [items]);
  useEffect(() => { save('ahm_wish', [...wished]); }, [wished]);
  useEffect(() => { getConfig().then(setShop).catch(() => {}); getZones().then(setZones).catch(() => {}); }, []);

  // When a customer signs in, merge the wishlist saved on this device with the one saved on their account.
  useEffect(() => {
    if (!profile) return;
    api('POST', '/me/wishlist/merge', { ids: [...wishedRef.current] })
      .then((ids) => setWished(new Set(ids)))
      .catch(() => {});
  }, [profile?.id]);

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
  const toggleWish = (id) => {
    const had = wishedRef.current.has(id);
    setWished((prev) => {
      const next = new Set(prev);
      had ? next.delete(id) : next.add(id);
      return next;
    });
    if (profile) api(had ? 'DELETE' : 'PUT', `/me/wishlist/${id}`).catch(() => {});
  };

  // Re-checks the saved cart against the live catalogue: current prices, stock, and items that were removed.
  const refresh = useCallback(async () => {
    const cur = itemsRef.current;
    if (!cur.length) return;
    try {
      const live = await getVariants(cur.map((i) => i.variantId));
      const byId = new Map(live.map((v) => [v.id, v]));
      const msgs = [];
      const next = [];
      for (const i of cur) {
        const v = byId.get(i.variantId);
        if (!v || v.stock < 1) {
          msgs.push(`${i.name} (${i.label}) is no longer available and was removed.`);
          continue;
        }
        let qty = i.qty;
        if (qty > v.stock) {
          qty = v.stock;
          msgs.push(`${i.name} (${i.label}): only ${v.stock} left, so the quantity was reduced.`);
        }
        if (v.price !== i.price) msgs.push(`${i.name} (${i.label}): the price is now ${money(v.price)}.`);
        next.push({ ...i, price: v.price, stock: v.stock, qty });
      }
      if (msgs.length) {
        setItems(next);
        setNotice(msgs.join(' '));
      }
    } catch {}
  }, []);

  const count = items.reduce((n, x) => n + x.qty, 0);
  const subtotal = items.reduce((n, x) => n + x.price * x.qty, 0);

  return (
    <Ctx.Provider value={{ items, add, setQty, remove, clear, count, subtotal, wished, toggleWish, shop, zones, refresh, notice, dismissNotice: () => setNotice('') }}>
      {children}
    </Ctx.Provider>
  );
}
