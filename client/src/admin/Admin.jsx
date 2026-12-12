import { useEffect, useState } from 'react';
import { NavLink, Route, Routes } from 'react-router-dom';
import { api, tk, bn } from '../lib';
import { useApp } from '../ctx.jsx';
import { Seo } from '../ui.jsx';
import Crud, { Field } from './Crud.jsx';
import Products from './Products.jsx';
import Orders from './Orders.jsx';

function Login() {
  const { login } = useApp();
  const [f, setF] = useState({ login: '', password: '' }), [err, setErr] = useState('');
  const go = async (e) => {
    e.preventDefault(); setErr('');
    try { const r = await api('/auth/login', { method: 'POST', body: f }); if (r.user.role !== 'admin') return setErr('এই অ্যাকাউন্টে অ্যাডমিন অনুমতি নেই'); login(r.token, r.user); } catch (x) { setErr(x.message); }
  };
  return <form onSubmit={go} className="mx-auto mt-16 flex max-w-sm flex-col gap-3 px-4"><h1 className="h2">অ্যাডমিন লগইন</h1><input required className="input" placeholder="ফোন বা ইমেইল" aria-label="ফোন বা ইমেইল" value={f.login} onChange={(e) => setF({ ...f, login: e.target.value })} /><input required type="password" className="input" placeholder="পাসওয়ার্ড" aria-label="পাসওয়ার্ড" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />{err && <p role="alert" className="text-sm text-red-700">{err}</p>}<button className="btn btn-primary">লগইন</button></form>;
}

function Dashboard() {
  const [s, setS] = useState(null);
  const load = () => api('/admin/stats').then(setS);
  useEffect(() => { load(); }, []);
  if (!s) return <p>লোড হচ্ছে…</p>;
  const cards = [['মোট পণ্য', bn(s.products)], ['মোট অর্ডার', bn(s.orders)], ['মোট বিক্রি', tk(s.sales)], ['পেন্ডিং', bn(s.pending)], ['কনফার্মড', bn(s.confirmed)], ['ডেলিভারড', bn(s.delivered)], ['বাতিল', bn(s.cancelled)], ['মোট কাস্টমার', bn(s.customers)]];
  const clear = async () => { if (confirm('সব নমুনা পণ্য, ব্যানার ও রিভিউ মুছে ফেলবেন?')) { const r = await api('/admin/sample-data', { method: 'DELETE' }); alert(`${r.deleted}টি নমুনা ডেটা মুছেছে`); load(); } };
  return (
    <div><h1 className="h2 mb-4">ড্যাশবোর্ড</h1>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{cards.map(([t, v]) => <div key={t} className="card p-4"><p className="text-sm text-ink/70">{t}</p><p className="text-2xl font-bold text-forest">{v}</p></div>)}</div>
      {s.sampleCount > 0 && <div className="card mt-5 border-sun bg-[#FFF3E0] p-4"><p className="font-semibold">সাইটে {bn(s.sampleCount)}টি নমুনা ডেটা (পণ্য, ব্যানার, রিভিউ) আছে।</p><p className="text-sm">আসল তথ্য বসানোর পর এগুলো মুছে ফেলুন। নমুনা দাম বা নকল রিভিউ নিয়ে সাইট চালু করবেন না।</p><button onClick={clear} className="btn btn-sun mt-3">সব নমুনা ডেটা মুছুন</button></div>}
    </div>
  );
}

const SET = [['shopName', 'দোকানের নাম'], ['shopNameEn', 'নাম (English)'], ['tagline', 'স্লোগান'], ['announcement', 'ওপরের অ্যানাউন্সমেন্ট বার'], ['phone', 'ফোন'], ['whatsapp', 'WhatsApp নম্বর (880 দিয়ে শুরু, যেমন 8801608684359)'], ['email', 'ইমেইল'], ['address', 'ঠিকানা'], ['facebook', 'Facebook লিংক'], ['instagram', 'Instagram লিংক'], ['youtube', 'YouTube লিংক'], ['insideDistrict', 'যে জেলায় কম ডেলিভারি চার্জ (জেলার নাম)'], ['deliveryInside', 'ডেলিভারি চার্জ: ভেতরে (টাকা)', 'number'], ['deliveryOutside', 'ডেলিভারি চার্জ: বাইরে (টাকা)', 'number'], ['bkashNumber', 'বিকাশ নম্বর'], ['nagadNumber', 'নগদ নম্বর'], ['aboutText', 'আমাদের কথা', 'textarea'], ['privacyText', 'প্রাইভেসি পলিসি', 'textarea'], ['refundText', 'রিটার্ন ও রিফান্ড পলিসি', 'textarea']];
function Settings() {
  const { settings, setSettings, say } = useApp();
  const [f, setF] = useState(settings);
  useEffect(() => setF(settings), [settings]);
  const save = async (e) => { e.preventDefault(); try { setSettings(await api('/admin/settings', { method: 'PUT', body: f })); say('সেটিংস সেভ হয়েছে'); } catch (x) { say(x.message); } };
  return (
    <form onSubmit={save} className="grid gap-3 md:grid-cols-2"><h1 className="h2 md:col-span-2">সেটিংস ও ওয়েবসাইটের তথ্য</h1>
      {SET.map(([k, l, t]) => <div key={k} className={t === 'textarea' ? 'md:col-span-2' : ''}><Field label={l}>{t === 'textarea' ? <textarea className="input min-h-[100px] py-2" value={f[k] ?? ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} /> : <input type={t === 'number' ? 'number' : 'text'} className="input" value={f[k] ?? ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} />}</Field></div>)}
      <button className="btn btn-primary md:col-span-2">সেভ করুন</button>
    </form>
  );
}

