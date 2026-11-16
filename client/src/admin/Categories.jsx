import { useEffect, useState } from 'react';
import { ImagePlus, Plus } from 'lucide-react';
import { toast } from 'sonner';
import Img from '../components/Img';
import { Notice, field, primaryBtn } from '../components/ui';
import { useApi } from './Auth';

function Row({ c, api, reload }) {
  const [name, setName] = useState(c.name);
  const act = async (fn, ok) => {
    try {
      await fn();
      await reload();
      toast.success(ok);
    } catch (e) {
      toast.error(e.message, { duration: 7000 });
    }
  };
  const onFile = (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    const fd = new FormData();
    fd.append('image', f);
    act(() => api('POST', `/categories/${c.id}/image`, fd), 'Category image updated');
  };
  return (
    <li className="flex flex-wrap items-center gap-3 p-4">
      <label className="group relative grid h-16 w-24 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-lg border-2 border-dashed border-line-strong text-muted transition-colors duration-150 focus-within:border-brand hover:border-brand hover:text-brand">
        {c.image_url ? (
          <>
            <Img src={c.image_url} alt="" className="h-full w-full" />
            <span className="absolute inset-0 grid place-items-center bg-ink/50 text-[12px] font-semibold text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100">Change</span>
          </>
        ) : (
          <span className="flex flex-col items-center text-[11px] font-semibold"><ImagePlus size={20} strokeWidth={1.75} aria-hidden="true" />Add image</span>
        )}
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={onFile} className="sr-only" aria-label={`Image for ${c.name}`} />
      </label>
      <input aria-label="Category name" value={name} onChange={(e) => setName(e.target.value)} className={`${field} max-w-xs`} />
      <button disabled={name.trim() === c.name} onClick={() => act(() => api('PUT', `/categories/${c.id}`, { name }), 'Category renamed')} className={primaryBtn}>Save name</button>
      <span className="text-[12px] text-muted">{c.products} products</span>
      <button onClick={() => window.confirm(`Delete ${c.name}?`) && act(() => api('DELETE', `/categories/${c.id}`), 'Category deleted')} className="ml-auto inline-flex min-h-11 items-center text-[13px] font-semibold text-red-800 underline">Delete</button>
    </li>
  );
}

export default function Categories() {
  const api = useApi();
  const [rows, setRows] = useState([]);
  const [name, setName] = useState('');
  const [err, setErr] = useState('');
  const reload = () => api('GET', '/categories').then((d) => { setRows(d); setErr(''); }).catch((e) => setErr(e.message));
  useEffect(() => { reload(); }, []);

  const add = async (e) => {
    e.preventDefault();
    try {
      await api('POST', '/categories', { name });
      setName('');
      await reload();
      toast.success('Category added');
    } catch (e2) {
      toast.error(e2.message, { duration: 7000 });
    }
  };

  return (
    <>
      <h1 className="text-[22px] font-bold md:text-[28px]">Categories</h1>
      <form onSubmit={add} className="mt-5 flex max-w-md gap-3">
        <input aria-label="New category name" required placeholder="New category name" value={name} onChange={(e) => setName(e.target.value)} className={field} />
        <button className={`${primaryBtn} gap-1.5`}><Plus size={16} strokeWidth={2} aria-hidden="true" /> Add</button>
      </form>
      {err && <Notice tone="error">{err}</Notice>}
      <ul className="mt-5 divide-y divide-line rounded-xl border border-line bg-white">
        {rows.map((c) => <Row key={c.id} c={c} api={api} reload={reload} />)}
      </ul>
    </>
  );
}
