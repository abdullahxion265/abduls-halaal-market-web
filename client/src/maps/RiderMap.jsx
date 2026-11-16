import { useEffect } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { ATTRIBUTION, DEFAULT_CENTER, TILE_URL, pinIcon } from './common';
import { fmtDist } from '../geo';

function Fit({ points }) {
  const map = useMap();
  const key = points.length + ':' + (points[0] ? points[0].join(',') : '');
  useEffect(() => {
    if (!points.length) return;
    if (points.length === 1) map.setView(points[0], 15);
    else map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 16 });
  }, [key]);
  return null;
}

// The rider's view: where they are (blue), waiting orders (green), and parcels they are carrying (amber).
export default function RiderMap({ me, waiting, mine, onPickup, className = 'h-80' }) {
  const points = [...(me ? [[me.lat, me.lng]] : []), ...waiting.map((o) => [o.lat, o.lng]), ...mine.map((o) => [o.lat, o.lng])];
  return (
    <MapContainer center={points[0] || DEFAULT_CENTER} zoom={14} scrollWheelZoom={false} className={`${className} w-full rounded-xl border border-line`}>
      <TileLayer url={TILE_URL} attribution={ATTRIBUTION} />
      {me && <Marker position={[me.lat, me.lng]} icon={pinIcon('blue')}><Popup>You are here</Popup></Marker>}
      {waiting.map((o) => (
        <Marker key={`w${o.id}`} position={[o.lat, o.lng]} icon={pinIcon('green')}>
          <Popup>
            <strong>{o.order_no}</strong><br />{o.area}{o.distance_m != null && <><br />{fmtDist(o.distance_m)} away</>}<br />
            <button type="button" onClick={() => onPickup(o)} className="mt-2 rounded-full bg-[#23533A] px-3 py-1.5 text-[12px] font-semibold text-white">Pick up</button>
          </Popup>
        </Marker>
      ))}
      {mine.map((o) => (
        <Marker key={`m${o.id}`} position={[o.lat, o.lng]} icon={pinIcon('amber')}>
          <Popup><strong>{o.order_no}</strong><br />{o.customer_name}<br />Your delivery</Popup>
        </Marker>
      ))}
      <Fit points={points} />
    </MapContainer>
  );
}
