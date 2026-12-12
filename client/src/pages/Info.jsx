import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useApp } from '../ctx.jsx';
import { Seo } from '../ui.jsx';

export function About() {
  const { settings: s } = useApp();
  return <div className="wrap max-w-3xl py-8"><Seo title="আমাদের কথা" desc={s.aboutText} /><h1 className="h2 mb-4">আমাদের কথা</h1><img src="/logo.jpg" alt={s.shopName} width="96" height="96" className="mb-4 h-24 w-24 rounded-full" /><p className="whitespace-pre-line text-lg">{s.aboutText}</p><p className="mt-4 font-semibold text-forest">{s.tagline}</p></div>;
}
export function Contact() {
  const { settings: s } = useApp();
  const row = 'card flex items-center gap-3 p-4';
  return (
    <div className="wrap max-w-2xl py-8"><Seo title="যোগাযোগ" desc={`${s.shopName} – ${s.address}, ফোন ${s.phone}`} /><h1 className="h2 mb-4">যোগাযোগ</h1>
      <div className="flex flex-col gap-3">
        <div className={row}><MapPin className="text-brand" />{s.address}</div>
        <a className={row} href={`tel:${s.phone}`}><Phone className="text-brand" />{s.phone}</a>
        <a className={row} href={`mailto:${s.email}`}><Mail className="text-brand" />{s.email}</a>
        <a className={row} href={`https://wa.me/${s.whatsapp}`}><MessageCircle className="text-brand" />WhatsApp-এ মেসেজ করুন</a>
        {s.facebook && <a className={row} href={s.facebook} target="_blank" rel="noopener noreferrer">Facebook পেজ</a>}
      </div></div>
  );
}
export function Policy({ kind }) {
  const { settings: s } = useApp();
  const t = kind === 'privacy' ? 'প্রাইভেসি পলিসি' : 'রিটার্ন ও রিফান্ড পলিসি';
  return <div className="wrap max-w-3xl py-8"><Seo title={t} /><h1 className="h2 mb-4">{t}</h1><p className="whitespace-pre-line">{kind === 'privacy' ? s.privacyText : s.refundText}</p></div>;
}
