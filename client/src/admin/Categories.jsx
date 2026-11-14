import { useEffect, useState } from 'react';
import Img from '../components/Img';
import { Notice, field, primaryBtn } from '../components/ui';
import { useApi } from './Auth';

function Row({ c, api, reload, fail }) {
  const [name, setName] = useState(c.name);
  const act = async (fn) => { try { await fn(); await reload(); } catch (e) { fail(e.message); } };
  const onFile = (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    const fd = new FormData();
    fd.append('image', f);
    act(() => api('POST', `/categories/${c.id}/image`, fd));
  };
  return (
    <li className="flex flex-wrap items-center gap-3 p-4">
      <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-sand-deep"><Img src={c.image_url} alt="" className="h-full w-full" /></div>
      <input aria-label="Category name" value={name} onChange={(e) => setName(e.target.value)} className={`${field} max-w-xs`} />
      <button disabled={name.trim() === c.name} onClick={() => act(() => api('PUT', `/categories/${c.id}`, { name }))} className={primaryBtn}>Save name</button>
      <label className="text-[13px] font-semibold text-brand underline">
        Change image
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={onFile} className="sr-only" />
      </label>
      <span className="text-[12px] text-muted">{c.products} products</span>
      <button onClick={() => window.confirm(`Delete ${c.name}?`) && act(() => api('DELETE', `/categories/${c.id}`))} className="ml-auto text-[13px] font-semibold text-red-800 underline">Delete</button>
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
    try { await api('POST', '/categories', { name }); setName(''); await reload(); } catch (e2) { setErr(e2.message); }
  };

  return (
    <>
      <h1 className="text-[22px] font-bold md:text-[28px]">Categories</h1>
      <form onSubmit={add} className="mt-5 flex max-w-md gap-3">
        <input aria-label="New category name" required placeholder="New category name" value={name} onChange={(e) => setName(e.target.value)} className={field} />
        <button className={primaryBtn}>Add</button>
      </form>
      {err && <Notice tone="error">{err}</Notice>}
      <ul className="mt-5 divide-y divide-line rounded-xl border border-line bg-white">
        {rows.map((c) => <Row key={c.id} c={c} api={api} reload={reload} fail={setErr} />)}
      </ul>
    </>
  );
}
