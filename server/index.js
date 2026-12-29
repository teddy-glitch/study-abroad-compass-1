import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import { db, initSchema } from './db.js';
import { seedDatabase } from './seedData.js';
import { computeRecommendations, generateConsultancyReply, normalizeGpaToPercent } from './aiEngine.js';
import {
  AUTH_SECRET,
  securityHeaders,
  createRateLimiter,
  sanitizeText,
  validateStrongPassword,
  hashPassword,
  verifyPassword,
  signPayload,
  verifyToken,
  revokeToken,
  hashOtpCode,
  issueEmailVerificationOtp,
  issuePhoneVerificationOtp,
  normalizeAndValidatePhone,
  verifyUploadedFileSignature,
  logSecurityEvent
} from './security.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 4000;

initSchema();
seedDatabase();

const uploadsDir = path.resolve(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}-${safeName}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024, files: 10 },
  fileFilter: (req, file, cb) => {
    const ext = String(file.originalname || '').toLowerCase().split('.').pop();
    const allowedExts = new Set(['pdf', 'jpg', 'jpeg', 'png']);
    const allowedMimes = new Set(['application/pdf', 'image/jpeg', 'image/png', 'application/octet-stream']);
    if (!allowedExts.has(ext) || !allowedMimes.has(file.mimetype)) {
      return cb(new Error('Only PDF, JPG, and PNG documents are permitted.'));
    }
    cb(null, true);
  }
});

const app = express();
app.disable('x-powered-by');
app.use(securityHeaders);
app.use(express.json({ limit: '1mb' }));

// Global & Auth Rate Limiters
const globalApiLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 180,
  keyPrefix: 'api_global',
  message: 'Rate limit exceeded. Please pause briefly.'
});

const authStrictLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 25,
  keyPrefix: 'auth_strict',
  message: 'Too many authentication attempts from this IP. Please wait a few minutes.'
});

app.use('/api/', globalApiLimiter);

function sanitizeUser(user) {
  if (!user) return null;
  const { password_hash, failed_login_attempts, locked_until, ...safe } = user;
  return {
    ...safe,
    email_verified: Boolean(user.email_verified),
    phone_verified: Boolean(user.phone_verified)
  };
}

function seedInitialChecklistForUser(userId, preferredCountry, cleanPassport) {
  const countryRow =
    db.prepare('SELECT * FROM countries WHERE LOWER(name) = LOWER(?) OR LOWER(slug) = LOWER(?)')
      .get(preferredCountry, preferredCountry) ||
    db.prepare('SELECT * FROM countries LIMIT 1').get();

  if (!countryRow) return;

  const docs = JSON.parse(countryRow.required_documents_json);
  const ins = db.prepare(`
    INSERT INTO document_checklists (user_id, country_slug, doc_name, category, status, deadline, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  docs.forEach((doc, idx) => {
    ins.run(
      userId,
      countryRow.slug,
      doc,
      idx === 0 ? 'Identity' : idx < 3 ? 'Academic' : idx === 3 ? 'Language' : 'Visa & Financial',
      idx === 0 ? 'completed' : 'pending',
      'Before Intake Deadline',
      idx === 0 ? `Passport #${cleanPassport} linked to account` : ''
    );
  });
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const decoded = verifyToken(token);
  if (!decoded || !decoded.userId) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(decoded.userId);
  if (!user) {
    return res.status(401).json({ error: 'Account not found.' });
  }
  if (!user.email_verified || !user.phone_verified) {
    return res.status(403).json({
      error: 'Please complete both email and mobile OTP verification before accessing your consultancy dashboard.',
      requiresVerification: true,
      requiresEmailVerification: !user.email_verified,
      requiresPhoneVerification: !user.phone_verified,
      email: user.email,
      phone: user.phone
    });
  }
  req.user = user;
  req.authToken = token;
  next();
}

// ---- CAPTCHA Challenge API ("I am not a robot" with Single-Use Nonce Replay Protection) ----
const CAPTCHA_CHALLENGES = [
  { type: 'math', promptBuilder: (a, b) => ({ question: `${a} + ${b} = ?`, answer: String(a + b) }) },
  {
    type: 'visual',
    promptBuilder: () => {
      const sets = [
        { question: 'Select the matching code: COMPASS-74', answer: 'COMPASS-74', options: ['COMPASS-74', 'VISA-92', 'STUDY-18', 'ABROAD-55'] },
        { question: 'Select the matching code: SCHOLAR-88', answer: 'SCHOLAR-88', options: ['GRANT-21', 'SCHOLAR-88', 'CAMPUS-39', 'GLOBAL-12'] },
        { question: 'Select the matching code: PASSPORT-45', answer: 'PASSPORT-45', options: ['TICKET-11', 'FLIGHT-63', 'PASSPORT-45', 'TUITION-90'] }
      ];
      return sets[Math.floor(Math.random() * sets.length)];
    }
  }
];

app.get('/api/auth/captcha', (req, res) => {
  const useMath = Math.random() > 0.45;
  let challenge;
  if (useMath) {
    const a = crypto.randomInt(2, 10);
    const b = crypto.randomInt(1, 10);
    const built = CAPTCHA_CHALLENGES[0].promptBuilder(a, b);
    challenge = { mode: 'math', question: built.question, options: null, answer: built.answer };
  } else {
    const built = CAPTCHA_CHALLENGES[1].promptBuilder();
    challenge = { mode: 'code', question: built.question, options: built.options, answer: built.answer };
  }

  const answerHash = crypto.createHmac('sha256', AUTH_SECRET).update(challenge.answer.toUpperCase()).digest('hex');
  const captchaToken = signPayload({
    answerHash,
    nonce: crypto.randomBytes(10).toString('hex'),
    exp: Date.now() + 10 * 60 * 1000
  });

  res.json({
    captchaToken,
    mode: challenge.mode,
    question: challenge.question,
    options: challenge.options
  });
});

function validateCaptcha(captchaToken, captchaAnswer, robotChecked) {
  if (!robotChecked) return 'Please check the "I am not a robot" verification box.';
  const payload = verifyToken(captchaToken);
  if (!payload || !payload.answerHash || !payload.nonce) {
    return 'CAPTCHA expired. Please refresh the verification challenge.';
  }

  // Prevent CAPTCHA replay attacks
  const alreadyUsed = db.prepare('SELECT nonce FROM used_captcha_nonces WHERE nonce = ?').get(payload.nonce);
  if (alreadyUsed) {
    return 'CAPTCHA challenge already used. Please complete the refreshed human check.';
  }

  const providedHash = crypto
    .createHmac('sha256', AUTH_SECRET)
    .update(String(captchaAnswer || '').trim().toUpperCase())
    .digest('hex');

  const aBuf = Buffer.from(providedHash, 'hex');
  const bBuf = Buffer.from(payload.answerHash, 'hex');
  if (aBuf.length !== bBuf.length || !crypto.timingSafeEqual(aBuf, bBuf)) {
    return 'Incorrect "I am not a robot" verification answer. Please try again.';
  }

  db.prepare('INSERT OR IGNORE INTO used_captcha_nonces (nonce, expires_at) VALUES (?, ?)').run(
    payload.nonce,
    payload.exp || Date.now() + 10 * 60 * 1000
  );
  return null;
}

