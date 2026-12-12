const D = '০১২৩৪৫৬৭৮৯';
export const bn = (n) => String(n ?? '').replace(/\d/g, (d) => D[d]);
export const tk = (n) => '৳' + bn(Math.round(n || 0));
// Empty = same server (single deploy). Set VITE_API_URL when the API runs on another domain (e.g. Render).
const API = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '') + '/api';
export const getToken = () => localStorage.getItem('kb_token');
export async function api(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  const t = getToken();
  if (t) headers.Authorization = 'Bearer ' + t;
  if (body) headers['Content-Type'] = 'application/json';
  const res = await fetch(API + path, { method, headers, body: form || (body ? JSON.stringify(body) : undefined) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'কিছু একটা সমস্যা হয়েছে, আবার চেষ্টা করুন');
  return data;
}
export const eff = (v) => v.discountPrice || v.price;
export const cheapest = (p) => [...p.variants].sort((a, b) => eff(a) - eff(b)).find((v) => v.stock > 0) || p.variants[0];
export const pct = (v) => (v?.discountPrice ? Math.round((1 - v.discountPrice / v.price) * 100) : 0);
export const STATUS_BN = { pending: 'অপেক্ষমাণ', confirmed: 'কনফার্মড', processing: 'প্রসেসিং', shipped: 'শিপড', delivered: 'ডেলিভারড', cancelled: 'বাতিল' };
export const PAY_BN = { cod: 'ক্যাশ অন ডেলিভারি', bkash: 'বিকাশ', nagad: 'নগদ' };
export const DISTRICTS = ['ঢাকা','গাজীপুর','নারায়ণগঞ্জ','নরসিংদী','মানিকগঞ্জ','মুন্সীগঞ্জ','কিশোরগঞ্জ','টাঙ্গাইল','ফরিদপুর','গোপালগঞ্জ','মাদারীপুর','রাজবাড়ী','শরীয়তপুর','চট্টগ্রাম','কক্সবাজার','কুমিল্লা','ব্রাহ্মণবাড়িয়া','চাঁদপুর','ফেনী','নোয়াখালী','লক্ষ্মীপুর','খাগড়াছড়ি','রাঙ্গামাটি','বান্দরবান','রাজশাহী','নওগাঁ','নাটোর','চাঁপাইনবাবগঞ্জ','পাবনা','সিরাজগঞ্জ','বগুড়া','জয়পুরহাট','খুলনা','বাগেরহাট','সাতক্ষীরা','যশোর','ঝিনাইদহ','মাগুরা','নড়াইল','কুষ্টিয়া','চুয়াডাঙ্গা','মেহেরপুর','বরিশাল','ভোলা','পটুয়াখালী','পিরোজপুর','ঝালকাঠি','বরগুনা','সিলেট','মৌলভীবাজার','হবিগঞ্জ','সুনামগঞ্জ','রংপুর','দিনাজপুর','গাইবান্ধা','কুড়িগ্রাম','লালমনিরহাট','নীলফামারী','পঞ্চগড়','ঠাকুরগাঁও','ময়মনসিংহ','জামালপুর','নেত্রকোণা','শেরপুর'];
