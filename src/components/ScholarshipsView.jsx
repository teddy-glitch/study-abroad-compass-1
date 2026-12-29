import React, { useEffect, useState } from 'react';
import {
  Award,
  Filter,
  ExternalLink,
  CheckCircle2,
  Sparkles,
  TrendingUp,
  BookOpen
} from 'lucide-react';
import { apiRequest } from '../lib/api';

export default function ScholarshipsView({ user, onAskAi }) {
  const [scholarships, setScholarships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterCountry, setFilterCountry] = useState('all');
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    apiRequest('/api/scholarships')
      .then((d) => setScholarships(d.scholarships || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const countries = [...new Set(scholarships.map((s) => s.country_name))].sort();
  const filtered = filterCountry === 'all'
    ? scholarships
    : scholarships.filter((s) => s.country_name === filterCountry);

  if (loading) {
    return (
      <div className="glass-card rounded-3xl p-10 text-center text-slate-400">
        Loading scholarships database...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="glass-card rounded-3xl p-5 sm:p-6">
        <div className="mb-1 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
              <Award className="h-5 w-5 text-amber-400" />
              Scholarships & Funding Database
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {filtered.length} scholarships — DAAD, MEXT, Open Doors, Chevening, Fulbright, Eiffel & more
            </p>
          </div>
          <button
            onClick={() => onAskAi(`What is the easiest scholarship for my profile targeting ${user.preferred_country}?`)}
            className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500/80 to-orange-500/80 px-4 py-2 text-xs font-bold text-white transition hover:opacity-95"
          >
            <Sparkles className="h-4 w-4" /> AI: Best Scholarship for Me
          </button>
        </div>

        {/* Key Tips Banner */}
        <div className="mt-4 rounded-2xl border border-indigo-500/20 bg-indigo-500/8 p-4 text-xs text-slate-300 leading-relaxed">
          <p className="font-semibold text-indigo-300 mb-1 flex items-center gap-1.5">
            <TrendingUp className="h-3.5 w-3.5" /> Strategy: Don't rely on just one scholarship
          </p>
          Pair a full government scholarship (DAAD / MEXT / Open Doors) with automatic merit waivers from universities (Manchester 25%, UNSW 20–30%, Politecnico di Milano 100% need-based DSU). The easiest path is often a university merit award first, then a government fellowship.
        </div>
      </div>

      {/* Country Filter */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setFilterCountry('all')}
          className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
            filterCountry === 'all'
              ? 'bg-gradient-to-r from-cyan-500 to-indigo-500 text-white shadow'
              : 'border border-slate-700 bg-slate-900/80 text-slate-400 hover:text-white'
          }`}
        >
          All Countries ({scholarships.length})
        </button>
        {countries.map((c) => (
          <button
            key={c}
            onClick={() => setFilterCountry(c)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              filterCountry === c
                ? 'bg-gradient-to-r from-cyan-500 to-indigo-500 text-white shadow'
                : 'border border-slate-700 bg-slate-900/80 text-slate-400 hover:text-white'
            }`}
          >
            {c} ({scholarships.filter((s) => s.country_name === c).length})
          </button>
        ))}
      </div>

      {/* Scholarship Cards */}
      <div className="grid gap-5 md:grid-cols-2">
        {filtered.map((s) => {
          const isExpanded = expandedId === s.id;
          return (
            <div key={s.id} className="glass-card glass-card-hover rounded-3xl p-5 flex flex-col">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-xs font-bold text-amber-300 bg-amber-500/15 border border-amber-500/25 rounded-full px-2.5 py-0.5">
                      {s.country_name} {s.flag_emoji}
                    </span>
                    {s.university_name && (
                      <span className="text-xs text-slate-400 bg-slate-800 rounded-full px-2 py-0.5">
                        {s.university_name}
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-base font-bold text-white leading-tight">{s.name}</h3>
                  <p className="text-xs text-slate-400 mt-0.5">{s.provider}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="font-display text-lg font-extrabold text-emerald-300">
                    ${s.max_amount_usd.toLocaleString()}
                  </div>
                  <div className="text-[10px] text-slate-500">Max Value</div>
                </div>
              </div>

              {/* Coverage Badge */}
              <div className="mb-3 rounded-xl border border-emerald-500/20 bg-emerald-500/8 px-3 py-2 text-xs text-emerald-200">
                <span className="font-semibold text-emerald-300">Coverage: </span>
                {s.coverage_type}
              </div>

              {/* Deadline */}
              <div className="mb-3 flex items-center gap-2 text-xs text-amber-300">
                <span className="text-slate-400">📅 Deadline:</span>
                <span className="font-semibold">{s.deadline}</span>
              </div>

              {/* Eligibility summary */}
              <p className="text-xs text-slate-300 leading-relaxed mb-3">
                <span className="font-semibold text-slate-200">Eligibility: </span>
                {s.eligibility_summary}
              </p>

              {/* Expandable: Easiest Way Guide */}
              <button
                onClick={() => setExpandedId(isExpanded ? null : s.id)}
                className="mb-3 flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-cyan-200 transition text-left"
              >
                <BookOpen className="h-3.5 w-3.5" />
                {isExpanded ? 'Hide' : 'Show'} Easiest Way to Win This Scholarship ↓
              </button>

              {isExpanded && (
                <div className="mb-3 rounded-2xl border border-cyan-500/20 bg-cyan-500/5 p-4 text-xs text-slate-200 leading-relaxed">
                  <p className="font-semibold text-cyan-300 mb-1.5 flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5" /> Insider Strategy
                  </p>
                  {s.easiest_way_guide}

                  <div className="mt-3">
                    <p className="font-semibold text-slate-300 mb-1">Required Papers:</p>
                    <ul className="space-y-1">
                      {(s.required_papers || []).map((p, i) => (
                        <li key={i} className="flex items-start gap-1.5 text-slate-300">
                          <CheckCircle2 className="mt-0.5 h-3 w-3 flex-shrink-0 text-emerald-400" />
                          {p}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="mt-auto flex gap-2 pt-3 border-t border-slate-800">
                <a
                  href={s.official_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-cyan-500/40 hover:text-cyan-300"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Official Link
                </a>
                <button
                  onClick={() => onAskAi(`How do I apply for the ${s.name} scholarship? What's the best strategy for my profile?`)}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500/80 to-orange-500/80 px-3 py-2 text-xs font-bold text-white transition hover:opacity-95"
                >
                  <Sparkles className="h-3.5 w-3.5" /> AI Strategy
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
