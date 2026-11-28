const L = require('./_lib');
module.exports = async (req, res) => {
  if (require('./_lib').cors(req, res)) return;
  try {
    const me = L.verify(req); // may be null
    if (req.method === 'GET' && req.query.path) {
      const path = String(req.query.path);
      if (!L.PATH_RE.test(path)) return L.json(res, 400, { error: 'path' });
      const [col, id] = path.split('/');
      if (col === 'pending' && !(me && (me.role === 'admin' || me.uid === id))) return L.json(res, 200, { exists: false });
      const d = await L.readDoc(path);
      return L.json(res, 200, d ? { exists: true, data: d } : { exists: false });
    }
    if (req.method === 'GET') {
      const col = String(req.query.col || '');
      if (!L.COL_RE.test(col)) return L.json(res, 400, { error: 'col' });
      let docs = await L.listCol(col);
      if (col === 'pending') {
        if (!me) docs = [];
        else if (me.role !== 'admin') docs = docs.filter((d) => d.id === me.uid);
      }
      return L.json(res, 200, { docs });
    }
    if (req.method !== 'POST') return L.json(res, 405, { error: 'method' });
    const b = await L.readJson(req);
    const path = String(b.path || '');
    if (!L.PATH_RE.test(path)) return L.json(res, 400, { error: 'path' });
    if (!me) return L.json(res, 401, { error: 'login' });
    const [col, id] = path.split('/');
    const isAdmin = me.role === 'admin';
    const isTeacher = me.role === 'teacher' || isAdmin;
    let allowed = false;
    if (col === 'pending') allowed = isAdmin || (id === me.uid && (isTeacher || me.role === 'student'));
    else if (col === 'stories') allowed = isAdmin;
    else if (col === 'archive') allowed = b.op === 'delete' ? isAdmin : isTeacher;
    if (!allowed) return L.json(res, 403, { error: 'forbidden' });
    if (b.op === 'set') {
      const s = JSON.stringify(b.data || {});
      if (s.length > 600000) return L.json(res, 413, { error: 'quota_exceeded' });
      await L.writeDoc(path, b.data || {});
      return L.json(res, 200, { ok: true });
    }
    if (b.op === 'delete') {
      const r = await L.list({ prefix: 'db/' + path + '.json', limit: 1 });
      const hit = r.blobs.find((x) => x.pathname === 'db/' + path + '.json');
      if (hit) await L.del(hit.url);
      return L.json(res, 200, { ok: true });
    }
    return L.json(res, 400, { error: 'op' });
  } catch (e) {
    return L.json(res, 500, { error: 'server' });
  }
};
