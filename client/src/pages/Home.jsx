import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgePercent, Leaf, MessageCircle, Phone, ShieldCheck, Smile, Star, Truck } from 'lucide-react';
import { api } from '../lib';
import { useApp } from '../ctx.jsx';
import { Img, ProductCard, Sample, Seo, Spinner } from '../ui.jsx';

function Hero({ banners }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (banners.length < 2) return undefined;
    const t = setInterval(() => setI((x) => (x + 1) % banners.length), 5000);
    return () => clearInterval(t);
  }, [banners.length]);
  if (!banners.length) return null;
  const b = banners[i % banners.length];
  return (
    <section className="bg-forest" aria-roledescription="carousel" aria-label="অফার স্লাইডার">
      <div className="mx-auto grid max-w-6xl md:grid-cols-2">
        <div className="order-2 flex flex-col justify-center gap-3 p-6 text-white md:order-1 md:p-12">
          <span className="text-sm font-semibold text-[#F4B26A]">{b.subtitle}</span>
          <h2 className="text-3xl font-bold leading-tight md:text-5xl">{b.title}</h2>
          {b.titleEn && <p className="text-lg text-[#e6efe0]">{b.titleEn}</p>}
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <Link to={b.link || '/shop'} className="btn btn-sun">এখনই কিনুন · Shop Now</Link>
            <div className="flex">{banners.map((x, n) => (
              <button key={x._id} onClick={() => setI(n)} aria-label={`স্লাইড ${n + 1}`} className="flex h-11 w-7 items-center justify-center"><span className={`h-2.5 w-2.5 rounded-full ${n === i ? 'bg-sun' : 'bg-white/40'}`} /></button>
            ))}</div>
          </div>
        </div>
        <img src={b.image} alt={b.title} fetchPriority="high" className="order-1 h-60 w-full object-cover md:order-2 md:h-[420px]" />
      </div>
    </section>
  );
}
const Row = ({ title, items, to }) => (items?.length ? (
  <section className="wrap mt-10">
    <div className="mb-4 flex items-end justify-between"><h2 className="h2">{title}</h2>{to && <Link to={to} className="py-2 text-sm font-semibold text-brand">সব দেখুন</Link>}</div>
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">{items.map((p) => <ProductCard key={p._id} p={p} />)}</div>
  </section>
) : null);
const WHY = [[ShieldCheck, 'মানসম্মত পণ্য', 'খাঁটিতে আপস নয়'], [Truck, 'বিশ্বস্ত সার্ভিস', 'ফরিদপুরের ভেতরে ও বাইরে ডেলিভারি'], [Leaf, 'প্রাকৃতিক উপাদান', 'গুড়, মসলা, তেল ও ঘি'], [BadgePercent, 'সাশ্রয়ী দাম', 'সঠিক দামে সেরা মান'], [Smile, 'গ্রাহক সন্তুষ্টি', 'ফোন ও WhatsApp-এ সরাসরি যোগাযোগ']];

export default function Home() {
  const { settings: s } = useApp();
  const [d, setD] = useState(null);
  useEffect(() => {
    const L = (q) => api('/products?' + q).then((r) => r.items);
    Promise.all([api('/banners'), api('/categories'), L('featured=1&limit=8'), L('sort=newest&limit=8'), L('best=1&limit=8'), L('offer=1&limit=8'), api('/reviews')])
      .then(([banners, cats, featured, fresh, best, offers, reviews]) => setD({ banners, cats, featured, fresh, best, offers, reviews }))
      .catch(() => setD({ banners: [], cats: [], featured: [], fresh: [], best: [], offers: [], reviews: [] }));
  }, []);
  const ld = { '@context': 'https://schema.org', '@type': 'GroceryStore', name: s.shopName, url: location.origin, logo: location.origin + '/logo.jpg', telephone: s.phone, email: s.email, address: { '@type': 'PostalAddress', streetAddress: s.address, addressCountry: 'BD' } };
  if (!d) return <Spinner />;
  return (
    <>
      <Seo jsonLd={ld} />
      <h1 className="sr-only">{s.shopName} – {s.tagline}</h1>
      <Hero banners={d.banners} />
      <section className="wrap mt-10">
        <h2 className="h2 mb-4">ক্যাটাগরি অনুযায়ী কিনুন</h2>
        <div className="grid grid-cols-3 gap-3 md:grid-cols-6">
          {d.cats.map((c) => (
            <Link key={c._id} to={`/category/${c.slug}`} className="text-center font-semibold text-forest">
              <Img src={c.image} alt={c.name} className="aspect-square w-full rounded-2xl" /><span className="mt-1 block text-sm">{c.name}</span>
            </Link>
          ))}
        </div>
      </section>
      <Row title="ফিচার্ড পণ্য" items={d.featured} to="/shop" />
      <Row title="নতুন পণ্য" items={d.fresh} to="/shop?sort=newest" />
      <Row title="সবচেয়ে বেশি বিক্রি" items={d.best} to="/shop?sort=best" />
      <Row title="স্পেশাল অফার" items={d.offers} to="/offers" />
      <section className="mt-12 bg-white py-10">
        <div className="wrap"><h2 className="h2 mb-5">কেন খাঁটি বাজার</h2>
          <div className="grid grid-cols-2 gap-5 md:grid-cols-5">
            {WHY.map(([Icon, t, x]) => <div key={t} className="flex flex-col gap-1"><span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EAF3DD] text-brand"><Icon size={22} /></span><h3 className="font-bold text-forest">{t}</h3><p className="text-sm text-ink/70">{x}</p></div>)}
          </div></div>
      </section>
      {d.reviews.length > 0 && (
        <section className="wrap mt-10"><h2 className="h2 mb-4">গ্রাহকদের কথা</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {d.reviews.slice(0, 6).map((r) => (
              <figure key={r._id} className="card flex flex-col gap-2 p-5">
                <div className="flex items-center gap-1" role="img" aria-label={`৫ এর মধ্যে ${r.rating} তারা`}>{Array.from({ length: r.rating }, (_, i) => <Star key={i} size={16} fill="#E98224" color="#E98224" />)}{r.isSample && <span className="ml-2"><Sample /></span>}</div>
                <blockquote>{r.text}</blockquote><figcaption className="mt-auto text-sm font-semibold text-forest">{r.name}</figcaption>
              </figure>
            ))}
          </div></section>
      )}
      <section className="wrap mt-10">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-forest p-6 text-white">
          <div><h2 className="text-xl font-bold">{s.shopName}</h2><p className="text-sm text-[#cfe0c8]">{s.address}</p><p className="text-sm text-[#cfe0c8]">{s.phone} · {s.email}</p></div>
          <div className="flex flex-wrap gap-3"><a href={`https://wa.me/${s.whatsapp}`} className="btn bg-white text-forest"><MessageCircle size={18} />WhatsApp</a><a href={`tel:${s.phone}`} className="btn btn-sun"><Phone size={18} />কল করুন</a></div>
        </div>
      </section>
    </>
  );
}
