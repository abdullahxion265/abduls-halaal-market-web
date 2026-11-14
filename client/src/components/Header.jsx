import { useState } from 'react';
import { User, Heart, ShoppingCart, X } from 'lucide-react';

const LINKS = [
  { label: 'Categories', href: '#categories' },
  { label: 'Deals', href: '#products', filter: 'deals' },
  { label: 'New Arrivals', href: '#products', filter: 'all' },
  { label: 'Sell', href: '#' },
];

const TwoLineMenu = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
    <path d="M4 9h16M4 15h16" />
  </svg>
);

function Brand() {
  const [logo, setLogo] = useState(true);
  return (
    <a href="#" aria-label="Abdul's Halaal Market home" className="flex items-center gap-2 text-white">
      {logo && <img src="/logo.png" alt="" onError={() => setLogo(false)} className="h-8 w-auto" />}
      <span className="text-[18px] font-bold tracking-[-0.02em] md:text-[20px]">
        <span className="hidden sm:inline">Abdul's Halaal Market</span>
        <span className="sm:hidden">Halaal Market</span>
      </span>
    </a>
  );
}

function IconBtn({ label, count = 0, children }) {
  return (
    <button
      aria-label={label}
      className="relative grid h-10 w-10 place-items-center rounded-full text-white transition-colors duration-150 hover:bg-brand-hover"
    >
      {children}
      {count > 0 && (
        <span className="absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-white px-1 text-[10px] font-bold text-brand">
          {count}
        </span>
      )}
    </button>
  );
}

export default function Header({ cart, wishCount, onFilter }) {
  const [open, setOpen] = useState(false);
  const go = (l) => {
    if (l.filter) onFilter(l.filter);
    setOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.12] bg-brand">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between px-4 md:px-8">
        <div className="flex items-center gap-1">
          <button
            aria-label="Open menu"
            onClick={() => setOpen(true)}
            className="-ml-2 grid h-10 w-10 place-items-center rounded-full text-white hover:bg-brand-hover md:hidden"
          >
            <TwoLineMenu />
          </button>
          <Brand />
        </div>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {LINKS.map((l) => (
            <a
              key={l.label}
              href={l.href}
              onClick={() => go(l)}
              className="rounded-md px-3 py-1.5 text-[14px] text-white transition-colors duration-150 hover:bg-brand-hover"
            >
              {l.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <div className="hidden items-center gap-1 md:flex">
            <IconBtn label="Account"><User size={20} strokeWidth={1.75} /></IconBtn>
            <IconBtn label="Wishlist" count={wishCount}><Heart size={20} strokeWidth={1.75} /></IconBtn>
          </div>
          <IconBtn label="Shopping cart" count={cart}><ShoppingCart size={20} strokeWidth={1.75} /></IconBtn>
        </div>
      </div>

      <div className={`fixed inset-0 z-50 md:hidden ${open ? '' : 'pointer-events-none'}`}>
        <div
          onClick={() => setOpen(false)}
          className={`absolute inset-0 bg-ink/40 transition-opacity duration-200 ${open ? 'opacity-100' : 'opacity-0'}`}
        />
        <aside
          className={`absolute left-0 top-0 flex h-full w-72 flex-col bg-brand p-4 transition-[transform,visibility] duration-200 ease-out ${
            open ? 'visible translate-x-0' : 'invisible -translate-x-full'
          }`}
        >
          <div className="flex h-8 items-center justify-between">
            <Brand />
            <button aria-label="Close menu" onClick={() => setOpen(false)} className="grid h-10 w-10 place-items-center rounded-full text-white hover:bg-brand-hover">
              <X size={20} strokeWidth={1.75} />
            </button>
          </div>
          <nav className="mt-6 flex flex-col" aria-label="Mobile">
            {LINKS.map((l) => (
              <a key={l.label} href={l.href} onClick={() => go(l)} className="rounded-md px-3 py-3 text-[15px] text-white hover:bg-brand-hover">
                {l.label}
              </a>
            ))}
          </nav>
          <div className="mt-auto flex flex-col border-t border-white/[0.12] pt-3">
            <button className="flex items-center gap-3 rounded-md px-3 py-3 text-[15px] text-white hover:bg-brand-hover">
              <User size={18} strokeWidth={1.75} /> Account
            </button>
            <button className="flex items-center gap-3 rounded-md px-3 py-3 text-[15px] text-white hover:bg-brand-hover">
              <Heart size={18} strokeWidth={1.75} /> Wishlist{wishCount > 0 ? ` (${wishCount})` : ''}
            </button>
          </div>
        </aside>
      </div>
    </header>
  );
}
