import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAdmin } from './Auth';

const tab = ({ isActive }) =>
  `rounded-md px-3 py-1.5 text-[14px] text-white transition-colors duration-150 hover:bg-brand-hover ${isActive ? 'bg-brand-hover' : ''}`;

export default function AdminLayout() {
  const { logout } = useAdmin();
  return (
    <div className="min-h-screen bg-cream">
      <header className="bg-brand">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-2 px-4 py-3 md:px-8">
          <span className="text-[16px] font-bold text-white">Admin</span>
          <nav className="flex flex-wrap items-center gap-1" aria-label="Admin">
            <NavLink to="/admin/orders" className={tab}>Orders</NavLink>
            <NavLink to="/admin/products" className={tab}>Products</NavLink>
            <NavLink to="/admin/categories" className={tab}>Categories</NavLink>
            <NavLink to="/admin/zones" className={tab}>Areas</NavLink>
            <NavLink to="/admin/riders" className={tab}>Riders</NavLink>
            <NavLink to="/admin/waitlist" className={tab}>Waitlist</NavLink>
            <NavLink to="/admin/customers" className={tab}>Customers</NavLink>
            <Link to="/" className="rounded-md px-3 py-1.5 text-[14px] text-white hover:bg-brand-hover">View shop</Link>
            <button onClick={logout} className="rounded-md px-3 py-1.5 text-[14px] text-white hover:bg-brand-hover">Sign out</button>
          </nav>
        </div>
      </header>
      <div className="mx-auto max-w-[1280px] px-4 py-8 md:px-8">
        <Outlet />
      </div>
    </div>
  );
}
