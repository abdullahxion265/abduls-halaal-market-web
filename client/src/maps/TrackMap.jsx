import { useEffect } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { ATTRIBUTION, TILE_URL, pinIcon } from './common';

function Fit({ points }) {
  const map = useMap();
  const key = points.map((p) => `${p[0].toFixed(4)},${p[1].toFixed(4)}`).join('|');
  useEffect(() => {
    if (points.length === 1) map.setView(points[0], 16);
    else map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 17 });
  }, [key]);
  return null;
}

// The buyer's view: their delivery pin and the rider's last reported position.
export default function TrackMap({ dest, rider, className = 'h-72' }) {
  const points = [[dest.lat, dest.lng], ...(rider && rider.lat != null ? [[rider.lat, rider.lng]] : [])];
  return (
    <MapContainer center={points[0]} zoom={16} scrollWheelZoom={false} className={`${className} w-full rounded-xl border border-line`}>
      <TileLayer url={TILE_URL} attribution={ATTRIBUTION} />
      <Marker position={points[0]} icon={pinIcon('green')}><Popup>Your delivery location</Popup></Marker>
      {points[1] && <Marker position={points[1]} icon={pinIcon('amber')}><Popup>{rider.name || 'Your rider'}</Popup></Marker>}
      <Fit points={points} />
    </MapContainer>
  );
}
