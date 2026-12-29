import React, { useState } from 'react';
import {
  Sparkles,
  Award,
  ShieldCheck,
  TrendingUp,
  Edit3,
  DollarSign,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  GraduationCap,
  X
} from 'lucide-react';
import { apiRequest } from '../lib/api';

const LANGUAGE_OPTIONS = [
  'IELTS',
  'PTE',
  'TOEFL',
  'German (Goethe/TestDaF)',
  'Japanese (JLPT)',
  'Planning to Take'
];

export default function DashboardView({
  user,
  recommendations,
  onUserUpdated,
  onOpenCountry,
  onStartOfferLetter,
  onOpenAiWithPrompt
}) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState({
    gpa_percentage: user.gpa_percentage,
    gpa_scale: user.gpa_scale,
    language_test_type: user.language_test_type,
    language_score: user.language_score,
    language_target: user.language_target || '',
    budget_usd: user.budget_usd,
    preferred_country: user.preferred_country,
    field_of_interest: user.field_of_interest
  });

  const topCountries = (recommendations?.countries || []).slice(0, 6);
  const topUnis = (recommendations?.universities || []).slice(0, 6);
  const norm = recommendations?.normalizedProfile || {};

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiRequest('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(editForm)
      });
      onUserUpdated(res.user);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero Profile Banner */}
      <div className="glass-card relative overflow-hidden rounded-3xl p-5 sm:p-7">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-cyan-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-fuchsia-500/15 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" /> Unbiased AI Profile Match Active
            </div>
            <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
              Welcome back, <span className="gradient-text">{user.full_name}</span>
            </h1>
            <p className="mt-1 text-xs text-slate-300 sm:text-sm">
              Passport: <span className="font-mono font-semibold text-cyan-300">{user.passport_number}</span> ·{' '}
              {user.academic_level} ({user.academic_years}) · Target: <span className="font-semibold text-white">{user.preferred_country}</span>
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => setEditing(true)}
              className="inline-flex items-center gap-2 rounded-2xl border border-slate-700 bg-slate-900/90 px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/50 hover:text-white"
            >
              <Edit3 className="h-4 w-4 text-cyan-400" /> Edit Grades / Budget
            </button>
            <button
              onClick={() => onOpenAiWithPrompt(`Give me an honest roadmap for my profile targeting ${user.preferred_country} with a $${user.budget_usd}/yr budget.`)}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-500 to-indigo-500 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-cyan-500/20 transition hover:opacity-95"
            >
              <Sparkles className="h-4 w-4" /> Ask AI Consultant
            </button>
          </div>
        </div>

        {/* Profile Metric Pills */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-3.5">
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Academic Score</div>
            <div className="mt-1 font-display text-lg font-bold text-cyan-300">
              {user.gpa_percentage} <span className="text-xs font-normal text-slate-400">({user.gpa_scale})</span>
            </div>
            <div className="text-[11px] text-emerald-400">~{norm.gpaPercent}% Normalized</div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-3.5">
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Language Proficiency</div>
            <div className="mt-1 font-display text-lg font-bold text-indigo-300">
              {user.language_test_type} {user.language_score}
            </div>
            <div className="text-[11px] text-slate-400">
              {user.language_target ? `Target: ${user.language_target}` : `~IELTS ${norm.ieltsEquivalent} eq.`}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-3.5">
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Annual Budget</div>
            <div className="mt-1 font-display text-lg font-bold text-emerald-300">
              ${Number(user.budget_usd).toLocaleString()}
            </div>
            <div className="text-[11px] text-slate-400">Incl. tuition + living</div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-3.5">
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Subject Focus</div>
            <div className="mt-1 truncate font-display text-base font-bold text-pink-300">
              {user.field_of_interest}
            </div>
            <div className="text-[11px] text-slate-400">Zero agent bias</div>
          </div>
        </div>
      </div>

      {/* Best Countries For Your Qualifications */}
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Best Countries for Your Qualifications
            </h2>
            <p className="text-xs text-slate-400">
              Ranked honestly by your grades, {user.language_test_type} score, budget, and visa odds
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {topCountries.map((c, idx) => (
            <div
              key={c.slug}
              onClick={() => onOpenCountry(c.slug)}
              className="glass-card glass-card-hover cursor-pointer rounded-3xl p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">{c.flag_emoji}</span>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-lg font-bold text-white">{c.name}</h3>
                      {idx === 0 && (
                        <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                          #1 FIT
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400">{c.region} · {c.universityCount} Top Unis</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-display text-xl font-extrabold text-cyan-300">{c.matchScore}%</div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">Profile Match</div>
                </div>
              </div>

              {/* Match Bar */}
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-indigo-400 to-fuchsia-400"
                  style={{ width: `${c.matchScore}%` }}
                />
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-slate-950/70 p-3 text-center">
                <div>
                  <div className="text-[10px] text-slate-400">Est. 1st Yr</div>
                  <div className="text-xs font-bold text-white">${c.totalFirstYearOutlayUsd.toLocaleString()}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">Visa Odds</div>
                  <div className="text-xs font-bold text-emerald-300">{c.visaProbability}%</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">Proof of Funds</div>
                  <div className="text-xs font-bold text-amber-300">${c.proof_of_funds_usd.toLocaleString()}</div>
                </div>
              </div>

              <div className="mt-3 space-y-1.5">
                {c.reasons.slice(0, 2).map((r, i) => (
                  <div key={i} className="flex items-start gap-1.5 text-xs text-slate-300">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <span>{r}</span>
                  </div>
                ))}
                {c.cautions.slice(0, 1).map((w, i) => (
                  <div key={i} className="flex items-start gap-1.5 text-xs text-amber-300/90">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3 text-xs font-semibold text-cyan-300">
                <span>View Full Costs, Cities & Unis</span>
                <ArrowUpRight className="h-4 w-4" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Full Cost Transparency Matrix ("Families don't see the full cost") */}
      <div className="glass-card rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 font-display text-xl font-bold text-white">
              <DollarSign className="h-5 w-5 text-emerald-400" />
              True Total Cost Comparison (No Hidden Fees)
            </h2>
            <p className="text-xs text-slate-400">
              Families often only see tuition. Here are offer fees, health insurance, medical tests, visa fees & proof of funds together.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="py-3 pr-3">Country</th>
                <th className="px-3 py-3">Offer Fee</th>
                <th className="px-3 py-3">Avg Tuition/Yr</th>
                <th className="px-3 py-3">Health Ins./Yr</th>
                <th className="px-3 py-3">Visa Fee</th>
                <th className="px-3 py-3">Medical Test</th>
                <th className="px-3 py-3">Living/Yr</th>
                <th className="px-3 py-3">Proof of Funds</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {(recommendations?.countries || []).map((c) => (
                <tr
                  key={c.slug}
                  onClick={() => onOpenCountry(c.slug)}
                  className="cursor-pointer transition hover:bg-slate-800/40"
                >
                  <td className="py-3 pr-3 font-semibold text-white">
                    <span className="mr-2">{c.flag_emoji}</span>{c.name}
                  </td>
                  <td className="px-3 py-3 text-slate-300">${c.offer_letter_fee_usd}</td>
                  <td className="px-3 py-3 font-semibold text-cyan-300">${c.tuition_avg_yearly_usd.toLocaleString()}</td>
                  <td className="px-3 py-3 text-slate-300">${c.health_insurance_yearly_usd.toLocaleString()}</td>
                  <td className="px-3 py-3 text-slate-300">${c.visa_fee_usd}</td>
                  <td className="px-3 py-3 text-slate-300">${c.medical_test_fee_usd}</td>
                  <td className="px-3 py-3 text-slate-300">${c.living_cost_yearly_usd.toLocaleString()}</td>
                  <td className="px-3 py-3 font-semibold text-amber-300">${c.proof_of_funds_usd.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Top Eligible Universities */}
      <div>
        <div className="mb-3">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-white">
            <GraduationCap className="h-5 w-5 text-indigo-400" />
            Top Matched Universities & Direct Offer Letter Ready
          </h2>
          <p className="text-xs text-slate-400">
            Matched to your {user.field_of_interest} interest and normalized profile
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {topUnis.map((u) => (
            <div key={u.id} className="glass-card glass-card-hover flex flex-col justify-between rounded-3xl p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-full border border-indigo-400/30 bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-bold text-indigo-300">
                    World Rank #{u.ranking_world}
                  </span>
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    u.tier.includes('Safe')
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : u.tier.includes('Target')
                        ? 'bg-cyan-500/20 text-cyan-300'
                        : 'bg-amber-500/20 text-amber-300'
                  }`}>
                    {u.tier}
                  </span>
                </div>

                <h3 className="mt-3 font-display text-base font-bold text-white">{u.name}</h3>
                <p className="text-xs text-slate-400">
                  {u.flag_emoji} {u.city_name}, {u.country_name}
                </p>

                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl bg-slate-950/70 p-2.5">
                    <span className="text-[10px] text-slate-400">Avg Tuition/Yr</span>
                    <div className="font-bold text-cyan-300">${u.avgTuitionUsd.toLocaleString()}</div>
                  </div>
                  <div className="rounded-xl bg-slate-950/70 p-2.5">
                    <span className="text-[10px] text-slate-400">Min IELTS / GPA</span>
                    <div className="font-bold text-white">{u.min_ielts} · {u.min_gpa_percent}%</div>
                  </div>
                </div>

                <div className="mt-3 text-xs text-slate-300">
                  <span className="font-semibold text-slate-400">Matched Courses: </span>
                  {u.matchingCourses.slice(0, 2).map((c) => c.name).join(', ')}
                </div>
              </div>

              <div className="mt-4 flex gap-2 border-t border-slate-800 pt-3">
                <button
                  onClick={() => onStartOfferLetter(u.id)}
                  className="flex-1 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 px-3 py-2 text-xs font-bold text-white transition hover:opacity-95"
                >
                  Apply for Offer Letter
                </button>
                <button
                  onClick={() => onOpenCountry(u.country_slug)}
                  className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white"
                >
                  Details
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Edit Profile Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="glass-card w-full max-w-lg rounded-3xl p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-white">Update Academic & Budget Profile</h3>
              <button onClick={() => setEditing(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-800">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveProfile} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Academic Result</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editForm.gpa_percentage}
                    onChange={(e) => setEditForm({ ...editForm, gpa_percentage: e.target.value })}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Scale</label>
                  <select
                    value={editForm.gpa_scale}
                    onChange={(e) => setEditForm({ ...editForm, gpa_scale: e.target.value })}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  >
                    <option value="100%">100%</option>
                    <option value="4.0">4.0</option>
                    <option value="10.0">10.0</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Test Type</label>
                  <select
                    value={editForm.language_test_type}
                    onChange={(e) => setEditForm({ ...editForm, language_test_type: e.target.value })}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-white"
                  >
                    {LANGUAGE_OPTIONS.map((o) => <option key={o}>{o}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Score</label>
                  <input
                    type="text"
                    value={editForm.language_score}
                    onChange={(e) => setEditForm({ ...editForm, language_score: e.target.value })}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Target</label>
                  <input
                    type="text"
                    value={editForm.language_target}
                    onChange={(e) => setEditForm({ ...editForm, language_target: e.target.value })}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Annual Budget (USD)</label>
                  <input
                    type="number"
                    value={editForm.budget_usd}
                    onChange={(e) => setEditForm({ ...editForm, budget_usd: e.target.value })}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Preferred Country</label>
                  <select
                    value={editForm.preferred_country}
                    onChange={(e) => setEditForm({ ...editForm, preferred_country: e.target.value })}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  >
                    {(recommendations?.countries || []).map((c) => (
                      <option key={c.slug} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-2xl bg-gradient-to-r from-cyan-500 to-indigo-500 py-2.5 text-sm font-bold text-white"
              >
                {saving ? 'Recalculating Matches...' : 'Save & Recalculate Matches'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
