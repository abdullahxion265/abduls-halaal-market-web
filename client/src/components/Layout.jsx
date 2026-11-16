import { useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import { useStore } from '../store';
import { useAccount } from '../account';
import { track } from '../pixel';

// Tells everyone where we deliver now and where we are going next. New areas are highlighted for two weeks.
function AreasBar() {
  const { zones } = useStore();
  const { profile } = useAccount();
  if (!zones.active.length) return null;
  const fresh = zones.active.filter((z) => z.is_new);
  return (
    <div className="bg-sand text-[13px]">
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 md:px-8">
        {fresh.length > 0 && <span className="rounded-full bg-brand px-2.5 py-0.5 text-[11px] font-semibold text-white">New</span>}
        <span>
          Rider delivery in <strong>{zones.active.map((z) => z.name).join(', ')}</strong>.
          {zones.upcoming.length > 0 && <> Coming soon: {zones.upcoming.slice(0, 4).map((z) => z.name).join(', ')}.</>}
        </span>
        {!profile && <Link to="/register" className="font-semibold text-brand underline">Get notified for your area</Link>}
      </div>
    </div>
  );
}

export default function Layout() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    track('PageView');
  }, [pathname]);
  useEffect(() => {
    if (hash) {
      const t = setTimeout(() => document.querySelector(hash)?.scrollIntoView(), 50);
      return () => clearTimeout(t);
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return (
    <>
      <AreasBar />
      <Header />
      <main>
        <Outlet />
      </main>
      <Footer />
    </>
  );
}
