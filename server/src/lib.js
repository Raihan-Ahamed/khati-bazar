import jwt from 'jsonwebtoken';
import { User, Setting } from './models.js';
import { HttpError } from './util.js';

export const DEFAULTS = {
  shopName: 'ফরিদপুরের খাঁটি বাজার', shopNameEn: "Faridpur'er Khati Bazar", tagline: 'সেরা মানের মসলা, সঠিক দামে',
  phone: '01608-684359', whatsapp: '8801608684359', email: 'faridpurerkhatibazar@gmail.com',
  address: 'সদরপুর, ফরিদপুর, বাংলাদেশ',
  announcement: 'ফরিদপুরের ভেতরে ও বাইরে ডেলিভারি · ক্যাশ অন ডেলিভারি, বিকাশ ও নগদ',
  facebook: 'https://www.facebook.com/share/1MhNu3UH27/', instagram: '', youtube: '',
  insideDistrict: 'ফরিদপুর', deliveryInside: 70, deliveryOutside: 120,
  bkashNumber: '01608684359', nagadNumber: '01608684359',
  aboutText: 'খাঁটি খেজুরের গুড়, মসলা, সরিষার তেল, ঘি ও প্রাকৃতিক খাবারের বিশ্বস্ত ঠিকানা। খাঁটিতে আপস নয়, স্বাদে বাংলার ঐতিহ্য।',
  privacyText: 'এই পেজের লেখা অ্যাডমিন প্যানেলের সেটিংস থেকে যোগ করুন।',
  refundText: 'এই পেজের লেখা অ্যাডমিন প্যানেলের সেটিংস থেকে যোগ করুন।',
};

export async function getSettings() {
  const doc = await Setting.findOne({ key: 'site' }).lean();
  return { ...DEFAULTS, ...(doc?.value || {}) };
}

export const sign = (u) => jwt.sign({ id: u._id }, process.env.JWT_SECRET, { expiresIn: '30d' });

export const auth = (required = true) => async (req, res, next) => {
  try {
    const h = req.headers.authorization || '';
    const t = h.startsWith('Bearer ') ? h.slice(7) : null;
    if (!t) return required ? next(new HttpError(401, 'লগইন করুন')) : next();
    const { id } = jwt.verify(t, process.env.JWT_SECRET);
    req.user = await User.findById(id);
    if (!req.user && required) return next(new HttpError(401, 'লগইন করুন'));
    next();
  } catch {
    required ? next(new HttpError(401, 'সেশন শেষ, আবার লগইন করুন')) : next();
  }
};
export const admin = (req, res, next) => (req.user?.role === 'admin' ? next() : next(new HttpError(403, 'অনুমতি নেই')));
