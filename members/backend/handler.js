const { createHash } = require('node:crypto');
const hash = (value) => createHash('sha256').update(value).digest('hex');

function registration(body) {
  if (![body?.name, body?.email, body?.whatsapp].every((value) => typeof value === 'string'))
    return null;
  const name = String(body?.name ?? '').trim();
  const email = String(body?.email ?? '')
    .trim()
    .toLowerCase();
  const whatsapp = String(body?.whatsapp ?? '').replace(/[ ().-]/g, '');
  if (
    name.length < 2 ||
    name.length > 120 ||
    email.length > 254 ||
    !/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(email) ||
    !/^\+[1-9]\d{7,14}$/.test(whatsapp)
  )
    return null;
  return { name, email, whatsapp };
}

function assetKey(raw) {
  if (
    typeof raw !== 'string' ||
    !raw.startsWith('/') ||
    raw.length > 2048 ||
    /[\\%?#\x00-\x1f]/.test(raw) ||
    raw.includes('//') ||
    raw.split('/').some((part) => part.startsWith('.'))
  )
    return null;
  const course = raw.startsWith('/hcia-datacom-fr/');
  let key = raw.slice(course ? '/hcia-datacom-fr/'.length : 1);
  if (key.endsWith('/') || !key) key += 'index.html';
  return { site: course ? 'course' : 'portal', key };
}

function gateway({ verify, active, register, serve, origin, previewOrigin = () => null }) {
  return async (req, res) => {
    res.set({
      'Cache-Control': 'private, no-store, max-age=0',
      'X-Content-Type-Options': 'nosniff',
      Vary: 'Origin',
    });
    const requestOrigin = req.get('Origin');
    if (requestOrigin && requestOrigin !== origin && requestOrigin !== previewOrigin())
      return res.sendStatus(403);
    res.set({
      'Access-Control-Allow-Origin': requestOrigin || origin,
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Allow-Methods': 'GET, HEAD, POST, OPTIONS',
    });
    if (req.method === 'OPTIONS') return res.status(204).end();
    try {
      if (req.path === '/demandes' && req.method === 'POST') {
        if (!req.is('application/json') || (req.rawBody?.length ?? 0) > 4096)
          return res.sendStatus(400);
        const data = registration(req.body);
        if (!data) return res.sendStatus(400);
        const permitted = await register(data, hash(req.ip || 'unknown'));
        return res.status(permitted ? 202 : 429).end();
      }
      if (!['GET', 'HEAD'].includes(req.method) || !['/session', '/fichier'].includes(req.path))
        return res.sendStatus(404);
      const token = /^Bearer (\S+)$/.exec(req.get('Authorization') || '')?.[1];
      if (!token) return res.sendStatus(401);
      let user;
      try {
        user = await verify(token);
      } catch {
        return res.sendStatus(401);
      }
      if (user.firebase?.sign_in_provider !== 'password' || !(await active(user.uid)))
        return res.sendStatus(403);
      if (req.path === '/session') return res.status(204).end();
      const ref = assetKey(req.query.path);
      if (!ref) return res.sendStatus(400);
      return await serve(ref, req, res);
    } catch (error) {
      console.error('memberGateway', error.code || error.name);
      if (!res.headersSent) return res.sendStatus(503);
      res.end();
    }
  };
}
module.exports = { gateway, hash };
