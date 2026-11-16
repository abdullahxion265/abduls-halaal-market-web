export const BASE = import.meta.env.VITE_API_URL || '';
export const assetUrl = (u) => (u && u.startsWith('/uploads/') ? BASE + u : u);

export const money = (n) => `MK ${Math.round(Number(n) || 0).toLocaleString('en-US')}`;

export const rememberOrder = (no, phone) => {
  try {
    const m = JSON.parse(localStorage.getItem('ahm_orders') || '{}');
    m[no] = phone;
    localStorage.setItem('ahm_orders', JSON.stringify(m));
  } catch {}
};

export const recallPhone = (no) => {
  try {
    return JSON.parse(localStorage.getItem('ahm_orders') || '{}')[no] || '';
  } catch {
    return '';
  }
};

// Malawi numbers: 0999123456 or +265999123456 -> 265999123456 (for wa.me links)
export const intlPhone = (p) => {
  const d = String(p || '').replace(/\D/g, '');
  return d.startsWith('0') ? '265' + d.slice(1) : d;
};
export const waLink = (number, text) =>
  `https://wa.me/${intlPhone(number)}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

// Opens WhatsApp with a ready-to-send booking message for a product.
export const waBook = (number, name, label, price) =>
  waLink(number, `Hello Abdul's Halaal Market, I would like to book: ${name}${label ? ` (${label})` : ''}${price ? `, ${money(price)}` : ''}. Please confirm availability and delivery.`);
