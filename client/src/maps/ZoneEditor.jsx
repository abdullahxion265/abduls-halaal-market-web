import { useEffect, useRef, useState } from 'react';
import { Circle, MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { LocateFixed } from 'lucide-react';
import { toast } from 'sonner';
import 'leaflet/dist/leaflet.css';
import { ATTRIBUTION, DEFAULT_CENTER, TILE_URL, bestPosition, fmtAcc, pinIcon } from './common';

function Click({ onChange }) {
  useMapEvents({ click: (e) => onChange({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}
function FlyTo({ target }) {
  const map = useMap();
  useEffect(() => { if (target) map.setView([target.lat, target.lng], 14); }, [target?.t]);
  return null;
}

// Admin: tap the map (or use your own position) to set an area's centre; the circle shows how far orders are accepted.
export default function ZoneEditor({ value, radius, others = [], onChange, className = 'h-80' }) {
  const [focus, setFocus] = useState(null);
  const [finding, setFinding] = useState(false);
  const stopRef = useRef(null);
  useEffect(() => () => stopRef.current && stopRef.current(), []);
  const centre = value ? [value.lat, value.lng] : DEFAULT_CENTER;

  const here = () => {
    if (stopRef.current) stopRef.current();
    setFinding(true);
    stopRef.current = bestPosition({
      onUpdate: (c) => { onChange({ lat: c.lat, lng: c.lng }); setFocus({ lat: c.lat, lng: c.lng, t: Date.now() }); },
      onDone: (best) => {
        setFinding(false);
        if (!best) toast.error('Could not get your location.');
        else if (best.accuracy > 200) toast(`Your device only found an approximate position (about ${fmtAcc(best.accuracy)}). Drag the pin to where you want the centre.`, { duration: 9000 });
        else toast.success('Centre set to where you are now.');
      },
      onError: () => { setFinding(false); toast.error('Could not get your location. Allow location access, or tap the map.'); },
    });
  };

  return (
    <div>
      <button type="button" disabled={finding} onClick={here} className="mb-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-brand px-4 text-[13px] font-semibold text-white hover:bg-brand-hover disabled:opacity-60">
        <LocateFixed size={16} strokeWidth={1.75} aria-hidden="true" /> {finding ? 'Finding your location...' : 'Use my current location as the centre'}
      </button>
      <MapContainer center={centre} zoom={value ? 14 : 12} scrollWheelZoom className={`${className} w-full rounded-xl border border-line`}>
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
        <FlyTo target={focus} />
      </MapContainer>
    </div>
  );
}
