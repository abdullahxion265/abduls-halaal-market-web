import { useEffect } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';
import { Crosshair, Maximize2 } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import { ATTRIBUTION, DEFAULT_CENTER, TILE_URL, pinIcon } from './common';
import { fmtDist } from '../geo';

const allPoints = (me, waiting, mine, route) => [
  ...(me ? [[me.lat, me.lng]] : []),
  ...waiting.map((o) => [o.lat, o.lng]),
  ...mine.map((o) => [o.lat, o.lng]),
  ...(route ? route.coords : []),
];

// Fits the view only when the map opens, when the rider's position first arrives, or when a route is chosen or cleared.
// It never re-fits on GPS updates or new orders, so the rider's own zoom is left alone.
function Fit({ me, waiting, mine, route }) {
  const map = useMap();
  useEffect(() => {
    const pts = route ? route.coords : allPoints(me, waiting, mine, null);
    if (!pts.length) return;
    if (pts.length === 1) map.setView(pts[0], 15);
    else map.fitBounds(L.latLngBounds(pts), { padding: [40, 40], maxZoom: 16 });
  }, [!!me, route ? route.id : null]);
  return null;
}

function Buttons({ me, waiting, mine, route }) {
  const map = useMap();
  const btn = 'grid h-11 w-11 place-items-center rounded-lg border border-line bg-white text-ink shadow hover:border-brand';
  const stop = (e) => e.stopPropagation();
  return (
    <div className="leaflet-top leaflet-right" onClick={stop} onDoubleClick={stop}>
      <div className="leaflet-control flex flex-col gap-2" style={{ marginTop: 10, marginRight: 10 }}>
        {me && <button type="button" aria-label="Centre the map on me" className={btn} onClick={() => map.setView([me.lat, me.lng], Math.max(map.getZoom(), 16))}><Crosshair size={18} strokeWidth={1.75} /></button>}
        <button type="button" aria-label="Show everything" className={btn} onClick={() => { const pts = allPoints(me, waiting, mine, route); if (pts.length > 1) map.fitBounds(L.latLngBounds(pts), { padding: [40, 40], maxZoom: 16 }); }}><Maximize2 size={18} strokeWidth={1.75} /></button>
      </div>
    </div>
  );
}

// The rider's view: where they are (blue), waiting orders (green), parcels they carry (amber), and an optional route.
export default function RiderMap({ me, waiting, mine, route, onPickup, className = 'h-80' }) {
  const first = allPoints(me, waiting, mine, null)[0];
  return (
    <MapContainer center={first || DEFAULT_CENTER} zoom={14} scrollWheelZoom={false} className={`${className} w-full rounded-xl border border-line`}>
      <TileLayer url={TILE_URL} attribution={ATTRIBUTION + ' Routes: <a href="https://project-osrm.org">OSRM</a>'} />
      {route && <Polyline positions={route.coords} pathOptions={{ color: '#2B6CB0', weight: 5, opacity: 0.85 }} />}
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
      <Fit me={me} waiting={waiting} mine={mine} route={route} />
      <Buttons me={me} waiting={waiting} mine={mine} route={route} />
    </MapContainer>
  );
}