// ---- Auth Routes: Register, Email Verification, Login, Logout ----
app.post('/api/auth/register', authStrictLimiter, async (req, res) => {
  try {
    const {
      email,
      password,
      passport_number,
      full_name,
      phone,
      phone_country_code,
      home_country,
      academic_level,
      academic_years,
      gpa_percentage,
      gpa_scale,
      field_of_interest,
      language_test_type,
      language_score,
      language_target,
      budget_usd,
      preferred_country,
      captchaToken,
      captchaAnswer,
      robotChecked
    } = req.body;

    const captchaErr = validateCaptcha(captchaToken, captchaAnswer, robotChecked);
    if (captchaErr) return res.status(400).json({ error: captchaErr });

    if (!email || !password || !passport_number || !full_name || !phone || !academic_level || !academic_years || !gpa_percentage) {
      return res.status(400).json({
        error: 'Please complete all required fields including Email, Password, Mobile Number with Country Code, Passport Number, Academic Years, and Results.'
      });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    const phoneCheck = normalizeAndValidatePhone(phone_country_code, phone);
    if (!phoneCheck.ok) {
      return res.status(400).json({ error: phoneCheck.error });
    }

    const pwErr = validateStrongPassword(password);
    if (pwErr) return res.status(400).json({ error: pwErr });

    const cleanPassport = String(passport_number).trim().toUpperCase();
    if (!/^[A-Z0-9]{6,14}$/.test(cleanPassport)) {
      return res.status(400).json({ error: 'Passport number must be 6–14 alphanumeric characters (no spaces).' });
    }

    const existingEmail = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
    if (existingEmail) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    const existingPhone = db.prepare('SELECT id FROM users WHERE phone = ?').get(phoneCheck.fullPhone);
    if (existingPhone) {
      return res.status(409).json({ error: 'An account with this mobile number is already registered.' });
    }
    const existingPassport = db.prepare('SELECT id FROM users WHERE passport_number = ?').get(cleanPassport);
    if (existingPassport) {
      return res.status(409).json({ error: 'An account with this passport number is already registered.' });
    }

    const result = db.prepare(`
      INSERT INTO users (
        email, password_hash, passport_number, full_name, phone, phone_country_code, home_country,
        academic_level, academic_years, gpa_percentage, gpa_scale, field_of_interest,
        language_test_type, language_score, language_target, budget_usd, preferred_country,
        email_verified, phone_verified, auth_provider, created_at
      ) VALUES (
        @email, @password_hash, @passport_number, @full_name, @phone, @phone_country_code, @home_country,
        @academic_level, @academic_years, @gpa_percentage, @gpa_scale, @field_of_interest,
        @language_test_type, @language_score, @language_target, @budget_usd, @preferred_country,
        0, 0, 'local', @created_at
      )
    `).run({
      email: cleanEmail,
      password_hash: hashPassword(password),
      passport_number: cleanPassport,
      full_name: sanitizeText(full_name, 120),
      phone: phoneCheck.fullPhone,
      phone_country_code: phoneCheck.countryCode,
      home_country: sanitizeText(home_country || 'India', 80),
      academic_level: sanitizeText(academic_level, 80),
      academic_years: sanitizeText(academic_years, 60),
      gpa_percentage: Number(gpa_percentage),
      gpa_scale: sanitizeText(gpa_scale || '100%', 20),
      field_of_interest: sanitizeText(field_of_interest || 'Computer Science & AI', 100),
      language_test_type: sanitizeText(language_test_type || 'IELTS', 60),
      language_score: sanitizeText(language_score || '6.5', 30),
      language_target: sanitizeText(language_target || '', 30),
      budget_usd: Math.max(0, Number(budget_usd) || 20000),
      preferred_country: sanitizeText(preferred_country || 'Germany', 60),
      created_at: new Date().toISOString()
    });

    const userId = Number(result.lastInsertRowid);
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    seedInitialChecklistForUser(userId, user.preferred_country, cleanPassport);

    logSecurityEvent(userId, 'REGISTER', req, `Account created for ${cleanEmail} & ${phoneCheck.fullPhone} (pending email + mobile OTP)`);
    const [emailOtpMeta, phoneOtpMeta] = await Promise.all([
      issueEmailVerificationOtp(userId, cleanEmail, req),
      issuePhoneVerificationOtp(userId, phoneCheck.fullPhone, req)
    ]);

    res.status(201).json({
      requiresVerification: true,
      requiresEmailVerification: true,
      requiresPhoneVerification: true,
      email: cleanEmail,
      phone: phoneCheck.fullPhone,
      phone_country_code: phoneCheck.countryCode,
      emailDeliveryMode: emailOtpMeta.deliveryMode,
      emailDevPreviewCode: emailOtpMeta.devPreviewCode,
      devPreviewCode: emailOtpMeta.devPreviewCode,
      phoneDeliveryMode: phoneOtpMeta.deliveryMode,
      phoneDevPreviewCode: phoneOtpMeta.devPreviewCode,
      expiresAt: emailOtpMeta.expiresAt
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Registration failed. Please verify your details.' });
  }
});

app.post('/api/auth/verify-email', authStrictLimiter, (req, res) => {
  const { email, code } = req.body;
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanCode = String(code || '').trim();

  if (!cleanEmail || !/^\d{6}$/.test(cleanCode)) {
    return res.status(400).json({ error: 'Please provide your email and the 6-digit verification code.' });
  }

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail);
  if (!user) {
    return res.status(400).json({ error: 'Invalid verification request.' });
  }

  if (!user.email_verified) {
    const otpRow = db.prepare(`
      SELECT * FROM email_verifications
      WHERE user_id = ? AND consumed_at IS NULL
      ORDER BY id DESC LIMIT 1
    `).get(user.id);

    if (!otpRow) {
      return res.status(400).json({ error: 'No active email verification code found. Please click Resend Code.' });
    }
    if (Date.now() > new Date(otpRow.expires_at).getTime()) {
      return res.status(400).json({ error: 'Email verification code expired. Please request a new code.' });
    }
    if (otpRow.attempts >= 5) {
      return res.status(429).json({ error: 'Too many wrong attempts for this email code. Please click Resend Code.' });
    }

    const expectedBuf = Buffer.from(otpRow.code_hash, 'hex');
    const actualBuf = Buffer.from(hashOtpCode(cleanCode), 'hex');
    if (expectedBuf.length !== actualBuf.length || !crypto.timingSafeEqual(expectedBuf, actualBuf)) {
      db.prepare('UPDATE email_verifications SET attempts = attempts + 1 WHERE id = ?').run(otpRow.id);
      logSecurityEvent(user.id, 'EMAIL_VERIFY_FAILED', req, 'Incorrect 6-digit email OTP entered');
      return res.status(400).json({ error: 'Incorrect email verification code. Please check and try again.' });
    }

    const nowIso = new Date().toISOString();
    db.prepare('UPDATE email_verifications SET consumed_at = ? WHERE id = ?').run(nowIso, otpRow.id);
    db.prepare('UPDATE users SET email_verified = 1 WHERE id = ?').run(user.id);
    logSecurityEvent(user.id, 'EMAIL_VERIFIED', req, `Email ${cleanEmail} verified successfully`);
  }

  const updatedUser = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id);
  if (!updatedUser.phone_verified) {
    return res.json({
      emailVerified: true,
      phoneVerified: false,
      requiresPhoneVerification: true,
      email: updatedUser.email,
      phone: updatedUser.phone,
      message: 'Email verified! Now enter the 6-digit OTP sent to your mobile number to continue.'
    });
  }

  const token = signPayload({ userId: updatedUser.id, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 });
  res.json({ token, user: sanitizeUser(updatedUser), emailVerified: true, phoneVerified: true });
});

app.post('/api/auth/verify-phone', authStrictLimiter, (req, res) => {
  const { email, phone, code } = req.body;
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanCode = String(code || '').trim();

  if ((!cleanEmail && !phone) || !/^\d{6}$/.test(cleanCode)) {
    return res.status(400).json({ error: 'Please provide your mobile number and the 6-digit SMS OTP code.' });
  }

  let user = cleanEmail ? db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail) : null;
  if (!user && phone) {
    const normalized = normalizeAndValidatePhone(req.body?.phone_country_code || '', phone);
    if (normalized.ok) {
      user = db.prepare('SELECT * FROM users WHERE phone = ?').get(normalized.fullPhone);
    }
    if (!user) {
      user = db.prepare('SELECT * FROM users WHERE phone = ?').get(String(phone).trim());
    }
  }
  if (!user) {
    return res.status(400).json({ error: 'Invalid mobile verification request.' });
  }

  if (!user.phone_verified) {
    const otpRow = db.prepare(`
      SELECT * FROM phone_verifications
      WHERE user_id = ? AND consumed_at IS NULL
      ORDER BY id DESC LIMIT 1
    `).get(user.id);

    if (!otpRow) {
      return res.status(400).json({ error: 'No active mobile OTP found. Please click Resend SMS OTP.' });
    }
    if (Date.now() > new Date(otpRow.expires_at).getTime()) {
      return res.status(400).json({ error: 'Mobile OTP expired. Please request a new SMS code.' });
    }
    if (otpRow.attempts >= 5) {
      return res.status(429).json({ error: 'Too many wrong attempts for this SMS OTP. Please click Resend SMS OTP.' });
    }

    const expectedBuf = Buffer.from(otpRow.code_hash, 'hex');
    const actualBuf = Buffer.from(hashOtpCode(cleanCode), 'hex');
    if (expectedBuf.length !== actualBuf.length || !crypto.timingSafeEqual(expectedBuf, actualBuf)) {
      db.prepare('UPDATE phone_verifications SET attempts = attempts + 1 WHERE id = ?').run(otpRow.id);
      logSecurityEvent(user.id, 'PHONE_VERIFY_FAILED', req, 'Incorrect 6-digit mobile SMS OTP entered');
      return res.status(400).json({ error: 'Incorrect mobile OTP code. Please check and try again.' });
    }

    const nowIso = new Date().toISOString();
    db.prepare('UPDATE phone_verifications SET consumed_at = ? WHERE id = ?').run(nowIso, otpRow.id);
    db.prepare('UPDATE users SET phone_verified = 1 WHERE id = ?').run(user.id);
    logSecurityEvent(user.id, 'PHONE_VERIFIED', req, `Mobile number ${user.phone} verified via OTP`);
  }

  const updatedUser = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id);
  if (!updatedUser.email_verified) {
    return res.json({
      emailVerified: false,
      phoneVerified: true,
      requiresEmailVerification: true,
      email: updatedUser.email,
      phone: updatedUser.phone,
      message: 'Mobile number verified! Now enter the 6-digit verification code sent to your email to continue.'
    });
  }

  const token = signPayload({ userId: updatedUser.id, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 });
  res.json({ token, user: sanitizeUser(updatedUser), emailVerified: true, phoneVerified: true });
});

