import { Link } from 'react-router-dom';
import { useStore } from '../store';
import { waLink } from '../lib';

const LINKS = [
  ['About', '/about'], ['Delivery', '/delivery'], ['Returns', '/returns'], ['Terms', '/terms'],
  ['Privacy', '/privacy'], ['Contact', '/contact'], ['Track order', '/track'],
];

export default function Footer() {
  const { shop } = useStore();
  const ext = 'inline-block py-1.5 underline-offset-2 hover:underline';
  return (
    <footer className="mt-10 bg-brand text-white">
      <div className="mx-auto grid max-w-[1280px] gap-8 px-4 py-10 md:grid-cols-[1.2fr_1fr_1fr] md:px-8">
        <div>
          <p className="text-[18px] font-bold tracking-[-0.02em]">Abdul's Halaal Market</p>
          <p className="mt-2 max-w-xs text-[14px] text-white/80">Your trusted and honest marketplace in Malawi.</p>
        </div>
        <nav aria-label="Footer">
          <ul className="grid grid-cols-2 gap-x-6 gap-y-0 text-[14px]">
            {LINKS.map(([label, to]) => (
              <li key={to}><Link to={to} className="inline-block py-1.5 text-white/85 hover:text-white">{label}</Link></li>
            ))}
          </ul>
        </nav>
        <ul className="space-y-1 text-[14px] text-white/85">
          {shop.whatsapp && <li><a href={waLink(shop.whatsapp)} target="_blank" rel="noopener noreferrer" className={ext}>WhatsApp us</a></li>}
          {shop.phone && <li><a href={`tel:${shop.phone}`} className={ext}>{shop.phone}</a></li>}
          {shop.email && <li><a href={`mailto:${shop.email}`} className={ext}>{shop.email}</a></li>}
          {shop.facebook && <li><a href={shop.facebook} target="_blank" rel="noopener noreferrer" className={ext}>Facebook page</a></li>}
        </ul>
      </div>
      <div className="border-t border-white/[0.12] py-4 text-center text-[12px] text-white/70">
        &copy; {new Date().getFullYear()} Abdul's Halaal Market
      </div>
    </footer>
  );
}
