const crypto = require('crypto');
const { put, list, del } = require('@vercel/blob');

const SECRET = () => process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || 'dev-secret';
const b64 = (b) => Buffer.from(b).toString('base64url');
const safeEq = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
const sign = (payload) => {
  const body = b64(JSON.stringify(payload));
  const sig = crypto.createHmac('sha256', SECRET()).update(body).digest('base64url');
  return body + '.' + sig;
};
function verify(req) {
  const h = req.headers['authorization'] || '';
  return verifyStr(h.startsWith('Bearer ') ? h.slice(7) : '');
}
function verifyStr(t) {
  const [body, sig] = String(t || '').split('.');
  if (!body || !sig) return null;
  const good = crypto.createHmac('sha256', SECRET()).update(body).digest('base64url');
  if (!safeEq(sig, good)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString());
    if (!p.exp || p.exp < Date.now()) return null;
    return p; // {role, uid, exp}
  } catch (e) { return null; }
}
const cors = (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, X-File-Type');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Max-Age', '86400');
  if (req.method === 'OPTIONS') { res.statusCode = 204; res.end(); return true; }
  return false;
};
const json = (res, code, obj) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(obj)); };
async function readJson(req, max = 1000000) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  const buf = await readRaw(req, max);
  try { return JSON.parse(buf.toString() || '{}'); } catch (e) { return {}; }
}
async function readRaw(req, max) {
  if (Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') return Buffer.from(req.body);
  const chunks = []; let n = 0;
  for await (const c of req) { n += c.length; if (n > max) throw new Error('too_big'); chunks.push(c); }
  return Buffer.concat(chunks);
}
const PATH_RE = /^(stories|pending|archive)\/[A-Za-z0-9_-]{1,64}$/;
const COL_RE = /^(stories|pending|archive)$/;
async function readDoc(path) {
  const r = await list({ prefix: 'db/' + path + '.json', limit: 1 });
  const b = r.blobs.find((x) => x.pathname === 'db/' + path + '.json');
  if (!b) return null;
  const resp = await fetch(b.url + '?v=' + Date.now(), { cache: 'no-store' });
  if (!resp.ok) return null;
  return await resp.json();
}
async function writeDoc(path, data) {
  await put('db/' + path + '.json', JSON.stringify(data), { access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json', cacheControlMaxAge: 60 });
}
async function listCol(col) {
  const out = []; let cursor;
  do {
    const r = await list({ prefix: 'db/' + col + '/', cursor, limit: 200 });
    for (const b of r.blobs) {
      try {
        const resp = await fetch(b.url + '?v=' + Date.now(), { cache: 'no-store' });
        if (resp.ok) out.push({ id: b.pathname.slice(('db/' + col + '/').length).replace(/\.json$/, ''), data: await resp.json() });
      } catch (e) {}
    }
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  return out;
}
module.exports = { cors, sign, verify, verifyStr, safeEq, json, readJson, readRaw, PATH_RE, COL_RE, readDoc, writeDoc, listCol, put, list, del };
