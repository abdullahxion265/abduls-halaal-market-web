import { useAccount } from './account';
import { useStore } from './store';

// Who can order online? Signed-in customers whose area is open, for products stocked at the hub town.
// Everyone else books on WhatsApp.
export function useOrdering() {
  const { profile } = useAccount();
  const { shop } = useStore();
  const hub = shop.hubCity || 'Blantyre';
  const canOrder = (origin) => !!profile && profile.zone_active && origin === hub;
  const reason = (origin) =>
    !profile ? 'guest' : !profile.zone_active ? 'zone' : origin !== hub ? 'origin' : '';
  return { canOrder, reason, profile, hub };
}
