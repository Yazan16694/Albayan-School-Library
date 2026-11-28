const { sign, safeEq, json, readJson } = require('./_lib');
module.exports = async (req, res) => {
  if (require('./_lib').cors(req, res)) return;
  if (req.method !== 'POST') return json(res, 405, { error: 'method' });
  const b = await readJson(req);
  const code = String(b.code || '').trim();
  const uid = /^[A-Za-z0-9_-]{8,64}$/.test(b.uid || '') ? b.uid : null;
  const ENV = process.env;
  let role = null;
  if (b.as === 'student') {
    if (ENV.STUDENT_CODE && safeEq(code, ENV.STUDENT_CODE)) role = 'student';
  } else if (ENV.ADMIN_PASSWORD && safeEq(code, ENV.ADMIN_PASSWORD)) role = 'admin';
  else if (ENV.TEACHER_CODE && safeEq(code, ENV.TEACHER_CODE)) role = 'teacher';
  if (!role || !uid) { await new Promise((r) => setTimeout(r, 800)); return json(res, 401, { error: 'bad_code' }); }
  const exp = Date.now() + 30 * 24 * 3600 * 1000;
  const id = role === 'admin' ? 'admin' : uid;
  json(res, 200, { token: sign({ role, uid: id, exp }), role, uid: id, exp });
};
