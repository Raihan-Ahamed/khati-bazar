import express from 'express';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import { v2 as cloudinary } from 'cloudinary';
import { User, Category, Product, Order, Coupon, Banner, Review, Setting, STATUSES } from './models.js';
import { getSettings, DEFAULTS, sign, auth, admin } from './lib.js';
import { HttpError, w, rand, normPhone, rx } from './util.js';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME, api_key: process.env.CLOUDINARY_API_KEY, api_secret: process.env.CLOUDINARY_API_SECRET,
});
const r = express.Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false, message: { message: 'অনেকবার চেষ্টা করেছেন, একটু পরে আবার দেখুন' } });
const orderLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false, message: { message: 'অনেকগুলো অর্ডার চেষ্টা হয়েছে, একটু পরে আবার দেখুন' } });
const pub = (u) => ({ _id: u._id, name: u.name, phone: u.phone, email: u.email, role: u.role, addresses: u.addresses, wishlist: u.wishlist });
const clean = ({ _id, __v, createdAt, updatedAt, ...rest }) => rest;

/* ---------- public catalog ---------- */
r.get('/settings', w(async (req, res) => {
  const s = await getSettings();
  res.json(s);
}));
r.get('/categories', w(async (req, res) => res.json(await Category.find().sort({ order: 1, createdAt: 1 }))));
r.get('/banners', w(async (req, res) => res.json(await Banner.find({ active: true }).sort({ order: 1, createdAt: -1 }))));
r.get('/reviews', w(async (req, res) => res.json(await Review.find({ active: true }).sort({ createdAt: -1 }).limit(12))));

r.get('/products', w(async (req, res) => {
  const { q, category, sort, featured, best, offer, page = 1, limit = 12 } = req.query;
  const f = { active: true };
  if (q) f.$or = [{ name: rx(q) }, { nameEn: rx(q) }];
  if (category) {
    const c = await Category.findOne({ slug: category });
    if (!c) return res.json({ items: [], total: 0, pages: 0, page: 1 });
    f.category = c._id;
  }
  if (featured) f.featured = true;
  if (best) f.bestSeller = true;
  if (offer) f['variants.discountPrice'] = { $gt: 0 };
  const order = { newest: { createdAt: -1 }, price_asc: { minPrice: 1 }, price_desc: { minPrice: -1 }, best: { sold: -1 } }[sort] || { createdAt: -1 };
  const lim = Math.min(Number(limit) || 12, 48), pg = Math.max(Number(page) || 1, 1);
  const [items, total] = await Promise.all([
    Product.find(f).populate('category', 'name slug').sort(order).skip((pg - 1) * lim).limit(lim),
    Product.countDocuments(f),
  ]);
  res.json({ items, total, pages: Math.ceil(total / lim), page: pg });
}));

r.get('/products/:slug', w(async (req, res) => {
  const p = await Product.findOne({ slug: req.params.slug, active: true }).populate('category', 'name slug');
  if (!p) throw new HttpError(404, 'পণ্যটি পাওয়া যায়নি');
  const related = await Product.find({ active: true, category: p.category?._id, _id: { $ne: p._id } }).limit(4);
  res.json({ product: p, related });
}));

/* ---------- coupons & orders ---------- */
async function useCoupon(code, subtotal) {
  if (!code) return { discount: 0 };
  const c = await Coupon.findOne({ code: String(code).trim().toUpperCase(), active: true });
  if (!c || (c.expiresAt && c.expiresAt < new Date())) throw new HttpError(400, 'কুপনটি সঠিক নয় বা মেয়াদ শেষ');
  if (subtotal < c.minOrder) throw new HttpError(400, `এই কুপনের জন্য কমপক্ষে ৳${c.minOrder} এর অর্ডার লাগবে`);
  const d = c.type === 'percent' ? Math.round((subtotal * c.value) / 100) : c.value;
  return { discount: Math.min(d, subtotal), code: c.code };
}
r.post('/coupons/check', w(async (req, res) => {
  const out = await useCoupon(req.body.code, Number(req.body.subtotal) || 0);
  res.json(out);
}));

