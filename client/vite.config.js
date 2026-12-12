import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// On Netlify (frontend-only deploy) no Express server fills the page title/description
// placeholders in index.html, so fill them with the shop's defaults at build time.
// When Express serves the site itself, the placeholders stay and the server fills them per page.
const staticSeo = () => ({
  name: 'static-seo',
  transformIndexHtml(html) {
    if (!process.env.NETLIFY) return html;
    const site = (process.env.VITE_SITE_URL || process.env.URL || '').replace(/\/$/, '');
    return html
      .replaceAll('__TITLE__', 'ফরিদপুরের খাঁটি বাজার – সেরা মানের মসলা, সঠিক দামে')
      .replaceAll('__DESC__', 'খাঁটি খেজুরের গুড়, মসলা, সরিষার তেল, ঘি ও প্রাকৃতিক খাবারের বিশ্বস্ত ঠিকানা। খাঁটিতে আপস নয়, স্বাদে বাংলার ঐতিহ্য।')
      .replaceAll('__IMAGE__', site + '/logo.jpg')
      .replaceAll('__URL__', site + '/')
      .replace('__JSONLD__', '');
  },
});

export default defineConfig({ plugins: [react(), staticSeo()], server: { proxy: { '/api': 'http://localhost:5000' } } });
