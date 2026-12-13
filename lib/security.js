const crypto = require('node:crypto');

const FIREBASE_CERTS_URL = 'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
const DEFAULT_PROJECT_ID = 'cse-57-portal';

let cachedCerts = null;
let cachedCertsExpiresAt = 0;
let cachedCertsFetchedAt = 0;

// In-memory sliding window store per bucket (best-effort within serverless instance)
const rateBuckets = new Map();

function getClientIp(req) {
  const fwd = req?.headers?.['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  const realIp = req?.headers?.['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim();
  }
  return req?.socket?.remoteAddress || 'unknown';
}

function checkRateLimit(bucketName, key, maxRequests, windowMs) {
  const now = Date.now();
  const compositeKey = `${bucketName}:${key || 'unknown'}`;

  if (rateBuckets.size > 2000) {
    for (const [k, timestamps] of rateBuckets.entries()) {
      const fresh = timestamps.filter((ts) => now - ts < windowMs);
      if (fresh.length) rateBuckets.set(k, fresh);
      else rateBuckets.delete(k);
    }
  }

  const prev = rateBuckets.get(compositeKey) || [];
  const active = prev.filter((ts) => now - ts < windowMs);

  if (active.length >= maxRequests) {
    const oldest = active[0] || now;
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    rateBuckets.set(compositeKey, active);
    return { allowed: false, retryAfterSec };
  }

  active.push(now);
  rateBuckets.set(compositeKey, active);
  return { allowed: true, retryAfterSec: 0 };
}

function resetRateLimits() {
  rateBuckets.clear();
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 10000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function getGoogleCerts(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && cachedCerts && now < cachedCertsExpiresAt) {
    return cachedCerts;
  }
  if (forceRefresh && now - cachedCertsFetchedAt < 60_000 && cachedCerts) {
    return cachedCerts;
  }

  const res = await fetchWithTimeout(FIREBASE_CERTS_URL, { method: 'GET' }, 6000);
  if (!res.ok) {
    throw new Error(`Failed to fetch Firebase public keys (HTTP ${res.status})`);
  }

  const certs = await res.json();
  if (!certs || typeof certs !== 'object') {
    throw new Error('Invalid Firebase public keys response');
  }

  const cc = res.headers?.get?.('cache-control') || '';
  const maxAgeMatch = cc.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Math.min(86400, Math.max(60, Number(maxAgeMatch[1]))) : 3600;

  cachedCerts = certs;
  cachedCertsFetchedAt = now;
  cachedCertsExpiresAt = now + maxAgeSec * 1000;
  return certs;
}

function decodeBase64UrlJson(segment) {
  const raw = Buffer.from(segment, 'base64url').toString('utf8');
  return JSON.parse(raw);
}

function parseCsvEnv(raw) {
  return String(raw || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Cryptographically verifies a Firebase Auth ID token using RS256 and Google's public X.509 certificates.
 * Supports optional ADMIN_UIDS and ADMIN_EMAILS allowlists via env vars.
 */
async function verifyFirebaseIdToken(authHeader, options = {}) {
  const projectId = options.projectId || process.env.FIREBASE_PROJECT_ID || DEFAULT_PROJECT_ID;
  const certLoader = options.getCerts || getGoogleCerts;
  const nowSec = typeof options.nowSec === 'number' ? options.nowSec : Math.floor(Date.now() / 1000);

  if (!authHeader || typeof authHeader !== 'string') {
    return { ok: false, status: 401, error: 'Missing Authorization Bearer token' };
  }

  const match = authHeader.match(/^Bearer\s+([A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+)$/i);
  if (!match) {
    return { ok: false, status: 401, error: 'Invalid Authorization Bearer token format' };
  }

  const token = match[1];
  const parts = token.split('.');
  let header;
  let payload;
  try {
    header = decodeBase64UrlJson(parts[0]);
    payload = decodeBase64UrlJson(parts[1]);
  } catch (_) {
    return { ok: false, status: 401, error: 'Malformed ID token' };
  }

  if (!header || header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    return { ok: false, status: 401, error: 'Unsupported or invalid ID token header' };
  }

  let certs;
  try {
    certs = await certLoader(false);
    if (!certs[header.kid]) {
      certs = await certLoader(true);
    }
  } catch (err) {
    return { ok: false, status: 503, error: 'Unable to verify authentication keys right now' };
  }

  const certPem = certs[header.kid];
  if (!certPem) {
    return { ok: false, status: 401, error: 'Unknown signing key in ID token' };
  }

  let sigValid = false;
  try {
    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    verifier.end();
    sigValid = verifier.verify(certPem, Buffer.from(parts[2], 'base64url'));
  } catch (_) {
    sigValid = false;
  }

  if (!sigValid) {
    return { ok: false, status: 401, error: 'Invalid ID token signature' };
  }

  if (!payload || payload.aud !== projectId) {
    return { ok: false, status: 401, error: 'ID token audience mismatch' };
  }
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) {
    return { ok: false, status: 401, error: 'ID token issuer mismatch' };
  }
  if (typeof payload.sub !== 'string' || !payload.sub || payload.sub.length > 128) {
    return { ok: false, status: 401, error: 'ID token subject missing' };
  }
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
    return { ok: false, status: 401, error: 'ID token expired — please sign in again' };
  }
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) {
    return { ok: false, status: 401, error: 'ID token issued-at time invalid' };
  }
  if (payload.auth_time !== undefined && (typeof payload.auth_time !== 'number' || payload.auth_time > nowSec + 300)) {
    return { ok: false, status: 401, error: 'ID token auth_time invalid' };
  }

  const allowedUids = options.allowedUids || parseCsvEnv(process.env.ADMIN_UIDS);
  const allowedEmails = (options.allowedEmails || parseCsvEnv(process.env.ADMIN_EMAILS)).map((e) => e.toLowerCase());

  if (allowedUids.length && !allowedUids.includes(payload.sub)) {
    return { ok: false, status: 403, error: 'Forbidden: UID is not authorized for admin AI' };
  }

  if (allowedEmails.length) {
    const tokenEmail = typeof payload.email === 'string' ? payload.email.toLowerCase() : '';
    if (!tokenEmail || !allowedEmails.includes(tokenEmail)) {
      return { ok: false, status: 403, error: 'Forbidden: Email is not authorized for admin AI' };
    }
  }

  return {
    ok: true,
    uid: payload.sub,
    email: payload.email || '',
    payload
  };
}

module.exports = {
  getClientIp,
  checkRateLimit,
  resetRateLimits,
  fetchWithTimeout,
  verifyFirebaseIdToken
};
