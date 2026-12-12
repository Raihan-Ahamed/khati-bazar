import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Home, LayoutGrid, ShoppingCart, Search, User, Menu, X, Heart, Phone, Mail, MapPin, Facebook, Instagram, Youtube, MessageCircle, Leaf } from 'lucide-react';
import { useApp } from './ctx.jsx';
import { api, bn, cheapest, pct, tk } from './lib';

function meta(attr, key, val) {
  let m = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!m) { m = document.createElement('meta'); m.setAttribute(attr, key); document.head.appendChild(m); }
  m.setAttribute('content', val || '');
}
export function Seo({ title, desc, image, jsonLd, noindex }) {
  const { settings: s } = useApp();
  const loc = useLocation();
  useEffect(() => {
    const name = s.shopName || 'ফরিদপুরের খাঁটি বাজার';
    const t = title ? `${title} | ${name}` : `${name}${s.tagline ? ' – ' + s.tagline : ''}`;
    const d = desc || s.aboutText || s.tagline || '';
    const img = image ? (image.startsWith('/') ? location.origin + image : image) : location.origin + '/logo.jpg';
    const url = location.origin + loc.pathname;
    document.title = t;
    meta('name', 'description', d); meta('name', 'robots', noindex ? 'noindex,nofollow' : 'index,follow');
    meta('property', 'og:title', t); meta('property', 'og:description', d); meta('property', 'og:image', img); meta('property', 'og:url', url);
    let l = document.head.querySelector('link[rel=canonical]');
    if (!l) { l = document.createElement('link'); l.rel = 'canonical'; document.head.appendChild(l); }
    l.href = url;
    let j = document.getElementById('ld-page');
    if (jsonLd) {
      if (!j) { j = document.createElement('script'); j.type = 'application/ld+json'; j.id = 'ld-page'; document.head.appendChild(j); }
      j.textContent = JSON.stringify(jsonLd);
    } else if (j) j.remove();
  }, [title, desc, image, noindex, loc.pathname, s.shopName, s.tagline, s.aboutText, JSON.stringify(jsonLd)]);
  return null;
}

export const Spinner = () => <div className="py-20 text-center text-forest/70">লোড হচ্ছে…</div>;
export const Img = ({ src, alt, className = '' }) => src
  ? <img src={src} alt={alt || ''} loading="lazy" decoding="async" className={`object-cover ${className}`} />
  : <div role="img" aria-label={alt} className={`flex items-center justify-center bg-[#EAF3DD] text-brand/60 ${className}`}><Leaf size={28} /></div>;
export const Sample = () => <span className="rounded-full bg-sun/20 px-2 py-0.5 text-[11px] font-semibold text-[#7a4208]">নমুনা</span>;

export function Pager({ page, pages, onPage }) {
  if (pages < 2) return null;
  return (
    <div className="mt-8 flex flex-wrap justify-center gap-2">
      {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
        <button key={n} onClick={() => onPage(n)} aria-label={`পেজ ${bn(n)}`} aria-current={n === page} className={`h-11 min-w-[44px] rounded-full border px-3 font-semibold ${n === page ? 'border-forest bg-forest text-white' : 'border-forest/30 text-forest'}`}>{bn(n)}</button>
      ))}
    </div>
  );
}

