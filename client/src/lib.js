export const BASE = import.meta.env.VITE_API_URL || '';
export const assetUrl = (u) => (u && u.startsWith('/uploads/') ? BASE + u : u);

export const money = (n) => `MK ${Math.round(Number(n) || 0).toLocaleString('en-US')}`;

// Malawi numbers: 0999123456 or +265999123456 -> 265999123456 (for wa.me links)
export const intlPhone = (p) => {
  const d = String(p || '').replace(/\D/g, '');
  return d.startsWith('0') ? '265' + d.slice(1) : d;
};
export const waLink = (number, text) =>
  `https://wa.me/${intlPhone(number)}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

// One product, straight to WhatsApp.
export const waBook = (number, name, label, price, origin) =>
  waLink(number, `Hello Abdul's Halaal Market, I would like to order: ${name}${label ? ` (${label})` : ''}${price ? `, ${money(price)}` : ''}${origin ? `, dispatched from ${origin}` : ''}. Please confirm availability, delivery options and cost.`);

// The whole cart as one ready-to-send WhatsApp message.
// groups: [{ origin, items, courier }] where courier is { name } or null (delivery arranged on WhatsApp).
export const waCart = (number, groups, total, { name = '', district = '', area = '', notes = '' } = {}) => {
  let n = 0;
  const body = groups.flatMap((g) => [
    `Dispatched from ${g.origin}`,
    ...g.items.map((i) => `${++n}. ${i.name} (${i.label}) x${i.qty} = ${money(i.price * i.qty)}`),
    `Delivery: ${g.courier ? g.courier.name : 'to be arranged with you'}`,
    '',
  ]);
  const extra = [
    name.trim() && `Name: ${name.trim()}`,
    district && `District: ${district}`,
    area.trim() && `Area: ${area.trim()}`,
    notes.trim() && `Notes: ${notes.trim()}`,
  ].filter(Boolean);
  return waLink(
    number,
    [
      "Hello Abdul's Halaal Market, I would like to order:",
      '',
      ...body,
      `Total: ${money(total)} (delivery cost not included)`,
      ...(extra.length ? ['', ...extra] : []),
      '',
      'Please confirm availability, delivery cost and how to pay.',
    ].join('\n')
  );
};
