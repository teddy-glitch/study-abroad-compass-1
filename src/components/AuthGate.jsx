import React, { useEffect, useState } from 'react';
import {
  Compass,
  ShieldCheck,
  GraduationCap,
  Globe2,
  Sparkles,
  DollarSign,
  CheckCircle2,
  Smartphone,
  ArrowRight,
  Lock,
  UserPlus,
  LogIn,
  MailCheck,
  RefreshCw,
  X,
  Phone
} from 'lucide-react';
import CaptchaWidget from './CaptchaWidget';
import { apiRequest, setAuthToken } from '../lib/api';

const COUNTRY_CODES = [
  { code: '+91', label: '🇮🇳 +91 (India)' },
  { code: '+1', label: '🇺🇸 +1 (USA / Canada)' },
  { code: '+44', label: '🇬🇧 +44 (UK)' },
  { code: '+49', label: '🇩🇪 +49 (Germany)' },
  { code: '+61', label: '🇦🇺 +61 (Australia)' },
  { code: '+81', label: '🇯🇵 +81 (Japan)' },
  { code: '+33', label: '🇫🇷 +33 (France)' },
  { code: '+31', label: '🇳🇱 +31 (Netherlands)' },
  { code: '+41', label: '🇨🇭 +41 (Switzerland)' },
  { code: '+353', label: '🇮🇪 +353 (Ireland)' },
  { code: '+39', label: '🇮🇹 +39 (Italy)' },
  { code: '+7', label: '🇷🇺 +7 (Russia)' },
  { code: '+65', label: '🇸🇬 +65 (Singapore)' },
  { code: '+971', label: '🇦🇪 +971 (UAE)' },
  { code: '+977', label: '🇳🇵 +977 (Nepal)' },
  { code: '+880', label: '🇧🇩 +880 (Bangladesh)' },
  { code: '+94', label: '🇱🇰 +94 (Sri Lanka)' },
  { code: '+92', label: '🇵🇰 +92 (Pakistan)' },
  { code: '+234', label: '🇳🇬 +234 (Nigeria)' },
  { code: '+254', label: '🇰🇪 +254 (Kenya)' },
  { code: '+86', label: '🇨🇳 +86 (China)' },
  { code: '+82', label: '🇰🇷 +82 (South Korea)' },
  { code: '+60', label: '🇲🇾 +60 (Malaysia)' },
  { code: '+63', label: '🇵🇭 +63 (Philippines)' },
  { code: '+84', label: '🇻🇳 +84 (Vietnam)' },
  { code: '+55', label: '🇧🇷 +55 (Brazil)' },
  { code: '+52', label: '🇲🇽 +52 (Mexico)' },
  { code: '+27', label: '🇿🇦 +27 (South Africa)' }
];

const LANGUAGE_OPTIONS = [
  'IELTS',
  'PTE',
  'TOEFL',
  'German (Goethe/TestDaF)',
  'Japanese (JLPT)',
  'Planning to Take'
];

const COUNTRY_CHOICES = [
  'Germany',
  'United States',
  'United Kingdom',
  'Canada',
  'Australia',
  'Japan',
  'Russia',
  'France',
  'Netherlands',
  'Switzerland',
  'Ireland',
  'Italy'
];

const FIELD_CHOICES = [
  'Computer Science & AI',
  'Data Science',
  'Engineering',
  'Business & Finance',
  'Medicine & Biotech',
  'Design & Architecture'
];

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.2-1.4 3.6-5.4 3.6-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.1 14.6 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.6 0 9.4-3.9 9.4-9.5 0-.6-.1-1.1-.2-1.6H12z" />
      <path fill="#34A853" d="M3.3 7.3l3.2 2.3C7.4 7.8 9.5 6.4 12 6.4c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.1 14.6 2.2 12 2.2 8.2 2.2 4.9 4.4 3.3 7.3z" />
      <path fill="#FBBC05" d="M12 21.8c2.6 0 4.8-.9 6.4-2.4l-3-2.4c-.8.6-1.9 1-3.4 1-2.6 0-4.8-1.7-5.6-4.1l-3.2 2.5c1.6 3.2 4.9 5.4 8.8 5.4z" />
      <path fill="#4285F4" d="M21.4 12.3c0-.6-.1-1.1-.2-1.6H12v3.9h5.4c-.3 1.3-1 2.4-2 3.1l3 2.4c1.8-1.6 3-4.1 3-7.8z" />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-current" aria-hidden="true">
      <path d="M16.37 12.66c-.02-2.06 1.68-3.06 1.76-3.11-.96-1.4-2.45-1.59-2.98-1.62-1.26-.13-2.48.75-3.12.75-.65 0-1.64-.73-2.7-.71-1.38.02-2.66.81-3.37 2.05-1.44 2.5-.37 6.19 1.03 8.22.69.99 1.5 2.11 2.58 2.07 1.04-.04 1.43-.67 2.68-.67 1.25 0 1.6.67 2.69.65 1.11-.02 1.82-1.01 2.5-2.01.79-1.15 1.11-2.27 1.13-2.33-.03-.01-2.18-.84-2.2-3.29zM14.32 6.61c.57-.69.96-1.65.85-2.61-.82.03-1.83.55-2.42 1.24-.53.61-.99 1.59-.87 2.52.92.07 1.86-.46 2.44-1.15z" />
    </svg>
  );
}