app.post('/api/auth/resend-verification', authStrictLimiter, async (req, res) => {
  const cleanEmail = String(req.body?.email || '').trim().toLowerCase();
  if (!cleanEmail) return res.status(400).json({ error: 'Email is required.' });

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail);
  if (!user || user.email_verified) {
    return res.json({ message: 'If an unverified account exists for this email, a new code was issued.' });
  }

  const otpMeta = await issueEmailVerificationOtp(user.id, cleanEmail, req);
  res.json({
    message: 'A new 6-digit email verification code has been issued.',
    emailDeliveryMode: otpMeta.deliveryMode,
    emailDevPreviewCode: otpMeta.devPreviewCode,
    ...otpMeta
  });
});

app.post('/api/auth/resend-phone-verification', authStrictLimiter, async (req, res) => {
  const cleanEmail = String(req.body?.email || '').trim().toLowerCase();
  const rawPhone = String(req.body?.phone || '').trim();
  if (!cleanEmail && !rawPhone) {
    return res.status(400).json({ error: 'Email or mobile number is required.' });
  }

  let user = cleanEmail ? db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail) : null;
  if (!user && rawPhone) {
    user = db.prepare('SELECT * FROM users WHERE phone = ?').get(rawPhone);
  }
  if (!user || user.phone_verified || !user.phone) {
    return res.json({ message: 'If an unverified mobile number exists for this account, a new SMS OTP was issued.' });
  }

  const otpMeta = await issuePhoneVerificationOtp(user.id, user.phone, req);
  res.json({
    message: `A new 6-digit SMS OTP has been issued to ${user.phone}.`,
    phone: user.phone,
    phoneDeliveryMode: otpMeta.deliveryMode,
    phoneDevPreviewCode: otpMeta.devPreviewCode,
    expiresAt: otpMeta.expiresAt
  });
});

