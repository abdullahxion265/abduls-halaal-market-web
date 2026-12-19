import L from 'leaflet';

// Free OpenStreetMap tiles. Fine for a small shop; for heavy traffic move to a paid tile provider.
export const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
export const DEFAULT_CENTER = [-15.79, 35.01]; // Blantyre

export const pinIcon = (tone = 'green') =>
  L.divIcon({ className: `map-pin map-pin-${tone}`, html: '<span></span>', iconSize: [28, 28], iconAnchor: [14, 28], popupAnchor: [0, -26] });

// Laptops and desktops often report a rough first position (from Wi-Fi or the internet address) and refine it over a
// few seconds. So instead of taking the first answer, watch for up to 15 s and keep the most accurate reading.
export function bestPosition({ onUpdate, onDone, onError, goodEnough = 50, maxMs = 15000 }) {
  if (!navigator.geolocation) {
    onError && onError();
    return () => {};
  }
  let best = null;
  let over = false;
  let watchId = null;
  let timer = null;
  const stop = () => {
    over = true;
    clearTimeout(timer);
    if (watchId != null) navigator.geolocation.clearWatch(watchId);
  };
  watchId = navigator.geolocation.watchPosition(
    (p) => {
      if (over) return;
      const c = { lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy };
      if (!best || c.accuracy < best.accuracy) {
        best = c;
        onUpdate && onUpdate(c);
      }
      if (c.accuracy <= goodEnough) {
        stop();
        onDone && onDone(best);
      }
    },
    (e) => {
      if (over || best) return;
      stop();
      onError && onError(e);
    },
    { enableHighAccuracy: true, maximumAge: 0, timeout: maxMs }
  );
  timer = setTimeout(() => {
    if (over) return;
    stop();
    onDone && onDone(best);
  }, maxMs);
  return stop;
}

export const fmtAcc = (m) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`);
