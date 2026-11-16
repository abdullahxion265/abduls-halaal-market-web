import { useState } from 'react';
import { Circle, MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { LocateFixed, Search } from 'lucide-react';
import { toast } from 'sonner';
import 'leaflet/dist/leaflet.css';
import { ATTRIBUTION, DEFAULT_CENTER, TILE_URL, pinIcon } from './common';

function ClickToPlace({ onChange }) {
  useMapEvents({ click: (e) => onChange({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}
function FlyTo({ target }) {
  const map = useMap();
  if (target) map.setView([target.lat, target.lng], Math.max(map.getZoom(), 16));
  return null;
}

// A map where the customer drops (and drags) a pin. Open delivery areas are drawn as green circles.
export default function MapPicker({ value, onChange, zones = [], className = 'h-72' }) {
  const [focus, setFocus] = useState(null);
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);

  const start = value ? [value.lat, value.lng] : zones[0] ? [zones[0].center_lat, zones[0].center_lng] : DEFAULT_CENTER;
  const place = (p) => { onChange(p); setFocus({ ...p, t: Date.now() }); };

  const locate = () => {
    if (!navigator.geolocation) return toast.error('This device cannot share its location. Tap the map to place the pin.');
    navigator.geolocation.getCurrentPosition(
      (pos) => place({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => toast.error('Could not get your location. Allow location access, or tap the map to place the pin.'),
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };

  const search = async (e) => {
    e.preventDefault();
    if (q.trim().length < 3) return;
    setBusy(true);
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=mw&limit=5&q=${encodeURIComponent(q.trim())}`);
      const data = await res.json();
      setResults(data);
      if (!data.length) toast('No places found. Try a landmark name, or tap the map.');
    } catch {
      toast.error('Place search is not available right now. Tap the map to place the pin.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2">
        <button type="button" onClick={locate} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand px-4 text-[13px] font-semibold text-white transition-colors duration-150 hover:bg-brand-hover">
          <LocateFixed size={16} strokeWidth={1.75} aria-hidden="true" /> Use my current location
        </button>
        <form onSubmit={search} className="flex flex-1 gap-2" role="search">
          <input aria-label="Search for a place" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a place or landmark" className="min-h-11 min-w-0 flex-1 rounded-full border border-line-strong bg-white px-4 text-[14px] outline-none focus:border-brand" />
          <button disabled={busy} className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line-strong bg-white text-ink hover:border-brand" aria-label="Search"><Search size={16} strokeWidth={1.75} /></button>
        </form>
      </div>
      {results.length > 0 && (
        <ul className="mb-3 divide-y divide-line rounded-lg border border-line bg-white text-[13px]">
          {results.map((r) => (
            <li key={r.place_id}>
              <button type="button" className="block min-h-11 w-full px-3 py-2 text-left hover:bg-cream" onClick={() => { place({ lat: Number(r.lat), lng: Number(r.lon) }); setResults([]); }}>
                {r.display_name}
              </button>
            </li>
          ))}
        </ul>
      )}
      <MapContainer center={start} zoom={value ? 16 : 14} scrollWheelZoom={false} className={`${className} w-full rounded-xl border border-line`}>
        <TileLayer url={TILE_URL} attribution={ATTRIBUTION} />
        {zones.map((z) => (
          <Circle key={z.id} center={[z.center_lat, z.center_lng]} radius={z.radius_m} pathOptions={{ color: '#23533A', weight: 2, dashArray: '6 6', fillOpacity: 0.07 }} />
        ))}
        {value && (
          <Marker
            position={[value.lat, value.lng]}
            icon={pinIcon('green')}
            draggable
            eventHandlers={{ dragend: (e) => { const p = e.target.getLatLng(); onChange({ lat: p.lat, lng: p.lng }); } }}
          />
        )}
        <ClickToPlace onChange={onChange} />
        <FlyTo target={focus} key={focus?.t} />
      </MapContainer>
      <p className="mt-2 text-[12px] text-muted">Tap the map or drag the pin to your exact door. The dashed green area is where we deliver.</p>
    </div>
  );
}
