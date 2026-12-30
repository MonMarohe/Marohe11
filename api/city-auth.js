'use strict';
const {createHash, timingSafeEqual} = require('node:crypto');

const attempts = new Map();
const digest = value => createHash('sha256').update(value).digest();

function retryAfter(req) {
  const now = Date.now();
  const ip = (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
  const key = digest(ip).toString('hex');
  for (const [name, entry] of attempts) if (entry.until <= now) attempts.delete(name);
  const entry = attempts.get(key) || {count: 0, until: now + 600000};
  entry.count++;
  attempts.set(key, entry);
  return entry.count > 10 ? Math.ceil((entry.until - now) / 1000) : 0;
}

// AR City stores its points in this browser. No server-side session or data access is needed.
module.exports = async function cityAuth(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  function reply(status, error) {
    res.statusCode = status;
    res.end(JSON.stringify(error ? {error} : {ok: true}));
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return reply(405, 'Método no permitido.');
  }
  const {origin, host} = req.headers;
  if (!host || !origin || origin !== 'https://' + host ||
      !/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) {
    return reply(403, 'Solicitud no permitida.');
  }
  // Preserve the current administrator's credentials independently of blog storage.
  const password = process.env.BLOG_ADMIN_PASSWORD || process.env.NEWSLETTER_ADMIN_PASSWORD;
  if (!password || password.length < 16) return reply(503, 'Falta configurar el acceso de administración.');
  const retry = retryAfter(req);
  if (retry) {
    res.setHeader('Retry-After', String(retry));
    return reply(429, 'Demasiados intentos. Vuelve a intentarlo en unos minutos.');
  }

  let body;
  try {
    body = req.body;
    if (body === undefined) {
      body = '';
      for await (const chunk of req) {
        body += chunk;
        if (Buffer.byteLength(body) > 4096) return reply(413, 'Solicitud demasiado larga.');
      }
    }
    if (typeof body === 'string') body = JSON.parse(body);
  } catch {
    return reply(400, 'Solicitud no válida.');
  }
  if (typeof body?.password !== 'string' || body.password.length > 4096 ||
      !timingSafeEqual(digest(body.password), digest(password))) {
    return reply(401, 'La contraseña no es correcta.');
  }
  return reply(200);
};
