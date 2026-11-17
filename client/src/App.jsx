import { Suspense, lazy } from 'react';
import { Routes, Route, Link, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import { Page, primaryBtn } from './components/ui';
import { RequireCustomer } from './account';
import Home from './pages/Home';
import Product from './pages/Product';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Wishlist from './pages/Wishlist';
import Login from './pages/Login';
import Register from './pages/Register';
import Account from './pages/Account';
import MyOrders from './pages/MyOrders';
import MyOrder from './pages/MyOrder';
import Info, { INFO } from './pages/Info';

// Admin and rider screens are loaded only when someone opens them, so shoppers never download them.
const pick = (loader, key) => lazy(() => loader().then((m) => ({ default: m[key] })));
const AdminRoot = pick(() => import('./admin/Auth'), 'AdminRoot');
const RequireAdmin = pick(() => import('./admin/Auth'), 'RequireAdmin');
const AdminLogin = lazy(() => import('./admin/Login'));
const OrdersList = pick(() => import('./admin/Orders'), 'OrdersList');
const OrderDetail = pick(() => import('./admin/Orders'), 'OrderDetail');
const ProductsList = pick(() => import('./admin/Products'), 'ProductsList');
const ProductForm = pick(() => import('./admin/Products'), 'ProductForm');
const Categories = lazy(() => import('./admin/Categories'));
const Zones = lazy(() => import('./admin/Zones'));
const Riders = lazy(() => import('./admin/Riders'));
const Waitlist = pick(() => import('./admin/People'), 'Waitlist');
const Customers = pick(() => import('./admin/People'), 'Customers');
const RiderRoot = pick(() => import('./rider/RiderAuth'), 'RiderRoot');
const RequireRider = pick(() => import('./rider/RiderAuth'), 'RequireRider');
const RiderLogin = lazy(() => import('./rider/RiderLogin'));
const RiderHome = lazy(() => import('./rider/RiderHome'));

const NotFound = () => (
  <Page>
    <div className="mx-auto my-8 max-w-lg rounded-3xl border border-line bg-sand p-8 text-center sm:p-12">
      <span className="inline-flex items-center rounded-full bg-brand/10 px-3.5 py-1 text-[12px] font-bold tracking-wider text-brand uppercase">
        Error 404
      </span>
      <h1 className="mt-4 text-[26px] font-bold tracking-tight text-ink md:text-[32px]">
        We couldn&apos;t find that aisle
      </h1>
      <p className="mt-2.5 text-[14px] leading-relaxed text-muted">
        The link may have moved or the page no longer exists. Head back to browse fresh Halaal groceries and everyday essentials.
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <Link to="/" className={primaryBtn}>
          Back to the shop
        </Link>
        <Link
          to="/contact"
          className="inline-flex min-h-11 items-center justify-center rounded-full border border-line-strong bg-white px-6 text-[13px] font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
        >
          Contact support
        </Link>
      </div>
    </div>
  </Page>
);

const mine = (el) => <RequireCustomer>{el}</RequireCustomer>;

export default function App() {
  return (
    <Suspense fallback={<div className="p-8 text-muted">Loading...</div>}>
      <Routes>
        <Route path="admin" element={<AdminRoot />}>
          <Route path="login" element={<AdminLogin />} />
          <Route element={<RequireAdmin />}>
            <Route index element={<Navigate to="orders" replace />} />
            <Route path="orders" element={<OrdersList />} />
            <Route path="orders/:id" element={<OrderDetail />} />
            <Route path="products" element={<ProductsList />} />
            <Route path="products/new" element={<ProductForm />} />
            <Route path="products/:id" element={<ProductForm />} />
            <Route path="categories" element={<Categories />} />
            <Route path="zones" element={<Zones />} />
            <Route path="riders" element={<Riders />} />
            <Route path="waitlist" element={<Waitlist />} />
            <Route path="customers" element={<Customers />} />
          </Route>
        </Route>

        <Route path="rider" element={<RiderRoot />}>
          <Route path="login" element={<RiderLogin />} />
          <Route index element={<RequireRider><RiderHome /></RequireRider>} />
        </Route>

        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="product/:slug" element={<Product />} />
          <Route path="cart" element={<Cart />} />
          <Route path="checkout" element={mine(<Checkout />)} />
          <Route path="account" element={mine(<Account />)} />
          <Route path="orders" element={mine(<MyOrders />)} />
          <Route path="orders/:id" element={mine(<MyOrder />)} />
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route path="wishlist" element={<Wishlist />} />
          {Object.keys(INFO).map((slug) => <Route key={slug} path={slug} element={<Info slug={slug} />} />)}
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}