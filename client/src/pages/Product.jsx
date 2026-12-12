import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Heart, MessageCircle, Minus, Phone, Plus } from 'lucide-react';
import { api, bn, eff, pct, tk } from '../lib';
import { useApp } from '../ctx.jsx';
import { Img, ProductCard, Sample, Seo, Spinner } from '../ui.jsx';

export default function Product() {
  const { slug } = useParams();
  const nav = useNavigate();
  const { addToCart, toggleWish, user, settings: s } = useApp();
  const [d, setD] = useState(null), [err, setErr] = useState(''), [vi, setVi] = useState(0), [im, setIm] = useState(0), [qty, setQty] = useState(1);
  useEffect(() => { setD(null); setErr(''); setVi(0); setIm(0); setQty(1); api('/products/' + slug).then(setD).catch((e) => setErr(e.message)); }, [slug]);
  if (err) return <div className="wrap py-20 text-center"><Seo title="পণ্য পাওয়া যায়নি" noindex /><p>{err}</p><Link to="/shop" className="btn btn-primary mt-4">সব পণ্য দেখুন</Link></div>;
  if (!d) return <Spinner />;
  const { product: p, related } = d;
  const v = p.variants[vi];
  const off = pct(v);
  const liked = user?.wishlist?.includes(p._id);
  const heart = async () => { if (!user) return nav('/account'); try { await toggleWish(p._id); } catch { /* ignore */ } };
  const ld = { '@context': 'https://schema.org', '@type': 'Product', name: p.name, image: p.images.map((u) => (u.startsWith('/') ? location.origin + u : u)), description: p.description, offers: { '@type': 'Offer', priceCurrency: 'BDT', price: eff(v), availability: v.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', url: location.href } };
  const wa = `https://wa.me/${s.whatsapp}?text=${encodeURIComponent(`আমি "${p.name}" (${v.label}) কিনতে চাই। ${location.href}`)}`;
  return (
    <div className="wrap py-6">
      <Seo title={p.name} desc={(p.description || p.name).slice(0, 155)} image={p.images[0]} jsonLd={ld} />
      <nav aria-label="breadcrumb" className="mb-4 text-sm text-ink/70"><Link to="/">হোম</Link> / <Link to="/shop">পণ্য</Link>{p.category && <> / <Link to={`/category/${p.category.slug}`}>{p.category.name}</Link></>}</nav>
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <Img src={p.images[im]} alt={p.name} className="aspect-square w-full rounded-2xl" />
          {p.images.length > 1 && <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">{p.images.map((u, i) => <button key={u} onClick={() => setIm(i)} aria-label={`ছবি ${bn(i + 1)}`} className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 ${i === im ? 'border-brand' : 'border-transparent'}`}><Img src={u} alt="" className="h-full w-full" /></button>)}</div>}
        </div>
        <div className="flex flex-col gap-3">
          <h1 className="text-3xl font-bold text-forest">{p.name} {p.isSample && <Sample />}</h1>
          {p.nameEn && <p className="text-ink/60">{p.nameEn}</p>}
          <div className="flex items-baseline gap-3"><b className="text-3xl text-brand">{tk(eff(v))}</b>{v.discountPrice > 0 && <><s className="text-ink/60">{tk(v.price)}</s><span className="rounded-full bg-sun px-2.5 py-0.5 text-sm font-bold text-[#1b1206]">{bn(off)}% ছাড়</span></>}</div>
          <p className={`text-sm font-semibold ${v.stock > 0 ? 'text-brand' : 'text-red-700'}`}>{v.stock > 0 ? `স্টকে আছে (${bn(v.stock)}টি)` : 'স্টক শেষ'}</p>
          <div role="radiogroup" aria-label="ওজন বা সাইজ" className="flex flex-wrap gap-2">
            {p.variants.map((x, i) => <button key={x._id} role="radio" aria-checked={i === vi} onClick={() => { setVi(i); setQty(1); }} className={`min-h-[44px] rounded-full border px-4 font-semibold ${i === vi ? 'border-forest bg-forest text-white' : 'border-forest/30 text-forest'}`}>{x.label}</button>)}
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center rounded-full border border-forest/30">
              <button onClick={() => setQty(Math.max(1, qty - 1))} aria-label="কমান" className="flex h-11 w-11 items-center justify-center"><Minus size={18} /></button>
              <span className="w-8 text-center font-bold" aria-live="polite">{bn(qty)}</span>
              <button onClick={() => setQty(Math.min(v.stock || 1, qty + 1))} aria-label="বাড়ান" className="flex h-11 w-11 items-center justify-center"><Plus size={18} /></button>
            </div>
            <button onClick={heart} aria-label="উইশলিস্ট" className="flex h-11 w-11 items-center justify-center rounded-full border border-forest/30 text-forest"><Heart fill={liked ? '#E98224' : 'none'} color={liked ? '#E98224' : 'currentColor'} /></button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button disabled={v.stock < 1} onClick={() => addToCart(p, v, qty)} className="btn btn-ghost">কার্টে যোগ করুন</button>
            <button disabled={v.stock < 1} onClick={() => { addToCart(p, v, qty); nav('/checkout'); }} className="btn btn-primary">এখনই কিনুন</button>
            <a href={wa} className="btn btn-ghost"><MessageCircle size={18} />WhatsApp</a>
            <a href={`tel:${s.phone}`} className="btn btn-ghost"><Phone size={18} />কল করুন</a>
          </div>
          {p.description && <section><h2 className="mt-3 text-lg font-bold text-forest">বিবরণ</h2><p className="whitespace-pre-line">{p.description}</p></section>}
          {p.ingredients && <section><h2 className="mt-3 text-lg font-bold text-forest">উপাদান</h2><p className="whitespace-pre-line">{p.ingredients}</p></section>}
        </div>
      </div>
      {related.length > 0 && <section className="mt-12"><h2 className="h2 mb-4">সম্পর্কিত পণ্য</h2><div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">{related.map((x) => <ProductCard key={x._id} p={x} />)}</div></section>}
    </div>
  );
}
