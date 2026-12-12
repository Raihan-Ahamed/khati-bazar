# ফরিদপুরের খাঁটি বাজার – E-commerce

React + Vite + Tailwind (client) · Node + Express + MongoDB (server) · JWT · Cloudinary.
Production-এ Express একাই API, sitemap, robots.txt আর বিল্ড করা সাইট সার্ভ করে (একটাই সার্ভিস)।

## প্রথমবার চালানো (লোকালি)

1. MongoDB Atlas-এ একটি ফ্রি ক্লাস্টার খুলে connection string নিন। Cloudinary-তে অ্যাকাউন্ট খুলে Cloud name, API key, API secret নিন।
2. `cp server/.env.example server/.env` করে সব মান বসান (`JWT_SECRET` লম্বা র‍্যান্ডম লেখা, `ADMIN_PASSWORD` শক্ত পাসওয়ার্ড)।
3. `npm run install:all`
4. `npm run seed` : অ্যাডমিন অ্যাকাউন্ট, ৬টি ক্যাটাগরি, এবং **নমুনা** পণ্য/ব্যানার/রিভিউ তৈরি করে (সবগুলোতে `isSample` চিহ্ন আছে)।
5. দুটো টার্মিনালে: `npm run dev:server` আর `npm run dev:client`, তারপর http://localhost:5173 খুলুন।
6. অ্যাডমিন: http://localhost:5173/admin (ফোন বা ইমেইল + `ADMIN_PASSWORD`)।

## লাইভ করার আগে (জরুরি)

- অ্যাডমিন → ড্যাশবোর্ড থেকে **"সব নমুনা ডেটা মুছুন"** চাপুন, তারপর আসল পণ্য, দাম, ছবি, ব্যানার ও আসল রিভিউ যোগ করুন। নমুনা দাম ও নকল রিভিউ নিয়ে সাইট চালু করবেন না।
- অ্যাডমিন → সেটিংস: প্রাইভেসি ও রিটার্ন/রিফান্ড পলিসির লেখা দিন, বিকাশ/নগদ নম্বর ও ডেলিভারি চার্জ যাচাই করুন (এখন ফরিদপুরের ভেতরে ৳৭০, বাইরে ৳১২০)।
- `public/logo.jpg` মাত্র ২৫০px। অরিজিনাল হাই-রেজোলিউশন লোগো পেলে `client/public/logo.jpg` বদলে দিন।

## ডিপ্লয় (Render / Railway / VPS)

- Build command: `npm run install:all && npm run build`
- Start command: `npm start`
- Environment variables: `server/.env.example` এর সব, বিশেষ করে `SITE_URL=https://আপনার-ডোমেইন` (sitemap, canonical ও শেয়ার প্রিভিউ এটা ব্যবহার করে)।
- ডিপ্লয়ের পর একবার `npm run seed` চালান (অ্যাডমিন তৈরি হবে), তারপর নমুনা ডেটা মুছুন।
- Google Search Console-এ `https://আপনার-ডোমেইন/sitemap.xml` জমা দিন।

## যা যা আছে

- **SEO:** প্রতি পেজের আলাদা title/description/canonical/Open Graph, সার্ভার-সাইডে মেটা ইনজেকশন (Facebook/WhatsApp প্রিভিউ ঠিকভাবে দেখায়), Product ও GroceryStore JSON-LD, `/sitemap.xml`, `/robots.txt`, পরিষ্কার URL (`/product/<slug>`, `/category/<slug>`), ছবিতে alt, lazy loading। পণ্য/ক্যাটাগরির English নাম দিলে URL সুন্দর হয়।
- **মোবাইল:** মোবাইল-ফার্স্ট লেআউট, নিচের ৫ ট্যাবের নেভিগেশন, ৪৪px টাচ টার্গেট।
- **অর্ডার:** দাম ও স্টক সবসময় সার্ভার ডেটাবেস থেকে হিসাব হয়; ডেলিভারি চার্জ জেলা দেখে সার্ভারে বসে; স্টক আটোমিক্যালি কমে, বাতিল করলে ফিরে আসে।
- **পেমেন্ট:** ক্যাশ অন ডেলিভারি, বিকাশ ও নগদ (ম্যানুয়াল: গ্রাহক Send Money করে TrxID দেয়, অ্যাডমিন "পেমেন্ট যাচাই" চাপে)। অনলাইন গেটওয়ে (SSLCommerz ইত্যাদি) এখনো যোগ করা হয়নি।

## আলাদা ডিপ্লয়: ব্যাকএন্ড Render, ফ্রন্টএন্ড Netlify

**Render (ব্যাকএন্ড)**: Root Directory `server` · Build `npm install` · Start `npm start`।
Environment: `MONGODB_URI`, `JWT_SECRET`, Cloudinary তিনটা, `ADMIN_*`, আর
`CLIENT_URL` = Netlify ঠিকানা (শেষে `/` ছাড়া), `SITE_URL` = Netlify ঠিকানা (বা নিজের ডোমেইন)।

**Netlify (ফ্রন্টএন্ড)**: Base directory `client` (বাকিটা `client/netlify.toml` থেকে আসে)।
Environment: `VITE_API_URL` = Render ঠিকানা (শেষে `/` বা `/api` ছাড়া)।

`client/netlify.toml`-এ sitemap/robots রুল দুটো চালু করুন। এই ভাগ করা ডিপ্লয়ে পণ্যের লিংক Facebook/WhatsApp-এ শেয়ার করলে
পণ্যের নিজস্ব ছবি/নামের বদলে দোকানের সাধারণ তথ্য দেখায়। Google পেজ চালিয়ে পণ্যের তথ্য ঠিকই পড়ে।
