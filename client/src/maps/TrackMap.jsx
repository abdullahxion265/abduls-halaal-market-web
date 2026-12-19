import { useEffect } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { ATTRIBUTION, TILE_URL, pinIcon } from './common';

// Fits the view when the map first opens or the rider first appears. After that it leaves the view alone,
// so zooming and panning are not undone every time the rider's position updates.
function Fit({ dest, rider }) {
  const map = useMap();
  const hasRider = rider && rider.lat != null;
  useEffect(() => {
    const pts = [[dest.lat, dest.lng], ...(hasRider ? [[rider.lat, rider.lng]] : [])];
    if (pts.length === 1) map.setView(pts[0], 16);
    else map.fitBounds(L.latLngBounds(pts), { padding: [40, 40], maxZoom: 17 });
  }, [dest.lat, dest.lng, !!hasRider]);
  return null;
}

// The buyer's view: their delivery pin and the rider's last reported position.
export default function TrackMap({ dest, rider, className = 'h-72' }) {
  const hasRider = rider && rider.lat != null;
  return (
    <MapContainer center={[dest.lat, dest.lng]} zoom={16} scrollWheelZoom={false} className={`${className} w-full rounded-xl border border-line`}>
      <TileLayer url={TILE_URL} attribution={ATTRIBUTION} />
      <Marker position={[dest.lat, dest.lng]} icon={pinIcon('green')}><Popup>Your delivery location</Popup></Marker>
      {hasRider && <Marker position={[rider.lat, rider.lng]} icon={pinIcon('amber')}><Popup>{rider.name || 'Your rider'}</Popup></Marker>}
      <Fit dest={dest} rider={rider} />
    </MapContainer>
  );
}
