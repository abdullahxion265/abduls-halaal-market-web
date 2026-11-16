import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingCart, User, X } from 'lucide-react';
import { useStore } from '../store';
import { useAccount } from '../account';

const TwoLineMenu = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
    <path d="M4 9h16M4 15h16" />
  </svg>
);

function Brand() {
  const [logo, setLogo] = useState(true);
  return (
    <Link to="/" aria-label="Abdul's Halaal Market home" className="flex items-center gap-2 text-white">
      {logo && (
        <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-white p-1">
          <img src="/logo.png" alt="" onError={() => setLogo(false)} className="h-full w-full object-contain" />
        </span>
      )}
      <span className="text-[18px] font-bold tracking-[-0.02em] md:text-[20px]">
        <span className="hidden sm:inline">Abdul's Halaal Market</span>
        <span className="sm:hidden">Halaal Market</span>
      </span>
    </Link>
  );
}

function IconLink({ to, label, count = 0, children }) {
  return (
    <Link
      to={to}
      aria-label={label}
      className="relative grid h-11 w-11 place-items-center rounded-full text-white transition-colors duration-150 hover:bg-brand-hover"
    >
      {children}
      {count > 0 && (
        <span className="absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-white px-1 text-[10px] font-bold text-brand">
          {count}
        </span>
      )}
    </Link>
  );
}

export default function Header() {
  const { count, wished } = useStore();
  const { profile, logout } = useAccount();
  const [open, setOpen] = useState(false);
  const links = [
    { label: 'Categories', to: '/#categories' },
    { label: 'Deals', to: '/?c=deals#products' },
    { label: 'New Arrivals', to: '/#products' },
    ...(profile ? [{ label: 'My Orders', to: '/orders' }] : []),
  ];
  const drawerLink = 'rounded-md px-3 py-3 text-[15px] text-white hover:bg-brand-hover';

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.12] bg-brand">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between px-4 md:px-8">
        <div className="flex items-center gap-1">
          <button
            aria-label="Open menu"
            onClick={() => setOpen(true)}
            className="-ml-2.5 grid h-11 w-11 place-items-center rounded-full text-white hover:bg-brand-hover md:hidden"
          >
            <TwoLineMenu />
          </button>
          <Brand />
        </div>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {links.map((l) => (
            <Link key={l.label} to={l.to} className="rounded-md px-3 py-1.5 text-[14px] text-white transition-colors duration-150 hover:bg-brand-hover">
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <div className="hidden md:block">
            <IconLink to="/wishlist" label="Wishlist" count={wished.size}><Heart size={20} strokeWidth={1.75} /></IconLink>
          </div>
          {profile && <IconLink to="/cart" label="Shopping cart" count={count}><ShoppingCart size={20} strokeWidth={1.75} /></IconLink>}
          {profile ? (
            <IconLink to="/account" label="My account"><User size={20} strokeWidth={1.75} /></IconLink>
          ) : (
            <Link to="/login" className="inline-flex min-h-11 items-center rounded-full border border-white/40 px-4 text-[13px] font-semibold text-white transition-colors duration-150 hover:bg-brand-hover">
              Sign in
            </Link>
          )}
        </div>
      </div>

      <div className={`fixed inset-0 z-50 md:hidden ${open ? '' : 'pointer-events-none'}`}>
        <div onClick={() => setOpen(false)} className={`absolute inset-0 bg-ink/40 transition-opacity duration-200 ${open ? 'opacity-100' : 'opacity-0'}`} />
        <aside
          className={`absolute left-0 top-0 flex h-full w-72 flex-col bg-brand p-4 transition-[transform,visibility] duration-200 ease-out ${
            open ? 'visible translate-x-0' : 'invisible -translate-x-full'
          }`}
        >
          <div className="flex h-8 items-center justify-between">
            <Brand />
            <button aria-label="Close menu" onClick={() => setOpen(false)} className="grid h-11 w-11 place-items-center rounded-full text-white hover:bg-brand-hover">
              <X size={20} strokeWidth={1.75} />
            </button>
          </div>
          <nav className="mt-6 flex flex-col" aria-label="Mobile">
            {links.map((l) => (
              <Link key={l.label} to={l.to} onClick={() => setOpen(false)} className={drawerLink}>{l.label}</Link>
            ))}
            <Link to="/wishlist" onClick={() => setOpen(false)} className={drawerLink}>Wishlist{wished.size > 0 ? ` (${wished.size})` : ''}</Link>
          </nav>
          <div className="mt-auto flex flex-col border-t border-white/[0.12] pt-3">
            {profile ? (
              <>
                <Link to="/account" onClick={() => setOpen(false)} className={drawerLink}>My account</Link>
                <button onClick={() => { logout(); setOpen(false); }} className={`${drawerLink} text-left`}>Sign out</button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setOpen(false)} className={drawerLink}>Sign in</Link>
                <Link to="/register" onClick={() => setOpen(false)} className={drawerLink}>Create an account</Link>
              </>
            )}
          </div>
        </aside>
      </div>
    </header>
  );
}
