import { Routes, Route, Link, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import { Page, Notice } from './components/ui';
import Home from './pages/Home';
import Product from './pages/Product';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Order from './pages/Order';
import Track from './pages/Track';
import Wishlist from './pages/Wishlist';
import Info, { INFO } from './pages/Info';
import { AdminRoot, RequireAdmin } from './admin/Auth';
import Login from './admin/Login';
import { OrdersList, OrderDetail } from './admin/Orders';
import { ProductsList, ProductForm } from './admin/Products';
import Categories from './admin/Categories';

const NotFound = () => (
  <Page>
    <h1 className="text-[22px] font-bold md:text-[28px]">Page not found</h1>
    <Notice>That page does not exist. <Link to="/" className="font-semibold text-brand underline">Back to the shop</Link></Notice>
  </Page>
);

export default function App() {
  return (
    <Routes>
      <Route path="admin" element={<AdminRoot />}>
        <Route path="login" element={<Login />} />
        <Route element={<RequireAdmin />}>
          <Route index element={<Navigate to="orders" replace />} />
          <Route path="orders" element={<OrdersList />} />
          <Route path="orders/:id" element={<OrderDetail />} />
          <Route path="products" element={<ProductsList />} />
          <Route path="products/new" element={<ProductForm />} />
          <Route path="products/:id" element={<ProductForm />} />
          <Route path="categories" element={<Categories />} />
        </Route>
      </Route>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="product/:slug" element={<Product />} />
        <Route path="cart" element={<Cart />} />
        <Route path="checkout" element={<Checkout />} />
        <Route path="order/:orderNo" element={<Order />} />
        <Route path="track" element={<Track />} />
        <Route path="wishlist" element={<Wishlist />} />
        {Object.keys(INFO).map((slug) => <Route key={slug} path={slug} element={<Info slug={slug} />} />)}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
