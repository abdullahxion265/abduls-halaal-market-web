import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../components/Products';
import { Page, Notice } from '../components/ui';
import { getProducts } from '../api';
import { useStore } from '../store';

export default function Wishlist() {
  const { wished } = useStore();
  const ids = [...wished].join(',');
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (!ids) return setItems([]);
    getProducts({ ids, limit: 48, offset: 0 }).then((d) => setItems(d.items)).catch(() => setItems([]));
  }, [ids]);

  return (
    <Page>
      <h1 className="text-[22px] font-bold md:text-[28px]">Wishlist</h1>
      {!wished.size ? (
        <Notice>Nothing saved yet. Tap the heart on any product to keep it here. <Link to="/" className="font-semibold text-brand underline">Browse products</Link></Notice>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
          {items.filter((p) => wished.has(p.id)).map((p) => <Card key={p.id} p={p} />)}
        </div>
      )}
    </Page>
  );
}
