// Text-to-speech proxy so the library can speak on any device (e.g. interactive-wall PCs without Arabic/Hebrew voices).
const { cors } = require('./_lib');
const LANG = { ar: 'ar', he: 'iw', en: 'en' };
module.exports = async (req, res) => {
  if (cors(req, res)) return;
  const l = LANG[String(req.query.l || 'ar').slice(0, 2)] || 'ar';
  const q = String(req.query.q || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  if (!q) { res.statusCode = 400; return res.end('no text'); }
  try {
    const u = 'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=' + l + '&q=' + encodeURIComponent(q);
    const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36', Referer: 'https://translate.google.com/' } });
    if (!r.ok) { res.statusCode = 502; return res.end('upstream ' + r.status); }
    const buf = Buffer.from(await r.arrayBuffer());
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=604800, s-maxage=2592000, immutable');
    res.end(buf);
  } catch (e) { res.statusCode = 502; res.end('error'); }
};
