import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { MapPin, Navigation, Phone, Route } from 'lucide-react';
import { toast } from 'sonner';
import { Chip, MapSkeleton, Notice, primaryBtn } from '../components/ui';
import { fmtDist } from '../geo';
import { money } from '../lib';
import { useRider, useRiderApi } from './RiderAuth';

const RiderMap = lazy(() => import('../maps/RiderMap'));
const googleMaps = (o) => `https://www.google.com/maps/dir/?api=1&destination=${o.lat},${o.lng}&travelmode=driving`;

export default function RiderHome() {
  const { session, logout } = useRider();
  const api = useRiderApi();
  const [pos, setPos] = useState(null);
  const [geoErr, setGeoErr] = useState('');
  const [data, setData] = useState({ nearby: [], mine: [] });
  const [tab, setTab] = useState('list');
  const [busy, setBusy] = useState(false);
  const [route, setRoute] = useState(null);
  const [routing, setRouting] = useState(false);
  const posRef = useRef(null);
  posRef.current = pos;
  const mapSection = useRef(null);

  useEffect(() => {
    if (!navigator.geolocation) { setGeoErr('This phone cannot share its location.'); return; }
    const id = navigator.geolocation.watchPosition(
      (p) => { setPos({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }); setGeoErr(''); },
      () => setGeoErr('Allow location access so we can show the nearest orders and let buyers follow you.'),
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 }
    );
    return () => navigator.geolocation.clearWatch(id);
  }, []);

  const load = useCallback(() => {
    const p = posRef.current;
    return api('GET', `/orders${p ? `?lat=${p.lat}&lng=${p.lng}` : ''}`).then(setData).catch((e) => toast.error(e.message));
  }, [api]);

  useEffect(() => { load(); const t = setInterval(load, 12000); return () => clearInterval(t); }, [load]);
  useEffect(() => { if (pos) load(); }, [!!pos]);

  // Share the rider's position only while carrying parcels, so buyers can follow them.
  useEffect(() => {
    if (!data.mine.length) return;
    const send = () => posRef.current && api('POST', '/location', posRef.current).catch(() => {});
    send();
    const t = setInterval(send, 12000);
    return () => clearInterval(t);
  }, [data.mine.length, !!pos]);

  const act = async (fn, ok) => {
    setBusy(true);
    try { await fn(); if (ok) toast.success(ok); } catch (e) { toast.error(e.message, { duration: 8000 }); } finally { setBusy(false); load(); }
  };
  const pickup = (o) => act(() => api('POST', `/orders/${o.id}/pickup`), `${o.order_no} is yours. The buyer can now follow you.`);
  const delivered = (o) => {
    if (o.payment_method === 'cod') {
      if (!window.confirm(`Did you collect ${money(o.total)} in cash from ${o.customer_name}?`)) return;
      return act(() => api('POST', `/orders/${o.id}/delivered`, { cashCollected: true }), 'Marked delivered. Waiting for the buyer to confirm.');
    }
    return act(() => api('POST', `/orders/${o.id}/delivered`), 'Marked delivered. Waiting for the buyer to confirm.');
  };

  // Draws the road route on our own map (OSRM, free, built on OpenStreetMap). Google Maps stays available as the other choice.
  const showRoute = async (o) => {
    if (!pos) return toast.error('Your location is not available yet. Allow location access and wait a moment.');
    setRouting(true);
    try {
      const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${pos.lng},${pos.lat};${o.lng},${o.lat}?overview=full&geometries=geojson`);
      const d = await res.json();
      if (d.code !== 'Ok' || !d.routes?.length) throw new Error('no route');
      const r = d.routes[0];
      setRoute({ id: `${o.id}-${Date.now()}`, order: o, coords: r.geometry.coordinates.map(([lng, lat]) => [lat, lng]), distance_m: r.distance, duration_s: r.duration });
      setTab('map');
      setTimeout(() => mapSection.current && mapSection.current.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
    } catch {
      toast.error('Could not build the route in the app right now. Use Google Maps instead.');
    } finally {
      setRouting(false);
    }
  };

  const ghost = 'inline-flex min-h-11 items-center gap-2 rounded-full border border-brand px-4 text-[13px] font-semibold text-brand hover:bg-sand disabled:opacity-60';

  return (
    <div className="min-h-screen bg-cream">
      <header className="bg-brand">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <div className="text-white"><p className="text-[12px] text-white/80">Rider</p><p className="text-[16px] font-bold">{session.name}</p></div>
          <button onClick={logout} className="min-h-11 rounded-full border border-white/40 px-4 text-[13px] font-semibold text-white hover:bg-brand-hover">Sign out</button>
        </div>
      </header>

      <div className="mx-auto max-w-3xl space-y-8 px-4 py-6">
        {geoErr && <Notice tone="error">{geoErr}</Notice>}

        <section>
          <h2 className="text-[18px] font-bold">My deliveries ({data.mine.length})</h2>
          {!data.mine.length && <p className="mt-2 text-[14px] text-muted">No parcels with you right now. Pick up an order below.</p>}
          <ul className="mt-3 space-y-4">
            {data.mine.map((o) => {
              const online = o.payment_method === 'online';
              const canHand = !online || o.payment_status === 'paid';
              return (
                <li key={o.id} className="rounded-xl border border-line bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong className="text-[16px]">{o.order_no}</strong>
                    <div className="flex gap-2">
                      <Chip tone={o.payment_status === 'paid' ? 'good' : 'warn'}>{o.payment_status === 'paid' ? 'Paid' : online ? 'Waiting for buyer to pay' : `Collect ${money(o.total)} cash`}</Chip>
                      {o.distance_m != null && <Chip>{fmtDist(o.distance_m)}</Chip>}
                    </div>
                  </div>
                  <p className="mt-3 text-[15px] font-semibold">{o.customer_name}</p>
                  <p className="text-[14px]">{o.address}{o.landmark ? `, near ${o.landmark}` : ''}</p>
                  <p className="text-[13px] text-muted">{o.area}</p>
                  {o.notes && <p className="mt-1 text-[13px]"><strong>Note:</strong> {o.notes}</p>}
                  <ul className="mt-3 text-[14px]">{o.items.map((i, n) => <li key={n}>{i.qty} x {i.name} ({i.variant_label})</li>)}</ul>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <a href={`tel:+${o.phone}`} className={ghost}><Phone size={16} strokeWidth={1.75} aria-hidden="true" /> Call</a>
                    <button type="button" disabled={routing} onClick={() => showRoute(o)} className={ghost}><Route size={16} strokeWidth={1.75} aria-hidden="true" /> {routing ? 'Building route...' : 'Route in this app'}</button>
                    <a href={googleMaps(o)} target="_blank" rel="noopener noreferrer" className={ghost}><Navigation size={16} strokeWidth={1.75} aria-hidden="true" /> Google Maps</a>
                  </div>
                  <div className="mt-3">
                    {o.rider_confirmed_at ? (
                      <span className="inline-flex min-h-11 items-center text-[13px] font-semibold text-brand">Delivered. Waiting for the buyer to confirm.</span>
                    ) : (
                      <button disabled={busy || !canHand} onClick={() => delivered(o)} className={primaryBtn}>Parcel delivered</button>
                    )}
                  </div>
                  {!o.rider_confirmed_at && !canHand && <p className="mt-2 text-[12px] text-muted">Do not hand over the parcel until this shows Paid. It updates by itself.</p>}
                </li>
              );
            })}
          </ul>
        </section>

        <section ref={mapSection}>
          <div className="flex items-center justify-between">
            <h2 className="text-[18px] font-bold">Nearest orders ({data.nearby.length})</h2>
            <div className="inline-flex overflow-hidden rounded-full border border-line-strong bg-white text-[13px] font-semibold" role="tablist">
              {['list', 'map'].map((t) => (
                <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`min-h-11 px-5 capitalize ${tab === t ? 'bg-brand text-white' : 'text-ink'}`}>{t}</button>
              ))}
            </div>
          </div>
          {!pos && !geoErr && <p className="mt-2 text-[13px] text-muted">Finding your location...</p>}
          {pos && pos.accuracy > 200 && <p className="mt-2 text-[13px] font-semibold text-amber-800">Your location is only accurate to about {fmtDist(pos.accuracy)}, so distances are rough. Turn on GPS, or move outside.</p>}

          {tab === 'map' ? (
            <div className="mt-3">
              <Suspense fallback={<MapSkeleton className="h-96" />}>
                <RiderMap me={pos} waiting={data.nearby} mine={data.mine} route={route} onPickup={pickup} className="h-96" />
              </Suspense>
              {route ? (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-sand p-3 text-[13px]">
                  <span><strong>Route to {route.order.order_no}:</strong> {fmtDist(route.distance_m)}, about {Math.max(1, Math.round(route.duration_s / 60))} min by road (an estimate based on car roads).</span>
                  <span className="flex gap-3">
                    <a href={googleMaps(route.order)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold text-brand underline">Open in Google Maps</a>
                    <button type="button" onClick={() => setRoute(null)} className="min-h-11 font-semibold text-brand underline">Clear route</button>
                  </span>
                </div>
              ) : (
                <p className="mt-2 text-[12px] text-muted">Blue is you, green is a waiting order, amber is a parcel you are carrying. Tap a green pin to pick it up. Use the buttons on the map to centre on yourself or see everything.</p>
              )}
            </div>
          ) : (
            <ul className="mt-3 space-y-3">
              {!data.nearby.length && <li className="text-[14px] text-muted">No orders are waiting right now. This list refreshes by itself.</li>}
              {data.nearby.map((o, n) => (
                <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white p-4">
                  <div>
                    <p className="text-[15px] font-bold">{o.order_no}{n === 0 && o.distance_m != null && <span className="ml-2 rounded-full bg-sand px-2 py-0.5 text-[11px] font-semibold text-brand">Nearest</span>}</p>
                    <p className="flex items-center gap-1 text-[13px] text-muted"><MapPin size={14} strokeWidth={1.75} aria-hidden="true" /> {o.area}{o.distance_m != null && `, ${fmtDist(o.distance_m)} away`}</p>
                    <p className="text-[13px]">{o.pieces} item{o.pieces === 1 ? '' : 's'}, {money(o.total)}, {o.payment_method === 'cod' ? 'cash on delivery' : 'paid online'}</p>
                  </div>
                  <button disabled={busy} onClick={() => pickup(o)} className={primaryBtn}>Pick up</button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
