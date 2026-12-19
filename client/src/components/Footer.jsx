import { Link } from 'react-router-dom';
import { Facebook, MessageCircle, Music2 } from 'lucide-react';
import { useStore } from '../store';
import { waLink } from '../lib';

const LINKS = [
  ['About', '/about'], ['Delivery', '/delivery'], ['Returns', '/returns'], ['Terms', '/terms'],
  ['Privacy', '/privacy'], ['Contact', '/contact'],
];

export function FollowLinks({ tone = 'light' }) {
  const { shop } = useStore();
  const s = shop.social || {};
  const cls = tone === 'light'
    ? 'inline-flex min-h-11 items-center gap-2 rounded-full border border-white/40 px-4 text-[13px] font-semibold text-white transition-colors duration-150 hover:bg-brand-hover'
    : 'inline-flex min-h-11 items-center gap-2 rounded-full border border-brand px-4 text-[13px] font-semibold text-brand transition-colors duration-150 hover:bg-white';
  return (
    <div className="flex flex-wrap gap-2">
      {s.facebook && <a href={s.facebook} target="_blank" rel="noopener noreferrer" className={cls}><Facebook size={16} strokeWidth={1.75} aria-hidden="true" /> Facebook</a>}
      {s.whatsappGroup && <a href={s.whatsappGroup} target="_blank" rel="noopener noreferrer" className={cls}><MessageCircle size={16} strokeWidth={1.75} aria-hidden="true" /> WhatsApp group</a>}
      {s.tiktok && <a href={s.tiktok} target="_blank" rel="noopener noreferrer" className={cls}><Music2 size={16} strokeWidth={1.75} aria-hidden="true" /> TikTok</a>}
    </div>
  );
}

export default function Footer() {
  const { shop } = useStore();
  const ext = 'inline-block py-1.5 underline-offset-2 hover:underline';
  return (
    <footer className="mt-10 bg-brand text-white">
      <div className="mx-auto grid max-w-[1280px] gap-8 px-4 py-10 md:grid-cols-[1.2fr_1fr_1fr] md:px-8">
        <div>
          <p className="text-[18px] font-bold tracking-[-0.02em]">Abdul's Halaal Market</p>
          <p className="mt-2 max-w-xs text-[14px] text-white/80">Your trusted and honest marketplace in Malawi.</p>
          <p className="mt-4 text-[13px] font-semibold">Follow us</p>
          <div className="mt-2"><FollowLinks /></div>
        </div>
        <nav aria-label="Footer">
          <ul className="grid grid-cols-2 gap-x-6 gap-y-0 text-[14px]">
            {LINKS.map(([label, to]) => (
              <li key={to}><Link to={to} className="inline-block py-1.5 text-white/85 hover:text-white">{label}</Link></li>
            ))}
          </ul>
        </nav>
        <ul className="space-y-1 text-[14px] text-white/85">
          <li><a href={waLink(shop.whatsapp)} target="_blank" rel="noopener noreferrer" className={ext}>Order on WhatsApp</a></li>
          {shop.phone && <li><a href={`tel:${shop.phone}`} className={ext}>{shop.phone}</a></li>}
          {shop.email && <li><a href={`mailto:${shop.email}`} className={ext}>{shop.email}</a></li>}
        </ul>
      </div>
      <div className="border-t border-white/[0.12] py-4 text-center text-[12px] text-white/70">
        &copy; {new Date().getFullYear()} Abdul's Halaal Market
      </div>
    </footer>
  );
}
