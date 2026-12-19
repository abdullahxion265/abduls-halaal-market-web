import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Notice, field, primaryBtn } from '../components/ui';
import { useStore } from '../store';
import { useApi } from './Auth';

function Row({ c, districts, api, reload }) {
  const [name, setName] = useState(c.name);
  const [active, setActive] = useState(c.is_active);
  const [sel, setSel] = useState(() => new Set(c.districts));
  const dirty = name.trim() !== c.name || active !== c.is_active || sel.size !== c.districts.length || c.districts.some((d) => !sel.has(d));

  const toggle = (d) => setSel((s) => { const n = new Set(s); n.has(d) ? n.delete(d) : n.add(d); return n; });
  const act = async (fn, ok) => {
    try {
      await fn();
      await reload();
      toast.success(ok);
    } catch (e) {
      toast.error(e.message, { duration: 7000 });
    }
  };

  return (
    <li className="p-4">
      <div className="flex flex-wrap items-center gap-3">
        <input aria-label="Courier name" value={name} onChange={(e) => setName(e.target.value)} className={`${field} max-w-xs`} />
        <label className="flex min-h-11 items-center gap-2 text-[14px]">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="accent-[var(--color-brand)]" /> In use
        </label>
        <span className="text-[12px] text-muted">{c.products} products</span>
        <button disabled={!dirty} onClick={() => act(() => api('PUT', `/couriers/${c.id}`, { name, is_active: active, districts: [...sel] }), 'Courier saved')} className={primaryBtn}>Save</button>
        <button onClick={() => window.confirm(`Delete ${c.name}? It is removed from all products.`) && act(() => api('DELETE', `/couriers/${c.id}`), 'Courier deleted')} className="ml-auto inline-flex min-h-11 items-center text-[13px] font-semibold text-red-800 underline">Delete</button>
      </div>
      <details className="mt-3">
        <summary className="inline-flex min-h-11 cursor-pointer items-center text-[13px] font-semibold text-brand">Districts served: {sel.size} of {districts.length}</summary>
        <div className="mt-2 flex gap-4 text-[13px]">
          <button type="button" onClick={() => setSel(new Set(districts))} className="font-semibold text-brand underline">Select all</button>
          <button type="button" onClick={() => setSel(new Set())} className="font-semibold text-brand underline">Clear</button>
        </div>
        <div className="mt-2 grid gap-x-4 sm:grid-cols-2 lg:grid-cols-4">
          {districts.map((d) => (
            <label key={d} className="flex min-h-11 items-center gap-2 text-[14px]">
              <input type="checkbox" checked={sel.has(d)} onChange={() => toggle(d)} className="accent-[var(--color-brand)]" /> {d}
            </label>
          ))}
        </div>
      </details>
    </li>
  );
}

export default function Couriers() {
  const api = useApi();
  const { shop } = useStore();
  const [rows, setRows] = useState([]);
  const [name, setName] = useState('');
  const [err, setErr] = useState('');
  const reload = () => api('GET', '/couriers').then((d) => { setRows(d); setErr(''); }).catch((e) => setErr(e.message));
  useEffect(() => { reload(); }, []);

  const add = async (e) => {
    e.preventDefault();
    try {
      await api('POST', '/couriers', { name, districts: [] });
      setName('');
      await reload();
      toast.success('Courier added. Open it and tick the districts it serves.');
    } catch (e2) {
      toast.error(e2.message, { duration: 7000 });
    }
  };

  return (
    <>
      <h1 className="text-[22px] font-bold md:text-[28px]">Couriers</h1>
      <p className="mt-2 max-w-2xl text-[14px] text-muted">
        Tick the districts each courier really delivers to. At checkout, a shopper sees only the couriers that serve their district and carry every item in the parcel. When none does, they are told you will arrange delivery on WhatsApp. Choose which couriers carry each product on the product's page.
      </p>
      <form onSubmit={add} className="mt-5 flex max-w-md gap-3">
        <input aria-label="New courier name" required placeholder="New courier name" value={name} onChange={(e) => setName(e.target.value)} className={field} />
        <button className={`${primaryBtn} gap-1.5`}><Plus size={16} strokeWidth={2} aria-hidden="true" /> Add</button>
      </form>
      {err && <Notice tone="error">{err}</Notice>}
      <ul className="mt-5 divide-y divide-line rounded-xl border border-line bg-white">
        {rows.map((c) => <Row key={c.id} c={c} districts={shop.districts} api={api} reload={reload} />)}
      </ul>
    </>
  );
}