r.post('/orders', orderLimiter, auth(false), w(async (req, res) => {
  const { items, customer: c = {}, paymentMethod, trxId, senderNumber, couponCode } = req.body;
  if (!Array.isArray(items) || !items.length) throw new HttpError(400, 'কার্ট খালি');
  const phone = normPhone(c.phone);
  if (!String(c.name || '').trim() || !phone || !c.district || !String(c.address || '').trim())
    throw new HttpError(400, 'নাম, সঠিক ফোন নম্বর, জেলা ও পুরো ঠিকানা দিন');
  const method = ['cod', 'bkash', 'nagad'].includes(paymentMethod) ? paymentMethod : 'cod';
  if (method !== 'cod' && !String(trxId || '').trim()) throw new HttpError(400, 'পেমেন্টের TrxID দিন');
  const s = await getSettings();

  const lines = [];
  for (const it of items.slice(0, 50)) {
    const qty = Math.max(1, Math.min(Number(it.qty) || 1, 50));
    const p = await Product.findOne({ _id: it.productId, active: true });
    const v = p?.variants.id(it.variantId);
    if (!p || !v) throw new HttpError(400, 'কার্টের একটি পণ্য আর পাওয়া যাচ্ছে না');
    if (v.stock < qty) throw new HttpError(400, `${p.name} (${v.label}) স্টকে মাত্র ${v.stock}টি আছে`);
    lines.push({ product: p._id, variantId: v._id, name: p.name, variantLabel: v.label, price: v.discountPrice || v.price, qty, image: p.images[0] || '' });
  }
  const subtotal = lines.reduce((a, l) => a + l.price * l.qty, 0);
  const { discount, code } = await useCoupon(couponCode, subtotal);
  const deliveryCharge = c.district === s.insideDistrict ? s.deliveryInside : s.deliveryOutside;
  const total = subtotal - discount + deliveryCharge;

  const done = [];
  try {
    for (const l of lines) {
      const u = await Product.updateOne(
        { _id: l.product, variants: { $elemMatch: { _id: l.variantId, stock: { $gte: l.qty } } } },
        { $inc: { 'variants.$.stock': -l.qty, sold: l.qty } });
      if (!u.modifiedCount) throw new HttpError(409, `${l.name} (${l.variantLabel}) এখন স্টকে নেই`);
      done.push(l);
    }
    const d = new Date();
    const orderId = `FKB${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}${rand(4).toUpperCase()}`;
    const order = await Order.create({
      orderId, user: req.user?._id,
      customer: { name: c.name.trim(), phone, email: c.email || '', district: c.district, area: c.area || '', address: c.address.trim(), notes: c.notes || '' },
      items: lines, subtotal, discount, couponCode: code, deliveryCharge, total,
      payment: { method, trxId: method === 'cod' ? '' : String(trxId).trim(), senderNumber: method === 'cod' ? '' : String(senderNumber || '').trim() },
      history: [{ status: 'pending' }],
    });
    res.status(201).json({ orderId: order.orderId, total, deliveryCharge, discount, method });
  } catch (e) {
    for (const l of done) await Product.updateOne({ _id: l.product, 'variants._id': l.variantId }, { $inc: { 'variants.$.stock': l.qty, sold: -l.qty } });
    throw e;
  }
}));

r.get('/orders/track', w(async (req, res) => {
  const o = await Order.findOne({ orderId: String(req.query.orderId || '').trim().toUpperCase(), 'customer.phone': normPhone(req.query.phone) || '-' });
  if (!o) throw new HttpError(404, 'এই অর্ডার আইডি ও ফোন নম্বরে কোনো অর্ডার পাওয়া যায়নি');
  res.json(o);
}));

