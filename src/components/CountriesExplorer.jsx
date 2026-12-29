import React, { useMemo, useState } from 'react';
import {
  MapPin,
  Building2,
  BookOpen,
  DollarSign,
  FileCheck2,
  ShieldAlert,
  Sparkles,
  Award,
  Search,
  CheckCircle2,
  Send
} from 'lucide-react';
import { apiRequest } from '../lib/api';

export default function CountriesExplorer({
  countries,
  selectedSlug,
  onSelectSlug,
  onStartOfferLetter,
  onStartSopForUniversity,
  onChecklistSynced,
  onAskAi
}) {
  const [regionFilter, setRegionFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [detailTab, setDetailTab] = useState('costs'); // 'costs' | 'cities' | 'universities' | 'visa'
  const [syncMessage, setSyncMessage] = useState('');

  const filteredCountries = useMemo(() => {
    return countries.filter((c) => {
      const matchRegion =
        regionFilter === 'All' ||
        (regionFilter === 'Low Tuition (<$5k)' ? c.tuition_avg_yearly_usd < 5000 : c.region.includes(regionFilter));
      const matchSearch =
        !search.trim() ||
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.universities.some((u) => u.name.toLowerCase().includes(search.toLowerCase()));
      return matchRegion && matchSearch;
    });
  }, [countries, regionFilter, search]);

  const activeCountry =
    countries.find((c) => c.slug === selectedSlug) || filteredCountries[0] || countries[0];

  if (!activeCountry) return null;

  const handleSyncChecklist = async () => {
    try {
      const res = await apiRequest('/api/checklist/sync-country', {
        method: 'POST',
        body: JSON.stringify({ country_slug: activeCountry.slug })
      });
      setSyncMessage(`Added ${res.added} ${activeCountry.name} documents to your Checklist!`);
      onChecklistSynced(res.items);
      setTimeout(() => setSyncMessage(''), 4000);
    } catch {
      // ignore
    }
  };

  const totalCostItems = [
    { label: 'Offer Letter Fee', val: activeCountry.offer_letter_fee_usd, color: 'bg-sky-400' },
    { label: 'Avg Annual Tuition', val: activeCountry.tuition_avg_yearly_usd, color: 'bg-cyan-400' },
    { label: 'Living & Housing/Yr', val: activeCountry.living_cost_yearly_usd, color: 'bg-indigo-400' },
    { label: 'Health Insurance/Yr', val: activeCountry.health_insurance_yearly_usd, color: 'bg-violet-400' },
    { label: 'Visa Application Fee', val: activeCountry.visa_fee_usd, color: 'bg-pink-400' },
    { label: 'Medical / TB Exam', val: activeCountry.medical_test_fee_usd, color: 'bg-amber-400' }
  ];
  const grandTotal = totalCostItems.reduce((acc, i) => acc + i.val, 0);

  return (
    <div className="space-y-6">
      {/* Search & Region Filter */}
      <div className="glass-card rounded-3xl p-4 sm:p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search countries or universities (e.g., Germany, MIT, Tokyo, ITMO)..."
              className="w-full rounded-2xl border border-slate-700 bg-slate-950/80 py-2 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {['All', 'Europe', 'North America', 'Asia', 'Oceania', 'Low Tuition (<$5k)'].map((r) => (
              <button
                key={r}
                onClick={() => setRegionFilter(r)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  regionFilter === r
                    ? 'bg-gradient-to-r from-cyan-500 to-indigo-500 text-white'
                    : 'bg-slate-900 text-slate-400 hover:text-white'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        {/* Country Selector Strip */}
        <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
          {filteredCountries.map((c) => (
            <button
              key={c.slug}
              onClick={() => onSelectSlug(c.slug)}
              className={`flex shrink-0 items-center gap-2 rounded-2xl border px-3.5 py-2 text-xs font-semibold transition ${
                activeCountry.slug === c.slug
                  ? 'border-cyan-400 bg-cyan-500/15 text-white shadow-lg shadow-cyan-500/10'
                  : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-600 hover:text-white'
              }`}
            >
              <span className="text-lg">{c.flag_emoji}</span>
              <span>{c.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Active Country Hero */}
      <div className="glass-card rounded-3xl p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex items-center gap-3">
              <span className="text-4xl">{activeCountry.flag_emoji}</span>
              <div>
                <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
                  Study in {activeCountry.name}
                </h2>
                <p className="text-xs text-slate-400">
                  {activeCountry.region} · Currency: {activeCountry.currency} · Post-Study Visa: {activeCountry.post_study_work_visa}
                </p>
              </div>
            </div>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300">
              {activeCountry.overview}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleSyncChecklist}
              className="inline-flex items-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25"
            >
              <FileCheck2 className="h-4 w-4" /> Sync Docs to Checklist
            </button>
            <button
              onClick={() => onAskAi(`Explain the complete process, costs, and scholarship tips for ${activeCountry.name}.`)}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-500 to-indigo-500 px-4 py-2.5 text-xs font-bold text-white"
            >
              <Sparkles className="h-4 w-4" /> Ask AI About {activeCountry.name}
            </button>
          </div>
        </div>

        {syncMessage && (
          <div className="mt-3 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs text-emerald-200">
            {syncMessage}
          </div>
        )}

        {/* Sub-navigation Tabs */}
        <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-800 pb-4">
          {[
            { id: 'costs', label: 'Full Costs & Proof of Funds', icon: DollarSign },
            { id: 'cities', label: `Cities (${activeCountry.cities.length})`, icon: MapPin },
            { id: 'universities', label: `Universities & Courses (${activeCountry.universities.length})`, icon: Building2 },
            { id: 'visa', label: 'Visa, Papers & How to Apply', icon: FileCheck2 }
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setDetailTab(t.id)}
                className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  detailTab === t.id
                    ? 'bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/50'
                    : 'bg-slate-900/70 text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" /> {t.label}
              </button>
            );
          })}
        </div>

        {/* Tab 1: Full Costs */}
        {detailTab === 'costs' && (
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-7">
              <h3 className="font-display text-lg font-bold text-white">
                Complete 1st-Year Expense Breakdown
              </h3>
              {totalCostItems.map((item) => {
                const pct = grandTotal > 0 ? Math.max(4, Math.round((item.val / grandTotal) * 100)) : 10;
                return (
                  <div key={item.label} className="rounded-2xl border border-slate-800 bg-slate-950/60 p-3.5">
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-300">{item.label}</span>
                      <span className="font-bold text-white">${item.val.toLocaleString()}</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                      <div className={`h-full rounded-full ${item.color}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-3xl border border-cyan-500/30 bg-gradient-to-br from-cyan-500/10 to-indigo-500/10 p-5">
                <div className="text-xs uppercase tracking-wider text-cyan-300">Estimated 1st-Year Total</div>
                <div className="mt-1 font-display text-3xl font-extrabold text-white">
                  ${grandTotal.toLocaleString()}
                </div>
                <p className="mt-2 text-xs text-slate-300">
                  Includes Offer Letter Fee, Tuition, Living, Health Insurance, Visa Fee & Medical Tests.
                </p>
              </div>

              <div className="rounded-3xl border border-amber-500/30 bg-amber-500/10 p-5">
                <div className="text-xs uppercase tracking-wider text-amber-300">Mandatory Proof of Funds (Visa)</div>
                <div className="mt-1 font-display text-2xl font-bold text-white">
                  ${activeCountry.proof_of_funds_usd.toLocaleString()}
                </div>
                <p className="mt-1.5 text-xs text-slate-300">
                  Work Rights While Studying: <span className="font-semibold text-white">{activeCountry.work_rights}</span>
                </p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                <div className="text-xs font-bold text-emerald-300">Why Study Here?</div>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">{activeCountry.why_study_here}</p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Cities */}
        {detailTab === 'cities' && (
          <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {activeCountry.cities.map((city) => (
              <div key={city.id} className="rounded-3xl border border-slate-800 bg-slate-950/70 p-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-bold text-white">{city.name}</h3>
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                    Safety {city.safety_score}/100
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl bg-slate-900 p-2.5">
                    <div className="text-[10px] text-slate-400">Monthly Rent</div>
                    <div className="font-bold text-cyan-300">${city.monthly_rent_usd}/mo</div>
                  </div>
                  <div className="rounded-xl bg-slate-900 p-2.5">
                    <div className="text-[10px] text-slate-400">Food & Transit</div>
                    <div className="font-bold text-indigo-300">${city.monthly_living_usd}/mo</div>
                  </div>
                </div>
                <p className="mt-3 text-xs text-slate-300"><strong className="text-white">Part-time Jobs:</strong> {city.part_time_jobs}</p>
                <p className="mt-1.5 text-xs text-slate-400"><strong className="text-slate-200">Vibe:</strong> {city.student_vibe}</p>
                <p className="mt-1.5 text-xs text-cyan-300/90">{city.highlights}</p>
              </div>
            ))}
          </div>
        )}

        {/* Tab 3: Universities & Courses */}
        {detailTab === 'universities' && (
          <div className="mt-6 space-y-5">
            {activeCountry.universities.map((u) => (
              <div key={u.id} className="rounded-3xl border border-slate-800 bg-slate-950/75 p-5">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-indigo-500/20 px-2.5 py-0.5 text-xs font-bold text-indigo-300">
                        World #{u.ranking_world}
                      </span>
                      <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                        {u.grad_success_rate}% Grad Success
                      </span>
                      <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs text-slate-300">
                        {u.is_public ? 'Public University' : 'Private University'}
                      </span>
                    </div>
                    <h3 className="mt-2 font-display text-xl font-bold text-white">{u.name}</h3>
                    <p className="mt-1 text-xs text-slate-300">{u.description}</p>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    <button
                      onClick={() => onStartSopForUniversity(u.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-fuchsia-500/40 bg-fuchsia-500/15 px-3.5 py-2 text-xs font-bold text-fuchsia-300 hover:bg-fuchsia-500/25"
                    >
                      <BookOpen className="h-3.5 w-3.5" /> SOP Research
                    </button>
                    <button
                      onClick={() => onStartOfferLetter(u.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 px-4 py-2 text-xs font-bold text-white"
                    >
                      <Send className="h-3.5 w-3.5" /> Apply for Offer Letter
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
                  <div className="rounded-xl bg-slate-900 p-2.5 text-xs">
                    <div className="text-[10px] text-slate-400">Tuition Range</div>
                    <div className="font-bold text-cyan-300">${u.tuition_min_usd.toLocaleString()}–${u.tuition_max_usd.toLocaleString()}</div>
                  </div>
                  <div className="rounded-xl bg-slate-900 p-2.5 text-xs">
                    <div className="text-[10px] text-slate-400">Offer Fee</div>
                    <div className="font-bold text-white">${u.offer_letter_fee_usd}</div>
                  </div>
                  <div className="rounded-xl bg-slate-900 p-2.5 text-xs">
                    <div className="text-[10px] text-slate-400">Min GPA</div>
                    <div className="font-bold text-white">{u.min_gpa_percent}%</div>
                  </div>
                  <div className="rounded-xl bg-slate-900 p-2.5 text-xs">
                    <div className="text-[10px] text-slate-400">IELTS / PTE / TOEFL</div>
                    <div className="font-bold text-white">{u.min_ielts} / {u.min_pte} / {u.min_toefl}</div>
                  </div>
                  <div className="rounded-xl bg-slate-900 p-2.5 text-xs">
                    <div className="text-[10px] text-slate-400">German / Japanese</div>
                    <div className="truncate font-semibold text-amber-300" title={`${u.min_german} | ${u.min_japanese}`}>
                      {activeCountry.slug === 'germany' ? u.min_german : activeCountry.slug === 'japan' ? u.min_japanese : 'English Track'}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-900 p-2.5 text-xs">
                    <div className="text-[10px] text-slate-400">Intakes</div>
                    <div className="font-bold text-emerald-300">{u.intakes}</div>
                  </div>
                </div>

                {/* Courses List */}
                <div className="mt-4">
                  <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Available Courses</div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {u.courses.map((cr) => (
                      <div key={cr.id} className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-3 text-xs">
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-bold text-white">{cr.name}</span>
                          <span className="shrink-0 font-bold text-cyan-300">${cr.tuition_yearly_usd.toLocaleString()}/yr</span>
                        </div>
                        <div className="mt-1 text-[11px] text-slate-400">
                          {cr.degree_level} · {cr.duration} · {cr.language_of_instruction} · Intakes: {cr.intake_months}
                        </div>
                        <div className="mt-1 text-[11px] text-emerald-300/90">Outcome: {cr.career_outcomes}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tab 4: Visa, Required Papers & Steps */}
        {detailTab === 'visa' && (
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">Visa Approval Rate</span>
                  <span className="font-display text-2xl font-extrabold text-white">{activeCountry.avg_visa_success_rate}%</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-200">{activeCountry.visa_tips}</p>
              </div>

              <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4">
                <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-300">
                  <ShieldAlert className="h-4 w-4" /> Common Rejection Triggers to Avoid
                </div>
                <p className="text-xs leading-relaxed text-slate-200">{activeCountry.common_rejection_reasons}</p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                <h4 className="mb-2.5 font-display text-sm font-bold text-white">Required Papers</h4>
                <ul className="space-y-2">
                  {activeCountry.required_documents.map((doc, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400" />
                      <span>{doc}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-5">
                <h4 className="mb-3 font-display text-sm font-bold text-white">Step-by-Step How to Apply</h4>
                <ol className="space-y-3">
                  {activeCountry.application_steps.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-3 text-xs text-slate-300">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-cyan-500 to-indigo-500 text-[11px] font-bold text-white">
                        {idx + 1}
                      </span>
                      <span className="pt-0.5 leading-relaxed">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              {activeCountry.scholarships.length > 0 && (
                <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4">
                  <h4 className="mb-2 flex items-center gap-1.5 font-display text-sm font-bold text-amber-300">
                    <Award className="h-4 w-4" /> Featured Scholarships in {activeCountry.name}
                  </h4>
                  {activeCountry.scholarships.map((s) => (
                    <div key={s.id} className="mt-2 rounded-xl bg-slate-950/70 p-3 text-xs">
                      <div className="font-bold text-white">{s.name}</div>
                      <div className="mt-0.5 text-emerald-300">{s.coverage_type}</div>
                      <div className="mt-1 text-slate-400"><strong className="text-cyan-300">Easiest Way:</strong> {s.easiest_way_guide}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
