import { Suspense, lazy } from 'react';
import { Routes, Route, Link, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import { Page, Notice } from './components/ui';
import Home from './pages/Home';
import Product from './pages/Product';
import Cart from './pages/Cart';
import Info, { INFO } from './pages/Info';

// Admin screens are loaded only when someone opens them, so shoppers never download them.
const pick = (loader, key) => lazy(() => loader().then((m) => ({ default: m[key] })));
const AdminRoot = pick(() => import('./admin/Auth'), 'AdminRoot');
const RequireAdmin = pick(() => import('./admin/Auth'), 'RequireAdmin');
const AdminLogin = lazy(() => import('./admin/Login'));
const ProductsList = pick(() => import('./admin/Products'), 'ProductsList');
const ProductForm = pick(() => import('./admin/Products'), 'ProductForm');
const Categories = lazy(() => import('./admin/Categories'));
const Couriers = lazy(() => import('./admin/Couriers'));

const NotFound = () => (
  <Page>
    <h1 className="text-[22px] font-bold md:text-[28px]">Page not found</h1>
    <Notice>That page does not exist. <Link to="/" className="font-semibold text-brand underline">Back to the shop</Link></Notice>
  </Page>
);

export default function App() {
  return (
    <Suspense fallback={<div className="p-8 text-muted">Loading...</div>}>
      <Routes>
        <Route path="admin" element={<AdminRoot />}>
          <Route path="login" element={<AdminLogin />} />
          <Route element={<RequireAdmin />}>
            <Route index element={<Navigate to="products" replace />} />
            <Route path="products" element={<ProductsList />} />
            <Route path="products/new" element={<ProductForm />} />
            <Route path="products/:id" element={<ProductForm />} />
            <Route path="categories" element={<Categories />} />
            <Route path="couriers" element={<Couriers />} />
          </Route>
        </Route>

        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="product/:slug" element={<Product />} />
          <Route path="cart" element={<Cart />} />
          {Object.keys(INFO).map((slug) => <Route key={slug} path={slug} element={<Info slug={slug} />} />)}
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
