import { Link } from 'react-router-dom';
import { Facebook, MessageCircle, Music2, Phone, Mail, ArrowUpRight } from 'lucide-react';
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
    ? 'inline-flex min-h-10 items-center gap-2 rounded-full border border-white/20 bg-white/5 px-4 text-[13px] font-semibold text-white transition-all duration-150 hover:bg-white hover:text-brand'
    : 'inline-flex min-h-10 items-center gap-2 rounded-full border border-brand/20 bg-cream px-4 text-[13px] font-semibold text-brand transition-all duration-150 hover:bg-brand hover:text-white';
  return (
    <div className="flex flex-wrap gap-2">
      {s.facebook && <a href={s.facebook} target="_blank" rel="noopener noreferrer" className={cls}><Facebook size={15} strokeWidth={1.75} aria-hidden="true" /> Facebook</a>}
      {s.whatsappGroup && <a href={s.whatsappGroup} target="_blank" rel="noopener noreferrer" className={cls}><MessageCircle size={15} strokeWidth={1.75} aria-hidden="true" /> WhatsApp group</a>}
      {s.tiktok && <a href={s.tiktok} target="_blank" rel="noopener noreferrer" className={cls}><Music2 size={15} strokeWidth={1.75} aria-hidden="true" /> TikTok</a>}
    </div>
  );
}

export default function Footer() {
  const { shop } = useStore();
  return (
    <footer className="mt-16 bg-brand text-white border-t border-white/10">
      <div className="mx-auto max-w-[1280px] px-4 py-12 md:px-8 grid grid-cols-1 md:grid-cols-12 gap-10">
        
        {/* Brand & Socials (5 Cols) */}
        <div className="md:col-span-5 flex flex-col justify-between">
          <div>
            <h3 className="text-xl font-bold tracking-tight">Abdul's Halaal Market</h3>
            <p className="mt-2 text-sm text-white/75 leading-relaxed max-w-sm">
              Your trusted and honest marketplace in Malawi, delivering certified halaal foods and everyday essentials directly to your door.
            </p>
          </div>
          <div className="mt-6">
            <p className="text-xs font-bold uppercase tracking-wider text-white/60 mb-2.5">Join our community</p>
            <FollowLinks />
          </div>
        </div>

        {/* Quick Links Navigation (3 Cols) */}
        <div className="md:col-span-3 border-t md:border-t-0 md:border-l border-white/10 pt-6 md:pt-0 md:pl-8">
          <p className="text-xs font-bold uppercase tracking-wider text-white/60 mb-4">Quick Links</p>
          <nav aria-label="Footer">
            <ul className="space-y-2.5 text-sm">
              {LINKS.map(([label, to]) => (
                <li key={to}>
                  <Link to={to} className="text-white/80 hover:text-white transition-colors flex items-center justify-between group">
                    <span>{label}</span>
                    <span className="opacity-0 group-hover:opacity-100 transition-opacity text-xs">&rarr;</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        {/* Direct Contact & Support (4 Cols) */}
        <div className="md:col-span-4 border-t md:border-t-0 md:border-l border-white/10 pt-6 md:pt-0 md:pl-8 flex flex-col justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-white/60 mb-4">Customer Support</p>
            <ul className="space-y-3 text-sm">
              <li>
                <a href={waLink(shop.whatsapp)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-white font-medium bg-white/10 px-4 py-2 rounded-xl hover:bg-white/20 transition-colors w-full justify-between">
                  <span>Book on WhatsApp</span>
                  <ArrowUpRight size={15} />
                </a>
              </li>
              {shop.phone && (
                <li>
                  <a href={`tel:${shop.phone}`} className="inline-flex items-center gap-2 text-white/85 hover:text-white transition-colors">
                    <Phone size={15} className="text-white/60" /> {shop.phone}
                  </a>
                </li>
              )}
              {shop.email && (
                <li>
                  <a href={`mailto:${shop.email}`} className="inline-flex items-center gap-2 text-white/85 hover:text-white transition-colors">
                    <Mail size={15} className="text-white/60" /> {shop.email}
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>

      </div>

      {/* Copyright Bar */}
      <div className="border-t border-white/10 py-5 text-center text-xs text-white/60">
        <div className="mx-auto max-w-[1280px] px-4 md:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>&copy; {new Date().getFullYear()} Abdul's Halaal Market. All rights reserved.</span>
          <span>Machinjiri, Blantyre, Malawi</span>
        </div>
      </div>
    </footer>
  );
}