export function ProductCard({ p }) {
  const { addToCart, toggleWish, user } = useApp();
  const nav = useNavigate();
  const v = cheapest(p);
  const out = !p.variants.some((x) => x.stock > 0);
  const off = pct(v);
  const liked = user?.wishlist?.includes(p._id);
  const heart = async () => { if (!user) return nav('/account'); try { await toggleWish(p._id); } catch { /* ignore */ } };
  return (
    <article className="card flex flex-col overflow-hidden">
      <div className="relative">
        <Link to={`/product/${p.slug}`}><Img src={p.images[0]} alt={p.name} className="aspect-square w-full" /></Link>
        {off > 0 && <span className="absolute left-2 top-2 rounded-full bg-sun px-2.5 py-0.5 text-xs font-bold text-[#1b1206]">{bn(off)}% ছাড়</span>}
        {p.isSample && <span className="absolute bottom-2 left-2"><Sample /></span>}
        <button onClick={heart} aria-label="উইশলিস্ট" className="absolute right-1.5 top-1.5 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-forest">
          <Heart size={20} fill={liked ? '#E98224' : 'none'} color={liked ? '#E98224' : 'currentColor'} />
        </button>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <Link to={`/product/${p.slug}`} className="font-semibold leading-snug">{p.name}</Link>
        {p.nameEn && <span className="text-xs text-ink/60">{p.nameEn}</span>}
        <span className="text-sm text-ink/70">{v.label} · {out ? 'স্টক শেষ' : 'স্টকে আছে'}</span>
        <div className="flex items-baseline gap-2"><b className="text-lg font-bold text-brand">{tk(v.discountPrice || v.price)}</b>{v.discountPrice > 0 && <s className="text-sm text-ink/60">{tk(v.price)}</s>}</div>
        {p.variants.length === 1 && !out
          ? <button onClick={() => addToCart(p, v)} className="btn btn-primary mt-auto w-full rounded-xl text-sm">কার্টে যোগ করুন</button>
          : <Link to={`/product/${p.slug}`} className="btn btn-ghost mt-auto w-full rounded-xl text-sm">{out ? 'বিস্তারিত' : 'অপশন দেখুন'}</Link>}
      </div>
    </article>
  );
}

export function Header() {
  const { settings: s, cart } = useApp();
  const [cats, setCats] = useState([]);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const nav = useNavigate();
  useEffect(() => { api('/categories').then(setCats).catch(() => {}); }, []);
  const count = cart.reduce((a, i) => a + i.qty, 0);
  const links = [['/', 'হোম'], ['/shop', 'সব পণ্য'], ...cats.map((c) => [`/category/${c.slug}`, c.name]), ['/offers', 'অফার'], ['/about', 'আমাদের কথা'], ['/contact', 'যোগাযোগ']];
  const go = (e) => { e.preventDefault(); nav('/shop?q=' + encodeURIComponent(q.trim())); setOpen(false); };
  const lk = ({ isActive }) => `whitespace-nowrap py-3 text-[15px] font-medium ${isActive ? 'text-brand' : 'text-forest'}`;
  return (
    <header className="sticky top-0 z-30 bg-white shadow-sm">
      {s.announcement && <div className="bg-forest px-4 py-1.5 text-center text-[13px] text-white">{s.announcement}</div>}
      <div className="wrap flex flex-wrap items-center gap-x-3 gap-y-2 py-2">
        <button onClick={() => setOpen(true)} aria-label="মেনু" className="flex h-11 w-11 items-center justify-center text-forest lg:hidden"><Menu /></button>
        <Link to="/" className="flex items-center gap-2"><img src="/logo.jpg" alt={s.shopName || 'ফরিদপুরের খাঁটি বাজার'} width="48" height="48" className="h-12 w-12 rounded-full" /><span className="hidden text-lg font-bold text-forest sm:block">{s.shopName}</span></Link>
        <form onSubmit={go} role="search" className="order-last flex w-full md:order-none md:max-w-md md:flex-1">
          <label className="sr-only" htmlFor="hs">পণ্য খুঁজুন</label>
          <input id="hs" value={q} onChange={(e) => setQ(e.target.value)} className="input rounded-r-none rounded-l-full" placeholder="পণ্য খুঁজুন…" />
          <button aria-label="খুঁজুন" className="flex min-h-[44px] w-12 items-center justify-center rounded-r-full bg-forest text-white"><Search size={20} /></button>
        </form>
        <div className="ml-auto flex items-center">
          <Link to="/account" aria-label="অ্যাকাউন্ট" className="flex h-11 w-11 items-center justify-center text-forest"><User /></Link>
          <Link to="/cart" aria-label="কার্ট" className="relative flex h-11 w-11 items-center justify-center text-forest"><ShoppingCart />
            {count > 0 && <span className="absolute right-0 top-0 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-sun px-1 text-xs font-bold text-[#1b1206]">{bn(count)}</span>}
          </Link>
        </div>
      </div>
      <nav aria-label="প্রধান মেনু" className="hidden border-t border-[#eadfc6] lg:block"><div className="wrap no-scrollbar flex gap-7 overflow-x-auto">{links.map(([to, t]) => <NavLink key={to} to={to} end={to === '/'} className={lk}>{t}</NavLink>)}</div></nav>
      {open && (
        <div className="fixed inset-0 z-50 bg-black/40" onClick={() => setOpen(false)}>
          <div className="h-full w-72 overflow-y-auto bg-white p-4" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex items-center justify-between"><b className="text-forest">{s.shopName}</b><button onClick={() => setOpen(false)} aria-label="বন্ধ করুন" className="flex h-11 w-11 items-center justify-center"><X /></button></div>
            {links.map(([to, t]) => <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)} className={(a) => lk(a) + ' block border-b border-[#f1e8d2]'}>{t}</NavLink>)}
          </div>
        </div>
      )}
    </header>
  );
}

