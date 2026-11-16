import { Suspense, lazy, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Chip, MapSkeleton, Notice, field, primaryBtn } from '../components/ui';
import { useApi } from './Auth';

const ZoneEditor = lazy(() => import('../maps/ZoneEditor'));
const BLANK = { id: null, city: '', area: '', radius_m: 3000, active: false, center: null, waiting: 0, customers: 0 };
const toForm = (z) => ({ id: z.id, city: z.city, area: z.area, radius_m: z.radius_m, active: z.active, center: z.center_lat != null ? { lat: z.center_lat, lng: z.center_lng } : null, waiting: z.waiting, customers: z.customers });

export default function Zones() {
  const api = useApi();
  const [zones, setZones] = useState([]);
  const [z, setZ] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const load = () => api('GET', '/zones').then((d) => { setZones(d); setErr(''); return d; }).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    const body = { city: z.city, area: z.area, radius_m: z.radius_m, active: z.active, center_lat: z.center?.lat ?? null, center_lng: z.center?.lng ?? null };
    try {
      const r = z.id ? await api('PUT', `/zones/${z.id}`, body) : await api('POST', '/zones', body);
      const d = await load();
      const n = r.notified;
      toast.success(n ? `${z.area} is now open. ${n.emailed} waiting people were emailed; ${n.waiting} more are waiting (message them from the Waitlist page).` : 'Area saved');
      if (!z.id) setZ(null);
      else setZ(toForm(d.find((x) => x.id === z.id)));
    } catch (e2) {
      toast.error(e2.message, { duration: 8000 });
    } finally {
      setBusy(false);
    }
  };

  const del = async () => {
    if (!window.confirm(`Delete ${z.area}, ${z.city}?`)) return;
    try { await api('DELETE', `/zones/${z.id}`); toast.success('Area deleted'); setZ(null); load(); } catch (e) { toast.error(e.message, { duration: 7000 }); }
  };

  const others = zones.filter((x) => x.center_lat != null && x.id !== z?.id);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[22px] font-bold md:text-[28px]">Delivery areas</h1>
        <button onClick={() => setZ({ ...BLANK })} className={`${primaryBtn} gap-1.5`}><Plus size={16} strokeWidth={2} aria-hidden="true" /> New area</button>
      </div>
      <p className="mt-1 max-w-prose text-[14px] text-muted">Customers can register and order only in areas that are switched on. An order's map pin must fall inside the circle you set here. When you switch an area on, people on the waitlist for it are notified.</p>
      {err && <Notice tone="error">{err}</Notice>}

      <div className="mt-6 grid gap-6 lg:grid-cols-[320px_1fr]">
        <ul className="space-y-2">
          {zones.map((x) => (
            <li key={x.id}>
              <button onClick={() => setZ(toForm(x))} className={`w-full rounded-xl border bg-white p-4 text-left ${z?.id === x.id ? 'border-brand' : 'border-line hover:border-brand'}`}>
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-[15px]">{x.area}, {x.city}</strong>
                  <Chip tone={x.active ? 'good' : undefined}>{x.active ? 'Open' : 'Closed'}</Chip>
                </div>
                <p className="mt-1 text-[12px] text-muted">{x.customers} customers, {x.waiting} waiting{x.center_lat == null ? ', map centre not set' : ''}</p>
              </button>
            </li>
          ))}
        </ul>

        {z ? (
          <form onSubmit={save} className="space-y-4 rounded-xl border border-line bg-white p-5">
            <h2 className="text-[16px] font-bold">{z.id ? `${z.area}, ${z.city}` : 'New area'}</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <div><label htmlFor="zc" className="mb-1 block text-[13px] font-semibold">City</label><input id="zc" required value={z.city} onChange={(e) => setZ({ ...z, city: e.target.value })} className={field} /></div>
              <div><label htmlFor="za" className="mb-1 block text-[13px] font-semibold">Area</label><input id="za" required value={z.area} onChange={(e) => setZ({ ...z, area: e.target.value })} className={field} /></div>
              <div><label htmlFor="zr" className="mb-1 block text-[13px] font-semibold">Radius (metres)</label><input id="zr" type="number" min="300" max="30000" step="100" required value={z.radius_m} onChange={(e) => setZ({ ...z, radius_m: e.target.value })} className={field} /></div>
            </div>
            <div>
              <p className="mb-2 text-[13px] text-muted">Tap the map to place the centre, then drag to adjust. The green circle is the delivery area; grey circles are your other areas.</p>
              <Suspense fallback={<MapSkeleton className="h-80" />}>
                <ZoneEditor value={z.center} radius={z.radius_m} others={others} onChange={(c) => setZ({ ...z, center: c })} />
              </Suspense>
            </div>
            <label className="flex min-h-11 items-center gap-2 text-[14px]"><input type="checkbox" checked={z.active} onChange={(e) => setZ({ ...z, active: e.target.checked })} className="accent-[var(--color-brand)]" /> Open for registration and orders</label>
            <div className="flex flex-wrap items-center gap-4">
              <button disabled={busy} className={primaryBtn}>{busy ? 'Saving...' : 'Save area'}</button>
              {z.id && <button type="button" onClick={del} className="inline-flex min-h-11 items-center text-[13px] font-semibold text-red-800 underline">Delete area</button>}
            </div>
          </form>
        ) : (
          <div className="rounded-xl border border-dashed border-line-strong p-8 text-center text-[14px] text-muted">Choose an area on the left, or press New area.</div>
        )}
      </div>
    </>
  );
}
