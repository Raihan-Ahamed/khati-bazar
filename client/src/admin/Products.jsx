import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { api, tk } from '../lib';
import { Img, Sample } from '../ui.jsx';
import { Field, Upload } from './Crud.jsx';

const blank = { name: '', nameEn: '', category: '', description: '', ingredients: '', images: [], variants: [{ label: '', price: '', discountPrice: '', stock: '' }], featured: false, bestSeller: false, active: true };

export default function Products() {
  const [rows, setRows] = useState([]), [cats, setCats] = useState([]), [ed, setEd] = useState(null), [err, setErr] = useState(''), [q, setQ] = useState('');
  const load = () => api('/admin/products?q=' + encodeURIComponent(q)).then(setRows);
  useEffect(() => { load(); }, [q]);
  useEffect(() => { api('/admin/categories').then(setCats); }, []);
  const setV = (i, k, v) => setEd({ ...ed, variants: ed.variants.map((x, n) => (n === i ? { ...x, [k]: v } : x)) });
  const save = async (e) => {
    e.preventDefault(); setErr('');
    const body = { ...ed, category: ed.category?._id || ed.category || undefined, variants: ed.variants.map((v) => ({ ...(v._id ? { _id: v._id } : {}), label: v.label, price: Number(v.price), discountPrice: Number(v.discountPrice) || 0, stock: Number(v.stock) || 0 })) };
    try { await api(`/admin/products${ed._id ? '/' + ed._id : ''}`, { method: ed._id ? 'PUT' : 'POST', body }); setEd(null); load(); } catch (x) { setErr(x.message); }
  };
  const del = async (p) => { if (confirm(`"${p.name}" মুছে ফেলবেন?`)) { await api('/admin/products/' + p._id, { method: 'DELETE' }); load(); } };
  const toggle = (k) => (e) => setEd({ ...ed, [k]: e.target.checked });
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h1 className="h2">পণ্য</h1><div className="flex gap-2"><input className="input w-44" placeholder="খুঁজুন" aria-label="খুঁজুন" value={q} onChange={(e) => setQ(e.target.value)} /><button onClick={() => setEd(structuredClone(blank))} className="btn btn-primary"><Plus size={18} />নতুন পণ্য</button></div></div>
      {ed && (
        <form onSubmit={save} className="card mb-5 grid gap-3 p-4 md:grid-cols-2">
          <Field label="নাম (বাংলা) *"><input required className="input" value={ed.name} onChange={(e) => setEd({ ...ed, name: e.target.value })} /></Field>
          <Field label="নাম (English, URL-এর জন্য)"><input className="input" value={ed.nameEn} onChange={(e) => setEd({ ...ed, nameEn: e.target.value })} /></Field>
          <Field label="ক্যাটাগরি"><select className="input" value={ed.category?._id || ed.category || ''} onChange={(e) => setEd({ ...ed, category: e.target.value })}><option value="">বাছাই করুন</option>{cats.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select></Field>
          <div />
          <Field label="বিবরণ"><textarea className="input min-h-[90px] py-2" value={ed.description} onChange={(e) => setEd({ ...ed, description: e.target.value })} /></Field>
          <Field label="উপাদান"><textarea className="input min-h-[90px] py-2" value={ed.ingredients} onChange={(e) => setEd({ ...ed, ingredients: e.target.value })} /></Field>
          <div className="md:col-span-2"><p className="mb-2 text-sm font-semibold text-forest">ছবি (প্রথমটি মূল ছবি)</p>
            <div className="flex flex-wrap items-center gap-3">{ed.images.map((u, i) => <div key={u} className="relative"><Img src={u} alt="" className="h-20 w-20 rounded-xl" /><button type="button" onClick={() => setEd({ ...ed, images: ed.images.filter((_, n) => n !== i) })} aria-label="ছবি সরান" className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-red-700 text-white"><X size={14} /></button></div>)}<Upload onDone={(u) => setEd({ ...ed, images: [...ed.images, u] })} /></div></div>
          <div className="md:col-span-2"><p className="mb-2 text-sm font-semibold text-forest">ওজন / সাইজ, দাম ও স্টক</p>
            {ed.variants.map((v, i) => (
              <div key={i} className="mb-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
                <input required className="input" placeholder="ওজন (২৫০ গ্রাম)" aria-label="ওজন" value={v.label} onChange={(e) => setV(i, 'label', e.target.value)} />
                <input required type="number" min="0" className="input" placeholder="দাম" aria-label="দাম" value={v.price} onChange={(e) => setV(i, 'price', e.target.value)} />
                <input type="number" min="0" className="input" placeholder="ডিসকাউন্ট দাম" aria-label="ডিসকাউন্ট দাম" value={v.discountPrice} onChange={(e) => setV(i, 'discountPrice', e.target.value)} />
                <input required type="number" min="0" className="input" placeholder="স্টক" aria-label="স্টক" value={v.stock} onChange={(e) => setV(i, 'stock', e.target.value)} />
                <button type="button" disabled={ed.variants.length < 2} onClick={() => setEd({ ...ed, variants: ed.variants.filter((_, n) => n !== i) })} className="btn btn-ghost">সরান</button>
              </div>))}
            <button type="button" onClick={() => setEd({ ...ed, variants: [...ed.variants, { label: '', price: '', discountPrice: '', stock: '' }] })} className="btn btn-ghost">+ আরেকটি ওজন</button></div>
          <div className="flex flex-wrap gap-5 md:col-span-2">
            <label className="flex items-center gap-2"><input type="checkbox" className="h-5 w-5" checked={ed.featured} onChange={toggle('featured')} />ফিচার্ড</label>
            <label className="flex items-center gap-2"><input type="checkbox" className="h-5 w-5" checked={ed.bestSeller} onChange={toggle('bestSeller')} />বেস্ট সেলার</label>
            <label className="flex items-center gap-2"><input type="checkbox" className="h-5 w-5" checked={ed.active} onChange={toggle('active')} />সাইটে দেখান</label>
            {ed.isSample && <label className="flex items-center gap-2"><input type="checkbox" className="h-5 w-5" checked={!!ed.isSample} onChange={toggle('isSample')} />নমুনা পণ্য (আসল হলে টিক তুলে দিন)</label>}
          </div>
          {err && <p role="alert" className="text-sm text-red-700 md:col-span-2">{err}</p>}
          <div className="flex gap-2 md:col-span-2"><button className="btn btn-primary">সেভ করুন</button><button type="button" onClick={() => setEd(null)} className="btn btn-ghost">বাতিল</button></div>
        </form>
      )}
      <div className="flex flex-col gap-2">
        {rows.map((p) => (
          <div key={p._id} className="card flex items-center gap-3 p-3">
            <Img src={p.images[0]} alt="" className="h-14 w-14 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1"><p className="truncate font-semibold">{p.name} {p.isSample && <Sample />}{!p.active && <span className="ml-1 text-xs text-red-700">বন্ধ</span>}</p><p className="text-sm text-ink/70">{p.category?.name || 'ক্যাটাগরি নেই'} · {tk(p.minPrice)}থেকে · স্টক {p.variants.reduce((a, v) => a + v.stock, 0)}</p></div>
            <button onClick={() => setEd(structuredClone(p))} aria-label="এডিট" className="flex h-11 w-11 items-center justify-center text-forest"><Pencil size={20} /></button>
            <button onClick={() => del(p)} aria-label="মুছুন" className="flex h-11 w-11 items-center justify-center text-red-700"><Trash2 size={20} /></button>
          </div>))}
      </div>
    </div>
  );
}