/* ---------- auth & customer panel ---------- */
r.post('/auth/register', authLimiter, w(async (req, res) => {
  const { name, phone, email, password } = req.body;
  const p = normPhone(phone);
  if (!String(name || '').trim() || !p || String(password || '').length < 6) throw new HttpError(400, 'নাম, সঠিক ফোন নম্বর ও কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড দিন');
  if (await User.exists({ phone: p })) throw new HttpError(409, 'এই নম্বরে আগেই অ্যাকাউন্ট আছে, লগইন করুন');
  const u = await User.create({ name: name.trim(), phone: p, email: email || undefined, password: await bcrypt.hash(password, 10) });
  res.status(201).json({ token: sign(u), user: pub(u) });
}));
r.post('/auth/login', authLimiter, w(async (req, res) => {
  const login = String(req.body.login || '').trim();
  const u = login && await User.findOne({ $or: [{ phone: normPhone(login) || '-' }, { email: login.toLowerCase() }] }).select('+password');
  if (!u || !(await bcrypt.compare(String(req.body.password || ''), u.password))) throw new HttpError(401, 'ফোন/ইমেইল বা পাসওয়ার্ড ভুল');
  res.json({ token: sign(u), user: pub(u) });
}));
r.get('/auth/me', auth(), (req, res) => res.json(pub(req.user)));
r.put('/me', auth(), w(async (req, res) => {
  if (req.body.name?.trim()) req.user.name = req.body.name.trim();
  req.user.email = req.body.email || undefined;
  await req.user.save();
  res.json(pub(req.user));
}));
r.post('/me/addresses', auth(), w(async (req, res) => {
  const { label, district, area, address } = req.body;
  if (!district || !String(address || '').trim()) throw new HttpError(400, 'জেলা ও ঠিকানা দিন');
  req.user.addresses.push({ label, district, area, address });
  await req.user.save();
  res.json(pub(req.user));
}));
r.delete('/me/addresses/:id', auth(), w(async (req, res) => {
  req.user.addresses.pull(req.params.id);
  await req.user.save();
  res.json(pub(req.user));
}));
r.get('/me/wishlist', auth(), w(async (req, res) => res.json(await Product.find({ _id: { $in: req.user.wishlist }, active: true }))));
r.post('/me/wishlist/:id', auth(), w(async (req, res) => {
  const id = String(req.params.id);
  const has = req.user.wishlist.some((x) => String(x) === id);
  if (has) req.user.wishlist.pull(id); else req.user.wishlist.push(id);
  await req.user.save();
  res.json({ wishlist: req.user.wishlist });
}));
r.get('/me/orders', auth(), w(async (req, res) => res.json(await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50))));

/* ---------- admin ---------- */
const a = express.Router();
r.use('/admin', auth(), admin, a);

const crud = (Model, sort = { createdAt: -1 }, beforeDelete) => {
  const x = express.Router();
  x.get('/', w(async (req, res) => res.json(await Model.find().sort(sort))));
  x.post('/', w(async (req, res) => res.status(201).json(await Model.create(clean(req.body)))));
  x.put('/:id', w(async (req, res) => {
    const d = await Model.findById(req.params.id);
    if (!d) throw new HttpError(404, 'পাওয়া যায়নি');
    d.set(clean(req.body));
    await d.save();
    res.json(d);
  }));
  x.delete('/:id', w(async (req, res) => {
    if (beforeDelete) await beforeDelete(req.params.id);
    await Model.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  }));
  return x;
};
a.use('/categories', crud(Category, { order: 1, createdAt: 1 }, async (id) => {
  if (await Product.exists({ category: id })) throw new HttpError(400, 'এই ক্যাটাগরিতে পণ্য আছে, আগে পণ্যগুলো সরান বা অন্য ক্যাটাগরিতে নিন');
}));
a.use('/banners', crud(Banner, { order: 1, createdAt: -1 }));
a.use('/reviews', crud(Review));
a.use('/coupons', crud(Coupon));

a.get('/products', w(async (req, res) => {
  const f = req.query.q ? { $or: [{ name: rx(req.query.q) }, { nameEn: rx(req.query.q) }] } : {};
  res.json(await Product.find(f).populate('category', 'name').sort({ createdAt: -1 }).limit(300));
}));
a.post('/products', w(async (req, res) => res.status(201).json(await Product.create(clean(req.body)))));
a.put('/products/:id', w(async (req, res) => {
  const p = await Product.findById(req.params.id);
  if (!p) throw new HttpError(404, 'পণ্য পাওয়া যায়নি');
  const body = clean(req.body); delete body.slug; delete body.sold;
  p.set(body);
  await p.save();
  res.json(p);
}));
a.delete('/products/:id', w(async (req, res) => { await Product.findByIdAndDelete(req.params.id); res.json({ ok: true }); }));

