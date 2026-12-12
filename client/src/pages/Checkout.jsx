import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, bn, DISTRICTS, tk } from '../lib';
import { useApp } from '../ctx.jsx';
import { Seo } from '../ui.jsx';
import { useDiscount } from './Cart.jsx';

export default function Checkout() {
  const { cart, subtotal, coupon, clearCart, user, settings: s } = useApp();
  const nav = useNavigate();
  const discount = useDiscount();
  const [f, setF] = useState({ name: '', phone: '', email: '', district: '', area: '', address: '', notes: '' });
  const [method, setMethod] = useState('cod'), [trxId, setTrx] = useState(''), [sender, setSender] = useState('');
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { if (user) setF((x) => ({ ...x, name: x.name || user.name, phone: x.phone || user.phone, email: x.email || user.email || '' })); }, [user]);
  if (!cart.length) return <div className="wrap py-20 text-center"><Seo title="চেকআউট" noindex /><p>কার্ট খালি।</p><Link to="/shop" className="btn btn-primary mt-4">পণ্য দেখুন</Link></div>;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const delivery = !f.district ? 0 : f.district === s.insideDistrict ? s.deliveryInside : s.deliveryOutside;
  const total = subtotal - discount + delivery;
  const payNo = method === 'bkash' ? s.bkashNumber : s.nagadNumber;
  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const r = await api('/orders', { method: 'POST', body: { items: cart.map((i) => ({ productId: i.productId, variantId: i.variantId, qty: i.qty })), customer: f, paymentMethod: method, trxId, senderNumber: sender, couponCode: coupon?.code } });
      clearCart();
      nav(`/order/${r.orderId}`, { state: { ...r, phone: f.phone } });
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="wrap grid gap-6 py-6 md:grid-cols-[1fr_340px]">
      <Seo title="চেকআউট" noindex />
      <section className="flex flex-col gap-3">
        <h1 className="h2">ডেলিভারির তথ্য</h1>
        {user?.addresses?.length > 0 && <select aria-label="সেভ করা ঠিকানা" className="input" defaultValue="" onChange={(e) => { const a = user.addresses.find((x) => x._id === e.target.value); if (a) setF({ ...f, district: a.district, area: a.area || '', address: a.address }); }}><option value="">সেভ করা ঠিকানা থেকে নিন</option>{user.addresses.map((a) => <option key={a._id} value={a._id}>{a.label || a.district} – {a.address}</option>)}</select>}
        <input required className="input" placeholder="আপনার নাম" aria-label="নাম" value={f.name} onChange={set('name')} autoComplete="name" />
        <input required className="input" placeholder="ফোন নম্বর (01XXXXXXXXX)" aria-label="ফোন নম্বর" inputMode="tel" value={f.phone} onChange={set('phone')} autoComplete="tel" />
        <input className="input" type="email" placeholder="ইমেইল (ঐচ্ছিক)" aria-label="ইমেইল" value={f.email} onChange={set('email')} autoComplete="email" />
        <select required className="input" aria-label="জেলা" value={f.district} onChange={set('district')}><option value="">জেলা বাছাই করুন</option>{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select>
        <input className="input" placeholder="এলাকা / থানা" aria-label="এলাকা" value={f.area} onChange={set('area')} />
        <textarea required className="input min-h-[88px] py-2" placeholder="পুরো ঠিকানা (বাসা, রোড, গ্রাম)" aria-label="পুরো ঠিকানা" value={f.address} onChange={set('address')} />
        <textarea className="input min-h-[64px] py-2" placeholder="অর্ডার নোট (ঐচ্ছিক)" aria-label="অর্ডার নোট" value={f.notes} onChange={set('notes')} />
        <h2 className="mt-2 text-lg font-bold text-forest">পেমেন্ট</h2>
        <div role="radiogroup" className="grid gap-2 sm:grid-cols-3">
          {[['cod', 'ক্যাশ অন ডেলিভারি'], ['bkash', 'বিকাশ'], ['nagad', 'নগদ']].map(([k, t]) => (
            <label key={k} className={`card flex min-h-[48px] cursor-pointer items-center gap-2 px-4 ${method === k ? 'border-forest ring-2 ring-forest/30' : ''}`}><input type="radio" name="pay" checked={method === k} onChange={() => setMethod(k)} />{t}</label>
          ))}
        </div>
        {method !== 'cod' && (
          <div className="card flex flex-col gap-2 bg-[#FFF3E0] p-4">
            <p>আপনার <b>{tk(total)}</b> টাকা এই নম্বরে <b>Send Money</b> করুন: <b className="text-lg">{bn(payNo)}</b></p>
            <p className="text-sm">টাকা পাঠানোর পর নিচে TrxID দিন। আমরা যাচাই করে অর্ডার কনফার্ম করব।</p>
            <input required className="input" placeholder="TrxID" aria-label="TrxID" value={trxId} onChange={(e) => setTrx(e.target.value)} />
            <input className="input" placeholder="যে নম্বর থেকে পাঠিয়েছেন" aria-label="প্রেরকের নম্বর" inputMode="tel" value={sender} onChange={(e) => setSender(e.target.value)} />
          </div>
        )}
      </section>
      <aside className="card h-fit p-4">
        <h2 className="mb-3 text-lg font-bold text-forest">অর্ডারের সারাংশ</h2>
        <ul className="mb-3 flex flex-col gap-1 text-sm">{cart.map((i) => <li key={i.variantId} className="flex justify-between gap-2"><span>{i.name} ({i.variantLabel}) × {bn(i.qty)}</span><span>{tk(i.price * i.qty)}</span></li>)}</ul>
        <dl className="flex flex-col gap-2 border-t pt-3">
          <div className="flex justify-between"><dt>সাবটোটাল</dt><dd>{tk(subtotal)}</dd></div>
          {discount > 0 && <div className="flex justify-between text-brand"><dt>কুপন ({coupon.code})</dt><dd>−{tk(discount)}</dd></div>}
          <div className="flex justify-between"><dt>ডেলিভারি চার্জ</dt><dd>{f.district ? tk(delivery) : 'জেলা বাছাই করুন'}</dd></div>
          <div className="flex justify-between border-t pt-2 text-lg font-bold"><dt>সর্বমোট</dt><dd>{tk(total)}</dd></div>
        </dl>
        {err && <p role="alert" className="mt-3 text-sm text-red-700">{err}</p>}
        <button disabled={busy} className="btn btn-primary mt-4 w-full">{busy ? 'অপেক্ষা করুন…' : 'অর্ডার কনফার্ম করুন'}</button>
      </aside>
    </form>
  );
}
