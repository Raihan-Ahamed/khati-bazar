import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { api, bn, PAY_BN, STATUS_BN, tk } from '../lib';
import { useApp } from '../ctx.jsx';
import { Seo } from '../ui.jsx';

export function OrderView({ o }) {
  const flow = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];
  const idx = flow.indexOf(o.status);
  return (
    <div className="card mt-4 p-4">
      <div className="flex flex-wrap justify-between gap-2"><b>অর্ডার {o.orderId}</b><span className="rounded-full bg-[#EAF3DD] px-3 py-1 text-sm font-semibold text-forest">{STATUS_BN[o.status]}</span></div>
      {o.status !== 'cancelled' && <ol className="my-4 grid grid-cols-5 gap-1 text-center text-[11px] sm:text-xs">{flow.map((x, i) => <li key={x} className={i <= idx ? 'font-bold text-brand' : 'text-ink/50'}><span className={`mx-auto mb-1 block h-2 rounded-full ${i <= idx ? 'bg-brand' : 'bg-[#e3d6b6]'}`} />{STATUS_BN[x]}</li>)}</ol>}
      <ul className="text-sm">{o.items.map((i, n) => <li key={n} className="flex justify-between py-1"><span>{i.name} ({i.variantLabel}) × {bn(i.qty)}</span><span>{tk(i.price * i.qty)}</span></li>)}</ul>
      <p className="mt-2 flex justify-between border-t pt-2"><span>ডেলিভারি</span><span>{tk(o.deliveryCharge)}</span></p>
      <p className="flex justify-between font-bold"><span>মোট</span><span>{tk(o.total)}</span></p>
      <p className="mt-2 text-sm text-ink/70">পেমেন্ট: {PAY_BN[o.payment?.method]} ({o.payment?.status === 'paid' ? 'পরিশোধিত' : 'বাকি'}) · {new Date(o.createdAt).toLocaleDateString('bn-BD')}</p>
    </div>
  );
}

export default function Track() {
  const [id, setId] = useState(''), [phone, setPhone] = useState(''), [o, setO] = useState(null), [err, setErr] = useState('');
  const go = async (e) => { e.preventDefault(); setErr(''); setO(null); try { setO(await api(`/orders/track?orderId=${encodeURIComponent(id)}&phone=${encodeURIComponent(phone)}`)); } catch (x) { setErr(x.message); } };
  return (
    <div className="wrap max-w-xl py-8"><Seo title="অর্ডার ট্র্যাক করুন" /><h1 className="h2 mb-4">অর্ডার ট্র্যাক করুন</h1>
      <form onSubmit={go} className="flex flex-col gap-3"><input required className="input" placeholder="অর্ডার আইডি (যেমন FKB…)" aria-label="অর্ডার আইডি" value={id} onChange={(e) => setId(e.target.value)} /><input required className="input" placeholder="অর্ডারের ফোন নম্বর" aria-label="ফোন নম্বর" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /><button className="btn btn-primary">ট্র্যাক করুন</button></form>
      {err && <p role="alert" className="mt-3 text-red-700">{err}</p>}{o && <OrderView o={o} />}
    </div>
  );
}

export function OrderDone() {
  const { orderId } = useParams();
  const { state } = useLocation();
  const { settings: s } = useApp();
  return (
    <div className="wrap max-w-xl py-12 text-center"><Seo title="অর্ডার সম্পন্ন" noindex />
      <CheckCircle2 size={56} className="mx-auto text-brand" />
      <h1 className="h2 mt-3">অর্ডার সফলভাবে হয়েছে</h1>
      <p className="mt-2">আপনার অর্ডার আইডি</p><p className="text-3xl font-bold tracking-wide text-forest">{orderId}</p>
      <p className="mt-2 text-sm text-ink/70">এই আইডি সংরক্ষণ করুন। ফোন নম্বর দিয়ে যেকোনো সময় ট্র্যাক করতে পারবেন।</p>
      {state?.total && <p className="mt-3">মোট: <b>{tk(state.total)}</b> ({PAY_BN[state.method]})</p>}
      <p className="mt-3 text-sm">যোগাযোগ: <a className="underline" href={`tel:${s.phone}`}>{s.phone}</a></p>
      <div className="mt-6 flex flex-wrap justify-center gap-3"><Link to="/track" className="btn btn-primary">অর্ডার ট্র্যাক করুন</Link><Link to="/shop" className="btn btn-ghost">আরও কেনাকাটা</Link></div>
    </div>
  );
}
