export function haversine(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const rad = (x) => (x * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// The open delivery area (circle) that contains the point, or null.
export function zoneFor(lat, lng, zones) {
  let best = null;
  for (const z of zones || []) {
    const d = haversine(lat, lng, z.center_lat, z.center_lng);
    if (d <= z.radius_m && (!best || d < best.d)) best = { z, d };
  }
  return best ? best.z : null;
}

export const fmtDist = (m) => (m == null ? '' : m < 1000 ? `${Math.max(50, Math.round(m / 50) * 50)} m` : `${(m / 1000).toFixed(1)} km`);
