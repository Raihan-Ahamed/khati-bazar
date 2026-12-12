import mongoose from 'mongoose';
import { slugify, rand } from './util.js';
const { Schema, model } = mongoose;
const str = { type: String, default: '', trim: true };

async function uniqueSlug(M, doc, base, prefix) {
  const b = slugify(base);
  let slug = b || `${prefix}-${rand(5)}`;
  while (await M.exists({ slug, _id: { $ne: doc._id } })) slug = `${b || prefix}-${rand(4)}`;
  return slug;
}

export const User = model('User', new Schema({
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, unique: true },
  email: { type: String, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['customer', 'admin'], default: 'customer' },
  addresses: [{ label: String, district: String, area: String, address: String }],
  wishlist: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
}, { timestamps: true }));

const categorySchema = new Schema({
  name: { type: String, required: true, trim: true }, nameEn: str,
  slug: { type: String, unique: true }, image: str, order: { type: Number, default: 0 },
}, { timestamps: true });
categorySchema.pre('validate', async function () {
  if (!this.slug) this.slug = await uniqueSlug(this.constructor, this, this.nameEn, 'category');
});
export const Category = model('Category', categorySchema);

const variantSchema = new Schema({
  label: { type: String, required: true, trim: true },
  price: { type: Number, required: true, min: 0 },
  discountPrice: { type: Number, min: 0, default: 0 },
  stock: { type: Number, min: 0, default: 0 },
});
const productSchema = new Schema({
  name: { type: String, required: true, trim: true }, nameEn: str,
  slug: { type: String, unique: true },
  category: { type: Schema.Types.ObjectId, ref: 'Category' },
  description: str, ingredients: str, images: [String],
  variants: { type: [variantSchema], validate: [(v) => v.length > 0, 'কমপক্ষে একটি ওজন/সাইজ দিন'] },
  minPrice: Number, featured: Boolean, bestSeller: Boolean,
  active: { type: Boolean, default: true }, sold: { type: Number, default: 0 }, isSample: Boolean,
}, { timestamps: true });
productSchema.pre('validate', async function () {
  if (!this.slug) this.slug = await uniqueSlug(this.constructor, this, this.nameEn, 'product');
  for (const v of this.variants) if (!v.discountPrice || v.discountPrice >= v.price) v.discountPrice = 0;
  if (this.variants.length) this.minPrice = Math.min(...this.variants.map((v) => v.discountPrice || v.price));
});
export const Product = model('Product', productSchema);

export const STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
export const Order = model('Order', new Schema({
  orderId: { type: String, unique: true },
  user: { type: Schema.Types.ObjectId, ref: 'User' },
  customer: { name: String, phone: String, email: String, district: String, area: String, address: String, notes: String },
  items: [{ product: { type: Schema.Types.ObjectId, ref: 'Product' }, variantId: Schema.Types.ObjectId, name: String, variantLabel: String, price: Number, qty: Number, image: String }],
  subtotal: Number, discount: { type: Number, default: 0 }, couponCode: String, deliveryCharge: Number, total: Number,
  payment: {
    method: { type: String, enum: ['cod', 'bkash', 'nagad'], default: 'cod' },
    trxId: String, senderNumber: String,
    status: { type: String, enum: ['unpaid', 'paid'], default: 'unpaid' },
  },
  status: { type: String, enum: STATUSES, default: 'pending' },
  history: [{ status: String, at: { type: Date, default: Date.now } }],
}, { timestamps: true }));

export const Coupon = model('Coupon', new Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  type: { type: String, enum: ['percent', 'fixed'], default: 'percent' },
  value: { type: Number, required: true, min: 0 }, minOrder: { type: Number, default: 0 },
  expiresAt: Date, active: { type: Boolean, default: true },
}, { timestamps: true }));

export const Banner = model('Banner', new Schema({
  title: str, titleEn: str, subtitle: str, image: { type: String, required: true }, link: str,
  order: { type: Number, default: 0 }, active: { type: Boolean, default: true }, isSample: Boolean,
}, { timestamps: true }));

export const Review = model('Review', new Schema({
  name: { type: String, required: true, trim: true }, text: { type: String, required: true, trim: true },
  rating: { type: Number, min: 1, max: 5, default: 5 }, active: { type: Boolean, default: true }, isSample: Boolean,
}, { timestamps: true }));

export const Setting = model('Setting', new Schema({ key: { type: String, unique: true }, value: Schema.Types.Mixed }));
