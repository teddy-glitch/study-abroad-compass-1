import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';

const TEST_PORT = 4098;
const BASE = `http://127.0.0.1:${TEST_PORT}`;

function solveChallenge(cap) {
  if (cap.mode === 'code') {
    const match = cap.question.match(/Select the matching code:\s*(\S+)/);
    return match ? match[1] : cap.options[0];
  }
  const mathMatch = cap.question.match(/(\d+)\s*\+\s*(\d+)/);
  if (mathMatch) {
    return String(Number(mathMatch[1]) + Number(mathMatch[2]));
  }
  return '';
}

async function waitForServer(timeoutMs = 8000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(`${BASE}/api/overview/public`);
      if (r.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('Server did not become ready in time');
}

async function run() {
  const proc = spawn(process.execPath, ['server/index.js'], {
    env: { ...process.env, PORT: String(TEST_PORT) },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  let stderr = '';
  proc.stderr.on('data', (d) => { stderr += d.toString(); });

  try {
    await waitForServer();

    // 1. Security Headers Verification
    const htmlRes = await fetch(`${BASE}/`);
    assert.equal(htmlRes.status, 200);
    assert.equal(htmlRes.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(htmlRes.headers.get('x-frame-options'), 'DENY');
    assert.ok(htmlRes.headers.get('content-security-policy')?.includes("frame-ancestors 'none'"));
    assert.equal(htmlRes.headers.get('x-powered-by'), null);
    console.log('PASS security headers & CSP');

    // 2. Weak Password Rejection + CAPTCHA Replay Protection
    const capWeak = await (await fetch(`${BASE}/api/auth/captcha`)).json();
    const ansWeak = solveChallenge(capWeak);
    const unique = Date.now().toString().slice(-7);
    const baseUser = {
      email: `sec${unique}@compass.edu`,
      password: 'weak',
      passport_number: `SC${unique}`,
      full_name: 'Security Test User',
      phone_country_code: '+91',
      phone: `987${unique}`,
      academic_level: 'Undergraduate (Bachelor Completed)',
      academic_years: '2022 - 2026',
      gpa_percentage: 85,
      gpa_scale: '100%',
      field_of_interest: 'Computer Science & AI',
      language_test_type: 'IELTS',
      language_score: '7.0',
      budget_usd: 18000,
      preferred_country: 'Germany',
      captchaToken: capWeak.captchaToken,
      captchaAnswer: ansWeak,
      robotChecked: true
    };
    const weakRes = await fetch(`${BASE}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(baseUser)
    });
    assert.equal(weakRes.status, 400);

    // Replay the exact same CAPTCHA token -> must be blocked!
    const replayRes = await fetch(`${BASE}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...baseUser, password: 'Strong@Password1' })
    });
    assert.equal(replayRes.status, 400);
    const replayData = await replayRes.json();
    assert.ok(replayData.error.toLowerCase().includes('already used'));
    console.log('PASS weak password & CAPTCHA replay protection');

    // 2b. Invalid mobile number rejection
    const capBadPhone = await (await fetch(`${BASE}/api/auth/captcha`)).json();
    const badPhoneRes = await fetch(`${BASE}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...baseUser,
        password: 'Strong@Password1',
        phone_country_code: '+91',
        phone: '123',
        captchaToken: capBadPhone.captchaToken,
        captchaAnswer: solveChallenge(capBadPhone),
        robotChecked: true
      })
    });
    assert.equal(badPhoneRes.status, 400);
    console.log('PASS invalid mobile number rejection');

    // 3. Valid Registration -> Email & Mobile OTP Pending -> Login Blocked Until Both Verified
    const capReg = await (await fetch(`${BASE}/api/auth/captcha`)).json();
    const regRes = await fetch(`${BASE}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...baseUser,
        password: 'Strong@Password1',
        captchaToken: capReg.captchaToken,
        captchaAnswer: solveChallenge(capReg),
        robotChecked: true
      })
    });
    const regData = await regRes.json();
    assert.equal(regRes.status, 201, JSON.stringify(regData));
    assert.equal(regData.requiresEmailVerification, true);
    assert.equal(regData.requiresPhoneVerification, true);
    assert.equal(regData.phone, `+91987${unique}`);
    assert.ok(/^\d{6}$/.test(regData.emailDevPreviewCode));
    assert.ok(/^\d{6}$/.test(regData.phoneDevPreviewCode));

    // Attempt login BEFORE verifying email & mobile -> must return 403
    const capUnverified = await (await fetch(`${BASE}/api/auth/captcha`)).json();
    const unverifiedLogin = await fetch(`${BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: baseUser.email,
        password: 'Strong@Password1',
        captchaToken: capUnverified.captchaToken,
        captchaAnswer: solveChallenge(capUnverified),
        robotChecked: true
      })
    });
    assert.equal(unverifiedLogin.status, 403);
    const latestOtpData = await unverifiedLogin.json();
    const validEmailOtp = latestOtpData.emailDevPreviewCode;
    const validPhoneOtp = latestOtpData.phoneDevPreviewCode;

    // Verify wrong email OTP fails, valid email OTP succeeds (no token yet until phone verified!)
    const badOtp = await fetch(`${BASE}/api/auth/verify-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: baseUser.email, code: '000000' })
    });
    assert.equal(badOtp.status, 400);

    const okEmailOtp = await fetch(`${BASE}/api/auth/verify-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: baseUser.email, code: validEmailOtp })
    });
    const okEmailData = await okEmailOtp.json();
    assert.equal(okEmailOtp.status, 200, JSON.stringify(okEmailData));
    assert.equal(okEmailData.emailVerified, true);
    assert.equal(okEmailData.requiresPhoneVerification, true);
    assert.equal(okEmailData.token, undefined);

    // Login still blocked while phone OTP is pending -> 403
    const capHalfVerified = await (await fetch(`${BASE}/api/auth/captcha`)).json();
    const halfLogin = await fetch(`${BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: baseUser.email,
        password: 'Strong@Password1',
        captchaToken: capHalfVerified.captchaToken,
        captchaAnswer: solveChallenge(capHalfVerified),
        robotChecked: true
      })
    });
    assert.equal(halfLogin.status, 403);
    const halfData = await halfLogin.json();
    assert.equal(halfData.requiresEmailVerification, false);
    assert.equal(halfData.requiresPhoneVerification, true);

    // Wrong phone OTP fails, valid phone OTP unlocks session token
    const badPhoneOtp = await fetch(`${BASE}/api/auth/verify-phone`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: baseUser.email, phone: regData.phone, code: '000000' })
    });
    assert.equal(badPhoneOtp.status, 400);

    const okPhoneOtp = await fetch(`${BASE}/api/auth/verify-phone`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: baseUser.email, phone: regData.phone, code: halfData.phoneDevPreviewCode })
    });
    const okOtpData = await okPhoneOtp.json();
    assert.equal(okPhoneOtp.status, 200, JSON.stringify(okOtpData));
    assert.ok(okOtpData.token);
    assert.equal(okOtpData.user.email_verified, true);
    assert.equal(okOtpData.user.phone_verified, true);
    assert.equal(okOtpData.user.phone_country_code, '+91');
    console.log('PASS email OTP & mobile SMS OTP dual verification flow');

    const userAToken = okOtpData.token;
    const authA = { Authorization: `Bearer ${userAToken}` };

    // 4. Continue with Google + Continue with Apple OAuth flows (also require mobile OTP)
    const capG = await (await fetch(`${BASE}/api/auth/captcha`)).json();
    const gRes = await fetch(`${BASE}/api/auth/oauth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: `guser${unique}@gmail.com`,
        full_name: 'Google Student',
        captchaToken: capG.captchaToken,
        captchaAnswer: solveChallenge(capG),
        robotChecked: true
      })
    });
    const gData = await gRes.json();
    assert.equal(gRes.status, 200);
    assert.equal(gData.needsProfileCompletion, true);

    const gComplete = await fetch(`${BASE}/api/auth/oauth/complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        oauthOnboardingToken: gData.oauthOnboardingToken,
        passport_number: `GG${unique}`,
        phone_country_code: '+1',
        phone: `415${unique}`,
        academic_level: 'Undergraduate (Bachelor Completed)',
        academic_years: '2022 - 2026',
        gpa_percentage: 86,
        gpa_scale: '100%',
        field_of_interest: 'Data Science',
        language_test_type: 'TOEFL',
        language_score: '102',
        budget_usd: 22000,
        preferred_country: 'Canada'
      })
    });
    const gCompleteData = await gComplete.json();
    assert.equal(gComplete.status, 201, JSON.stringify(gCompleteData));
    assert.equal(gCompleteData.requiresPhoneVerification, true);
    const gPhoneVerify = await fetch(`${BASE}/api/auth/verify-phone`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: gCompleteData.email,
        phone: gCompleteData.phone,
        code: gCompleteData.phoneDevPreviewCode
      })
    });
    const gPhoneData = await gPhoneVerify.json();
    assert.equal(gPhoneVerify.status, 200, JSON.stringify(gPhoneData));
    assert.equal(gPhoneData.user.auth_provider, 'google');
    assert.equal(gPhoneData.user.email_verified, true);
    assert.equal(gPhoneData.user.phone_verified, true);
    console.log('PASS Continue with Google + Mobile OTP flow');

    const capAp = await (await fetch(`${BASE}/api/auth/captcha`)).json();
    const apRes = await fetch(`${BASE}/api/auth/oauth/apple`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: `apuser${unique}@icloud.com`,
        full_name: 'Apple Student',
        captchaToken: capAp.captchaToken,
        captchaAnswer: solveChallenge(capAp),
        robotChecked: true
      })
    });
    const apData = await apRes.json();
    assert.equal(apRes.status, 200);
    assert.equal(apData.needsProfileCompletion, true);

    const apComplete = await fetch(`${BASE}/api/auth/oauth/complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        oauthOnboardingToken: apData.oauthOnboardingToken,
        passport_number: `AP${unique}`,
        phone_country_code: '+44',
        phone: `770${unique}`,
        academic_level: 'High School (12th Completed)',
        academic_years: '2024 - 2026',
        gpa_percentage: 90,
        gpa_scale: '100%',
        field_of_interest: 'Computer Science & AI',
        language_test_type: 'IELTS',
        language_score: '7.5',
        budget_usd: 25000,
        preferred_country: 'Japan'
      })
    });
    const apCompleteData = await apComplete.json();
    assert.equal(apComplete.status, 201, JSON.stringify(apCompleteData));
    const apPhoneVerify = await fetch(`${BASE}/api/auth/verify-phone`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: apCompleteData.email,
        phone: apCompleteData.phone,
        code: apCompleteData.phoneDevPreviewCode
      })
    });
    const apPhoneData = await apPhoneVerify.json();
    assert.equal(apPhoneVerify.status, 200, JSON.stringify(apPhoneData));
    assert.equal(apPhoneData.user.auth_provider, 'apple');
    assert.equal(apPhoneData.user.phone_verified, true);
    const userBToken = apPhoneData.token;
    console.log('PASS Continue with Apple + Mobile OTP flow');

    // 5. Magic-Byte Upload Spoofing Block + Valid Upload + IDOR Protection
    const cData = await (await fetch(`${BASE}/api/countries`, { headers: authA })).json();
    const firstUni = cData.countries[0].universities[0];
    const firstCourse = firstUni.courses[0];

    const fakeFd = new FormData();
    fakeFd.append('university_id', String(firstUni.id));
    fakeFd.append('course_id', String(firstCourse.id));
    fakeFd.append('documents', new Blob(['<script>alert("xss")</script>'], { type: 'application/pdf' }), 'malicious.pdf');
    const spoofRes = await fetch(`${BASE}/api/applications`, {
      method: 'POST',
      headers: authA,
      body: fakeFd
    });
    assert.equal(spoofRes.status, 400);
    const spoofData = await spoofRes.json();
    assert.ok(spoofData.error.toLowerCase().includes('spoofing') || spoofData.error.toLowerCase().includes('do not match'));
    console.log('PASS magic-byte spoofing upload blocked');

    const goodFd = new FormData();
    goodFd.append('university_id', String(firstUni.id));
    goodFd.append('course_id', String(firstCourse.id));
    goodFd.append('intake', 'Fall 2027');
    goodFd.append('doc_labels', JSON.stringify(['Verified Passport']));
    goodFd.append('documents', new Blob(['%PDF-1.4\nvalid-pdf-stream'], { type: 'application/pdf' }), 'passport_ok.pdf');
    const appRes = await fetch(`${BASE}/api/applications`, {
      method: 'POST',
      headers: authA,
      body: goodFd
    });
    const appData = await appRes.json();
    assert.equal(appRes.status, 201, JSON.stringify(appData));
    const docUrl = appData.application.submitted_docs[0].url;

    // Owner (User A) can download -> 200; User B (IDOR attempt) -> 403!
    const ownerDl = await fetch(`${BASE}${docUrl}`, { headers: authA });
    assert.equal(ownerDl.status, 200);
    const idorDl = await fetch(`${BASE}${docUrl}`, { headers: { Authorization: `Bearer ${userBToken}` } });
    assert.equal(idorDl.status, 403);
    const anonDl = await fetch(`${BASE}${docUrl}`);
    assert.equal(anonDl.status, 401);
    console.log('PASS IDOR-protected authenticated document download');

    // 6. Brute-force 5-attempt lockout on User A
    for (let i = 0; i < 5; i++) {
      const capBf = await (await fetch(`${BASE}/api/auth/captcha`)).json();
      const bfRes = await fetch(`${BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: baseUser.email,
          password: 'WrongPassword!1',
          captchaToken: capBf.captchaToken,
          captchaAnswer: solveChallenge(capBf),
          robotChecked: true
        })
      });
      if (i < 4) assert.equal(bfRes.status, 401);
      else assert.equal(bfRes.status, 423);
    }
    console.log('PASS 5-attempt brute-force lockout');

    // 7. Security Audit Log & Token Revocation on Logout
    const secLogRes = await fetch(`${BASE}/api/auth/security-log`, { headers: authA });
    const secLogData = await secLogRes.json();
    assert.equal(secLogRes.status, 200);
    assert.ok(secLogData.logs.length >= 3);

    const logoutRes = await fetch(`${BASE}/api/auth/logout`, { method: 'POST', headers: authA });
    assert.equal(logoutRes.status, 200);
    const afterLogout = await fetch(`${BASE}/api/auth/me`, { headers: authA });
    assert.equal(afterLogout.status, 401);
    console.log('PASS security audit log & logout token revocation');

    console.log('\nALL CYBERSECURITY, EMAIL VERIFICATION & OAUTH TESTS PASSED!');
  } finally {
    proc.kill();
    if (stderr.trim()) {
      console.error('Server stderr:', stderr);
    }
  }
}

run().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
