const L = require('./_lib');
const { handleUpload } = require('@vercel/blob/client');
const STAFF_TYPES = ['image/*', 'video/*', 'application/pdf', 'text/plain', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
module.exports = async (req, res) => {
  if (L.cors(req, res)) return;
  if (req.method !== 'POST') return L.json(res, 405, { error: 'method' });
  try {
    const body = await L.readJson(req, 200000);
    const out = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const me = L.verifyStr(clientPayload);
        if (!me) throw new Error('login');
        if (!/^assets\/[a-f0-9]{32}$/.test(pathname)) throw new Error('path');
        const staff = me.role === 'teacher' || me.role === 'admin';
        if (!staff && me.role !== 'student') throw new Error('forbidden');
        return {
          allowedContentTypes: staff ? STAFF_TYPES : ['application/pdf'],
          maximumSizeInBytes: 25 * 1024 * 1024,
          addRandomSuffix: false,
          allowOverwrite: false,
          tokenPayload: JSON.stringify({ role: me.role }),
        };
      },
      onUploadCompleted: async () => {},
    });
    return L.json(res, 200, out);
  } catch (e) {
    return L.json(res, 400, { error: String(e && e.message || 'error').slice(0, 80) });
  }
};
