import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { api, bn, tk } from '../lib';
import { useApp } from '../ctx.jsx';
import { Img, Seo } from '../ui.jsx';

export function useDiscount() {
  const { coupon, setCoupon, subtotal } = useApp();
  const [discount, setDiscount] = useState(0);
  useEffect(() => {
    if (!coupon?.code || !subtotal) { setDiscount(0); return; }
    api('/coupons/check', { method: 'POST', body: { code: coupon.code, subtotal } }).then((r) => setDiscount(r.discount)).catch(() => { setCoupon(null); setDiscount(0); });
  }, [coupon?.code, subtotal]);
  return discount;
}

export default function Cart() {
  const { cart, setQty, removeItem, subtotal, coupon, setCoupon, settings: s, say } = useApp();
  const [code, setCode] = useState(''), [msg, setMsg] = useState('');
  const discount = useDiscount();
  const apply = async () => {
    try { const r = await api('/coupons/check', { method: 'POST', body: { code, subtotal } }); setCoupon({ code: r.code }); setMsg(''); say('কুপন প্রয়োগ হয়েছে'); } catch (e) { setMsg(e.message); }
  };
  if (!cart.length) return <div className="wrap py-20 text-center"><Seo title="কার্ট" noindex /><h1 className="h2">আপনার কার্ট খালি</h1><Link to="/shop" className="btn btn-primary mt-4">কেনাকাটা শুরু করুন</Link></div>;
  return (
    <div className="wrap grid gap-6 py-6 md:grid-cols-[1fr_340px]">
      <Seo title="কার্ট" noindex />
      <section><h1 className="h2 mb-4">আপনার কার্ট</h1>
        <ul className="flex flex-col gap-3">
          {cart.map((i) => (
            <li key={i.variantId} className="card flex gap-3 p-3">
              <Link to={`/product/${i.slug}`}><Img src={i.image} alt={i.name} className="h-20 w-20 rounded-xl" /></Link>
              <div className="flex flex-1 flex-col gap-1"><Link to={`/product/${i.slug}`} className="font-semibold">{i.name}</Link><span className="text-sm text-ink/70">{i.variantLabel}</span><b className="text-brand">{tk(i.price)}</b>
                <div className="flex items-center gap-2">
                  <div className="flex items-center rounded-full border border-forest/30">
                    <button onClick={() => setQty(i.variantId, i.qty - 1)} aria-label="কমান" className="flex h-11 w-11 items-center justify-center"><Minus size={16} /></button>
                    <span className="w-7 text-center font-bold">{bn(i.qty)}</span>
                    <button onClick={() => setQty(i.variantId, i.qty + 1)} aria-label="বাড়ান" className="flex h-11 w-11 items-center justify-center"><Plus size={16} /></button>
                  </div>
                  <button onClick={() => removeItem(i.variantId)} aria-label="সরান" className="ml-auto flex h-11 w-11 items-center justify-center text-red-700"><Trash2 size={20} /></button>
                </div></div>
            </li>
          ))}
        </ul>
      </section>
      <aside className="card h-fit p-4">
        <h2 className="mb-3 text-lg font-bold text-forest">অর্ডারের সারাংশ</h2>
        <div className="flex gap-2"><input value={code} onChange={(e) => setCode(e.target.value)} className="input" placeholder="কুপন কোড" aria-label="কুপন কোড" /><button onClick={apply} className="btn btn-ghost">দিন</button></div>
        {msg && <p className="mt-1 text-sm text-red-700">{msg}</p>}
        {coupon && <p className="mt-1 text-sm text-brand">কুপন {coupon.code} <button onClick={() => setCoupon(null)} className="underline">বাতিল</button></p>}
        <dl className="mt-4 flex flex-col gap-2">
          <div className="flex justify-between"><dt>সাবটোটাল</dt><dd>{tk(subtotal)}</dd></div>
          {discount > 0 && <div className="flex justify-between text-brand"><dt>কুপন ছাড়</dt><dd>−{tk(discount)}</dd></div>}
          <div className="text-sm text-ink/70">ডেলিভারি: {s.insideDistrict}ের ভেতরে {tk(s.deliveryInside)}, বাইরে {tk(s.deliveryOutside)}। চেকআউটে জেলা অনুযায়ী যোগ হবে।</div>
          <div className="flex justify-between border-t pt-2 text-lg font-bold"><dt>মোট (ডেলিভারি ছাড়া)</dt><dd>{tk(subtotal - discount)}</dd></div>
        </dl>
        <Link to="/checkout" className="btn btn-primary mt-4 w-full">চেকআউটে যান</Link>
      </aside>
    </div>
  );
}
