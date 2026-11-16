import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Chip, Notice } from '../components/ui';
import { waLink } from '../lib';
import { useApi } from './Auth';

export function Waitlist() {
  const api = useApi();
  const [rows, setRows] = useState([]);
  const [err, setErr] = useState('');
  const load = () => api('GET', '/waitlist').then((d) => { setRows(d); setErr(''); }).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  const done = async (r) => { try { await api('PUT', `/waitlist/${r.id}/notified`); await load(); toast.success('Marked as told'); } catch (e) { toast.error(e.message); } };

  return (
    <>
      <h1 className="text-[22px] font-bold md:text-[28px]">Waitlist</h1>
      <p className="mt-1 max-w-prose text-[14px] text-muted">People outside your open areas who asked to be told when you reach them. When you switch an area on, anyone with an email is emailed automatically if email is set up. For the rest, tap Message to tell them on WhatsApp, then Mark as told.</p>
      {err && <Notice tone="error">{err}</Notice>}
      <div className="mt-5 overflow-x-auto rounded-xl border border-line bg-white">
        <table className="w-full text-left text-[14px]">
          <thead className="border-b border-line text-[12px] text-muted"><tr>{['Name', 'Phone', 'Area', 'Joined', 'Status', ''].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-3 font-semibold">{r.name}{r.email && <><br /><span className="text-[12px] font-normal text-muted">{r.email}</span></>}</td>
                <td className="px-4 py-3">{r.phone}</td>
                <td className="px-4 py-3">{r.area_text}</td>
                <td className="px-4 py-3 text-muted">{new Date(r.created_at).toLocaleDateString()}</td>
                <td className="px-4 py-3"><Chip tone={r.notified_at ? 'good' : 'warn'}>{r.notified_at ? 'Told' : 'Waiting'}</Chip></td>
                <td className="px-4 py-3">
                  {!r.notified_at && (
                    <div className="flex gap-3">
                      <a href={waLink(r.phone, `Hello ${r.name}, Abdul's Halaal Market now delivers in ${r.area_text}. You can create your account and order here: ${window.location.origin}/register`)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-[13px] font-semibold text-brand underline">Message</a>
                      <button onClick={() => done(r)} className="min-h-11 text-[13px] font-semibold text-brand underline">Mark as told</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={6} className="px-4 py-8 text-center text-muted">Nobody on the waitlist yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function Customers() {
  const api = useApi();
  const [rows, setRows] = useState([]);
  const [err, setErr] = useState('');
  useEffect(() => { api('GET', '/customers').then(setRows).catch((e) => setErr(e.message)); }, [api]);
  return (
    <>
      <h1 className="text-[22px] font-bold md:text-[28px]">Customers</h1>
      <p className="mt-1 text-[14px] text-muted">Forgot a password? Ask them to message you on WhatsApp, then run <code>npm run reset-customer</code> on the server (see the README).</p>
      {err && <Notice tone="error">{err}</Notice>}
      <div className="mt-5 overflow-x-auto rounded-xl border border-line bg-white">
        <table className="w-full text-left text-[14px]">
          <thead className="border-b border-line text-[12px] text-muted"><tr>{['Name', 'Phone', 'Area', 'Orders', 'Completed and paid', 'Joined'].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-3 font-semibold">{r.name}</td>
                <td className="px-4 py-3">{r.phone}</td>
                <td className="px-4 py-3">{r.area}</td>
                <td className="px-4 py-3">{r.orders}</td>
                <td className="px-4 py-3">{r.paid_orders}</td>
                <td className="px-4 py-3 text-muted">{new Date(r.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={6} className="px-4 py-8 text-center text-muted">No customers yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