function getPasswordChecks(pw) {
  return [
    { label: '8+ chars', ok: pw.length >= 8 },
    { label: 'Uppercase', ok: /[A-Z]/.test(pw) },
    { label: 'Lowercase', ok: /[a-z]/.test(pw) },
    { label: 'Number', ok: /[0-9]/.test(pw) },
    { label: 'Special (@#$!)', ok: /[^A-Za-z0-9]/.test(pw) }
  ];
}

export default function AuthGate({ onAuthenticated }) {
  const [mode, setMode] = useState('signup'); // 'signup' | 'login' | 'verify' | 'oauth_complete'
  const [stats, setStats] = useState({ countriesCount: 12, universitiesCount: 23, coursesCount: 41, scholarshipsCount: 14, newsCount: 12 });
  const [captchaResetKey, setCaptchaResetKey] = useState(0);
  const [captcha, setCaptcha] = useState({ captchaToken: '', captchaAnswer: '', robotChecked: false });
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Dual Email + Mobile OTP verification state
  const [verifyEmailAddr, setVerifyEmailAddr] = useState('');
  const [verifyPhoneAddr, setVerifyPhoneAddr] = useState('');
  const [emailVerifiedDone, setEmailVerifiedDone] = useState(false);
  const [phoneVerifiedDone, setPhoneVerifiedDone] = useState(false);
  const [emailOtpCode, setEmailOtpCode] = useState('');
  const [phoneOtpCode, setPhoneOtpCode] = useState('');
  const [emailDevPreviewCode, setEmailDevPreviewCode] = useState('');
  const [phoneDevPreviewCode, setPhoneDevPreviewCode] = useState('');
  const [verifyingChannel, setVerifyingChannel] = useState(''); // '' | 'email' | 'phone'

  // OAuth Modal & Onboarding state
  const [oauthModal, setOauthModal] = useState(null); // null | 'google' | 'apple'
  const [oauthEmail, setOauthEmail] = useState('');
  const [oauthName, setOauthName] = useState('');
  const [oauthCaptcha, setOauthCaptcha] = useState({ captchaToken: '', captchaAnswer: '', robotChecked: false });
  const [oauthCaptchaReset, setOauthCaptchaReset] = useState(0);
  const [oauthOnboardingToken, setOauthOnboardingToken] = useState('');
  const [oauthProfile, setOauthProfile] = useState(null);

  // Signup & OAuth profile completion state
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    passport_number: '',
    phone_country_code: '+91',
    phone: '',
    home_country: 'India',
    academic_level: 'Undergraduate (Bachelor Completed)',
    academic_years: '2022 - 2026',
    gpa_percentage: '82',
    gpa_scale: '100%',
    field_of_interest: 'Computer Science & AI',
    language_test_type: 'IELTS',
    language_score: '7.0',
    language_target: '7.5',
    budget_usd: '18000',
    preferred_country: 'Germany'
  });

  useEffect(() => {
    apiRequest('/api/overview/public').then(setStats).catch(() => {});
  }, []);

  const updateField = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  const fillDemoLogin = () => {
    setMode('login');
    setLoginEmail('aarav.sharma@student.edu');
    setLoginPassword('Compass@2026');
    setError('');
    setInfoMsg('');
  };

  const enterVerificationMode = (data, fallbackEmail = '') => {
    const needsEmail = data.requiresEmailVerification !== false && Boolean(data.requiresEmailVerification);
    const needsPhone = Boolean(data.requiresPhoneVerification);
    setVerifyEmailAddr(data.email || fallbackEmail);
    setVerifyPhoneAddr(data.phone || '');
    setEmailVerifiedDone(!needsEmail);
    setPhoneVerifiedDone(!needsPhone);
    setEmailOtpCode('');
    setPhoneOtpCode('');
    setEmailDevPreviewCode(data.emailDevPreviewCode || data.devPreviewCode || '');
    setPhoneDevPreviewCode(data.phoneDevPreviewCode || '');
    setMode('verify');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (mode === 'verify') return;
    setError('');
    setInfoMsg('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const res = await apiRequest('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({
            email: loginEmail,
            password: loginPassword,
            ...captcha
          })
        });
        setAuthToken(res.token);
        onAuthenticated(res.user);
      } else if (mode === 'signup') {
        const res = await apiRequest('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            ...form,
            ...captcha
          })
        });
        if (res.requiresVerification || res.requiresEmailVerification || res.requiresPhoneVerification) {
          enterVerificationMode(res, form.email);
          setInfoMsg(`6-digit OTPs sent to ${res.email} and ${res.phone}. Verify both to unlock your account.`);
        } else if (res.token) {
          setAuthToken(res.token);
          onAuthenticated(res.user);
        }
      } else if (mode === 'oauth_complete') {
        const res = await apiRequest('/api/auth/oauth/complete', {
          method: 'POST',
          body: JSON.stringify({
            oauthOnboardingToken,
            ...form
          })
        });
        if (res.requiresVerification || res.requiresPhoneVerification) {
          enterVerificationMode(res, res.email);
          setInfoMsg(`A 6-digit SMS OTP has been sent to ${res.phone}. Verify your mobile number to launch Compass.`);
        } else if (res.token) {
          setAuthToken(res.token);
          onAuthenticated(res.user);
        }
      }
    } catch (err) {
      if (err.data?.requiresVerification || err.data?.requiresEmailVerification || err.data?.requiresPhoneVerification) {
        enterVerificationMode(err.data, loginEmail);
        setInfoMsg(err.message);
      } else {
        setError(err.message);
        setCaptchaResetKey((k) => k + 1);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyEmailOtp = async () => {
    setError('');
    setInfoMsg('');
    setVerifyingChannel('email');
    try {
      const res = await apiRequest('/api/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({
          email: verifyEmailAddr,
          code: emailOtpCode
        })
      });
      if (res.token) {
        setAuthToken(res.token);
        onAuthenticated(res.user);
        return;
      }
      setEmailVerifiedDone(true);
      setInfoMsg(res.message || 'Email verified! Complete mobile OTP verification to continue.');
    } catch (err) {
      setError(err.message);
    } finally {
      setVerifyingChannel('');
    }
  };

  const handleVerifyPhoneOtp = async () => {
    setError('');
    setInfoMsg('');
    setVerifyingChannel('phone');
    try {
      const res = await apiRequest('/api/auth/verify-phone', {
        method: 'POST',
        body: JSON.stringify({
          email: verifyEmailAddr,
          phone: verifyPhoneAddr,
          code: phoneOtpCode
        })
      });
      if (res.token) {
        setAuthToken(res.token);
        onAuthenticated(res.user);
        return;
      }
      setPhoneVerifiedDone(true);
      setInfoMsg(res.message || 'Mobile number verified! Complete email verification to continue.');
    } catch (err) {
      setError(err.message);
    } finally {
      setVerifyingChannel('');
    }
  };

  const handleResendEmailOtp = async () => {
    setError('');
    setInfoMsg('');
    setVerifyingChannel('email');
    try {
      const res = await apiRequest('/api/auth/resend-verification', {
        method: 'POST',
        body: JSON.stringify({ email: verifyEmailAddr })
      });
      setEmailDevPreviewCode(res.emailDevPreviewCode || res.devPreviewCode || '');
      setInfoMsg(res.message || 'New email verification code sent.');
    } catch (err) {
      setError(err.message);
    } finally {
      setVerifyingChannel('');
    }
  };

  const handleResendPhoneOtp = async () => {
    setError('');
    setInfoMsg('');
    setVerifyingChannel('phone');
    try {
      const res = await apiRequest('/api/auth/resend-phone-verification', {
        method: 'POST',
        body: JSON.stringify({ email: verifyEmailAddr, phone: verifyPhoneAddr })
      });
      setPhoneDevPreviewCode(res.phoneDevPreviewCode || '');
      setInfoMsg(res.message || 'New SMS OTP sent to your mobile number.');
    } catch (err) {
      setError(err.message);
    } finally {
      setVerifyingChannel('');
    }
  };

  const openOAuth = (provider) => {
    setError('');
    setInfoMsg('');
    setOauthEmail(provider === 'google' ? 'student.compass@gmail.com' : 'student.compass@icloud.com');
    setOauthName('Riya Verma');
    setOauthCaptchaReset((k) => k + 1);
    setOauthModal(provider);
  };

  const submitOAuth = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest(`/api/auth/oauth/${oauthModal}`, {
        method: 'POST',
        body: JSON.stringify({
          email: oauthEmail,
          full_name: oauthName,
          ...oauthCaptcha
        })
      });

      if (res.token) {
        setAuthToken(res.token);
        setOauthModal(null);
        onAuthenticated(res.user);
        return;
      }

      if (res.requiresVerification || res.requiresPhoneVerification) {
        setOauthModal(null);
        enterVerificationMode(res, res.email);
        setInfoMsg(`Verify your mobile number (${res.phone}) with the 6-digit SMS OTP to continue.`);
        return;
      }

      if (res.needsProfileCompletion) {
        setOauthOnboardingToken(res.oauthOnboardingToken);
        setOauthProfile(res.profile);
        setForm((prev) => ({
          ...prev,
          full_name: res.profile.full_name || prev.full_name,
          email: res.profile.email || prev.email
        }));
        setOauthModal(null);
        setMode('oauth_complete');
        setInfoMsg(`Signed in with ${oauthModal === 'google' ? 'Google' : 'Apple'} (${res.profile.email}). Add your Passport Number & academic details to continue.`);
      }
    } catch (err) {
      setError(err.message);
      setOauthCaptchaReset((k) => k + 1);
    } finally {
      setSubmitting(false);
    }
  };

  const pwChecks = getPasswordChecks(form.password);

  return (
    <div className="cosmic-bg min-h-screen px-4 py-6 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        {/* Top Brand Bar */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/compass-logo.jpg"
              alt="Study Abroad Compass"
              className="h-12 w-12 rounded-2xl bg-white object-cover shadow-lg shadow-cyan-500/25"
            />
            <div>
              <span className="font-display text-xl font-bold tracking-tight text-white">
                Study Abroad <span className="gradient-text">Compass</span>
              </span>
              <p className="text-xs text-slate-400">Free, Honest AI Global Education Consultancy</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" /> Cyber-Hardened & Verified
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-300">
              <Smartphone className="h-3.5 w-3.5" /> Web · Android · iPhone
            </span>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Presentation Story & Value Props */}
          <div className="space-y-6 lg:col-span-6">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-semibold text-indigo-300">
                <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
                From First Idea to Boarding Your Flight
              </div>
              <h1 className="font-display text-3xl font-extrabold leading-tight text-white sm:text-4xl lg:text-5xl">
                Honest Study Abroad Guidance — <span className="gradient-text">Zero Agent Bias.</span>
              </h1>
              <p className="mt-4 text-sm leading-relaxed text-slate-300 sm:text-base">
                Traditional agents push commission-paying colleges and hide real expenses until late.
                Study Abroad Compass analyzes your grades, IELTS/PTE/TOEFL/German/Japanese scores,
                and family budget to show eligible universities, full costs, scholarships, and direct
                offer letter applications—free for every student.
              </p>
            </div>

            {/* Live DB Metrics */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: 'Countries', val: stats.countriesCount, color: 'text-cyan-300' },
                { label: 'Universities', val: stats.universitiesCount, color: 'text-indigo-300' },
                { label: 'Scholarships', val: stats.scholarshipsCount, color: 'text-emerald-300' },
                { label: 'Courses', val: stats.coursesCount, color: 'text-pink-300' }
              ].map((m) => (
                <div key={m.label} className="glass-card rounded-2xl p-3.5 text-center">
                  <div className={`font-display text-2xl font-bold ${m.color}`}>{m.val}+</div>
                  <div className="text-xs text-slate-400">{m.label}</div>
                </div>
              ))}
            </div>

            {/* 4 Key Problems Solved */}
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                {
                  icon: GraduationCap,
                  title: '1. Guidance Along the Whole Journey',
                  desc: 'Checks eligibility, tracks deadlines & documents, and answers questions 24/7.',
                  accent: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20'
                },
                {
                  icon: ShieldCheck,
                  title: '2. Zero Commission Bias',
                  desc: 'Honest suggestions ranked purely on your grades, language scores, and budget.',
                  accent: 'text-violet-400 bg-violet-500/10 border-violet-500/20'
                },
                {
                  icon: Globe2,
                  title: '3. Trusted Info in One Place',
                  desc: 'Verified visa success rates, rejection triggers, DAAD/MEXT/Open Doors guides.',
                  accent: 'text-pink-400 bg-pink-500/10 border-pink-500/20'
                },
                {
                  icon: DollarSign,
                  title: '4. Complete Family Cost Clarity',
                  desc: 'Shows offer fees, tuition, health insurance, medical tests, visa fees & proof of funds.',
                  accent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                }
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="glass-card rounded-2xl p-4">
                    <div className={`mb-2.5 inline-flex rounded-xl border p-2 ${item.accent}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <h3 className="text-sm font-bold text-white">{item.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Account Creation / Login / Email Verification / OAuth Gate */}
          <div className="glass-card rounded-3xl p-5 sm:p-7 lg:col-span-6">
            {(mode === 'signup' || mode === 'login') && (
              <>
                <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-800 pb-4">
                  <div className="flex rounded-2xl bg-slate-900/90 p-1">
                    <button
                      type="button"
                      onClick={() => { setMode('signup'); setError(''); setInfoMsg(''); setCaptchaResetKey((k) => k + 1); }}
                      className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                        mode === 'signup'
                          ? 'bg-gradient-to-r from-cyan-500 to-indigo-500 text-white shadow'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <UserPlus className="h-4 w-4" /> Create Account
                    </button>
                    <button
                      type="button"
                      onClick={() => { setMode('login'); setError(''); setInfoMsg(''); setCaptchaResetKey((k) => k + 1); }}
                      className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                        mode === 'login'
                          ? 'bg-gradient-to-r from-cyan-500 to-indigo-500 text-white shadow'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <LogIn className="h-4 w-4" /> Sign In
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={fillDemoLogin}
                    className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/20"
                  >
                    Demo Student
                  </button>
                </div>

                {/* Continue with Google & Continue with Apple */}
                <div className="mb-4 grid gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => openOAuth('google')}
                    className="flex items-center justify-center gap-2.5 rounded-2xl border border-slate-700 bg-white/95 px-4 py-2.5 text-xs font-bold text-slate-900 shadow-sm transition hover:bg-white"
                  >
                    <GoogleIcon />
                    <span>Continue with Google</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openOAuth('apple')}
                    className="flex items-center justify-center gap-2.5 rounded-2xl border border-slate-600 bg-black px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-slate-900"
                  >
                    <AppleIcon />
                    <span>Continue with Apple</span>
                  </button>
                </div>

                <div className="relative mb-4 flex items-center justify-center">
                  <div className="w-full border-t border-slate-800" />
                  <span className="absolute bg-[#0d1226] px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Or with Email & Passport
                  </span>
                </div>
              </>
            )}

            <div className="mb-4 flex items-center gap-2 rounded-xl border border-cyan-500/20 bg-cyan-500/5 px-3 py-2 text-xs text-cyan-200">
              <Lock className="h-4 w-4 shrink-0 text-cyan-400" />
              <span>
                {mode === 'signup' && 'Email OTP + Mobile SMS OTP, strong password, Passport Number & CAPTCHA are enforced to protect your student documents.'}
                {mode === 'login' && 'Protected by 5-attempt brute-force lockout, single-use CAPTCHA & verified email + mobile checks.'}
                {mode === 'verify' && 'Verify both your email address and mobile number with their 6-digit OTP codes to activate your account.'}
                {mode === 'oauth_complete' && `Finish setting up your Passport Number, Mobile Number (OTP) & Academic Profile (${oauthProfile?.email}).`}
              </span>
            </div>

            {infoMsg && (
              <div className="mb-4 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-200">
                {infoMsg}
              </div>
            )}

            {error && !oauthModal && (
              <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-200">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* MODE: DUAL EMAIL & MOBILE OTP VERIFICATION */}
              {mode === 'verify' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between rounded-2xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-3 text-xs">
                    <span className="font-bold text-white">Account Verification Progress</span>
                    <div className="flex items-center gap-2">
                      <span className={`rounded-full px-2.5 py-0.5 font-semibold ${emailVerifiedDone ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>
                        {emailVerifiedDone ? '✓ Email Verified' : 'Email Pending'}
                      </span>
                      <span className={`rounded-full px-2.5 py-0.5 font-semibold ${phoneVerifiedDone ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>
                        {phoneVerifiedDone ? '✓ Mobile Verified' : 'Mobile Pending'}
                      </span>
                    </div>
                  </div>

                  {/* Email OTP Card */}
                  <div className={`rounded-2xl border p-4 ${emailVerifiedDone ? 'border-emerald-500/35 bg-emerald-500/10' : 'border-slate-700 bg-slate-950/70'}`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <MailCheck className={`h-5 w-5 ${emailVerifiedDone ? 'text-emerald-400' : 'text-cyan-300'}`} />
                        <div>
                          <div className="text-xs font-bold text-white">1. Email Verification</div>
                          <div className="text-[11px] text-slate-400">{verifyEmailAddr}</div>
                        </div>
                      </div>
                      {emailVerifiedDone && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Verified
                        </span>
                      )}
                    </div>

                    {!emailVerifiedDone && (
                      <div className="mt-3 space-y-2.5">
                        {emailDevPreviewCode && (
                          <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 px-3 py-1.5 text-[11px] text-amber-200">
                            Local Presentation Mode Email OTP:{' '}
                            <span className="font-mono text-sm font-extrabold tracking-widest text-white">{emailDevPreviewCode}</span>
                          </div>
                        )}
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            value={emailOtpCode}
                            onChange={(e) => setEmailOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleVerifyEmailOtp();
                              }
                            }}
                            placeholder="Email 6-digit OTP"
                            className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-center font-mono text-base font-bold tracking-[0.3em] text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={handleVerifyEmailOtp}
                            disabled={verifyingChannel !== '' || emailOtpCode.length !== 6}
                            className="rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 px-4 py-2 text-xs font-bold text-white transition hover:opacity-95 disabled:opacity-50"
                          >
                            {verifyingChannel === 'email' ? 'Checking...' : 'Verify Email'}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={handleResendEmailOtp}
                          disabled={verifyingChannel !== ''}
                          className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-cyan-300 hover:text-cyan-200"
                        >
                          <RefreshCw className="h-3 w-3" /> Resend Email OTP
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Mobile SMS OTP Card */}
                  <div className={`rounded-2xl border p-4 ${phoneVerifiedDone ? 'border-emerald-500/35 bg-emerald-500/10' : 'border-slate-700 bg-slate-950/70'}`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Phone className={`h-5 w-5 ${phoneVerifiedDone ? 'text-emerald-400' : 'text-fuchsia-300'}`} />
                        <div>
                          <div className="text-xs font-bold text-white">2. Mobile Number OTP Verification</div>
                          <div className="font-mono text-[11px] text-slate-400">{verifyPhoneAddr || 'Mobile number'}</div>
                        </div>
                      </div>
                      {phoneVerifiedDone && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Verified
                        </span>
                      )}
                    </div>

                    {!phoneVerifiedDone && (
                      <div className="mt-3 space-y-2.5">
                        {phoneDevPreviewCode && (
                          <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 px-3 py-1.5 text-[11px] text-amber-200">
                            Local Presentation Mode SMS OTP:{' '}
                            <span className="font-mono text-sm font-extrabold tracking-widest text-white">{phoneDevPreviewCode}</span>
                          </div>
                        )}
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            value={phoneOtpCode}
                            onChange={(e) => setPhoneOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleVerifyPhoneOtp();
                              }
                            }}
                            placeholder="Mobile 6-digit OTP"
                            className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-center font-mono text-base font-bold tracking-[0.3em] text-white placeholder-slate-500 focus:border-fuchsia-400 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={handleVerifyPhoneOtp}
                            disabled={verifyingChannel !== '' || phoneOtpCode.length !== 6}
                            className="rounded-xl bg-gradient-to-r from-fuchsia-500 to-indigo-500 px-4 py-2 text-xs font-bold text-white transition hover:opacity-95 disabled:opacity-50"
                          >
                            {verifyingChannel === 'phone' ? 'Checking...' : 'Verify Mobile'}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={handleResendPhoneOtp}
                          disabled={verifyingChannel !== ''}
                          className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-fuchsia-300 hover:text-fuchsia-200"
                        >
                          <RefreshCw className="h-3 w-3" /> Resend SMS OTP
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end text-xs">
                    <button
                      type="button"
                      onClick={() => { setMode('login'); setError(''); setInfoMsg(''); }}
                      className="text-slate-400 hover:text-white"
                    >
                      Back to Sign In
                    </button>
                  </div>
                </div>
              )}

              {/* MODE: LOGIN */}
              {mode === 'login' && (
                <>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-300">Email Address *</label>
                    <input
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="student@example.com"
                      className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-300">Password *</label>
                    <input
                      type="password"
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                  <CaptchaWidget onChange={setCaptcha} resetKey={captchaResetKey} />
                </>
              )}

              {/* MODE: SIGNUP OR OAUTH PROFILE COMPLETION */}
              {(mode === 'signup' || mode === 'oauth_complete') && (
                <div className="space-y-3.5">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-300">Full Name *</label>
                      <input
                        type="text"
                        required
                        value={form.full_name}
                        onChange={(e) => updateField('full_name', e.target.value)}
                        placeholder="e.g., Riya Verma"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-300">Passport Number *</label>
                      <input
                        type="text"
                        required
                        value={form.passport_number}
                        onChange={(e) => updateField('passport_number', e.target.value.toUpperCase())}
                        placeholder="e.g., Z8492015"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm uppercase text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Mobile Number with Country Code (OTP Verified) */}
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-300">
                      Mobile Number with Country Code (SMS OTP Verified) *
                    </label>
                    <div className="grid gap-2 sm:grid-cols-12">
                      <select
                        value={form.phone_country_code}
                        onChange={(e) => updateField('phone_country_code', e.target.value)}
                        aria-label="Country Calling Code"
                        className="sm:col-span-5 rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
                      >
                        {COUNTRY_CODES.map((c) => (
                          <option key={`${c.code}-${c.label}`} value={c.code}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="tel"
                        inputMode="tel"
                        required
                        value={form.phone}
                        onChange={(e) => updateField('phone', e.target.value.replace(/[^\d\s-]/g, '').slice(0, 18))}
                        placeholder="9876543210"
                        className="sm:col-span-7 rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm font-mono text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                    <p className="mt-1 text-[10px] text-slate-400">
                      OTP will be issued to{' '}
                      <span className="font-mono text-cyan-300">
                        {form.phone_country_code} {form.phone.replace(/\D/g, '') || 'XXXXXXXXXX'}
                      </span>
                    </p>
                  </div>

                  {mode === 'signup' && (
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-300">Email Address *</label>
                        <input
                          type="email"
                          required
                          value={form.email}
                          onChange={(e) => updateField('email', e.target.value)}
                          placeholder="you@email.com"
                          className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-300">Strong Password *</label>
                        <input
                          type="password"
                          required
                          minLength={8}
                          value={form.password}
                          onChange={(e) => updateField('password', e.target.value)}
                          placeholder="e.g., Compass@2026"
                          className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                        />
                        {form.password && (
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {pwChecks.map((c) => (
                              <span
                                key={c.label}
                                className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                                  c.ok ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'
                                }`}
                              >
                                {c.ok ? '✓' : '·'} {c.label}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-300">Home Country</label>
                      <input
                        type="text"
                        value={form.home_country}
                        onChange={(e) => updateField('home_country', e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-300">Academic Level *</label>
                      <select
                        value={form.academic_level}
                        onChange={(e) => updateField('academic_level', e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                      >
                        <option>High School (12th Completed)</option>
                        <option>Undergraduate (Bachelor Completed)</option>
                        <option>Postgraduate (Master Completed)</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-300">Academic Years *</label>
                      <input
                        type="text"
                        required
                        value={form.academic_years}
                        onChange={(e) => updateField('academic_years', e.target.value)}
                        placeholder="2022 - 2026"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-300">Academic Result *</label>
                      <input
                        type="number"
                        step="0.01"
                        required
                        value={form.gpa_percentage}
                        onChange={(e) => updateField('gpa_percentage', e.target.value)}
                        placeholder="82.5"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-300">Grade Scale *</label>
                      <select
                        value={form.gpa_scale}
                        onChange={(e) => updateField('gpa_scale', e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                      >
                        <option value="100%">Percentage (100%)</option>
                        <option value="4.0">GPA (out of 4.0)</option>
                        <option value="10.0">CGPA (out of 10.0)</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-300">Field of Study *</label>
                      <select
                        value={form.field_of_interest}
                        onChange={(e) => updateField('field_of_interest', e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                      >
                        {FIELD_CHOICES.map((f) => <option key={f}>{f}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-300">Language Test *</label>
                      <select
                        value={form.language_test_type}
                        onChange={(e) => updateField('language_test_type', e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                      >
                        {LANGUAGE_OPTIONS.map((l) => <option key={l}>{l}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-300">Current Score</label>
                      <input
                        type="text"
                        value={form.language_score}
                        onChange={(e) => updateField('language_score', e.target.value)}
                        placeholder="7.0 / 65 / B2 / N2"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-300">Target Score</label>
                      <input
                        type="text"
                        value={form.language_target}
                        onChange={(e) => updateField('language_target', e.target.value)}
                        placeholder="7.5 / C1 / N1"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-300">Interested Country *</label>
                      <select
                        value={form.preferred_country}
                        onChange={(e) => updateField('preferred_country', e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                      >
                        {COUNTRY_CHOICES.map((c) => <option key={c}>{c}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-300">Annual Budget (USD)</label>
                      <input
                        type="number"
                        value={form.budget_usd}
                        onChange={(e) => updateField('budget_usd', e.target.value)}
                        placeholder="18000"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Mobile Number with Country Code (OTP Verified) */}
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-300">
                      Mobile Number with Country Code (SMS OTP Verified) *
                    </label>
                    <div className="grid gap-2 sm:grid-cols-12">
                      <select
                        value={form.phone_country_code}
                        onChange={(e) => updateField('phone_country_code', e.target.value)}
                        aria-label="Country Calling Code"
                        className="sm:col-span-5 rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
                      >
                        {COUNTRY_CODES.map((c) => (
                          <option key={`${c.code}-${c.label}`} value={c.code}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="tel"
                        inputMode="tel"
                        required
                        value={form.phone}
                        onChange={(e) => updateField('phone', e.target.value.replace(/[^\d\s-]/g, '').slice(0, 18))}
                        placeholder="9876543210"
                        className="sm:col-span-7 rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm font-mono text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                    <p className="mt-1 text-[10px] text-slate-400">
                      OTP will be issued to{' '}
                      <span className="font-mono text-cyan-300">
                        {form.phone_country_code} {form.phone.replace(/\D/g, '') || 'XXXXXXXXXX'}
                      </span>
                    </p>
                  </div>

                  {mode === 'signup' && (
                    <CaptchaWidget onChange={setCaptcha} resetKey={captchaResetKey} />
                  )}
                </div>
              )}

              {mode !== 'verify' && (
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-500 via-indigo-500 to-fuchsia-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:opacity-95 disabled:opacity-60"
                >
                  {submitting && 'Verifying...'}
                  {!submitting && mode === 'signup' && 'Create Account & Send Email + Mobile OTP'}
                  {!submitting && mode === 'login' && 'Sign In to My Compass'}
                  {!submitting && mode === 'oauth_complete' && 'Send Mobile OTP & Complete Setup'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </form>
          </div>
        </div>
      </div>

      {/* Continue with Google / Apple Consent Modal */}
      {oauthModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="glass-card w-full max-w-md rounded-3xl p-6 relative">
            <button
              type="button"
              onClick={() => { setOauthModal(null); setError(''); }}
              className="absolute right-4 top-4 rounded-xl p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mb-4 flex items-center gap-3">
              <div className={`flex h-10 w-10 items-center justify-center rounded-2xl ${oauthModal === 'google' ? 'bg-white text-slate-900' : 'bg-black border border-slate-700 text-white'}`}>
                {oauthModal === 'google' ? <GoogleIcon /> : <AppleIcon />}
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-white">
                  Continue with {oauthModal === 'google' ? 'Google' : 'Apple'}
                </h3>
                <p className="text-xs text-slate-400">
                  Verified federated sign-in · Protected by Compass Guard
                </p>
              </div>
            </div>

            {error && (
              <div className="mb-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                {error}
              </div>
            )}

            <form onSubmit={submitOAuth} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  {oauthModal === 'google' ? 'Google Gmail Address' : 'Apple ID Email'} *
                </label>
                <input
                  type="email"
                  required
                  value={oauthEmail}
                  onChange={(e) => setOauthEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/90 px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Full Name *</label>
                <input
                  type="text"
                  required
                  value={oauthName}
                  onChange={(e) => setOauthName(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/90 px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <CaptchaWidget onChange={setOauthCaptcha} resetKey={oauthCaptchaReset} />

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-500 to-indigo-500 py-2.5 text-sm font-bold text-white"
              >
                {submitting ? 'Authorizing...' : `Authorize with ${oauthModal === 'google' ? 'Google' : 'Apple'}`}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
