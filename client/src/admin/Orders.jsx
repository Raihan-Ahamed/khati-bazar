import { useEffect, useState } from 'react';
import { api, bn, PAY_BN, STATUS_BN, tk } from '../lib';
import { Pager } from '../ui.jsx';

const FLOW = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
export default function Orders() {
  const [d, setD] = useState({ items: [], pages: 0, page: 1 }), [status, setStatus] = useState(''), [q, setQ] = useState(''), [page, setPage] = useState(1), [open, setOpen] = useState(null);
  const load = () => api(`/admin/orders?status=${status}&q=${encodeURIComponent(q)}&page=${page}`).then(setD);
  useEffect(() => { load(); }, [status, q, page]);
  const upd = async (o, path, body) => { try { await api(`/admin/orders/${o._id}/${path}`, { method: 'PUT', body }); load(); } catch (x) { alert(x.message); } };
  return (
    <div>
      <h1 className="h2 mb-4">অর্ডার</h1>
      <div className="mb-3 flex flex-wrap gap-2"><input className="input w-56" placeholder="অর্ডার আইডি বা ফোন" aria-label="খুঁজুন" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        <div className="no-scrollbar flex gap-2 overflow-x-auto">{[['', 'সব'], ...FLOW.map((s) => [s, STATUS_BN[s]])].map(([k, t]) => <button key={k} onClick={() => { setStatus(k); setPage(1); }} className={`whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold ${status === k ? 'border-forest bg-forest text-white' : 'border-forest/30 text-forest'}`}>{t}</button>)}</div></div>
      {d.items.length === 0 && <p className="py-10 text-center text-ink/60">কোনো অর্ডার নেই।</p>}
      {d.items.map((o) => (
        <div key={o._id} className="card mb-2">
          <button onClick={() => setOpen(open === o._id ? null : o._id)} className="flex w-full items-center justify-between gap-2 p-4 text-left"><span><b>{o.orderId}</b><br /><span className="text-sm text-ink/70">{o.customer.name} · {o.customer.phone}</span></span><span className="text-right"><b>{tk(o.total)}</b><br /><span className="text-sm text-brand">{STATUS_BN[o.status]}</span></span></button>
          {open === o._id && (
            <div className="border-t border-[#eadfc6] p-4 text-sm">
              <p><b>ঠিকানা:</b> {o.customer.address}{o.customer.area ? `, ${o.customer.area}` : ''}, {o.customer.district}</p>
              {o.customer.email && <p><b>ইমেইল:</b> {o.customer.email}</p>}{o.customer.notes && <p><b>নোট:</b> {o.customer.notes}</p>}
              <ul className="my-2">{o.items.map((i, n) => <li key={n}>{i.name} ({i.variantLabel}) × {bn(i.qty)} = {tk(i.price * i.qty)}</li>)}</ul>
              <p>সাবটোটাল {tk(o.subtotal)}{o.discount > 0 && ` · ছাড় −${tk(o.discount)} (${o.couponCode})`} · ডেলিভারি {tk(o.deliveryCharge)} · <b>মোট {tk(o.total)}</b></p>
              <p className="mt-1"><b>পেমেন্ট:</b> {PAY_BN[o.payment.method]} · {o.payment.status === 'paid' ? 'পরিশোধিত' : 'বাকি'}{o.payment.trxId && ` · TrxID: ${o.payment.trxId}`}{o.payment.senderNumber && ` · প্রেরক: ${o.payment.senderNumber}`}</p>
              <button onClick={() => upd(o, 'payment', { status: o.payment.status === 'paid' ? 'unpaid' : 'paid' })} className="btn btn-ghost mt-2 text-sm">{o.payment.status === 'paid' ? 'বাকি হিসেবে চিহ্নিত করুন' : 'পেমেন্ট যাচাই হয়েছে'}</button>
              <div className="mt-3 flex flex-wrap gap-2">{FLOW.map((s) => <button key={s} disabled={o.status === s || o.status === 'cancelled'} onClick={() => upd(o, 'status', { status: s })} className={`rounded-full border px-3 py-2 font-semibold disabled:opacity-40 ${s === 'cancelled' ? 'border-red-700 text-red-700' : 'border-forest text-forest'}`}>{STATUS_BN[s]}</button>)}</div>
            </div>)}
        </div>))}
      <Pager page={d.page} pages={d.pages} onPage={setPage} />
    </div>
  );
}
