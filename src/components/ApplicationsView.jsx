import React, { useEffect, useState } from 'react';
import {
  Send,
  FileCheck2,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  ArrowRight,
  GraduationCap
} from 'lucide-react';
import { apiRequest, openProtectedDocument } from '../lib/api';

const STATUS_COLORS = {
  'Submitted & Documents Verified': 'text-cyan-300 border-cyan-500/30 bg-cyan-500/10',
  'Under University Admissions Review': 'text-amber-300 border-amber-500/30 bg-amber-500/10',
  'Conditional Offer Letter Issued': 'text-indigo-300 border-indigo-500/30 bg-indigo-500/10',
  'Unconditional Offer Letter Issued': 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10'
};

const STATUS_STAGES = [
  'Submitted & Documents Verified',
  'Under University Admissions Review',
  'Conditional Offer Letter Issued',
  'Unconditional Offer Letter Issued'
];

export default function ApplicationsView({ onNewApplication }) {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [advancing, setAdvancing] = useState(null);

  const load = () => {
    setLoading(true);
    apiRequest('/api/applications')
      .then((d) => setApplications(d.applications || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const advance = async (id) => {
    setAdvancing(id);
    try {
      const d = await apiRequest(`/api/applications/${id}/advance`, { method: 'PATCH' });
      setApplications((prev) => prev.map((a) => (a.id === id ? { ...a, status: d.status } : a)));
    } finally {
      setAdvancing(null);
    }
  };

  if (loading) {
    return (
      <div className="glass-card rounded-3xl p-10 text-center">
        <Loader2 className="mx-auto h-7 w-7 animate-spin text-cyan-400" />
        <p className="mt-2 text-sm text-slate-400">Loading applications...</p>
      </div>
    );
  }

  if (applications.length === 0) {
    return (
      <div className="glass-card rounded-3xl p-10 text-center space-y-5">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-cyan-500/15 to-indigo-500/15 border border-cyan-500/20">
          <Send className="h-8 w-8 text-cyan-400" />
        </div>
        <div>
          <h3 className="font-display text-xl font-bold text-white mb-1">No Applications Yet</h3>
          <p className="text-sm text-slate-400">
            Use the <strong className="text-cyan-300">Apply for Offer Letter</strong> button on any university card in the Dashboard or Countries Explorer to submit your first application.
          </p>
        </div>
        <button
          onClick={onNewApplication}
          className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-500 to-indigo-500 px-6 py-2.5 text-sm font-bold text-white transition hover:opacity-95"
        >
          <Send className="h-4 w-4" /> Start First Application
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="glass-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
              <FileCheck2 className="h-5 w-5 text-cyan-400" />
              My Offer Letter Applications
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {applications.length} application(s) submitted via Study Abroad Compass
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={load}
              className="rounded-xl border border-slate-700 p-2 text-slate-400 hover:text-cyan-300"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
            <button
              onClick={onNewApplication}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 px-4 py-2 text-xs font-bold text-white"
            >
              <Send className="h-3.5 w-3.5" /> New Application
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-5">
        {applications.map((app) => {
          const stageIdx = STATUS_STAGES.indexOf(app.status);
          return (
            <div key={app.id} className="glass-card rounded-3xl p-5 sm:p-6">
              {/* Header */}
              <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                <div>
                  <span className="text-xs font-mono text-slate-500">Ref: {app.reference_code}</span>
                  <h3 className="font-display text-lg font-bold text-white mt-0.5">{app.university_name}</h3>
                  <p className="text-xs text-slate-400">{app.country_name} · {app.course_name} ({app.degree_level})</p>
                </div>
                <div>
                  <span className={`inline-block rounded-xl border px-3 py-1 text-xs font-bold ${STATUS_COLORS[app.status] || 'text-slate-300 border-slate-700 bg-slate-800'}`}>
                    {app.status}
                  </span>
                </div>
              </div>

              {/* Progress tracker */}
              <div className="mb-4">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {STATUS_STAGES.map((stage, i) => (
                    <React.Fragment key={stage}>
                      <div className={`flex flex-shrink-0 flex-col items-center gap-1 ${i <= stageIdx ? 'opacity-100' : 'opacity-40'}`}>
                        <div className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                          i < stageIdx ? 'bg-emerald-500 text-white'
                          : i === stageIdx ? 'bg-gradient-to-br from-cyan-500 to-indigo-500 text-white'
                          : 'bg-slate-800 text-slate-500'
                        }`}>
                          {i < stageIdx ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
                        </div>
                        <span className="text-[9px] text-center max-w-[80px] leading-tight text-slate-400">
                          {stage.split(' ').slice(0, 2).join(' ')}
                        </span>
                      </div>
                      {i < STATUS_STAGES.length - 1 && (
                        <div className={`flex-1 h-0.5 min-w-[20px] ${i < stageIdx ? 'bg-emerald-500' : 'bg-slate-800'}`} />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              {/* Details grid */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 mb-4 text-xs">
                <div className="rounded-xl bg-slate-950/70 p-2.5">
                  <div className="text-slate-500">Tuition/Yr</div>
                  <div className="font-bold text-cyan-300">${Number(app.tuition_yearly_usd).toLocaleString()}</div>
                </div>
                <div className="rounded-xl bg-slate-950/70 p-2.5">
                  <div className="text-slate-500">Offer Fee</div>
                  <div className="font-bold text-white">${app.offer_letter_fee_usd}</div>
                </div>
                <div className="rounded-xl bg-slate-950/70 p-2.5">
                  <div className="text-slate-500">Intake</div>
                  <div className="font-bold text-white">{app.intake}</div>
                </div>
                <div className="rounded-xl bg-slate-950/70 p-2.5">
                  <div className="text-slate-500">Submitted</div>
                  <div className="font-bold text-white">{new Date(app.submitted_at).toLocaleDateString()}</div>
                </div>
              </div>

              {/* Uploaded documents */}
              {Array.isArray(app.submitted_docs) && app.submitted_docs.length > 0 && (
                <div className="mb-4">
                  <p className="text-xs font-semibold text-slate-400 mb-2">Submitted Documents ({app.submitted_docs.length})</p>
                  <div className="flex flex-wrap gap-2">
                    {app.submitted_docs.map((doc, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => openProtectedDocument(doc.url).catch((e) => alert(e.message))}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-300 transition hover:border-cyan-500/40 hover:text-cyan-300"
                      >
                        <FileCheck2 className="h-3.5 w-3.5 text-emerald-400" />
                        {doc.label || doc.originalName}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Advance status (for presentation demo) */}
              {stageIdx < STATUS_STAGES.length - 1 && (
                <button
                  onClick={() => advance(app.id)}
                  disabled={advancing === app.id}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-2 text-xs font-semibold text-indigo-300 transition hover:bg-indigo-500/20 disabled:opacity-60"
                >
                  {advancing === app.id
                    ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Advancing...</>
                    : <><ArrowRight className="h-3.5 w-3.5" /> Advance to Next Stage (Demo)</>
                  }
                </button>
              )}

              {stageIdx === STATUS_STAGES.length - 1 && (
                <div className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs font-bold text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Unconditional Offer Letter Issued — Proceed to Visa!
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
