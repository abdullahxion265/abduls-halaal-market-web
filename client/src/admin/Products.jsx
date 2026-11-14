import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import Img from '../components/Img';
import { Notice, field, primaryBtn } from '../components/ui';
import { money } from '../lib';
import { useStore } from '../store';
import { useApi } from './Auth';

export function ProductsList() {
  const api = useApi();
  const [items, setItems] = useState([]);
  const [err, setErr] = useState('');
  useEffect(() => { api('GET', '/products').then(setItems).catch((e) => setErr(e.message)); }, [api]);

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-[22px] font-bold md:text-[28px]">Products</h1>
        <Link to="/admin/products/new" className={primaryBtn}>New product</Link>
      </div>
      {err && <Notice tone="error">{err}</Notice>}
      <div className="mt-5 overflow-x-auto rounded-xl border border-line bg-white">
        <table className="w-full text-left text-[14px]">
          <thead className="border-b border-line text-[12px] text-muted">
            <tr>{['', 'Product', 'Category', 'Price', 'Stock', 'Shown'].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-line">
            {items.map((p) => (
              <tr key={p.id} className="hover:bg-cream">
                <td className="px-4 py-2"><div className="h-12 w-12 overflow-hidden rounded-lg bg-sand-deep"><Img src={p.image_url} alt="" className="h-full w-full" /></div></td>
                <td className="px-4 py-2"><Link to={`/admin/products/${p.id}`} className="font-semibold text-brand underline">{p.name}</Link><br /><span className="text-[12px] text-muted">From {p.origin}</span></td>
                <td className="px-4 py-2">{p.category}</td>
                <td className="px-4 py-2">{p.price_from == null ? 'No options' : Number(p.price_from) === Number(p.price_to) ? money(p.price_from) : `${money(p.price_from)} to ${money(p.price_to)}`}</td>
                <td className="px-4 py-2">{Number(p.stock) === 0 ? <span className="font-semibold text-red-800">Sold out</span> : p.stock}</td>
                <td className="px-4 py-2">{p.is_active ? 'Yes' : 'Hidden'}{p.is_deal ? ', deal' : ''}</td>
              </tr>
            ))}
            {!items.length && <tr><td colSpan={6} className="px-4 py-8 text-center text-muted">No products yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}

const EMPTY = { name: '', category_id: '', subtitle: '', description: '', origin: '', note: '', is_deal: false, is_active: true, variants: [{ label: '', price: '', stock: '' }] };
const ORIGINS_FALLBACK = ['Blantyre', 'Lilongwe', 'Zomba', 'Mzuzu', 'Ntcheu'];
const LABEL_CHIPS = ['Each', '250g', '500g', '1kg', 'Pack', 'Dozen'];

// Generates one row per size (and colour), so clothes and shoes do not have to be typed row by row.
function QuickAdd({ onAdd }) {
  const [sizes, setSizes] = useState('');
  const [colours, setColours] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('1');
  const list = (x) => x.split(',').map((t) => t.trim()).filter(Boolean);
  const go = () => {
    const ss = list(sizes);
    const cs = list(colours);
    const rows = [];
    for (const c of cs.length ? cs : ['']) {
      for (const sz of ss) rows.push({ label: c ? `${c}, size ${sz}` : `Size ${sz}`, price, stock });
    }
    onAdd(rows);
    setSizes('');
    setColours('');
  };
  return (
    <div className="mt-5 rounded-lg border border-line bg-cream p-4">
      <p className="text-[13px] font-semibold">Add several sizes at once (clothes, shoes)</p>
      <p className="mt-1 text-[12px] text-muted">Type the sizes, and the colours if you have them, separated by commas. Every size and colour combination becomes its own row, which you can then edit.</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <input aria-label="Sizes" placeholder="Sizes, for example 7, 8, 9" value={sizes} onChange={(e) => setSizes(e.target.value)} className={field} />
        <input aria-label="Colours" placeholder="Colours (optional), for example Black, White" value={colours} onChange={(e) => setColours(e.target.value)} className={field} />
        <input aria-label="Price for each" type="number" min="0" step="1" inputMode="numeric" placeholder="Price for each (MK)" value={price} onChange={(e) => setPrice(e.target.value)} className={field} />
        <input aria-label="Stock for each" type="number" min="0" step="1" inputMode="numeric" placeholder="Stock for each" value={stock} onChange={(e) => setStock(e.target.value)} className={field} />
      </div>
      <button type="button" onClick={go} disabled={!list(sizes).length} className={`${primaryBtn} mt-3`}>Add rows</button>
    </div>
  );
}

function checkOptions(vs) {
  if (!vs.length) return 'Add at least one option with a price and stock.';
  for (let i = 0; i < vs.length; i++) {
    const v = vs[i];
    const n = i + 1;
    if (!v.label.trim()) return `Option ${n}: enter a label, for example 1kg or Size 42.`;
    if (v.price === '' || !(Number(v.price) > 0)) return `Option ${n} (${v.label}): enter a price above 0.`;
    if (v.stock === '' || !Number.isInteger(Number(v.stock)) || Number(v.stock) < 0) return `Option ${n} (${v.label}): enter how many you have in stock (0 or more, whole numbers).`;
  }
  return '';
}
const Label = ({ htmlFor, children }) => <label htmlFor={htmlFor} className="mb-1 block text-[13px] font-semibold">{children}</label>;

export function ProductForm() {
  const { id } = useParams();
  const isNew = !id;
  const api = useApi();
  const { shop } = useStore();
  const origins = shop.cities.filter((c) => c !== 'Other');
  const nav = useNavigate();
  const [cats, setCats] = useState([]);
  const [p, setP] = useState(EMPTY);
  const [images, setImages] = useState([]);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const originList = [...new Set([...(origins.length ? origins : ORIGINS_FALLBACK), p.origin].filter(Boolean))];

  const load = () =>
    api('GET', `/products/${id}`)
      .then((d) => { setP({ ...d, category_id: String(d.category_id), subtitle: d.subtitle || '', description: d.description || '', note: d.note || '' }); setImages(d.images); })
      .catch((e) => setErr(e.message));

  useEffect(() => {
    api('GET', '/categories').then(setCats).catch((e) => setErr(e.message));
    if (!isNew) load();
  }, [id]);

  const set = (k) => (e) => setP({ ...p, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const addRows = (rows) =>
    setP((cur) => {
      const keep = cur.variants.filter((v) => v.label || v.price !== '' || v.stock !== '');
      const have = new Set(keep.map((v) => v.label.toLowerCase()));
      return { ...cur, variants: [...keep, ...rows.filter((r) => !have.has(r.label.toLowerCase()))] };
    });
  const setV = (i, k, val) => setP({ ...p, variants: p.variants.map((v, n) => (n === i ? { ...v, [k]: val } : v)) });

  const save = async (e) => {
    e.preventDefault();
    setErr(''); setMsg('');
    const problem = checkOptions(p.variants);
    if (problem) return setErr(problem);
    setBusy(true);
    try {
      const body = {
        ...p,
        category_id: Number(p.category_id),
        variants: p.variants.map((v) => ({ id: v.id, label: v.label, price: v.price === '' ? null : Number(v.price), stock: v.stock === '' ? null : Number(v.stock) })),
      };
      if (isNew) {
        const { id: newId } = await api('POST', '/products', body);
        nav(`/admin/products/${newId}`, { replace: true });
      } else {
        await api('PUT', `/products/${id}`, body);
        await load();
        setMsg('Saved.');
      }
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  const run = async (fn) => {
    setErr(''); setMsg('');
    try { await fn(); await load(); } catch (e) { setErr(e.message); }
  };
  const onFiles = (e) => {
    const files = [...e.target.files];
    e.target.value = '';
    if (!files.length) return;
    const fd = new FormData();
    files.forEach((f) => fd.append('images', f));
    run(() => api('POST', `/products/${id}/images`, fd));
  };
  const remove = async () => {
    if (!window.confirm(`Delete ${p.name}? Past orders keep their item details.`)) return;
    try { await api('DELETE', `/products/${id}`); nav('/admin/products', { replace: true }); } catch (e) { setErr(e.message); }
  };

  return (
    <>
      <Link to="/admin/products" className="text-[13px] font-semibold text-brand underline">All products</Link>
      <h1 className="mt-2 text-[22px] font-bold md:text-[28px]">{isNew ? 'New product' : p.name || 'Edit product'}</h1>

      <form onSubmit={save} className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className="grid gap-4 rounded-xl border border-line bg-white p-5 sm:grid-cols-2">
            <div className="sm:col-span-2"><Label htmlFor="n">Name</Label><input id="n" required value={p.name} onChange={set('name')} className={field} /></div>
            <div>
              <Label htmlFor="c">Category</Label>
              <select id="c" required value={p.category_id} onChange={set('category_id')} className={field}>
                <option value="">Choose a category</option>
                {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <Label htmlFor="o">Where is the stock kept?</Label>
              <select id="o" required value={p.origin} onChange={set('origin')} className={field}>
                <option value="">Choose a town</option>
                {originList.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
              <p className="mt-1 text-[12px] text-muted">Pick the town. Stock in Kanjedza counts as Blantyre. This decides the delivery rules.</p>
            </div>
            <div className="sm:col-span-2"><Label htmlFor="s">Short line under the name</Label><input id="s" value={p.subtitle} onChange={set('subtitle')} className={field} /></div>
            <div className="sm:col-span-2"><Label htmlFor="d">Description</Label><textarea id="d" rows={4} value={p.description} onChange={set('description')} className={field} /></div>
            <div className="sm:col-span-2"><Label htmlFor="nt">Customer note (for example, Sent unripe.)</Label><input id="nt" value={p.note} onChange={set('note')} className={field} /></div>
            <label className="flex items-center gap-2 text-[14px]"><input type="checkbox" checked={p.is_active} onChange={set('is_active')} className="accent-[var(--color-brand)]" /> Show in the shop</label>
            <label className="flex items-center gap-2 text-[14px]"><input type="checkbox" checked={p.is_deal} onChange={set('is_deal')} className="accent-[var(--color-brand)]" /> Daily deal</label>
          </section>

          <section className="rounded-xl border border-line bg-white p-5">
            <h2 className="text-[16px] font-bold">Options, prices and stock</h2>
            <p className="mt-1 text-[13px] text-muted">Food: one row per weight or pack, like 500g or 1kg. Clothes and shoes: one row per size (and colour). A single item: one row called Each.</p>
            <div className="mt-4 space-y-3">
              {p.variants.map((v, i) => (
                <div key={i} className="grid grid-cols-2 items-center gap-2 sm:grid-cols-[1fr_120px_90px_auto]">
                  <input aria-label={`Option ${i + 1} label`} list="labels" placeholder="1kg, Each, Size 42" value={v.label} onChange={(e) => setV(i, 'label', e.target.value)} className={`${field} col-span-2 sm:col-span-1`} />
                  <input aria-label={`Option ${i + 1} price in MK`} placeholder="Price (MK)" type="number" min="0" step="1" inputMode="numeric" value={v.price} onChange={(e) => setV(i, 'price', e.target.value)} className={field} />
                  <input aria-label={`Option ${i + 1} stock`} placeholder="Stock" type="number" min="0" step="1" inputMode="numeric" value={v.stock} onChange={(e) => setV(i, 'stock', e.target.value)} className={field} />
                  <button type="button" aria-label={`Remove option ${i + 1}`} disabled={p.variants.length === 1} onClick={() => setP({ ...p, variants: p.variants.filter((_, n) => n !== i) })} className="grid h-11 w-11 place-items-center rounded-full text-muted hover:text-ink disabled:opacity-30">
                    <Trash2 size={18} strokeWidth={1.75} />
                  </button>
                </div>
              ))}
            </div>
            <datalist id="labels">{LABEL_CHIPS.map((l) => <option key={l} value={l} />)}</datalist>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-[13px] text-muted">Add a row:</span>
              {LABEL_CHIPS.map((l) => (
                <button key={l} type="button" onClick={() => addRows([{ label: l, price: '', stock: '' }])} className="min-h-11 rounded-full border border-line-strong px-4 text-[13px] font-semibold hover:border-brand">{l}</button>
              ))}
              <button type="button" onClick={() => setP({ ...p, variants: [...p.variants, { label: '', price: '', stock: '' }] })} className="inline-flex min-h-11 items-center gap-1 px-2 text-[13px] font-semibold text-brand">
                <Plus size={14} strokeWidth={2} /> Blank row
              </button>
            </div>
            <QuickAdd onAdd={addRows} />
          </section>
        </div>

        <div className="space-y-6">
          <section className="rounded-xl border border-line bg-white p-5">
            <button disabled={busy} className={`${primaryBtn} w-full`}>{busy ? 'Saving' : isNew ? 'Create product' : 'Save changes'}</button>
            {msg && <p className="mt-3 text-[13px] font-semibold text-brand" role="status">{msg}</p>}
            {err && <Notice tone="error">{err}</Notice>}
            {!isNew && <button type="button" onClick={remove} className="mt-4 text-[13px] font-semibold text-red-800 underline">Delete product</button>}
          </section>

          <section className="rounded-xl border border-line bg-white p-5">
            <h2 className="text-[16px] font-bold">Photos</h2>
            {isNew ? (
              <p className="mt-2 text-[13px] text-muted">Create the product first, then add photos.</p>
            ) : (
              <>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  {images.map((im, n) => (
                    <div key={im.id} className="rounded-lg border border-line p-2">
                      <div className="aspect-square overflow-hidden rounded-md bg-sand-deep"><Img src={im.url} alt="" className="h-full w-full" /></div>
                      <div className="mt-2 flex items-center justify-between text-[12px]">
                        {n === 0 ? <span className="font-semibold text-brand">Main photo</span> : <button type="button" onClick={() => run(() => api('POST', `/products/${id}/images/${im.id}/primary`))} className="font-semibold text-brand underline">Make main</button>}
                        <button type="button" onClick={() => run(() => api('DELETE', `/products/${id}/images/${im.id}`))} className="text-red-800 underline">Remove</button>
                      </div>
                    </div>
                  ))}
                </div>
                <label className="mt-4 block">
                  <span className="mb-1 block text-[13px] font-semibold">Add photos (JPG, PNG or WebP, up to 5 MB each)</span>
                  <input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={onFiles} className="block w-full text-[13px]" />
                </label>
              </>
            )}
          </section>
        </div>
      </form>
    </>
  );
}
