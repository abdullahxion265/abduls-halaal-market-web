// Delivery rules. Edit here to change them.
// Transport is paid by the buyer, so no delivery fee is added to the order total.
export const UNPAID_HOURS = Number(process.env.UNPAID_HOURS) || 24;

// Optional transport estimates shown to customers, as [low, high] in MK. Leave empty until you know real figures.
// Key format: 'StockLocation>CustomerCity', for example: 'Blantyre>Lilongwe': [4000, 6000]
const ESTIMATES = {};

const estimateText = (origin, city) => {
  const e = ESTIMATES[`${origin}>${city}`];
  return e ? ` Estimated transport: MK ${e[0].toLocaleString('en-US')} to MK ${e[1].toLocaleString('en-US')}.` : '';
};

export const CITIES = ['Blantyre', 'Lilongwe', 'Zomba', 'Mzuzu', 'Ntcheu', 'Other'];

export function deliveryFor(origins, city) {
  return [...new Set(origins)].map((origin) => {
    if (city !== origin) {
      return { origin, method: 'courier', text: `Nationwide courier from ${origin}. You cover the courier cost.${estimateText(origin, city)}` };
    }
    if (origin === 'Blantyre') {
      return { origin, method: 'home', text: `Home delivery within Blantyre. You cover the two-way transport fare.${estimateText(origin, city)}` };
    }
    return { origin, method: 'arrange', text: `This stock is held in ${origin}. We will call you to arrange handover.` };
  });
}

export const methodOf = (lines) => {
  const m = [...new Set(lines.map((l) => l.method))];
  return m.length === 1 ? m[0] : 'mixed';
};
