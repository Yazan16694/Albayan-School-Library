const L = require('./_lib');
module.exports = async (req, res) => {
  if (require('./_lib').cors(req, res)) return;
  try {
    const me = L.verify(req);
    if (!me) return L.json(res, 403, { error: 'forbidden' });
    const isStaff = me.role === 'teacher' || me.role === 'admin';
    if (!isStaff && !(me.role === 'student' && req.method === 'POST' && String(req.headers['x-file-type'] || '') === 'application/pdf')) return L.json(res, 403, { error: 'forbidden' });
    if (req.method === 'DELETE') {
      if (me.role !== 'admin') return L.json(res, 403, { error: 'forbidden' });
      const id = String(req.query.id || '');
      if (!/^[a-f0-9]{16,40}$/.test(id)) return L.json(res, 400, { error: 'id' });
      const r = await L.list({ prefix: 'assets/' + id, limit: 1 });
      if (r.blobs[0]) await L.del(r.blobs[0].url);
      return L.json(res, 200, { ok: true });
    }
    if (req.method !== 'POST') return L.json(res, 405, { error: 'method' });
    const ct = String(req.headers['x-file-type'] || 'application/octet-stream').slice(0, 100);
    if (!/^(image\/|video\/|application\/pdf|text\/plain|application\/(msword|vnd\.openxmlformats))/.test(ct)) return L.json(res, 415, { error: 'type' });
    const buf = await L.readRaw(req, 4300000);
    if (!buf.length) return L.json(res, 400, { error: 'empty' });
    const id = require('crypto').randomBytes(16).toString('hex');
    await L.put('assets/' + id, buf, { access: 'public', addRandomSuffix: false, contentType: ct });
    return L.json(res, 200, { id, url: '/_blob/' + id, sizeBytes: buf.length, contentType: ct });
  } catch (e) {
    return L.json(res, e.message === 'too_big' ? 413 : 500, { error: e.message === 'too_big' ? 'too_big' : 'server' });
  }
};
