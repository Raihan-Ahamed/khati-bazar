import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { api, bn } from '../lib';
import { Img, Pager, ProductCard, Seo, Spinner } from '../ui.jsx';

export function Categories() {
  const [c, setC] = useState(null);
  useEffect(() => { api('/categories').then(setC); }, []);
  return (
    <div className="wrap py-6"><Seo title="ক্যাটাগরি" /><h1 className="h2 mb-4">সব ক্যাটাগরি</h1>
      {!c ? <Spinner /> : <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{c.map((x) => <Link key={x._id} to={`/category/${x.slug}`} className="card overflow-hidden text-center font-semibold text-forest"><Img src={x.image} alt={x.name} className="aspect-square w-full" /><span className="block p-3">{x.name}</span></Link>)}</div>}
    </div>
  );
}

export default function Shop({ offer }) {
  const { slug } = useParams();
  const [sp, setSp] = useSearchParams();
  const [cats, setCats] = useState([]);
  const [data, setData] = useState(null);
  const q = sp.get('q') || '', sort = sp.get('sort') || 'newest', page = Number(sp.get('page')) || 1;
  useEffect(() => { api('/categories').then(setCats).catch(() => {}); }, []);
  useEffect(() => {
    setData(null);
    const p = new URLSearchParams({ sort, page, limit: 12 });
    if (q) p.set('q', q);
    if (slug) p.set('category', slug);
    if (offer) p.set('offer', 1);
    api('/products?' + p).then(setData).catch(() => setData({ items: [], pages: 0, total: 0 }));
  }, [q, sort, page, slug, offer]);
  const upd = (k, v) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); if (k !== 'page') n.delete('page'); setSp(n); };
  const cat = cats.find((c) => c.slug === slug);
  const title = offer ? 'স্পেশাল অফার' : cat ? cat.name : q ? `"${q}" এর ফলাফল` : 'সব পণ্য';
  return (
    <div className="wrap py-6">
      <Seo title={title} desc={cat ? `${cat.name} – ফরিদপুরের খাঁটি বাজার থেকে অনলাইনে কিনুন` : undefined} image={cat?.image} noindex={!!q} />
      <h1 className="h2">{title}</h1>
      <div className="mt-4 flex flex-wrap gap-3">
        <label className="relative min-w-[200px] flex-1"><span className="sr-only">পণ্য খুঁজুন</span><Search size={18} className="absolute left-3 top-3.5 text-forest/60" />
          <input autoFocus={sp.get('focus') === '1'} defaultValue={q} key={q} onKeyDown={(e) => e.key === 'Enter' && upd('q', e.target.value.trim())} className="input pl-10" placeholder="পণ্যের নাম লিখে Enter চাপুন" /></label>
        <select aria-label="সাজান" value={sort} onChange={(e) => upd('sort', e.target.value)} className="input w-auto">
          <option value="newest">নতুন আগে</option><option value="price_asc">দাম: কম থেকে বেশি</option><option value="price_desc">দাম: বেশি থেকে কম</option><option value="best">সবচেয়ে বেশি বিক্রি</option>
        </select>
      </div>
      <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
        <Link to="/shop" className={`whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold ${!slug && !offer ? 'border-forest bg-forest text-white' : 'border-forest/30 text-forest'}`}>সব</Link>
        {cats.map((c) => <Link key={c._id} to={`/category/${c.slug}`} className={`whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold ${slug === c.slug ? 'border-forest bg-forest text-white' : 'border-forest/30 text-forest'}`}>{c.name}</Link>)}
      </div>
      {!data ? <Spinner /> : data.items.length === 0 ? <p className="py-16 text-center text-ink/70">কোনো পণ্য পাওয়া যায়নি।</p> : (
        <>
          <p className="mt-4 text-sm text-ink/70">মোট {bn(data.total)}টি পণ্য</p>
          <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">{data.items.map((p) => <ProductCard key={p._id} p={p} />)}</div>
          <Pager page={data.page} pages={data.pages} onPage={(n) => upd('page', n)} />
        </>
      )}
    </div>
  );
}
