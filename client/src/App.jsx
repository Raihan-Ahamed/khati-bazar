import { lazy, Suspense, useEffect } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { BottomNav, Footer, Header, Seo, Spinner } from './ui.jsx';
import { useApp } from './ctx.jsx';
import Home from './pages/Home.jsx';
import Shop, { Categories } from './pages/Shop.jsx';
import Product from './pages/Product.jsx';
import Cart from './pages/Cart.jsx';
import Checkout from './pages/Checkout.jsx';
import Account from './pages/Account.jsx';
import Track, { OrderDone } from './pages/Track.jsx';
import { About, Contact, Policy } from './pages/Info.jsx';
const Admin = lazy(() => import('./admin/Admin.jsx'));

function NotFound() {
  return <div className="wrap py-20 text-center"><Seo title="পেজ পাওয়া যায়নি" noindex /><h1 className="h2">পেজটি পাওয়া যায়নি</h1><Link to="/" className="btn btn-primary mt-4">হোমে ফিরুন</Link></div>;
}
export default function App() {
  const { pathname } = useLocation();
  const { toast } = useApp();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  const isAdmin = pathname.startsWith('/admin');
  return (
    <>
      {!isAdmin && <Header />}
      <main className={isAdmin ? '' : 'min-h-[60vh] pb-16 md:pb-0'}>
        <Suspense fallback={<Spinner />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/offers" element={<Shop offer />} />
            <Route path="/category/:slug" element={<Shop />} />
            <Route path="/categories" element={<Categories />} />
            <Route path="/product/:slug" element={<Product />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/order/:orderId" element={<OrderDone />} />
            <Route path="/track" element={<Track />} />
            <Route path="/account" element={<Account />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/privacy" element={<Policy kind="privacy" />} />
            <Route path="/refund-policy" element={<Policy kind="refund" />} />
            <Route path="/admin/*" element={<Admin />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      {!isAdmin && <><Footer /><BottomNav /></>}
      {toast && <div role="status" className="fixed bottom-24 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-forest px-5 py-2 text-white shadow-lg md:bottom-6">{toast}</div>}
    </>
  );
}
