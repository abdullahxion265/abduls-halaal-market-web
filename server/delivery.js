// Delivery rules. Edit here to change them.
// Transport is paid by the buyer, so no delivery fee is added to the order total.
export const CITIES = ['Blantyre', 'Lilongwe', 'Zomba', 'Mzuzu', 'Ntcheu', 'Other'];

export function deliveryFor(origins, city) {
  return [...new Set(origins)].map((origin) => {
    if (city !== origin) {
      return { origin, method: 'courier', text: `Nationwide courier from ${origin}. You cover the courier cost.` };
    }
    if (origin === 'Blantyre') {
      return { origin, method: 'home', text: 'Home delivery within Blantyre. You cover the two-way transport fare.' };
    }
    return { origin, method: 'arrange', text: `This stock is held in ${origin}. We will call you to arrange handover.` };
  });
}

export const methodOf = (lines) => {
  const m = [...new Set(lines.map((l) => l.method))];
  return m.length === 1 ? m[0] : 'mixed';
};
