import { useEffect, useRef, useState } from 'react';
import { Circle, MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { LocateFixed, Search } from 'lucide-react';
import { toast } from 'sonner';
import 'leaflet/dist/leaflet.css';
import { ATTRIBUTION, DEFAULT_CENTER, TILE_URL, bestPosition, fmtAcc, pinIcon } from './common';

function ClickToPlace({ onChange }) {
  useMapEvents({ click: (e) => onChange({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}

function FlyTo({ target }) {
  const map = useMap();
  useEffect(() => {
    if (target) map.setView([target.lat, target.lng], target.zoom);
  }, [target?.t]);
  return null;
}

// A map where the customer drops (and drags) a pin. Open delivery areas are drawn as dashed green circles.
// Note: this is not a <form>, because it is used inside other forms (checkout, account).
export default function MapPicker({ value, onChange, zones = [], className = 'h-72' }) {
  const [focus, setFocus] = useState(null);
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const [finding, setFinding] = useState(false);
  const [acc, setAcc] = useState(null);
  const stopRef = useRef(null);
  useEffect(() => () => stopRef.current && stopRef.current(), []);

  const start = value ? [value.lat, value.lng] : zones[0] ? [zones[0].center_lat, zones[0].center_lng] : DEFAULT_CENTER;
  const zoomFor = (m) => (m > 2000 ? 13 : m > 500 ? 14 : m > 120 ? 16 : 17);
  const moved = (p) => { setAcc(null); onChange(p); };

  const locate = () => {
    if (stopRef.current) stopRef.current();
    setFinding(true);
    setAcc(null);
    stopRef.current = bestPosition({
      onUpdate: (c) => {
        onChange({ lat: c.lat, lng: c.lng });
        setAcc(Math.round(c.accuracy));
        setFocus({ lat: c.lat, lng: c.lng, zoom: zoomFor(c.accuracy), t: Date.now() });
      },
      onDone: (best) => {
        setFinding(false);
        if (!best) return toast.error('Could not get your location. Allow location access, or tap the map to place the pin.');
        if (best.accuracy > 200) toast(`Your device only found an approximate location (about ${fmtAcc(best.accuracy)}). Drag the pin to your exact door.`, { duration: 9000 });
        else toast.success('Location found. Check the pin is on your door.');
      },
      onError: () => {
        setFinding(false);
        toast.error('Could not get your location. Allow location access, or tap the map to place the pin.');
      },
    });
  };

  const search = async () => {
    if (q.trim().length < 3) return toast('Type at least 3 letters of a place or landmark.');
    setBusy(true);
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=mw&limit=5&q=${encodeURIComponent(q.trim())}`);
      if (!res.ok) throw new Error('search failed');
      const data = await res.json();
      setResults(data);
      if (!data.length) toast('No places found. Try another spelling, or tap the map.');
    } catch {
      toast.error('Place search is not available right now. Tap the map to place the pin.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2">
        <button type="button" disabled={finding} onClick={locate} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand px-4 text-[13px] font-semibold text-white transition-colors duration-150 hover:bg-brand-hover disabled:opacity-60">
          <LocateFixed size={16} strokeWidth={1.75} aria-hidden="true" /> {finding ? 'Finding your location...' : 'Use my current location'}
        </button>
        <div className="flex min-w-[220px] flex-1 gap-2" role="search">
          <input
            aria-label="Search for a place"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); search(); } }}
            placeholder="Search a place or landmark"
            className="min-h-11 min-w-0 flex-1 rounded-full border border-line-strong bg-white px-4 text-[14px] outline-none focus:border-brand"
          />
          <button type="button" disabled={busy} onClick={search} className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line-strong bg-white text-ink hover:border-brand" aria-label="Search">
            <Search size={16} strokeWidth={1.75} />
          </button>
        </div>
      </div>
      {results.length > 0 && (
        <ul className="mb-3 divide-y divide-line rounded-lg border border-line bg-white text-[13px]">
          {results.map((r) => (
            <li key={r.place_id}>
              <button type="button" className="block min-h-11 w-full px-3 py-2 text-left hover:bg-cream" onClick={() => { const p = { lat: Number(r.lat), lng: Number(r.lon) }; moved(p); setFocus({ ...p, zoom: 16, t: Date.now() }); setResults([]); }}>
                {r.display_name}
              </button>
            </li>
          ))}
        </ul>
      )}
      <MapContainer center={start} zoom={value ? 16 : 13} scrollWheelZoom={false} className={`${className} w-full rounded-xl border border-line`}>
        <TileLayer url={TILE_URL} attribution={ATTRIBUTION} />
        {zones.map((z) => (
          <Circle key={z.id} center={[z.center_lat, z.center_lng]} radius={z.radius_m} pathOptions={{ color: '#23533A', weight: 2, dashArray: '6 6', fillOpacity: 0.07 }} />
        ))}
        {value && acc != null && <Circle center={[value.lat, value.lng]} radius={acc} pathOptions={{ color: '#2B6CB0', weight: 1, fillOpacity: 0.1 }} />}
        {value && (
          <Marker
            position={[value.lat, value.lng]}
            icon={pinIcon('green')}
            draggable
            eventHandlers={{ dragend: (e) => { const p = e.target.getLatLng(); moved({ lat: p.lat, lng: p.lng }); } }}
          />
        )}
        <ClickToPlace onChange={moved} />
        <FlyTo target={focus} />
      </MapContainer>
      {acc != null && (
        <p className={`mt-2 text-[13px] font-semibold ${acc > 200 ? 'text-amber-800' : 'text-brand'}`}>
          Location accuracy: about {fmtAcc(acc)}. {acc > 200 ? 'That is rough, so drag the pin to your exact door.' : 'Good.'}
        </p>
      )}
      <p className="mt-2 text-[12px] text-muted">Tap the map or drag the pin to your exact door. The dashed green area is where we deliver. Laptops can be several kilometres off, so always check the pin.</p>
    </div>
  );
}
