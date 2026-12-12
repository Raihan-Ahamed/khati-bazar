import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User, Category, Product, Banner, Review } from './models.js';
import { normPhone } from './util.js';

await mongoose.connect(process.env.MONGODB_URI);

if (!(await User.exists({ role: 'admin' }))) {
  const phone = normPhone(process.env.ADMIN_PHONE || '01608684359');
  const pw = process.env.ADMIN_PASSWORD;
  if (!phone || !pw || pw.length < 8) { console.error('.env এ ADMIN_PHONE এবং ৮+ অক্ষরের ADMIN_PASSWORD দিন'); process.exit(1); }
  await User.create({ name: 'Admin', phone, email: process.env.ADMIN_EMAIL, password: await bcrypt.hash(pw, 10), role: 'admin' });
  console.log('Admin account created');
}

if (!(await Category.countDocuments())) {
  await Category.create([
    { name: 'মসলা', nameEn: 'Spices', image: '/sample/masala.jpg', order: 1 },
    { name: 'খেজুরের গুড়', nameEn: 'Khejur Gur', image: '/sample/gur.jpg', order: 2 },
    { name: 'আচার', nameEn: 'Pickles', image: '/sample/achar.jpg', order: 3 },
    { name: 'ফ্রোজেন সবজি', nameEn: 'Frozen Vegetables', image: '/sample/frozen.jpg', order: 4 },
    { name: 'সরিষার তেল', nameEn: 'Mustard Oil', order: 5 },
    { name: 'ঘি', nameEn: 'Ghee', order: 6 },
  ]);
  console.log('Categories created');
}

const cat = async (en) => (await Category.findOne({ nameEn: en }))._id;
const note = 'নমুনা বিবরণ। আসল বিবরণ অ্যাডমিন প্যানেল থেকে যোগ করুন।';
if (!(await Product.countDocuments())) {
  await Product.create([
    { name: 'হলুদ গুঁড়া', nameEn: 'Turmeric Powder', category: await cat('Spices'), images: ['/sample/turmeric.jpg'], description: note, ingredients: 'নমুনা', featured: true, bestSeller: true, isSample: true,
      variants: [{ label: '২৫০ গ্রাম', price: 120, discountPrice: 100, stock: 50 }, { label: '৫০০ গ্রাম', price: 230, discountPrice: 195, stock: 50 }] },
    { name: 'রসুনের আচার', nameEn: 'Garlic Pickle', category: await cat('Pickles'), images: ['/sample/achar.jpg'], description: note, featured: true, isSample: true,
      variants: [{ label: '২৫০ গ্রাম', price: 110, stock: 30 }, { label: '৫০০ গ্রাম', price: 200, stock: 30 }] },
    { name: 'খেজুরের গুড়', nameEn: 'Khejur Gur', category: await cat('Khejur Gur'), images: ['/sample/gur.jpg'], description: note, featured: true, bestSeller: true, isSample: true,
      variants: [{ label: '৫০০ গ্রাম', price: 160, stock: 40 }, { label: '১ কেজি', price: 300, discountPrice: 280, stock: 40 }] },
    { name: 'মিক্স ফ্রোজেন সবজি', nameEn: 'Mixed Frozen Vegetables', category: await cat('Frozen Vegetables'), images: ['/sample/frozen.jpg'], description: note, featured: true, isSample: true,
      variants: [{ label: '৫০০ গ্রাম', price: 150, stock: 25 }] },
  ]);
  console.log('Sample products created (isSample)');
}
if (!(await Banner.countDocuments())) {
  await Banner.create([
    { title: 'খাঁটি মসলা', titleEn: 'Pure Spices', subtitle: 'সেরা মানের মসলা, সঠিক দামে', image: '/sample/masala.jpg', link: '/category/spices', order: 1, isSample: true },
    { title: 'খেজুরের গুড়', titleEn: 'Khejur Gur', subtitle: 'খাঁটি স্বাদ, দেশি ঐতিহ্য', image: '/sample/gur.jpg', link: '/category/khejur-gur', order: 2, isSample: true },
    { title: 'রসুনের আচার', titleEn: 'Garlic Pickle', subtitle: 'খাঁটিতে আপস নয়', image: '/sample/achar.jpg', link: '/category/pickles', order: 3, isSample: true },
  ]);
}
if (!(await Review.countDocuments())) {
  await Review.create([
    { name: 'রহিমা, ফরিদপুর সদর', text: 'হলুদের রঙ আর ঘ্রাণ ভালো ছিল। প্যাকেটও ঠিকঠাক এসেছে।', isSample: true },
    { name: 'আবু তালেব, ঢাকা', text: 'খেজুরের গুড়ের স্বাদ আগের মতোই খাঁটি লেগেছে। দুই দিনে পেয়ে গেছি।', isSample: true },
    { name: 'নাজমা, চট্টগ্রাম', text: 'আচারটা ঝাল-টক ঠিক মাপে। ফোনে কথা বলে অর্ডার করা সহজ ছিল।', isSample: true },
  ]);
}
console.log('Seed done');
await mongoose.disconnect();
