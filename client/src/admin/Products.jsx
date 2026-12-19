import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ImagePlus, Loader2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import Img from '../components/Img';
import { Notice, field, primaryBtn } from '../components/ui';
import { money } from '../lib';
import { useApi } from './Auth';
import { useStore } from '../store';

export function ProductsList() {
  const api = useApi();
  const [items, setItems] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api('GET', '/products').then(setItems).catch((e) => setErr(e.message)); }, [api]);
  const noPhoto = items ? items.filter((p) => !p.image_url).length : 0;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold md:text-[28px]">Products</h1>
          {items && (
            <p className="text-[13px] text-muted">
              {items.length} products{noPhoto > 0 && <>, <span className="font-semibold text-amber-800">{noPhoto} without a photo</span></>}
            </p>
          )}
        </div>
        <Link to="/admin/products/new" className={`${primaryBtn} gap-1.5`}><Plus size={16} strokeWidth={2} aria-hidden="true" /> New product</Link>
      </div>
      {err && <Notice tone="error">{err}</Notice>}
      <div className="mt-5 overflow-x-auto rounded-xl border border-line bg-white">
        <table className="w-full text-left text-[14px]">
          <thead className="border-b border-line text-[12px] text-muted">
            <tr>{['', 'Product', 'Category', 'Price', 'Stock', 'Shown'].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-line">
            {(items || []).map((p) => (
              <tr key={p.id} className="hover:bg-cream">
                <td className="px-4 py-2">
                  <Link to={`/admin/products/${p.id}`} aria-label={`Edit ${p.name}`} className="grid h-12 w-12 place-items-center overflow-hidden rounded-lg border border-dashed border-line-strong bg-sand-deep text-muted">
                    {p.image_url ? <Img src={p.image_url} alt="" className="h-full w-full" /> : <ImagePlus size={18} strokeWidth={1.75} aria-hidden="true" />}
                  </Link>
                </td>
                <td className="px-4 py-2">
                  <Link to={`/admin/products/${p.id}`} className="font-semibold text-brand underline">{p.name}</Link>
                  <br /><span className="text-[12px] text-muted">Dispatched from {p.origin}</span>
                  {!p.image_url && <span className="ml-2 text-[12px] font-semibold text-amber-800">No photo yet</span>}
                </td>
                <td className="px-4 py-2">{p.category}</td>
                <td className="px-4 py-2">{p.price_from == null ? 'No options' : Number(p.price_from) === Number(p.price_to) ? money(p.price_from) : `${money(p.price_from)} to ${money(p.price_to)}`}</td>
                <td className="px-4 py-2">{Number(p.stock) === 0 ? <span className="font-semibold text-red-800">Sold out</span> : p.stock}</td>
                <td className="px-4 py-2">{p.is_active ? 'Yes' : 'Hidden'}{p.is_deal ? ', deal' : ''}</td>
              </tr>
            ))}
            {items && !items.length && <tr><td colSpan={6} className="px-4 py-8 text-center text-muted">No products yet. Tap New product to add the first one.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}

const EMPTY = { name: '', category_id: '', subtitle: '', description: '', origin: '', couriers: [], note: '', is_deal: false, is_active: true, variants: [{ label: '', price: '', stock: '' }] };
const LABEL_CHIPS = ['Each', '250g', '500g', '1kg', 'Pack', 'Dozen'];
const OK_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024;
const MAX_FILES = 6;
const Label = ({ htmlFor, children }) => <label htmlFor={htmlFor} className="mb-1 block text-[13px] font-semibold">{children}</label>;
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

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
    toast.success(`${plural(rows.length, 'row')} added. Check the prices and stock.`);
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

function Thumb({ src, main, onMakeMain, onRemove }) {
  return (
    <div className="relative aspect-square overflow-hidden rounded-lg border border-line bg-sand-deep">
      <Img src={src} alt="" className="h-full w-full" />
      {main && <span className="absolute left-2 top-2 rounded-full bg-brand px-2.5 py-0.5 text-[11px] font-semibold text-white">Main</span>}
      <button type="button" aria-label="Remove photo" onClick={onRemove} className="absolute right-1.5 top-1.5 grid h-10 w-10 place-items-center rounded-full bg-white/90 text-ink transition-colors duration-150 hover:text-red-800">
        <Trash2 size={18} strokeWidth={1.75} />
      </button>
      {!main && onMakeMain && (
        <button type="button" onClick={onMakeMain} className="absolute inset-x-1.5 bottom-1.5 min-h-10 rounded-full bg-white/90 text-[12px] font-semibold text-brand transition-colors duration-150 hover:bg-white">
          Make main
        </button>
      )}
    </div>
  );
}

export function ProductForm() {
  const { id } = useParams();
  const isNew = !id;
  const api = useApi();
  const { shop } = useStore();
  const nav = useNavigate();
  const [cats, setCats] = useState([]);
  const [allCouriers, setAllCouriers] = useState([]);
  const [p, setP] = useState(EMPTY);
  const [images, setImages] = useState([]);
  const [staged, setStaged] = useState([]);
  const [uploading, setUploading] = useState(0);
  const [drag, setDrag] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const stagedRef = useRef([]);
  stagedRef.current = staged;
  useEffect(() => () => stagedRef.current.forEach((s) => URL.revokeObjectURL(s.url)), []);
  const originList = [...new Set([...shop.districts, p.origin].filter(Boolean))];

  const load = () =>
    api('GET', `/products/${id}`)
      .then((d) => { setP({ ...d, category_id: String(d.category_id), subtitle: d.subtitle || '', description: d.description || '', note: d.note || '' }); setImages(d.images); })
      .catch((e) => setErr(e.message));

  useEffect(() => {
    api('GET', '/categories').then(setCats).catch((e) => setErr(e.message));
    api('GET', '/couriers')
      .then((cs) => {
        setAllCouriers(cs);
        // A new product starts with every courier in use ticked; untick the ones that cannot carry it.
        if (isNew) setP((cur) => ({ ...cur, couriers: cs.filter((c) => c.is_active).map((c) => c.id) }));
      })
      .catch((e) => setErr(e.message));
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

  // ---- photos ----
  const sendPhotos = (productId, files) => {
    const fd = new FormData();
    files.forEach((f) => fd.append('images', f));
    const req = api('POST', `/products/${productId}/images`, fd);
    toast.promise(req, {
      loading: `Uploading ${plural(files.length, 'photo')}...`,
      success: `${plural(files.length, 'photo')} added`,
      error: (e) => e.message || 'Upload failed',
    });
    return req;
  };
  const upload = async (files) => {
    setUploading((c) => c + files.length);
    try {
      await sendPhotos(id, files);
      await load();
    } catch {} finally {
      setUploading((c) => c - files.length);
    }
  };
  const addFiles = (picked) => {
    const ok = [];
    for (const f of picked) {
      if (!OK_TYPES.includes(f.type)) toast.error(`${f.name}: use a JPG, PNG or WebP image.`);
      else if (f.size > MAX_BYTES) toast.error(`${f.name} is over 5 MB. Choose a smaller photo.`);
      else ok.push(f);
    }
    const room = isNew ? MAX_FILES - staged.length : MAX_FILES;
    if (ok.length > room) toast.error(`You can add up to ${MAX_FILES} photos at a time${isNew ? '. Add more after creating the product' : ''}.`);
    const take = ok.slice(0, Math.max(room, 0));
    if (!take.length) return;
    if (isNew) setStaged((cur) => [...cur, ...take.map((file) => ({ file, url: URL.createObjectURL(file) }))]);
    else upload(take);
  };
  const removeStaged = (n) => {
    URL.revokeObjectURL(staged[n].url);
    setStaged((cur) => cur.filter((_, i) => i !== n));
  };
  const run = async (fn, okMsg) => {
    try {
      await fn();
      await load();
      toast.success(okMsg);
    } catch (e) {
      toast.error(e.message, { duration: 7000 });
    }
  };

  const save = async (e) => {
    e.preventDefault();
    const problem = checkOptions(p.variants);
    if (problem) return toast.error(problem, { duration: 7000 });
    setBusy(true);
    try {
      const body = {
        ...p,
        category_id: Number(p.category_id),
        variants: p.variants.map((v) => ({ id: v.id, label: v.label, price: v.price === '' ? null : Number(v.price), stock: v.stock === '' ? null : Number(v.stock) })),
      };
      if (isNew) {
        const { id: newId } = await api('POST', '/products', body);
        toast.success('Product created');
        if (staged.length) {
          try { await sendPhotos(newId, staged.map((s) => s.file)); } catch {}
        }
        nav(`/admin/products/${newId}`, { replace: true });
      } else {
        await api('PUT', `/products/${id}`, body);
        await load();
        toast.success('Changes saved');
      }
    } catch (e2) {
      toast.error(e2.message, { duration: 7000 });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm(`Delete ${p.name}? Its photos and options are deleted too.`)) return;
    try {
      await api('DELETE', `/products/${id}`);
      toast.success('Product deleted');
      nav('/admin/products', { replace: true });
    } catch (e) {
      toast.error(e.message, { duration: 7000 });
    }
  };

  return (
    <>
      <Link to="/admin/products" className="text-[13px] font-semibold text-brand underline">All products</Link>
      <h1 className="mt-2 text-[22px] font-bold md:text-[28px]">{isNew ? 'New product' : p.name || 'Edit product'}</h1>
      {err && <Notice tone="error">{err}</Notice>}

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
              <Label htmlFor="o">Dispatched from</Label>
              <select id="o" required value={p.origin} onChange={set('origin')} className={field}>
                <option value="">Choose a district</option>
                {originList.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
              <p className="mt-1 text-[12px] text-muted">The district you send this product from. Shown on the product page and in the cart.</p>
            </div>
            <div className="sm:col-span-2"><Label htmlFor="s">Short line under the name</Label><input id="s" value={p.subtitle} onChange={set('subtitle')} className={field} /></div>
            <div className="sm:col-span-2"><Label htmlFor="d">Description</Label><textarea id="d" rows={4} value={p.description} onChange={set('description')} className={field} /></div>
            <div className="sm:col-span-2"><Label htmlFor="nt">Customer note (for example, Sent unripe.)</Label><input id="nt" value={p.note} onChange={set('note')} className={field} /></div>
            <label className="flex min-h-11 items-center gap-2 text-[14px]"><input type="checkbox" checked={p.is_active} onChange={set('is_active')} className="accent-[var(--color-brand)]" /> Show in the shop</label>
            <label className="flex min-h-11 items-center gap-2 text-[14px]"><input type="checkbox" checked={p.is_deal} onChange={set('is_deal')} className="accent-[var(--color-brand)]" /> Daily deal</label>
          </section>

          <section className="rounded-xl border border-line bg-white p-5">
            <h2 className="text-[16px] font-bold">Couriers for this product</h2>
            <p className="mt-1 text-[13px] text-muted">Tick the couriers that can carry it. Shoppers only see the ones that also reach their district. Leave all unticked if it is not sent by courier and you arrange delivery on WhatsApp.</p>
            <div className="mt-3 grid gap-x-4 sm:grid-cols-2">
              {allCouriers.map((c) => (
                <label key={c.id} className="flex min-h-11 items-center gap-2 text-[14px]">
                  <input
                    type="checkbox"
                    checked={p.couriers.includes(c.id)}
                    onChange={() => setP((cur) => ({ ...cur, couriers: cur.couriers.includes(c.id) ? cur.couriers.filter((x) => x !== c.id) : [...cur.couriers, c.id] }))}
                    className="accent-[var(--color-brand)]"
                  />
                  {c.name}{c.is_active ? '' : ' (not in use)'}
                </label>
              ))}
              {!allCouriers.length && <p className="text-[13px] text-muted">No couriers yet. Add them under Couriers.</p>}
            </div>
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
            <button disabled={busy} className={`${primaryBtn} w-full`}>{busy ? 'Saving...' : isNew ? 'Create product' : 'Save changes'}</button>
            {!isNew && <button type="button" onClick={remove} className="mt-3 inline-flex min-h-11 items-center text-[13px] font-semibold text-red-800 underline">Delete product</button>}
          </section>

          <section
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); addFiles([...e.dataTransfer.files]); }}
            className={`rounded-xl border p-5 transition-colors duration-150 ${drag ? 'border-brand bg-sand' : 'border-line bg-white'}`}
          >
            <h2 className="text-[16px] font-bold">Photos</h2>
            <p className="mt-1 text-[12px] text-muted">The first photo is the one shown in the shop. Drag photos here or tap the + tile. JPG, PNG or WebP, up to 5 MB each.</p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {isNew
                ? staged.map((s, n) => <Thumb key={s.url} src={s.url} main={n === 0} onRemove={() => removeStaged(n)} />)
                : images.map((im, n) => (
                    <Thumb
                      key={im.id}
                      src={im.url}
                      main={n === 0}
                      onMakeMain={() => run(() => api('POST', `/products/${id}/images/${im.id}/primary`), 'Main photo updated')}
                      onRemove={() => window.confirm('Remove this photo?') && run(() => api('DELETE', `/products/${id}/images/${im.id}`), 'Photo removed')}
                    />
                  ))}
              {Array.from({ length: uploading }, (_, i) => (
                <div key={`u${i}`} className="grid aspect-square place-items-center rounded-lg border border-line bg-sand-deep" role="status" aria-label="Uploading photo">
                  <Loader2 size={22} className="animate-spin text-brand" aria-hidden="true" />
                </div>
              ))}
              <label className="grid aspect-square cursor-pointer place-items-center rounded-lg border-2 border-dashed border-line-strong text-muted transition-colors duration-150 focus-within:border-brand focus-within:text-brand hover:border-brand hover:text-brand">
                <span className="flex flex-col items-center gap-1 text-center text-[13px] font-semibold">
                  <ImagePlus size={26} strokeWidth={1.75} aria-hidden="true" />
                  Add photo
                </span>
                <input type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label="Add photos" onChange={(e) => { addFiles([...e.target.files]); e.target.value = ''; }} />
              </label>
            </div>
            {isNew && staged.length > 0 && <p className="mt-3 text-[12px] text-muted">These upload when you press Create product.</p>}
          </section>
        </div>
      </form>
    </>
  );
}
