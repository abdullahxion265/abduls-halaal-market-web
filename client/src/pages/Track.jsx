import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Page, field, primaryBtn } from '../components/ui';

export default function Track() {
  const nav = useNavigate();
  const [no, setNo] = useState('');
  const [phone, setPhone] = useState('');
  return (
    <Page>
      <h1 className="text-[22px] font-bold md:text-[28px]">Track your order</h1>
      <form
        onSubmit={(e) => { e.preventDefault(); nav(`/order/${no.trim().toUpperCase()}`, { state: { phone } }); }}
        className="mt-5 grid max-w-sm gap-4"
      >
        <div>
          <label htmlFor="no" className="mb-1 block text-[13px] font-semibold">Order number</label>
          <input id="no" required value={no} onChange={(e) => setNo(e.target.value)} placeholder="AHM-XXXXXX" className={field} />
        </div>
        <div>
          <label htmlFor="ph" className="mb-1 block text-[13px] font-semibold">Phone number used for the order</label>
          <input id="ph" required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={field} />
        </div>
        <button className={primaryBtn}>Track order</button>
      </form>
    </Page>
  );
}