a.get('/orders', w(async (req, res) => {
  const { status, q, page = 1 } = req.query;
  const f = {};
  if (status) f.status = status;
  if (q) f.$or = [{ orderId: String(q).trim().toUpperCase() }, { 'customer.phone': normPhone(q) || '-' }];
  const lim = 20, pg = Math.max(Number(page) || 1, 1);
  const [items, total] = await Promise.all([Order.find(f).sort({ createdAt: -1 }).skip((pg - 1) * lim).limit(lim), Order.countDocuments(f)]);
  res.json({ items, total, pages: Math.ceil(total / lim), page: pg });
}));
a.put('/orders/:id/status', w(async (req, res) => {
  const { status } = req.body;
  if (!STATUSES.includes(status)) throw new HttpError(400, 'ভুল স্ট্যাটাস');
  const o = await Order.findById(req.params.id);
  if (!o) throw new HttpError(404, 'অর্ডার পাওয়া যায়নি');
  if (o.status === 'cancelled') throw new HttpError(400, 'বাতিল অর্ডার আর বদলানো যায় না');
  if (status === 'cancelled') {
    for (const l of o.items) await Product.updateOne({ _id: l.product, 'variants._id': l.variantId }, { $inc: { 'variants.$.stock': l.qty, sold: -l.qty } });
  }
  if (status === 'delivered') o.payment.status = 'paid';
  o.status = status;
  o.history.push({ status });
  await o.save();
  res.json(o);
}));
a.put('/orders/:id/payment', w(async (req, res) => {
  const o = await Order.findById(req.params.id);
  if (!o) throw new HttpError(404, 'অর্ডার পাওয়া যায়নি');
  o.payment.status = req.body.status === 'paid' ? 'paid' : 'unpaid';
  await o.save();
  res.json(o);
}));

a.get('/stats', w(async (req, res) => {
  const [products, customers, byStatus, sales, samples] = await Promise.all([
    Product.countDocuments(), User.countDocuments({ role: 'customer' }),
    Order.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    Order.aggregate([{ $match: { status: { $ne: 'cancelled' } } }, { $group: { _id: null, t: { $sum: '$total' } } }]),
    Promise.all([Product, Banner, Review].map((M) => M.countDocuments({ isSample: true }))),
  ]);
  const st = Object.fromEntries(byStatus.map((x) => [x._id, x.n]));
  res.json({
    products, customers, orders: Object.values(st).reduce((x, y) => x + y, 0), sales: sales[0]?.t || 0,
    pending: st.pending || 0, confirmed: st.confirmed || 0, delivered: st.delivered || 0, cancelled: st.cancelled || 0,
    sampleCount: samples.reduce((x, y) => x + y, 0),
  });
}));
a.delete('/sample-data', w(async (req, res) => {
  const out = await Promise.all([Product, Banner, Review].map((M) => M.deleteMany({ isSample: true })));
  res.json({ deleted: out.reduce((x, y) => x + y.deletedCount, 0) });
}));

a.put('/settings', w(async (req, res) => {
  const v = await getSettings();
  for (const k of Object.keys(DEFAULTS)) {
    if (k in req.body) v[k] = typeof DEFAULTS[k] === 'number' ? Number(req.body[k]) || 0 : String(req.body[k] ?? '').trim();
  }
  await Setting.findOneAndUpdate({ key: 'site' }, { value: v }, { upsert: true });
  res.json(v);
}));

const up = multer({
  storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, f, cb) => (/^image\/(jpe?g|png|webp)$/.test(f.mimetype) ? cb(null, true) : cb(new HttpError(400, 'শুধু JPG, PNG বা WebP ছবি দিন'))),
});
a.post('/upload', up.single('image'), w(async (req, res) => {
  if (!process.env.CLOUDINARY_CLOUD_NAME) throw new HttpError(503, 'Cloudinary সেট করা নেই। server/.env ফাইল দেখুন।');
  if (!req.file) throw new HttpError(400, 'ছবি দিন');
  const out = await new Promise((ok, no) => cloudinary.uploader
    .upload_stream({ folder: 'khati-bazar', resource_type: 'image', transformation: [{ width: 1400, crop: 'limit', quality: 'auto', fetch_format: 'auto' }] }, (e, x) => (e ? no(e) : ok(x)))
    .end(req.file.buffer));
  res.json({ url: out.secure_url });
}));

r.use((req, res, next) => next(new HttpError(404, 'পাওয়া যায়নি')));
// eslint-disable-next-line no-unused-vars
r.use((err, req, res, next) => {
  if (err.name === 'ValidationError') return res.status(400).json({ message: Object.values(err.errors).map((e) => e.message).join(', ') });
  if (err.name === 'CastError') return res.status(400).json({ message: 'ভুল তথ্য দেওয়া হয়েছে' });
  if (err.code === 11000) return res.status(409).json({ message: 'এটি আগেই আছে' });
  if (err.name === 'MulterError') return res.status(400).json({ message: 'ছবি ৫MB এর বেশি হতে পারবে না' });
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ message: status === 500 ? 'সার্ভারে সমস্যা হয়েছে' : err.message });
});
export default r;