export function BottomNav() {
  const { cart } = useApp();
  const count = cart.reduce((a, i) => a + i.qty, 0);
  const items = [['/', 'হোম', Home], ['/categories', 'ক্যাটাগরি', LayoutGrid], ['/cart', 'কার্ট', ShoppingCart], ['/shop?focus=1', 'সার্চ', Search], ['/account', 'অ্যাকাউন্ট', User]];
  return (
    <nav aria-label="নিচের মেনু" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[#eadfc6] bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
      {items.map(([to, t, Icon]) => (
        <NavLink key={t} to={to} end className={({ isActive }) => `relative flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-xs font-medium ${isActive && to !== '/shop?focus=1' ? 'text-brand' : 'text-forest'}`}>
          <Icon size={22} />{t}
          {t === 'কার্ট' && count > 0 && <span className="absolute right-[26%] top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-sun px-1 text-[10px] font-bold text-[#1b1206]">{bn(count)}</span>}
        </NavLink>
      ))}
    </nav>
  );
}

export function Footer() {
  const { settings: s } = useApp();
  const [cats, setCats] = useState([]);
  useEffect(() => { api('/categories').then(setCats).catch(() => {}); }, []);
  const L = ({ to, children }) => <Link to={to} className="block py-1 text-[#cfe0c8] hover:text-white">{children}</Link>;
  const soc = [[s.facebook, Facebook, 'Facebook'], [s.instagram, Instagram, 'Instagram'], [s.youtube, Youtube, 'YouTube']].filter((x) => x[0]);
  return (
    <footer className="mt-12 bg-[#0c2a11] text-sm text-[#cfe0c8]">
      <div className="wrap grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div><img src="/logo.jpg" alt={s.shopName} width="64" height="64" className="mb-3 h-16 w-16 rounded-full" /><p>{s.aboutText}</p>
          <div className="mt-3 flex gap-1">{soc.map(([u, Icon, n]) => <a key={n} href={u} target="_blank" rel="noopener noreferrer" aria-label={n} className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white"><Icon size={20} /></a>)}</div></div>
        <div><h3 className="mb-2 font-bold text-white">দ্রুত লিংক</h3><L to="/">হোম</L><L to="/shop">সব পণ্য</L><L to="/offers">অফার</L><L to="/about">আমাদের কথা</L><L to="/contact">যোগাযোগ</L><L to="/track">অর্ডার ট্র্যাক</L></div>
        <div><h3 className="mb-2 font-bold text-white">ক্যাটাগরি</h3>{cats.map((c) => <L key={c._id} to={`/category/${c.slug}`}>{c.name}</L>)}</div>
        <div><h3 className="mb-2 font-bold text-white">যোগাযোগ</h3>
          <p className="flex gap-2 py-1"><MapPin size={16} className="mt-1 shrink-0" />{s.address}</p>
          <a href={`tel:${s.phone}`} className="flex gap-2 py-1"><Phone size={16} className="mt-1" />{bn(s.phone)}</a>
          <a href={`mailto:${s.email}`} className="flex gap-2 break-all py-1"><Mail size={16} className="mt-1 shrink-0" />{s.email}</a>
          <a href={`https://wa.me/${s.whatsapp}`} className="flex gap-2 py-1"><MessageCircle size={16} className="mt-1" />WhatsApp</a></div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs"><Link to="/privacy" className="mx-3 underline">প্রাইভেসি পলিসি</Link><Link to="/refund-policy" className="mx-3 underline">রিটার্ন ও রিফান্ড পলিসি</Link><p className="mt-2">© {s.shopName}</p></div>
    </footer>
  );
}
