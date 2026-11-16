import L from 'leaflet';

// Free OpenStreetMap tiles. Fine for a small shop; for heavy traffic move to a paid tile provider.
export const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
export const DEFAULT_CENTER = [-15.79, 35.01]; // Blantyre

export const pinIcon = (tone = 'green') =>
  L.divIcon({ className: `map-pin map-pin-${tone}`, html: '<span></span>', iconSize: [28, 28], iconAnchor: [14, 28], popupAnchor: [0, -26] });
