import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Lock,
  CheckCircle2,
  Activity,
  RefreshCw,
  MailCheck,
  KeyRound,
  Phone
} from 'lucide-react';
import { apiRequest } from '../lib/api';

export default function SecurityCenter({ user }) {
  const [data, setData] = useState({ protections: [], logs: [] });
  const [loading, setLoading] = useState(true);

  const loadSecurity = () => {
    setLoading(true);
    apiRequest('/api/auth/security-log')
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadSecurity();
  }, []);

  const providerLabel =
    user.auth_provider === 'google'
      ? 'Google Federated Sign-In'
      : user.auth_provider === 'apple'
        ? 'Apple ID Sign-In'
        : 'Email + Strong Password + OTP';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-xl font-bold text-white">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
              Cybersecurity & Account Verification Center
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Defense-in-depth protections safeguarding student passports, academic transcripts, and login sessions.
            </p>
          </div>
          <button
            onClick={loadSecurity}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:border-cyan-400 hover:text-white"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh Audit Log
          </button>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
              <MailCheck className="h-4 w-4" /> Email Status
            </div>
            <div className="mt-1 font-display text-base font-bold text-white">
              {user.email_verified ? 'Verified Account' : 'Pending Verification'}
            </div>
            <div className="text-[11px] text-slate-300 truncate">{user.email}</div>
          </div>

          <div className="rounded-2xl border border-fuchsia-500/25 bg-fuchsia-500/10 p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-fuchsia-300">
              <Phone className="h-4 w-4" /> Mobile OTP Status
            </div>
            <div className="mt-1 font-display text-base font-bold text-white">
              {user.phone_verified ? 'Mobile Verified' : 'Pending Verification'}
            </div>
            <div className="text-[11px] font-mono text-slate-300 truncate">
              {user.phone || 'Not linked'}
            </div>
          </div>

          <div className="rounded-2xl border border-cyan-500/25 bg-cyan-500/10 p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-cyan-300">
              <KeyRound className="h-4 w-4" /> Sign-In Method
            </div>
            <div className="mt-1 font-display text-base font-bold text-white">{providerLabel}</div>
            <div className="text-[11px] text-slate-300">Single-use CAPTCHA protected</div>
          </div>

          <div className="rounded-2xl border border-indigo-500/25 bg-indigo-500/10 p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-indigo-300">
              <Lock className="h-4 w-4" /> Document Vault
            </div>
            <div className="mt-1 font-display text-base font-bold text-white">IDOR & Magic-Byte Guard</div>
            <div className="text-[11px] text-slate-300">Private authenticated downloads only</div>
          </div>
        </div>
      </div>

      {/* Active Cyber Threat Defenses */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="glass-card rounded-3xl p-5 lg:col-span-5">
          <h3 className="mb-3 font-display text-base font-bold text-white">
            Active Cyber Threat Protections
          </h3>
          <div className="space-y-2.5">
            {data.protections.map((item) => (
              <div key={item} className="flex items-start gap-2.5 rounded-2xl border border-slate-800 bg-slate-950/70 p-3 text-xs text-slate-200">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Security Audit Log */}
        <div className="glass-card rounded-3xl p-5 lg:col-span-7">
          <h3 className="mb-3 flex items-center gap-2 font-display text-base font-bold text-white">
            <Activity className="h-4 w-4 text-cyan-400" /> Recent Security Audit Events
          </h3>
          {data.logs.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-6 text-center text-xs text-slate-400">
              No security events recorded for this account yet. Sign-ins, OTP verifications, and file submissions appear here in real time.
            </div>
          ) : (
            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {data.logs.map((log) => (
                <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-slate-950/70 px-3.5 py-2.5 text-xs">
                  <div>
                    <span className="inline-block rounded-md bg-cyan-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-cyan-300">
                      {log.event_type}
                    </span>
                    <p className="mt-1 text-slate-300">{log.details}</p>
                  </div>
                  <div className="text-right text-[10px] text-slate-500">
                    <div>{new Date(log.created_at).toLocaleString()}</div>
                    <div className="font-mono">IP: {log.ip_address}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
