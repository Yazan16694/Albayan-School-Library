const L = require('./_lib');
module.exports = async (req, res) => {
  if (require('./_lib').cors(req, res)) return;
  const id = String(req.query.id || '');
  if (!/^[a-f0-9]{16,40}$/.test(id)) { res.statusCode = 404; return res.end('not found'); }
  try {
    const r = await L.list({ prefix: 'assets/' + id, limit: 1 });
    if (!r.blobs[0]) { res.statusCode = 404; return res.end('not found'); }
    res.statusCode = 302;
    res.setHeader('Location', r.blobs[0].url);
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.end();
  } catch (e) { res.statusCode = 500; res.end('error'); }
};
