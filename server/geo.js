export const validCoord = (lat, lng) =>
  Number.isFinite(lat) && Number.isFinite(lng) && lat >= -17.3 && lat <= -9.3 && lng >= 32.6 && lng <= 35.95; // Malawi

export function haversine(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const rad = (x) => (x * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// The active zone whose circle contains the point (closest centre wins), or null.
export function zoneFor(lat, lng, zones) {
  let best = null;
  for (const z of zones) {
    if (!z.active || z.center_lat == null || z.center_lng == null) continue;
    const d = haversine(lat, lng, Number(z.center_lat), Number(z.center_lng));
    if (d <= z.radius_m && (!best || d < best.d)) best = { z, d };
  }
  return best ? best.z : null;
}
