// Anonymous visit counter: one tiny blob per (day, kind, random id). No IP, no user agent, no personal data.
const { cors, json, readJson, verify, put, list } = require('./_lib');
const ID_RE = /^[A-Za-z0-9_-]{8,64}$/;
const day = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d || new Date());
module.exports = async (req, res) => {
  if (cors(req, res)) return;
  try {
    if (req.method === 'POST') {
      const b = await readJson(req, 2000);
      const k = b.k === 'r' ? 'r' : 'w';
      if (!ID_RE.test(b.uid || '')) return json(res, 400, { error: 'bad_id' });
      const p = 'db/visits/' + day() + '/' + k + '-' + b.uid + '.json';
      const ex = await list({ prefix: p, limit: 1 });
      if (!ex.blobs.some((x) => x.pathname === p)) await put(p, '1', { access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json' });
      return json(res, 200, { ok: true });
    }
    if (req.method === 'GET') {
      const s = verify(req);
      if (!s || s.role !== 'admin') return json(res, 401, { error: 'admin_only' });
      const days = {}; const devices = new Set(); let cursor;
      do {
        const r = await list({ prefix: 'db/visits/', cursor, limit: 1000 });
        for (const bl of r.blobs) {
          const m = /^db\/visits\/(\d{4}-\d{2}-\d{2})\/([wr])-(.+)\.json$/.exec(bl.pathname);
          if (!m) continue;
          const d = days[m[1]] || (days[m[1]] = { w: 0, r: 0 });
          d[m[2]]++;
          if (m[2] === 'w') devices.add(m[3]);
        }
        cursor = r.hasMore ? r.cursor : undefined;
      } while (cursor);
      const today = day();
      const list14 = [];
      for (let i = 13; i >= 0; i--) { const dd = day(new Date(Date.now() - i * 86400000)); list14.push({ day: dd, w: (days[dd] || { w: 0 }).w, r: (days[dd] || { r: 0 }).r }); }
      const sum = (n) => list14.slice(-n).reduce((a, x) => a + x.w, 0);
      return json(res, 200, { today: days[today] || { w: 0, r: 0 }, last7: sum(7), last14: sum(14), devicesTotal: devices.size, roomSessionsTotal: Object.values(days).reduce((a, x) => a + x.r, 0), days: list14 });
    }
    return json(res, 405, { error: 'method' });
  } catch (e) { return json(res, 500, { error: 'server' }); }
};
