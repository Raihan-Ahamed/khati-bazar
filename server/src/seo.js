import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { Product, Category } from './models.js';
import { getSettings } from './lib.js';
import { w } from './util.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PAGES = { '/shop': 'সব পণ্য', '/offers': 'অফার', '/about': 'আমাদের কথা', '/contact': 'যোগাযোগ', '/categories': 'ক্যাটাগরি', '/track': 'অর্ডার ট্র্যাক করুন' };

export function seo(dist) {
  const r = express.Router();
  const base = (req) => (process.env.SITE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');

  r.get('/robots.txt', (req, res) => {
    res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /cart\nDisallow: /checkout\nDisallow: /account\nDisallow: /api/\n\nSitemap: ${base(req)}/sitemap.xml\n`);
  });

  r.get('/sitemap.xml', w(async (req, res) => {
    const b = base(req);
    const [cats, prods] = await Promise.all([Category.find().select('slug'), Product.find({ active: true }).select('slug updatedAt')]);
    const urls = [['/', ''], ['/shop', ''], ['/offers', ''], ['/about', ''], ['/contact', '']]
      .concat(cats.map((c) => [`/category/${c.slug}`, '']))
      .concat(prods.map((p) => [`/product/${p.slug}`, p.updatedAt.toISOString()]));
    const xml = urls.map(([u, d]) => `<url><loc>${esc(b + u)}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('');
    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${xml}</urlset>`);
  }));

  r.use(express.static(dist, { index: false, maxAge: '1h' }));

  let tpl;
  r.get('*', w(async (req, res) => {
    if (!tpl) {
      const f = path.join(dist, 'index.html');
      if (!fs.existsSync(f)) return res.status(200).send('Khati Bazar API is running');
      tpl = fs.readFileSync(f, 'utf8');
    }
    const s = await getSettings();
    const b = base(req);
    const abs = (u) => (u && u.startsWith('/') ? b + u : u || b + '/logo.jpg');
    let title = `${s.shopName} – ${s.tagline}`, desc = s.aboutText, image = abs('/logo.jpg'), ld = null, status = 200;

    let m;
    if ((m = req.path.match(/^\/product\/([^/]+)$/))) {
      const p = await Product.findOne({ slug: decodeURIComponent(m[1]), active: true });
      if (p) {
        title = `${p.name} | ${s.shopName}`;
        desc = (p.description || `${p.name} – ${s.tagline}`).slice(0, 155);
        image = abs(p.images[0]);
        ld = {
          '@context': 'https://schema.org', '@type': 'Product', name: p.name, image: p.images.map(abs), description: desc, sku: p.slug,
          brand: { '@type': 'Brand', name: s.shopName },
          offers: { '@type': 'Offer', priceCurrency: 'BDT', price: p.minPrice, url: b + req.path, availability: p.variants.some((v) => v.stock > 0) ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' },
        };
      } else status = 404;
    } else if ((m = req.path.match(/^\/category\/([^/]+)$/))) {
      const c = await Category.findOne({ slug: decodeURIComponent(m[1]) });
      if (c) { title = `${c.name} | ${s.shopName}`; desc = `${c.name}${c.nameEn ? ' (' + c.nameEn + ')' : ''} – ${s.tagline}`; if (c.image) image = abs(c.image); } else status = 404;
    } else if (req.path === '/') {
      ld = {
        '@context': 'https://schema.org', '@type': 'GroceryStore', name: s.shopName, alternateName: s.shopNameEn, url: b, logo: b + '/logo.jpg', image: b + '/logo.jpg',
        telephone: s.phone, email: s.email, description: s.aboutText,
        address: { '@type': 'PostalAddress', streetAddress: s.address, addressCountry: 'BD' }, sameAs: [s.facebook, s.instagram, s.youtube].filter(Boolean),
      };
    } else if (PAGES[req.path]) title = `${PAGES[req.path]} | ${s.shopName}`;

    const ldTag = ld ? `<script type="application/ld+json" id="ld-page">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : '';
    const html = tpl.replaceAll('__TITLE__', esc(title)).replaceAll('__DESC__', esc(desc)).replaceAll('__IMAGE__', esc(image)).replaceAll('__URL__', esc(b + req.path)).replace('__JSONLD__', ldTag);
    res.status(status).type('html').send(html);
  }));
  return r;
}
