import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { api, DISTRICTS, STATUS_BN, tk } from '../lib';
import { useApp } from '../ctx.jsx';
import { ProductCard, Seo } from '../ui.jsx';
import { OrderView } from './Track.jsx';

function AuthForm() {
  const { login } = useApp();
  const [mode, setMode] = useState('login'), [f, setF] = useState({ name: '', phone: '', email: '', password: '', login: '' }), [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    try { const r = mode === 'login' ? await api('/auth/login', { method: 'POST', body: { login: f.login, password: f.password } }) : await api('/auth/register', { method: 'POST', body: f }); login(r.token, r.user); } catch (x) { setErr(x.message); }
  };
  return (
    <div className="wrap max-w-md py-8"><Seo title="অ্যাকাউন্ট" noindex />
      <div className="mb-4 grid grid-cols-2 rounded-full bg-white p-1">{[['login', 'লগইন'], ['register', 'নতুন অ্যাকাউন্ট']].map(([k, t]) => <button key={k} onClick={() => setMode(k)} className={`min-h-[44px] rounded-full font-semibold ${mode === k ? 'bg-forest text-white' : 'text-forest'}`}>{t}</button>)}</div>
      <form onSubmit={submit} className="flex flex-col gap-3">
        {mode === 'register' ? <>
          <input required className="input" placeholder="নাম" aria-label="নাম" value={f.name} onChange={set('name')} autoComplete="name" />
          <input required className="input" placeholder="ফোন নম্বর" aria-label="ফোন নম্বর" inputMode="tel" value={f.phone} onChange={set('phone')} autoComplete="tel" />
          <input className="input" type="email" placeholder="ইমেইল (ঐচ্ছিক)" aria-label="ইমেইল" value={f.email} onChange={set('email')} />
        </> : <input required className="input" placeholder="ফোন নম্বর বা ইমেইল" aria-label="ফোন বা ইমেইল" value={f.login} onChange={set('login')} autoComplete="username" />}
        <input required type="password" minLength={6} className="input" placeholder="পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)" aria-label="পাসওয়ার্ড" value={f.password} onChange={set('password')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
        {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
        <button className="btn btn-primary">{mode === 'login' ? 'লগইন করুন' : 'অ্যাকাউন্ট খুলুন'}</button>
      </form>
    </div>
  );
}

export default function Account() {
  const { user, setUser, logout, say } = useApp();
  const [tab, setTab] = useState('orders'), [orders, setOrders] = useState([]), [wish, setWish] = useState([]);
  const [p, setP] = useState({ name: '', email: '' }), [a, setA] = useState({ label: '', district: '', area: '', address: '' }), [open, setOpen] = useState(null);
  useEffect(() => { if (user) { setP({ name: user.name, email: user.email || '' }); api('/me/orders').then(setOrders).catch(() => {}); } }, [user?._id]);
  useEffect(() => { if (user && tab === 'wish') api('/me/wishlist').then(setWish).catch(() => {}); }, [tab, user?.wishlist?.length]);
  if (!user) return <AuthForm />;
  const saveP = async (e) => { e.preventDefault(); setUser(await api('/me', { method: 'PUT', body: p })); say('প্রোফাইল আপডেট হয়েছে'); };
  const addA = async (e) => { e.preventDefault(); try { setUser(await api('/me/addresses', { method: 'POST', body: a })); setA({ label: '', district: '', area: '', address: '' }); } catch (x) { say(x.message); } };
  const delA = async (id) => setUser(await api('/me/addresses/' + id, { method: 'DELETE' }));
  const tabs = [['orders', 'অর্ডার'], ['wish', 'উইশলিস্ট'], ['addr', 'ঠিকানা'], ['profile', 'প্রোফাইল']];
  return (
    <div className="wrap py-6"><Seo title="আমার অ্যাকাউন্ট" noindex />
      <div className="flex items-center justify-between"><h1 className="h2">হ্যালো, {user.name}</h1><button onClick={logout} className="btn btn-ghost">লগআউট</button></div>
      {user.role === 'admin' && <a href="/admin" className="btn btn-sun mt-3">অ্যাডমিন প্যানেল</a>}
      <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto">{tabs.map(([k, t]) => <button key={k} onClick={() => setTab(k)} className={`whitespace-nowrap rounded-full border px-4 py-2 font-semibold ${tab === k ? 'border-forest bg-forest text-white' : 'border-forest/30 text-forest'}`}>{t}</button>)}</div>
      <div className="mt-4">
        {tab === 'orders' && (orders.length === 0 ? <p className="py-10 text-center text-ink/70">এখনো কোনো অর্ডার নেই।</p> : orders.map((o) => (
          <div key={o._id}><button onClick={() => setOpen(open === o._id ? null : o._id)} className="card mt-3 flex w-full items-center justify-between p-4 text-left"><span><b>{o.orderId}</b><br /><span className="text-sm text-ink/70">{new Date(o.createdAt).toLocaleDateString('bn-BD')}</span></span><span className="text-right"><b>{tk(o.total)}</b><br /><span className="text-sm text-brand">{STATUS_BN[o.status]}</span></span></button>{open === o._id && <OrderView o={o} />}</div>)))}
        {tab === 'wish' && (wish.length === 0 ? <p className="py-10 text-center text-ink/70">উইশলিস্ট খালি।</p> : <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{wish.map((x) => <ProductCard key={x._id} p={x} />)}</div>)}
        {tab === 'addr' && <div className="grid gap-6 md:grid-cols-2">
          <div className="flex flex-col gap-3">{user.addresses.length === 0 && <p className="text-ink/70">কোনো সেভ করা ঠিকানা নেই।</p>}{user.addresses.map((x) => <div key={x._id} className="card flex items-start justify-between gap-2 p-4"><div><b>{x.label || x.district}</b><p className="text-sm">{x.address}{x.area ? `, ${x.area}` : ''}, {x.district}</p></div><button onClick={() => delA(x._id)} aria-label="মুছুন" className="flex h-11 w-11 items-center justify-center text-red-700"><Trash2 size={20} /></button></div>)}</div>
          <form onSubmit={addA} className="flex flex-col gap-3"><input className="input" placeholder="লেবেল (বাসা, অফিস)" aria-label="লেবেল" value={a.label} onChange={(e) => setA({ ...a, label: e.target.value })} /><select required className="input" aria-label="জেলা" value={a.district} onChange={(e) => setA({ ...a, district: e.target.value })}><option value="">জেলা</option>{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select><input className="input" placeholder="এলাকা" aria-label="এলাকা" value={a.area} onChange={(e) => setA({ ...a, area: e.target.value })} /><textarea required className="input min-h-[80px] py-2" placeholder="পুরো ঠিকানা" aria-label="পুরো ঠিকানা" value={a.address} onChange={(e) => setA({ ...a, address: e.target.value })} /><button className="btn btn-primary">ঠিকানা সেভ করুন</button></form></div>}
        {tab === 'profile' && <form onSubmit={saveP} className="flex max-w-md flex-col gap-3"><input required className="input" aria-label="নাম" value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} /><input disabled className="input opacity-70" aria-label="ফোন" value={user.phone} /><input className="input" type="email" placeholder="ইমেইল" aria-label="ইমেইল" value={p.email} onChange={(e) => setP({ ...p, email: e.target.value })} /><button className="btn btn-primary">সেভ করুন</button></form>}
      </div>
    </div>
  );
}