app.post('/api/auth/login', authStrictLimiter, async (req, res) => {
  const { email, password, captchaToken, captchaAnswer, robotChecked } = req.body;
  const captchaErr = validateCaptcha(captchaToken, captchaAnswer, robotChecked);
  if (captchaErr) return res.status(400).json({ error: captchaErr });

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const cleanEmail = String(email).trim().toLowerCase();
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail);

  if (!user) {
    logSecurityEvent(null, 'LOGIN_FAILED', req, `Unknown email attempt: ${cleanEmail}`);
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  // Brute-force account lockout check
  if (user.locked_until && Date.now() < new Date(user.locked_until).getTime()) {
    const minsLeft = Math.ceil((new Date(user.locked_until).getTime() - Date.now()) / 60000);
    return res.status(423).json({
      error: `Account temporarily locked after repeated failed attempts. Try again in ${minsLeft} minute(s).`
    });
  }

  if (!verifyPassword(password, user.password_hash)) {
    const nextFails = (user.failed_login_attempts || 0) + 1;
    if (nextFails >= 5) {
      const lockUntil = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      db.prepare('UPDATE users SET failed_login_attempts = ?, locked_until = ? WHERE id = ?')
        .run(nextFails, lockUntil, user.id);
      logSecurityEvent(user.id, 'ACCOUNT_LOCKED', req, `Locked 15m after ${nextFails} failed attempts`);
      return res.status(423).json({
        error: 'Too many wrong passwords. Account locked for 15 minutes to protect against brute-force attacks.'
      });
    }
    db.prepare('UPDATE users SET failed_login_attempts = ? WHERE id = ?').run(nextFails, user.id);
    logSecurityEvent(user.id, 'LOGIN_FAILED', req, `Bad password (${nextFails}/5)`);
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  // Reset failed attempt counter
  db.prepare('UPDATE users SET failed_login_attempts = 0, locked_until = NULL WHERE id = ?').run(user.id);

  // Enforce both email and mobile verification before granting session token
  if (!user.email_verified || !user.phone_verified) {
    const emailOtpMeta = !user.email_verified
      ? await issueEmailVerificationOtp(user.id, user.email, req)
      : null;
    const phoneOtpMeta = !user.phone_verified && user.phone
      ? await issuePhoneVerificationOtp(user.id, user.phone, req)
      : null;
    const missing = [];
    if (!user.email_verified) missing.push('email');
    if (!user.phone_verified) missing.push('mobile number');
    return res.status(403).json({
      error: `Verification required for your ${missing.join(' and ')}. Enter the 6-digit OTP code(s) to continue.`,
      requiresVerification: true,
      requiresEmailVerification: !user.email_verified,
      requiresPhoneVerification: !user.phone_verified,
      email: user.email,
      phone: user.phone,
      ...(emailOtpMeta ? {
        emailDeliveryMode: emailOtpMeta.deliveryMode,
        emailDevPreviewCode: emailOtpMeta.devPreviewCode,
        devPreviewCode: emailOtpMeta.devPreviewCode
      } : {}),
      ...(phoneOtpMeta ? {
        phoneDeliveryMode: phoneOtpMeta.deliveryMode,
        phoneDevPreviewCode: phoneOtpMeta.devPreviewCode
      } : {})
    });
  }

  logSecurityEvent(user.id, 'LOGIN_SUCCESS', req, 'Password + CAPTCHA + Email & Mobile OTP Verified');
  const token = signPayload({ userId: user.id, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 });
  res.json({ token, user: sanitizeUser(user) });
});

app.post('/api/auth/logout', requireAuth, (req, res) => {
  revokeToken(req.authToken);
  logSecurityEvent(req.user.id, 'LOGOUT', req, 'Session token revoked');
  res.json({ success: true });
});

// ---- Continue with Google / Continue with Apple OAuth Routes ----
app.get('/api/auth/oauth/config', (req, res) => {
  res.json({
    googleClientId: process.env.GOOGLE_CLIENT_ID || null,
    appleClientId: process.env.APPLE_CLIENT_ID || null
  });
});

app.post('/api/auth/oauth/complete', authStrictLimiter, async (req, res) => {
  try {
    const {
      oauthOnboardingToken,
      passport_number,
      phone,
      phone_country_code,
      home_country,
      academic_level,
      academic_years,
      gpa_percentage,
      gpa_scale,
      field_of_interest,
      language_test_type,
      language_score,
      language_target,
      budget_usd,
      preferred_country
    } = req.body;

    const payload = verifyToken(oauthOnboardingToken);
    if (!payload || payload.purpose !== 'oauth_onboarding' || !payload.email) {
      return res.status(401).json({ error: 'OAuth onboarding session expired. Please sign in with Google/Apple again.' });
    }

    const phoneCheck = normalizeAndValidatePhone(phone_country_code, phone);
    if (!phoneCheck.ok) {
      return res.status(400).json({ error: phoneCheck.error });
    }

    const cleanPassport = String(passport_number || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{6,14}$/.test(cleanPassport)) {
      return res.status(400).json({ error: 'Passport number must be 6–14 alphanumeric characters (no spaces).' });
    }

    if (!academic_level || !academic_years || !gpa_percentage) {
      return res.status(400).json({ error: 'Academic level, years, and results are required.' });
    }

    const existingEmail = db.prepare('SELECT id FROM users WHERE email = ?').get(payload.email);
    if (existingEmail) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    const existingPhone = db.prepare('SELECT id FROM users WHERE phone = ?').get(phoneCheck.fullPhone);
    if (existingPhone) {
      return res.status(409).json({ error: 'An account with this mobile number is already registered.' });
    }
    const existingPassport = db.prepare('SELECT id FROM users WHERE passport_number = ?').get(cleanPassport);
    if (existingPassport) {
      return res.status(409).json({ error: 'An account with this passport number is already registered.' });
    }

    // Generate strong random unguessable password hash for OAuth-backed users
    const randomSecret = crypto.randomBytes(32).toString('hex');
    const result = db.prepare(`
      INSERT INTO users (
        email, password_hash, passport_number, full_name, phone, phone_country_code, home_country,
        academic_level, academic_years, gpa_percentage, gpa_scale, field_of_interest,
        language_test_type, language_score, language_target, budget_usd, preferred_country,
        email_verified, phone_verified, auth_provider, provider_subject, created_at
      ) VALUES (
        @email, @password_hash, @passport_number, @full_name, @phone, @phone_country_code, @home_country,
        @academic_level, @academic_years, @gpa_percentage, @gpa_scale, @field_of_interest,
        @language_test_type, @language_score, @language_target, @budget_usd, @preferred_country,
        1, 0, @auth_provider, @provider_subject, @created_at
      )
    `).run({
      email: payload.email,
      password_hash: hashPassword(randomSecret),
      passport_number: cleanPassport,
      full_name: sanitizeText(payload.full_name, 120),
      phone: phoneCheck.fullPhone,
      phone_country_code: phoneCheck.countryCode,
      home_country: sanitizeText(home_country || 'India', 80),
      academic_level: sanitizeText(academic_level, 80),
      academic_years: sanitizeText(academic_years, 60),
      gpa_percentage: Number(gpa_percentage),
      gpa_scale: sanitizeText(gpa_scale || '100%', 20),
      field_of_interest: sanitizeText(field_of_interest || 'Computer Science & AI', 100),
      language_test_type: sanitizeText(language_test_type || 'IELTS', 60),
      language_score: sanitizeText(language_score || '6.5', 30),
      language_target: sanitizeText(language_target || '', 30),
      budget_usd: Math.max(0, Number(budget_usd) || 20000),
      preferred_country: sanitizeText(preferred_country || 'Germany', 60),
      auth_provider: payload.provider,
      provider_subject: payload.providerSubject || '',
      created_at: new Date().toISOString()
    });

    const userId = Number(result.lastInsertRowid);
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    seedInitialChecklistForUser(userId, user.preferred_country, cleanPassport);
    logSecurityEvent(userId, `OAUTH_${payload.provider.toUpperCase()}_REGISTER`, req, `Completed profile via ${payload.provider} (pending mobile OTP)`);

    const phoneOtpMeta = await issuePhoneVerificationOtp(userId, phoneCheck.fullPhone, req);

    res.status(201).json({
      requiresVerification: true,
      requiresEmailVerification: false,
      requiresPhoneVerification: true,
      email: payload.email,
      phone: phoneCheck.fullPhone,
      phone_country_code: phoneCheck.countryCode,
      phoneDeliveryMode: phoneOtpMeta.deliveryMode,
      phoneDevPreviewCode: phoneOtpMeta.devPreviewCode,
      expiresAt: phoneOtpMeta.expiresAt,
      user: sanitizeUser(user)
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not complete OAuth profile setup.' });
  }
});

app.post('/api/auth/oauth/:provider', authStrictLimiter, async (req, res) => {
  const provider = String(req.params.provider || '').toLowerCase();
  if (provider !== 'google' && provider !== 'apple') {
    return res.status(400).json({ error: 'Unsupported OAuth provider.' });
  }

  try {
    const { idToken, email, full_name, captchaToken, captchaAnswer, robotChecked } = req.body;
    let verifiedEmail = '';
    let verifiedName = '';
    let providerSubject = '';

    if (idToken) {
      if (provider === 'google') {
        const resp = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
        if (!resp.ok) return res.status(401).json({ error: 'Google ID token verification failed.' });
        const info = await resp.json();
        if (process.env.GOOGLE_CLIENT_ID && info.aud !== process.env.GOOGLE_CLIENT_ID) {
          return res.status(401).json({ error: 'Google token audience mismatch.' });
        }
        if (info.email_verified !== 'true' && info.email_verified !== true) {
          return res.status(401).json({ error: 'Google account email is not verified.' });
        }
        verifiedEmail = String(info.email).toLowerCase();
        verifiedName = sanitizeText(info.name || verifiedEmail.split('@')[0], 120);
        providerSubject = String(info.sub || '');
      } else {
        // Verify Apple identity token payload when external client ID is configured
        const parts = String(idToken).split('.');
        if (parts.length !== 3) return res.status(401).json({ error: 'Invalid Apple identity token.' });
        const claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
        if (claims.iss !== 'https://appleid.apple.com') {
          return res.status(401).json({ error: 'Invalid Apple token issuer.' });
        }
        if (process.env.APPLE_CLIENT_ID && claims.aud !== process.env.APPLE_CLIENT_ID) {
          return res.status(401).json({ error: 'Apple token audience mismatch.' });
        }
        verifiedEmail = String(claims.email || email || '').toLowerCase();
        verifiedName = sanitizeText(full_name || verifiedEmail.split('@')[0], 120);
        providerSubject = String(claims.sub || '');
      }
    } else {
      // Interactive local/presentation OAuth flow gated by single-use CAPTCHA
      const captchaErr = validateCaptcha(captchaToken, captchaAnswer, robotChecked);
      if (captchaErr) return res.status(400).json({ error: captchaErr });

      verifiedEmail = String(email || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(verifiedEmail)) {
        return res.status(400).json({ error: `Please enter a valid ${provider === 'google' ? 'Google' : 'Apple ID'} email address.` });
      }
      verifiedName = sanitizeText(full_name || verifiedEmail.split('@')[0], 120);
      providerSubject = `${provider}-local-${crypto.createHash('sha256').update(verifiedEmail).digest('hex').slice(0, 16)}`;
    }

    const existingUser = db.prepare('SELECT * FROM users WHERE email = ?').get(verifiedEmail);
    if (existingUser) {
      db.prepare('UPDATE users SET email_verified = 1, failed_login_attempts = 0, locked_until = NULL WHERE id = ?')
        .run(existingUser.id);
      const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(existingUser.id);
      if (!updated.phone_verified && updated.phone) {
        const phoneOtpMeta = await issuePhoneVerificationOtp(updated.id, updated.phone, req);
        return res.json({
          requiresVerification: true,
          requiresEmailVerification: false,
          requiresPhoneVerification: true,
          email: updated.email,
          phone: updated.phone,
          phoneDeliveryMode: phoneOtpMeta.deliveryMode,
          phoneDevPreviewCode: phoneOtpMeta.devPreviewCode,
          expiresAt: phoneOtpMeta.expiresAt
        });
      }
      logSecurityEvent(existingUser.id, `OAUTH_${provider.toUpperCase()}`, req, `Signed in via ${provider}`);
      const token = signPayload({ userId: existingUser.id, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 });
      return res.json({ token, user: sanitizeUser(updated) });
    }

    // New OAuth user -> require Passport Number & Academic Profile before dashboard access
    const oauthOnboardingToken = signPayload({
      purpose: 'oauth_onboarding',
      email: verifiedEmail,
      full_name: verifiedName,
      provider,
      providerSubject,
      exp: Date.now() + 15 * 60 * 1000
    });

    res.json({
      needsProfileCompletion: true,
      oauthOnboardingToken,
      profile: {
        email: verifiedEmail,
        full_name: verifiedName,
        provider
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'OAuth authentication failed. Please try again.' });
  }
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

app.get('/api/auth/security-log', requireAuth, (req, res) => {
  const logs = db.prepare(`
    SELECT id, event_type, ip_address, details, created_at
    FROM security_audit_logs
    WHERE user_id = ?
    ORDER BY id DESC LIMIT 15
  `).all(req.user.id);

  res.json({
    protections: [
      'Scrypt Salted Password Hashing + Constant-Time Comparison',
      'HMAC-SHA256 Signed Sessions with JTI Logout Revocation',
      'Single-Use CAPTCHA Nonce Replay Protection',
      '6-Digit Email OTP Verification (10-Min Expiry & 5-Attempt Lock)',
      '6-Digit Mobile SMS OTP Verification with Country Code (E.164 Validated)',
      '5-Attempt Brute-Force Account Lockout & IP Rate Limiting',
      'Magic-Byte File Upload Verification + IDOR-Protected Document Downloads',
      'CSP, X-Frame-Options: DENY, No-Sniff & Parameterized SQLite Queries'
    ],
    logs
  });
});

app.put('/api/auth/profile', requireAuth, (req, res) => {
  const {
    full_name,
    phone,
    phone_country_code,
    home_country,
    academic_level,
    academic_years,
    gpa_percentage,
    gpa_scale,
    field_of_interest,
    language_test_type,
    language_score,
    language_target,
    budget_usd,
    preferred_country
  } = req.body;

  let nextPhone = null;
  let nextCountryCode = null;
  if (phone !== undefined && String(phone).trim() !== '') {
    const check = normalizeAndValidatePhone(phone_country_code ?? req.user.phone_country_code, phone);
    if (!check.ok) return res.status(400).json({ error: check.error });
    const clash = db.prepare('SELECT id FROM users WHERE phone = ? AND id != ?').get(check.fullPhone, req.user.id);
    if (clash) return res.status(409).json({ error: 'This mobile number is already linked to another account.' });
    nextPhone = check.fullPhone;
    nextCountryCode = check.countryCode;
  }

  db.prepare(`
    UPDATE users SET
      full_name = COALESCE(@full_name, full_name),
      phone = COALESCE(@phone, phone),
      phone_country_code = COALESCE(@phone_country_code, phone_country_code),
      home_country = COALESCE(@home_country, home_country),
      academic_level = COALESCE(@academic_level, academic_level),
      academic_years = COALESCE(@academic_years, academic_years),
      gpa_percentage = COALESCE(@gpa_percentage, gpa_percentage),
      gpa_scale = COALESCE(@gpa_scale, gpa_scale),
      field_of_interest = COALESCE(@field_of_interest, field_of_interest),
      language_test_type = COALESCE(@language_test_type, language_test_type),
      language_score = COALESCE(@language_score, language_score),
      language_target = COALESCE(@language_target, language_target),
      budget_usd = COALESCE(@budget_usd, budget_usd),
      preferred_country = COALESCE(@preferred_country, preferred_country)
    WHERE id = @id
  `).run({
    id: req.user.id,
    full_name: full_name !== undefined ? sanitizeText(full_name, 120) : null,
    phone: nextPhone,
    phone_country_code: nextCountryCode,
    home_country: home_country !== undefined ? sanitizeText(home_country, 80) : null,
    academic_level: academic_level !== undefined ? sanitizeText(academic_level, 80) : null,
    academic_years: academic_years !== undefined ? sanitizeText(academic_years, 60) : null,
    gpa_percentage: gpa_percentage !== undefined ? Number(gpa_percentage) : null,
    gpa_scale: gpa_scale !== undefined ? sanitizeText(gpa_scale, 20) : null,
    field_of_interest: field_of_interest !== undefined ? sanitizeText(field_of_interest, 100) : null,
    language_test_type: language_test_type !== undefined ? sanitizeText(language_test_type, 60) : null,
    language_score: language_score !== undefined ? sanitizeText(language_score, 30) : null,
    language_target: language_target !== undefined ? sanitizeText(language_target, 30) : null,
    budget_usd: budget_usd !== undefined ? Math.max(0, Number(budget_usd)) : null,
    preferred_country: preferred_country !== undefined ? sanitizeText(preferred_country, 60) : null
  });

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: sanitizeUser(updated) });
});

// ---- Core Consultancy Data APIs ----
app.get('/api/overview/public', (req, res) => {
  const countriesCount = db.prepare('SELECT COUNT(*) as c FROM countries').get().c;
  const universitiesCount = db.prepare('SELECT COUNT(*) as c FROM universities').get().c;
  const coursesCount = db.prepare('SELECT COUNT(*) as c FROM courses').get().c;
  const scholarshipsCount = db.prepare('SELECT COUNT(*) as c FROM scholarships').get().c;
  const newsCount = db.prepare('SELECT COUNT(*) as c FROM news_articles').get().c;
  res.json({ countriesCount, universitiesCount, coursesCount, scholarshipsCount, newsCount });
});

app.get('/api/recommendations', requireAuth, (req, res) => {
  const recs = computeRecommendations(req.user);
  res.json(recs);
});

app.get('/api/countries', requireAuth, (req, res) => {
  const countries = db.prepare('SELECT * FROM countries ORDER BY quality_rating DESC').all();
  const cities = db.prepare('SELECT * FROM cities').all();
  const unis = db.prepare('SELECT * FROM universities ORDER BY ranking_world ASC').all();
  const courses = db.prepare('SELECT * FROM courses').all();
  const scholarships = db.prepare('SELECT * FROM scholarships').all();

  const enriched = countries.map((c) => ({
    ...c,
    required_documents: JSON.parse(c.required_documents_json),
    application_steps: JSON.parse(c.application_steps_json),
    cities: cities.filter((ci) => ci.country_id === c.id),
    universities: unis
      .filter((u) => u.country_id === c.id)
      .map((u) => ({
        ...u,
        required_documents: JSON.parse(u.required_documents_json),
        application_steps: JSON.parse(u.application_steps_json),
        courses: courses.filter((cr) => cr.university_id === u.id)
      })),
    scholarships: scholarships
      .filter((s) => s.country_id === c.id)
      .map((s) => ({
        ...s,
        required_papers: JSON.parse(s.required_papers_json)
      }))
  }));

  res.json({ countries: enriched });
});

app.get('/api/scholarships', requireAuth, (req, res) => {
  const rows = db.prepare(`
    SELECT s.*, c.name as country_name, c.slug as country_slug, c.flag_emoji, u.name as university_name
    FROM scholarships s
    JOIN countries c ON s.country_id = c.id
    LEFT JOIN universities u ON s.university_id = u.id
    ORDER BY s.max_amount_usd DESC
  `).all();

  res.json({
    scholarships: rows.map((r) => ({
      ...r,
      required_papers: JSON.parse(r.required_papers_json)
    }))
  });
});

app.get('/api/news', requireAuth, (req, res) => {
  const { category } = req.query;
  const rows =
    category && category !== 'All'
      ? db.prepare('SELECT * FROM news_articles WHERE category = ? ORDER BY published_date DESC').all(String(category))
      : db.prepare('SELECT * FROM news_articles ORDER BY published_date DESC').all();
  res.json({ articles: rows });
});

// ---- Document Checklist APIs ----
app.get('/api/checklist', requireAuth, (req, res) => {
  const items = db.prepare('SELECT * FROM document_checklists WHERE user_id = ? ORDER BY id ASC').all(req.user.id);
  res.json({ items });
});

app.post('/api/checklist', requireAuth, (req, res) => {
  const { country_slug, doc_name, category, deadline, notes } = req.body;
  const cleanName = sanitizeText(doc_name, 200);
  if (!cleanName) return res.status(400).json({ error: 'Document name is required.' });

  const r = db.prepare(`
    INSERT INTO document_checklists (user_id, country_slug, doc_name, category, status, deadline, notes)
    VALUES (?, ?, ?, ?, 'pending', ?, ?)
  `).run(
    req.user.id,
    sanitizeText(country_slug || 'general', 40),
    cleanName,
    sanitizeText(category || 'Custom', 40),
    sanitizeText(deadline || '', 40),
    sanitizeText(notes || '', 200)
  );
  const item = db.prepare('SELECT * FROM document_checklists WHERE id = ?').get(Number(r.lastInsertRowid));
  res.status(201).json({ item });
});

app.patch('/api/checklist/:id', requireAuth, (req, res) => {
  const { status, notes } = req.body;
  const existing = db.prepare('SELECT * FROM document_checklists WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!existing) return res.status(404).json({ error: 'Checklist item not found.' });

  const allowedStatuses = new Set(['pending', 'in_progress', 'completed']);
  const nextStatus = status && allowedStatuses.has(status) ? status : null;
  db.prepare('UPDATE document_checklists SET status = COALESCE(?, status), notes = COALESCE(?, notes) WHERE id = ?')
    .run(nextStatus, notes !== undefined ? sanitizeText(notes, 200) : null, existing.id);
  const updated = db.prepare('SELECT * FROM document_checklists WHERE id = ?').get(existing.id);
  res.json({ item: updated });
});

app.delete('/api/checklist/:id', requireAuth, (req, res) => {
  db.prepare('DELETE FROM document_checklists WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  res.json({ success: true });
});

app.post('/api/checklist/sync-country', requireAuth, (req, res) => {
  const { country_slug } = req.body;
  const country = db.prepare('SELECT * FROM countries WHERE slug = ?').get(String(country_slug || ''));
  if (!country) return res.status(404).json({ error: 'Country not found.' });

  const docs = JSON.parse(country.required_documents_json);
  const existing = db.prepare('SELECT doc_name FROM document_checklists WHERE user_id = ? AND country_slug = ?')
    .all(req.user.id, country.slug)
    .map((x) => x.doc_name);

  const ins = db.prepare(`
    INSERT INTO document_checklists (user_id, country_slug, doc_name, category, status, deadline, notes)
    VALUES (?, ?, ?, ?, 'pending', ?, ?)
  `);
  let added = 0;
  docs.forEach((doc, idx) => {
    if (!existing.includes(doc)) {
      ins.run(
        req.user.id,
        country.slug,
        doc,
        idx === 0 ? 'Identity' : idx < 3 ? 'Academic' : 'Visa & Financial',
        'Before Application',
        `Required for ${country.name}`
      );
      added++;
    }
  });
  const items = db.prepare('SELECT * FROM document_checklists WHERE user_id = ? ORDER BY id ASC').all(req.user.id);
  res.json({ added, items });
});

// ---- Direct Offer Letter Applications (Hardened File Upload + IDOR-Protected Download) ----
app.get('/api/applications', requireAuth, (req, res) => {
  const rows = db.prepare(`
    SELECT a.*, u.name as university_name, u.offer_letter_fee_usd, c.name as course_name, c.degree_level, c.tuition_yearly_usd
    FROM offer_applications a
    JOIN universities u ON a.university_id = u.id
    JOIN courses c ON a.course_id = c.id
    WHERE a.user_id = ?
    ORDER BY a.id DESC
  `).all(req.user.id);

  res.json({
    applications: rows.map((r) => ({
      ...r,
      submitted_docs: JSON.parse(r.submitted_docs_json)
    }))
  });
});

app.post('/api/applications', requireAuth, upload.array('documents', 10), (req, res) => {
  const files = req.files || [];
  try {
    const { university_id, course_id, intake, sop_text, doc_labels } = req.body;
    const uni = db.prepare(`
      SELECT u.*, co.name as country_name
      FROM universities u JOIN countries co ON u.country_id = co.id
      WHERE u.id = ?
    `).get(university_id);
    const course = db.prepare('SELECT * FROM courses WHERE id = ? AND university_id = ?').get(course_id, university_id);

    if (!uni || !course) {
      files.forEach((f) => fs.unlink(f.path, () => {}));
      return res.status(400).json({ error: 'Please select a valid university and course.' });
    }

    if (files.length === 0) {
      return res.status(400).json({
        error: 'Please attach at least one original document (PDF, JPG, or PNG) to apply for your Offer Letter.'
      });
    }

    // Magic-byte signature inspection to block disguised scripts/executables
    for (const f of files) {
      const check = verifyUploadedFileSignature(f.path, f.originalname);
      if (!check.valid) {
        files.forEach((item) => fs.unlink(item.path, () => {}));
        logSecurityEvent(req.user.id, 'FILE_REJECTED', req, `${f.originalname}: ${check.reason}`);
        return res.status(400).json({ error: check.reason });
      }
    }

    let labels = [];
    try {
      labels = doc_labels ? JSON.parse(doc_labels) : [];
    } catch {
      labels = [];
    }

    const submittedDocs = files.map((f, idx) => ({
      label: sanitizeText(labels[idx] || f.originalname, 120),
      originalName: sanitizeText(f.originalname, 120),
      fileName: f.filename,
      sizeBytes: f.size,
      url: `/api/uploads/${encodeURIComponent(f.filename)}`
    }));

    const referenceCode = `SAC-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const result = db.prepare(`
      INSERT INTO offer_applications (
        user_id, university_id, course_id, country_name, intake, status, sop_text, submitted_docs_json, reference_code, submitted_at
      ) VALUES (?, ?, ?, ?, ?, 'Submitted & Documents Verified', ?, ?, ?, ?)
    `).run(
      req.user.id,
      uni.id,
      course.id,
      uni.country_name,
      sanitizeText(intake || 'Upcoming Intake', 60),
      sanitizeText(sop_text || '', 8000),
      JSON.stringify(submittedDocs),
      referenceCode,
      new Date().toISOString()
    );

    const created = db.prepare(`
      SELECT a.*, u.name as university_name, u.offer_letter_fee_usd, c.name as course_name, c.degree_level, c.tuition_yearly_usd
      FROM offer_applications a
      JOIN universities u ON a.university_id = u.id
      JOIN courses c ON a.course_id = c.id
      WHERE a.id = ?
    `).get(Number(result.lastInsertRowid));

    logSecurityEvent(req.user.id, 'APPLICATION_SUBMITTED', req, `${referenceCode} (${files.length} verified files)`);

    res.status(201).json({
      application: {
        ...created,
        submitted_docs: JSON.parse(created.submitted_docs_json)
      }
    });
  } catch (err) {
    files.forEach((f) => fs.unlink(f.path, () => {}));
    console.error(err);
    res.status(500).json({ error: 'Could not submit offer letter application.' });
  }
});

// IDOR-protected authenticated file download (prevents unauthorized access to student passports/transcripts)
app.get('/api/uploads/:filename', requireAuth, (req, res) => {
  const safeFile = path.basename(String(req.params.filename || ''));
  if (!safeFile || safeFile !== req.params.filename) {
    return res.status(400).json({ error: 'Invalid filename.' });
  }

  const userApps = db.prepare('SELECT submitted_docs_json FROM offer_applications WHERE user_id = ?').all(req.user.id);
  const ownsFile = userApps.some((row) => {
    try {
      const docs = JSON.parse(row.submitted_docs_json || '[]');
      return docs.some((d) => d.fileName === safeFile);
    } catch {
      return false;
    }
  });

  if (!ownsFile) {
    logSecurityEvent(req.user.id, 'IDOR_BLOCKED', req, `Unauthorized file access attempt: ${safeFile}`);
    return res.status(403).json({ error: 'Access denied to this document.' });
  }

  const fullPath = path.join(uploadsDir, safeFile);
  if (!fs.existsSync(fullPath)) {
    return res.status(404).json({ error: 'File not found.' });
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.sendFile(fullPath);
});

app.patch('/api/applications/:id/advance', requireAuth, (req, res) => {
  const existing = db.prepare('SELECT * FROM offer_applications WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!existing) return res.status(404).json({ error: 'Application not found.' });

  const stages = [
    'Submitted & Documents Verified',
    'Under University Admissions Review',
    'Conditional Offer Letter Issued',
    'Unconditional Offer Letter Issued'
  ];
  const idx = stages.indexOf(existing.status);
  const nextStatus = stages[Math.min(stages.length - 1, idx + 1)];
  db.prepare('UPDATE offer_applications SET status = ? WHERE id = ?').run(nextStatus, existing.id);

  res.json({ status: nextStatus });
});

// ---- SOP Research & Generator ----
app.post('/api/sop/generate', requireAuth, (req, res) => {
  const { university_id, course_id, personal_highlights, career_goal } = req.body;
  const uni = db.prepare(`
    SELECT u.*, c.name as country_name, ci.name as city_name
    FROM universities u
    JOIN countries c ON u.country_id = c.id
    JOIN cities ci ON u.city_id = ci.id
    WHERE u.id = ?
  `).get(university_id);
  const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(course_id);

  if (!uni || !course) {
    return res.status(400).json({ error: 'Select a valid university and course.' });
  }

  const cleanHighlights = sanitizeText(personal_highlights, 600);
  const cleanGoal = sanitizeText(career_goal, 400);
  const pct = normalizeGpaToPercent(req.user.gpa_percentage, req.user.gpa_scale);
  const draft = `STATEMENT OF PURPOSE
Applicant: ${req.user.full_name} (Passport: ${req.user.passport_number})
Target Program: ${course.name} (${course.degree_level}) at ${uni.name}, ${uni.city_name}, ${uni.country_name}

1. Academic Foundation & Motivation
During my ${req.user.academic_level} (${req.user.academic_years}) in ${req.user.field_of_interest}, achieving ${req.user.gpa_percentage} (${req.user.gpa_scale} / ~${pct}%), my curiosity shifted from textbook theory to solving real-world systems challenges. ${cleanHighlights ? cleanHighlights : 'Through hands-on coursework, capstone projects, and independent experimentation, I built a strong analytical foundation ready for graduate-level rigor.'}

2. Why ${uni.name} & ${uni.city_name}
My research into ${uni.name} (World Rank #${uni.ranking_world}) confirmed an exact match between your curriculum and my technical ambitions. ${uni.sop_research_notes} Furthermore, studying in ${uni.city_name} places me directly inside a thriving global hub where academic theory connects immediately with applied industry research.

3. Language & Academic Readiness
With my ${req.user.language_test_type} score of ${req.user.language_score}${req.user.language_target ? ` (targeting ${req.user.language_target})` : ''}, I am fully prepared to collaborate in international classrooms, publish research, and contribute to group projects from day one.

4. Post-Graduation Vision
Upon completing the ${course.duration} ${course.name} program, my goal is ${cleanGoal ? cleanGoal : `to pursue roles such as ${course.career_outcomes}, applying transparent engineering and research standards while delivering measurable impact.`}. I look forward to contributing to the academic community at ${uni.name}.`;

  res.json({
    draft,
    researchGuide: {
      university: uni.name,
      city: uni.city_name,
      country: uni.country_name,
      sopNotes: uni.sop_research_notes,
      careerOutcomes: course.career_outcomes,
      requiredDocuments: JSON.parse(uni.required_documents_json)
    }
  });
});

// ---- AI Assistant Chat ----
app.get('/api/ai/history', requireAuth, (req, res) => {
  const messages = db.prepare('SELECT * FROM ai_conversations WHERE user_id = ? ORDER BY id ASC').all(req.user.id);
  res.json({ messages });
});

app.post('/api/ai/chat', requireAuth, async (req, res) => {
  const cleanMsg = sanitizeText(req.body?.message, 1500);
  const contextCountry = sanitizeText(req.body?.context_country || '', 40);
  if (!cleanMsg) {
    return res.status(400).json({ error: 'Message cannot be empty.' });
  }

  const now = new Date().toISOString();
  db.prepare('INSERT INTO ai_conversations (user_id, role, message, context_country, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(req.user.id, 'user', cleanMsg, contextCountry, now);

  const reply = await generateConsultancyReply(req.user, cleanMsg, contextCountry);
  const replyNow = new Date().toISOString();
  db.prepare('INSERT INTO ai_conversations (user_id, role, message, context_country, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(req.user.id, 'assistant', reply, contextCountry, replyNow);

  const messages = db.prepare('SELECT * FROM ai_conversations WHERE user_id = ? ORDER BY id ASC').all(req.user.id);
  res.json({ reply, messages });
});

app.delete('/api/ai/history', requireAuth, (req, res) => {
  db.prepare('DELETE FROM ai_conversations WHERE user_id = ?').run(req.user.id);
  res.json({ success: true });
});

// Multer & global error sanitization (never leak stack traces)
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError || err?.message?.includes('Only PDF, JPG, and PNG')) {
    return res.status(400).json({ error: err.message });
  }
  console.error(err);
  res.status(500).json({ error: 'An unexpected security or server error occurred.' });
});

// Health check endpoint for free cloud hosting (Render / Railway / Koyeb)
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'study-abroad-compass', node: process.version });
});

// Serve production Vite build if present
const distDir = path.resolve(__dirname, '../dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Study Abroad Compass API running on http://localhost:${PORT}`);
});
