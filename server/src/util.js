import crypto from 'node:crypto';
export class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
export const w = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
export const rand = (n = 4) => crypto.randomBytes(n).toString('hex').slice(0, n);
export const slugify = (s) => String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
export const normPhone = (p) => {
  const d = String(p || '').replace(/\D/g, '').replace(/^88(?=01)/, '');
  return /^01[3-9]\d{8}$/.test(d) ? d : null;
};
export const rx = (s) => new RegExp(String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
