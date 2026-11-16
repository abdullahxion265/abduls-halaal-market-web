// Malawi numbers: 0999123456, 999123456 or +265999123456 all become 265999123456.
export function normPhone(input) {
  const d = String(input || '').replace(/\D/g, '');
  if (d.length === 10 && d.startsWith('0')) return '265' + d.slice(1);
  if (d.length === 12 && d.startsWith('265')) return d;
  if (d.length === 9) return '265' + d;
  return null;
}
