import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getToken } from './lib';
const Ctx = createContext();
export const useApp = () => useContext(Ctx);
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };

export function AppProvider({ children }) {
  const [settings, setSettings] = useState({});
  const [user, setUser] = useState(null);
  const [cart, setCart] = useState(() => load('kb_cart', []));
  const [coupon, setCoupon] = useState(() => load('kb_coupon', null));
  const [toast, setToast] = useState('');

  useEffect(() => { api('/settings').then(setSettings).catch(() => {}); }, []);
  useEffect(() => { if (getToken()) api('/auth/me').then(setUser).catch(() => localStorage.removeItem('kb_token')); }, []);
  useEffect(() => localStorage.setItem('kb_cart', JSON.stringify(cart)), [cart]);
  useEffect(() => localStorage.setItem('kb_coupon', JSON.stringify(coupon)), [coupon]);

  const say = useCallback((m) => { setToast(m); setTimeout(() => setToast(''), 2200); }, []);
  const addToCart = (p, v, qty = 1) => {
    if (!v || v.stock < 1) return say('স্টকে নেই');
    setCart((c) => {
      const i = c.findIndex((x) => x.variantId === v._id);
      if (i >= 0) { const n = [...c]; n[i] = { ...n[i], qty: Math.min(n[i].qty + qty, v.stock), stock: v.stock }; return n; }
      return [...c, { productId: p._id, slug: p.slug, name: p.name, image: p.images[0] || '', variantId: v._id, variantLabel: v.label, price: v.discountPrice || v.price, qty: Math.min(qty, v.stock), stock: v.stock }];
    });
    say('কার্টে যোগ হয়েছে');
  };
  const setQty = (variantId, qty) => setCart((c) => c.map((x) => (x.variantId === variantId ? { ...x, qty: Math.max(1, Math.min(qty, x.stock)) } : x)));
  const removeItem = (variantId) => setCart((c) => c.filter((x) => x.variantId !== variantId));
  const clearCart = () => { setCart([]); setCoupon(null); };
  const login = (token, u) => { localStorage.setItem('kb_token', token); setUser(u); };
  const logout = () => { localStorage.removeItem('kb_token'); setUser(null); };
  const toggleWish = async (id) => {
    const r = await api('/me/wishlist/' + id, { method: 'POST' });
    setUser((u) => ({ ...u, wishlist: r.wishlist }));
    say(r.wishlist.includes(id) ? 'উইশলিস্টে রাখা হয়েছে' : 'উইশলিস্ট থেকে সরানো হয়েছে');
  };
  const subtotal = cart.reduce((a, i) => a + i.price * i.qty, 0);
  return (
    <Ctx.Provider value={{ settings, setSettings, user, setUser, cart, addToCart, setQty, removeItem, clearCart, coupon, setCoupon, subtotal, login, logout, toggleWish, toast, say }}>
      {children}
    </Ctx.Provider>
  );
}