const NAV = [['', 'ড্যাশবোর্ড'], ['orders', 'অর্ডার'], ['products', 'পণ্য'], ['categories', 'ক্যাটাগরি'], ['banners', 'ব্যানার'], ['reviews', 'রিভিউ'], ['coupons', 'কুপন'], ['settings', 'সেটিংস']];
export default function Admin() {
  const { user, logout } = useApp();
  if (!user || user.role !== 'admin') return <><Seo title="অ্যাডমিন" noindex /><Login /></>;
  return (
    <div className="min-h-screen md:flex">
      <Seo title="অ্যাডমিন প্যানেল" noindex />
      <aside className="bg-forest text-white md:min-h-screen md:w-56">
        <div className="flex items-center justify-between px-4 py-3"><b>অ্যাডমিন</b><div className="flex gap-3 text-sm"><a href="/" className="underline">সাইট</a><button onClick={logout} className="underline">লগআউট</button></div></div>
        <nav aria-label="অ্যাডমিন মেনু" className="no-scrollbar flex overflow-x-auto md:flex-col">{NAV.map(([to, t]) => <NavLink key={to} to={`/admin/${to}`} end={to === ''} className={({ isActive }) => `whitespace-nowrap px-4 py-3 font-medium ${isActive ? 'bg-white/15' : ''}`}>{t}</NavLink>)}</nav>
      </aside>
      <section className="min-w-0 flex-1 p-4 md:p-6">
        <Routes>
          <Route index element={<Dashboard />} />
          <Route path="orders" element={<Orders />} />
          <Route path="products" element={<Products />} />
          <Route path="categories" element={<Crud endpoint="categories" title="ক্যাটাগরি" cols={['image', 'name', 'nameEn']} fields={[{ k: 'name', l: 'নাম (বাংলা)', req: 1 }, { k: 'nameEn', l: 'নাম (English, URL-এর জন্য)' }, { k: 'image', l: 'ছবি', t: 'image' }, { k: 'order', l: 'ক্রম (ছোট সংখ্যা আগে)', t: 'number' }]} />} />
          <Route path="banners" element={<Crud endpoint="banners" title="হোমপেজ ব্যানার" cols={['image', 'title', 'subtitle']} defaults={{ active: true }} fields={[{ k: 'title', l: 'শিরোনাম (বাংলা)' }, { k: 'titleEn', l: 'শিরোনাম (English)' }, { k: 'subtitle', l: 'উপশিরোনাম' }, { k: 'image', l: 'ব্যানার ছবি', t: 'image', req: 1 }, { k: 'link', l: 'লিংক (যেমন /category/spices)' }, { k: 'order', l: 'ক্রম', t: 'number' }, { k: 'active', l: 'দেখান', t: 'checkbox' }]} />} />
          <Route path="reviews" element={<Crud endpoint="reviews" title="গ্রাহকদের রিভিউ" cols={['name', 'text']} defaults={{ active: true, rating: 5 }} fields={[{ k: 'name', l: 'গ্রাহকের নাম', req: 1 }, { k: 'text', l: 'রিভিউ', t: 'textarea', req: 1 }, { k: 'rating', l: 'রেটিং (১-৫)', t: 'number' }, { k: 'active', l: 'দেখান', t: 'checkbox' }, { k: 'isSample', l: 'নমুনা (আসল হলে টিক তুলুন)', t: 'checkbox' }]} />} />
          <Route path="coupons" element={<Crud endpoint="coupons" title="কুপন" cols={['code', 'value', 'type']} defaults={{ active: true, type: 'percent' }} fields={[{ k: 'code', l: 'কুপন কোড', req: 1 }, { k: 'type', l: 'ধরন', t: 'select', opts: [['percent', 'শতাংশ (%)'], ['fixed', 'নির্দিষ্ট টাকা']] }, { k: 'value', l: 'পরিমাণ', t: 'number' }, { k: 'minOrder', l: 'সর্বনিম্ন অর্ডার (টাকা)', t: 'number' }, { k: 'expiresAt', l: 'মেয়াদ শেষ', t: 'date' }, { k: 'active', l: 'চালু', t: 'checkbox' }]} />} />
          <Route path="settings" element={<Settings />} />
        </Routes>
      </section>
    </div>
  );
}
