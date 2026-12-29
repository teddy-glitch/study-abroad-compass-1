import crypto from 'node:crypto';
import fs from 'node:fs';
import { db } from './db.js';

export const AUTH_SECRET =
  process.env.AUTH_SECRET ||
  crypto.createHash('sha256').update('study-abroad-compass-hardened-2026-key').digest('hex');

export function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

export function logSecurityEvent(userId, eventType, req, details = '') {
  try {
    db.prepare(`
      INSERT INTO security_audit_logs (user_id, event_type, ip_address, details, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(userId ?? null, eventType, req ? getClientIp(req) : 'system', String(details).slice(0, 300), new Date().toISOString());
  } catch {
    // Non-blocking audit logging
  }
}

export function securityHeaders(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), camera=(), microphone=(), payment=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self' https://accounts.google.com https://appleid.cdn-apple.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' data: blob: https:",
      "connect-src 'self' https://oauth2.googleapis.com https://accounts.google.com https://appleid.apple.com",
      "object-src 'none'",
      "base-uri 'self'",
      "frame-ancestors 'none'"
    ].join('; ')
  );
  next();
}

const rateBuckets = new Map();

export function createRateLimiter({ windowMs, max, keyPrefix, message }) {
  return (req, res, next) => {
    const ip = getClientIp(req);
    const key = `${keyPrefix}:${ip}`;
    const now = Date.now();
    const hits = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);

    if (hits.length >= max) {
      const retryAfterSec = Math.ceil((windowMs - (now - hits[0])) / 1000);
      res.setHeader('Retry-After', String(retryAfterSec));
      logSecurityEvent(req.user?.id || null, 'RATE_LIMIT_BLOCK', req, `${keyPrefix} blocked (${max}/${windowMs}ms)`);
      return res.status(429).json({
        error: message || `Too many requests. Please wait ${retryAfterSec}s before trying again.`
      });
    }

    hits.push(now);
    rateBuckets.set(key, hits);
    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, max - hits.length)));
    next();
  };
}

export function sanitizeText(val, maxLen = 500) {
  return String(val ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

export function validateStrongPassword(password) {
  const p = String(password || '');
  if (p.length < 8) return 'Password must be at least 8 characters long.';
  if (!/[A-Z]/.test(p)) return 'Password must contain at least one uppercase letter.';
  if (!/[a-z]/.test(p)) return 'Password must contain at least one lowercase letter.';
  if (!/[0-9]/.test(p)) return 'Password must contain at least one number.';
  if (!/[^A-Za-z0-9]/.test(p)) return 'Password must contain at least one special character (e.g., @, #, $, !).';
  const weak = ['Password@123', 'Admin@123', 'Welcome@123', '12345678'];
  if (weak.includes(p)) return 'Please choose a less predictable password.';
  return null;
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  const [salt, key] = String(stored).split(':');
  if (!salt || !key) return false;
  const hashBuf = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (hashBuf.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(hashBuf, keyBuf);
}

export function signPayload(payloadObj) {
  const enriched = {
    jti: crypto.randomBytes(12).toString('hex'),
    iat: Date.now(),
    ...payloadObj
  };
  const data = Buffer.from(JSON.stringify(enriched)).toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export function verifyToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expected = crypto.createHmac('sha256', AUTH_SECRET).update(data).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (parsed.exp && Date.now() > parsed.exp) return null;
    if (parsed.jti) {
      const revoked = db.prepare('SELECT jti FROM revoked_tokens WHERE jti = ?').get(parsed.jti);
      if (revoked) return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function revokeToken(token) {
  const parsed = verifyToken(token);
  if (!parsed || !parsed.jti) return;
  db.prepare('INSERT OR IGNORE INTO revoked_tokens (jti, expires_at) VALUES (?, ?)')
    .run(parsed.jti, parsed.exp || Date.now() + 7 * 24 * 60 * 60 * 1000);
}

export function hashOtpCode(code) {
  return crypto.createHmac('sha256', AUTH_SECRET).update(String(code).trim()).digest('hex');
}

export function normalizeAndValidatePhone(countryCode, rawPhone) {
  const ccRaw = String(countryCode || '').trim();
  const digitsOnly = String(rawPhone || '').replace(/\D/g, '');

  // If caller passed full E.164 directly in rawPhone without separate country code
  if (!ccRaw && String(rawPhone || '').trim().startsWith('+')) {
    const match = String(rawPhone).trim().match(/^(\+\d{1,4})[\s\-().]*([\d\s\-().]{6,18})$/);
    if (!match) {
      return { ok: false, error: 'Enter a valid mobile number with country code (e.g., +91 9876543210).' };
    }
    const cc = match[1];
    const national = match[2].replace(/\D/g, '');
    const totalDigits = cc.slice(1).length + national.length;
    if (national.length < 6 || national.length > 15 || totalDigits > 15) {
      return { ok: false, error: 'Mobile number must be between 6 and 15 digits (max 15 total with country code).' };
    }
    return { ok: true, countryCode: cc, nationalNumber: national, fullPhone: `${cc}${national}` };
  }

  const cc = ccRaw.startsWith('+') ? ccRaw : `+${ccRaw.replace(/\D/g, '')}`;
  if (!/^\+\d{1,4}$/.test(cc)) {
    return { ok: false, error: 'Please select a valid country calling code (e.g., +91, +1, +44).' };
  }
  if (!digitsOnly) {
    return { ok: false, error: 'Mobile number is required for OTP verification.' };
  }
  const totalDigits = cc.slice(1).length + digitsOnly.length;
  if (digitsOnly.length < 6 || digitsOnly.length > 15 || totalDigits > 15) {
    return { ok: false, error: 'Mobile number must be 6–15 digits (valid international E.164 format).' };
  }
  return {
    ok: true,
    countryCode: cc,
    nationalNumber: digitsOnly,
    fullPhone: `${cc}${digitsOnly}`
  };
}

export async function issuePhoneVerificationOtp(userId, fullPhone, req) {
  const code = String(crypto.randomInt(100000, 1000000));
  const now = Date.now();
  const expiresAt = new Date(now + 10 * 60 * 1000).toISOString();

  // Invalidate prior pending SMS codes
  db.prepare('UPDATE phone_verifications SET consumed_at = ? WHERE user_id = ? AND consumed_at IS NULL')
    .run(new Date(now).toISOString(), userId);

  db.prepare(`
    INSERT INTO phone_verifications (user_id, phone, code_hash, attempts, expires_at, created_at)
    VALUES (?, ?, ?, 0, ?, ?)
  `).run(userId, fullPhone, hashOtpCode(code), expiresAt, new Date(now).toISOString());

  let deliveryMode = 'local_preview';
  if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM_NUMBER) {
    try {
      const auth = Buffer.from(`${process.env.TWILIO_ACCOUNT_SID}:${process.env.TWILIO_AUTH_TOKEN}`).toString('base64');
      const body = new URLSearchParams({
        To: fullPhone,
        From: process.env.TWILIO_FROM_NUMBER,
        Body: `Your Study Abroad Compass mobile verification OTP is ${code}. It expires in 10 minutes.`
      });
      const resp = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(process.env.TWILIO_ACCOUNT_SID)}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          body: body.toString()
        }
      );
      if (resp.ok) deliveryMode = 'sms_sent';
    } catch {
      // Fallback safely to preview mode
    }
  }

  logSecurityEvent(userId, 'PHONE_OTP_SENT', req, `Mobile OTP issued (${deliveryMode}) for ${fullPhone}`);
  return {
    deliveryMode,
    expiresAt,
    devPreviewCode: deliveryMode === 'local_preview' ? code : undefined
  };
}

export async function issueEmailVerificationOtp(userId, email, req) {
  const code = String(crypto.randomInt(100000, 1000000));
  const now = Date.now();
  const expiresAt = new Date(now + 10 * 60 * 1000).toISOString();

  // Invalidate prior pending codes
  db.prepare('UPDATE email_verifications SET consumed_at = ? WHERE user_id = ? AND consumed_at IS NULL')
    .run(new Date(now).toISOString(), userId);

  db.prepare(`
    INSERT INTO email_verifications (user_id, email, code_hash, attempts, expires_at, created_at)
    VALUES (?, ?, ?, 0, ?, ?)
  `).run(userId, email, hashOtpCode(code), expiresAt, new Date(now).toISOString());

  let deliveryMode = 'local_preview';
  if (process.env.RESEND_API_KEY) {
    try {
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM || 'Study Abroad Compass <onboarding@resend.dev>',
          to: [email],
          subject: 'Verify your Study Abroad Compass account',
          html: `<p>Your 6-digit verification code is <strong>${code}</strong>. It expires in 10 minutes.</p>`
        })
      });
      if (resp.ok) deliveryMode = 'email_sent';
    } catch {
      // Fallback safely to preview mode
    }
  }

  logSecurityEvent(userId, 'OTP_SENT', req, `Verification OTP issued (${deliveryMode}) for ${email}`);
  return {
    deliveryMode,
    expiresAt,
    devPreviewCode: deliveryMode === 'local_preview' ? code : undefined
  };
}

// Magic-byte validation for uploaded documents (blocks disguised executables/HTML/scripts)
export function verifyUploadedFileSignature(filePath, originalName) {
  const ext = String(originalName || '').toLowerCase().split('.').pop();
  const allowedExts = new Set(['pdf', 'jpg', 'jpeg', 'png']);
  if (!allowedExts.has(ext)) {
    return { valid: false, reason: `File extension .${ext} is blocked. Only PDF, JPG, and PNG are allowed.` };
  }

  const fd = fs.openSync(filePath, 'r');
  try {
    const buf = Buffer.alloc(12);
    const bytesRead = fs.readSync(fd, buf, 0, 12, 0);
    if (bytesRead < 4) {
      return { valid: false, reason: 'Uploaded file is empty or corrupted.' };
    }

    const isPdf = buf.subarray(0, 4).toString('ascii') === '%PDF';
    const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    const isPng =
      buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;

    if (ext === 'pdf' && isPdf) return { valid: true };
    if ((ext === 'jpg' || ext === 'jpeg') && isJpeg) return { valid: true };
    if (ext === 'png' && isPng) return { valid: true };

    return { valid: false, reason: 'File contents do not match declared file format (potential spoofing blocked).' };
  } finally {
    fs.closeSync(fd);
  }
}
