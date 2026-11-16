import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Chip, Notice, field, primaryBtn } from '../components/ui';
import { useApi } from './Auth';

export default function Riders() {
  const api = useApi();
  const [rows, setRows] = useState([]);
  const [f, setF] = useState({ name: '', phone: '', password: '' });
  const [err, setErr] = useState('');
  const load = () => api('GET', '/riders').then((d) => { setRows(d); setErr(''); }).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);

  const add = async (e) => {
    e.preventDefault();
    try { await api('POST', '/riders', f); setF({ name: '', phone: '', password: '' }); await load(); toast.success('Rider added. Give them the phone number and password to sign in at /rider.'); } catch (e2) { toast.error(e2.message, { duration: 7000 }); }
  };
  const update = async (r, body, ok) => {
    try { await api('PUT', `/riders/${r.id}`, body); await load(); toast.success(ok); } catch (e) { toast.error(e.message, { duration: 7000 }); }
  };
  const reset = (r) => {
    const pw = window.prompt(`New password for ${r.name} (at least 8 characters):`);
    if (pw) update(r, { password: pw }, 'Password changed');
  };

  return (
    <>
      <h1 className="text-[22px] font-bold md:text-[28px]">Riders</h1>
      <p className="mt-1 text-[14px] text-muted">Riders sign in at <strong>/rider</strong> on their phone with the number and password you set here.</p>
      <form onSubmit={add} className="mt-5 grid gap-3 rounded-xl border border-line bg-white p-5 sm:grid-cols-[1fr_1fr_1fr_auto]">
        <input aria-label="Rider name" required placeholder="Name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className={field} />
        <input aria-label="Rider phone" required type="tel" placeholder="Phone, e.g. 0991 000 001" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} className={field} />
        <input aria-label="Rider password" required minLength={8} type="text" placeholder="Password (8+ characters)" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} className={field} />
        <button className={`${primaryBtn} gap-1.5`}><Plus size={16} strokeWidth={2} aria-hidden="true" /> Add rider</button>
      </form>
      {err && <Notice tone="error">{err}</Notice>}
      <div className="mt-5 overflow-x-auto rounded-xl border border-line bg-white">
        <table className="w-full text-left text-[14px]">
          <thead className="border-b border-line text-[12px] text-muted"><tr>{['Rider', 'Phone', 'Status', 'On the road', 'Last seen', ''].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-3 font-semibold">{r.name}</td>
                <td className="px-4 py-3">{r.phone}</td>
                <td className="px-4 py-3"><Chip tone={r.active ? 'good' : undefined}>{r.active ? 'Active' : 'Off'}</Chip></td>
                <td className="px-4 py-3">{r.active_orders} parcels</td>
                <td className="px-4 py-3 text-muted">{r.last_seen ? new Date(r.last_seen).toLocaleString() : 'never'}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-3">
                    <button onClick={() => update(r, { active: !r.active }, r.active ? 'Rider switched off' : 'Rider switched on')} className="min-h-11 text-[13px] font-semibold text-brand underline">{r.active ? 'Switch off' : 'Switch on'}</button>
                    <button onClick={() => reset(r)} className="min-h-11 text-[13px] font-semibold text-brand underline">Reset password</button>
                  </div>
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={6} className="px-4 py-8 text-center text-muted">No riders yet. Add your first one above.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
