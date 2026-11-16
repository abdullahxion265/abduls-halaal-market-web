import { Circle, MapContainer, Marker, TileLayer, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { ATTRIBUTION, DEFAULT_CENTER, TILE_URL, pinIcon } from './common';

function Click({ onChange }) {
  useMapEvents({ click: (e) => onChange({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}

// Admin: tap the map to set an area's centre; the circle shows how far orders are accepted.
export default function ZoneEditor({ value, radius, others = [], onChange, className = 'h-80' }) {
  const centre = value ? [value.lat, value.lng] : DEFAULT_CENTER;
  return (
    <MapContainer key={value ? 'set' : 'unset'} center={centre} zoom={value ? 14 : 12} scrollWheelZoom className={`${className} w-full rounded-xl border border-line`}>
      <TileLayer url={TILE_URL} attribution={ATTRIBUTION} />
      {others.map((z) => (
        <Circle key={z.id} center={[z.center_lat, z.center_lng]} radius={z.radius_m} pathOptions={{ color: '#8A8A8A', weight: 1, fillOpacity: 0.05 }} />
      ))}
      {value && (
        <>
          <Circle center={centre} radius={Number(radius) || 3000} pathOptions={{ color: '#23533A', weight: 2, fillOpacity: 0.12 }} />
          <Marker position={centre} icon={pinIcon('green')} draggable eventHandlers={{ dragend: (e) => { const p = e.target.getLatLng(); onChange({ lat: p.lat, lng: p.lng }); } }} />
        </>
      )}
      <Click onChange={onChange} />
    </MapContainer>
  );
}
