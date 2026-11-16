import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Chip, Notice, Page } from '../components/ui';
import { useAccount } from '../account';
import { useStore } from '../store';
import { money } from '../lib';
import { STATUS_TEXT, statusTone } from '../status';

export default function MyOrders() {
  const { api } = useAccount();
  const { add } = useStore();
  const nav = useNavigate();
  const [orders, setOrders] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api('GET', '/me/orders').then(setOrders).catch((e) => setErr(e.message)); }, [api]);

  const again = async (o) => {
    try {
      const lines = await api('POST', `/me/orders/${o.id}/reorder`);
      if (!lines.length) return toast.error('None of the items in that order are available right now.');
      lines.forEach((l) => add(l, l.qty));
      toast.success('Items added to your cart');
      nav('/cart');
    } catch (e) {
      toast.error(e.message, { duration: 7000 });
    }
  };

  return (
    <Page>
      <h1 className="text-[22px] font-bold md:text-[28px]">My orders</h1>
      {err && <Notice tone="error">{err}</Notice>}
      {orders && !orders.length && <Notice>No orders yet. <Link to="/" className="font-semibold text-brand underline">Start shopping</Link></Notice>}
      <ul className="mt-5 space-y-3">
        {(orders || []).map((o) => (
          <li key={o.id} className="rounded-xl border border-line bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link to={`/orders/${o.id}`} className="text-[15px] font-bold text-brand underline">{o.order_no}</Link>
              <Chip tone={statusTone(o.status)}>{STATUS_TEXT[o.status]}</Chip>
            </div>
            <p className="mt-2 text-[14px]">{o.items.map((i) => `${i.name} (${i.variant_label}) x ${i.qty}`).join(', ')}</p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[14px] font-bold">{money(o.total)} <span className="font-normal text-muted">on {new Date(o.created_at).toLocaleDateString()}</span></span>
              <div className="flex gap-2">
                <Link to={`/orders/${o.id}`} className="inline-flex min-h-11 items-center rounded-full border border-line-strong px-5 text-[13px] font-semibold hover:border-brand">View</Link>
                <button onClick={() => again(o)} className="min-h-11 rounded-full bg-brand px-5 text-[13px] font-semibold text-white hover:bg-brand-hover">Order again</button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </Page>
  );
}
