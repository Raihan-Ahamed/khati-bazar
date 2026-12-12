import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { api } from '../lib';
import { Img } from '../ui.jsx';

export function Upload({ onDone }) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const pick = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setBusy(true); setErr('');
    try { const fd = new FormData(); fd.append('image', file); const r = await api('/admin/upload', { method: 'POST', form: fd }); onDone(r.url); } catch (x) { setErr(x.message); } finally { setBusy(false); e.target.value = ''; }
  };
  return <div><label className="btn btn-ghost cursor-pointer"><input type="file" accept="image/*" hidden onChange={pick} />{busy ? 'আপলোড হচ্ছে…' : 'ছবি আপলোড'}</label>{err && <p className="mt-1 text-sm text-red-700">{err}</p>}</div>;
}

export const Field = ({ label, children }) => <label className="flex flex-col gap-1 text-sm font-semibold text-forest">{label}{children}</label>;

export default function Crud({ endpoint, title, fields, cols, defaults = {} }) {
  const [rows, setRows] = useState([]), [ed, setEd] = useState(null), [err, setErr] = useState('');
  const load = () => api('/admin/' + endpoint).then(setRows);
  useEffect(() => { load(); }, [endpoint]);
  const save = async (e) => {
    e.preventDefault(); setErr('');
    try {
      const body = {}; fields.forEach((f) => { let v = ed[f.k]; if (f.t === 'number') v = Number(v) || 0; body[f.k] = v; });
      await api(`/admin/${endpoint}${ed._id ? '/' + ed._id : ''}`, { method: ed._id ? 'PUT' : 'POST', body });
      setEd(null); load();
    } catch (x) { setErr(x.message); }
  };
  const del = async (r) => { if (!confirm('মুছে ফেলবেন?')) return; try { await api(`/admin/${endpoint}/${r._id}`, { method: 'DELETE' }); load(); } catch (x) { alert(x.message); } };
  return (
    <div>
      <div className="mb-4 flex items-center justify-between"><h1 className="h2">{title}</h1><button onClick={() => setEd({ ...defaults })} className="btn btn-primary"><Plus size={18} />নতুন</button></div>
      {ed && (
        <form onSubmit={save} className="card mb-5 grid gap-3 p-4 md:grid-cols-2">
          {fields.map((f) => (
            <Field key={f.k} label={f.l}>
              {f.t === 'textarea' ? <textarea className="input min-h-[80px] py-2" value={ed[f.k] || ''} onChange={(e) => setEd({ ...ed, [f.k]: e.target.value })} />
                : f.t === 'checkbox' ? <input type="checkbox" className="h-6 w-6" checked={!!ed[f.k]} onChange={(e) => setEd({ ...ed, [f.k]: e.target.checked })} />
                : f.t === 'select' ? <select className="input" value={ed[f.k] || ''} onChange={(e) => setEd({ ...ed, [f.k]: e.target.value })}>{f.opts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
                : f.t === 'image' ? <div className="flex items-center gap-3"><Img src={ed[f.k]} alt="" className="h-16 w-16 rounded-xl" /><Upload onDone={(u) => setEd({ ...ed, [f.k]: u })} /></div>
                : <input required={f.req} type={f.t === 'number' ? 'number' : f.t === 'date' ? 'date' : 'text'} className="input" value={f.t === 'date' ? String(ed[f.k] || '').slice(0, 10) : ed[f.k] ?? ''} onChange={(e) => setEd({ ...ed, [f.k]: e.target.value })} />}
            </Field>
          ))}
          {err && <p role="alert" className="text-sm text-red-700 md:col-span-2">{err}</p>}
          <div className="flex gap-2 md:col-span-2"><button className="btn btn-primary">সেভ করুন</button><button type="button" onClick={() => setEd(null)} className="btn btn-ghost">বাতিল</button></div>
        </form>
      )}
      <div className="flex flex-col gap-2">
        {rows.length === 0 && <p className="py-8 text-center text-ink/60">কিছু নেই।</p>}
        {rows.map((r) => (
          <div key={r._id} className="card flex items-center gap-3 p-3">
            {cols.includes('image') && <Img src={r.image} alt="" className="h-14 w-14 shrink-0 rounded-xl" />}
            <div className="min-w-0 flex-1">{cols.filter((c) => c !== 'image').map((c, i) => <p key={c} className={`truncate ${i === 0 ? 'font-semibold' : 'text-sm text-ink/70'}`}>{String(r[c] ?? '')}</p>)}{r.isSample && <span className="text-xs font-semibold text-[#7a4208]">নমুনা</span>}{r.active === false && <span className="ml-2 text-xs text-red-700">বন্ধ</span>}</div>
            <button onClick={() => setEd(r)} aria-label="এডিট" className="flex h-11 w-11 items-center justify-center text-forest"><Pencil size={20} /></button>
            <button onClick={() => del(r)} aria-label="মুছুন" className="flex h-11 w-11 items-center justify-center text-red-700"><Trash2 size={20} /></button>
          </div>
        ))}
      </div>
    </div>
  );
}
