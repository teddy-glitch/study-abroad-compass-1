import React, { useEffect, useRef, useState } from 'react';
import {
  Send,
  Upload,
  FileText,
  CheckCircle2,
  Loader2,
  X,
  GraduationCap,
  FileCheck2,
  Link2,
  Sparkles,
  AlertTriangle
} from 'lucide-react';
import { apiRequest } from '../lib/api';

export default function OfferLetterApply({ countries, preSelectedUniId, user, onClose, onApplicationSubmitted }) {
  const [step, setStep] = useState(1); // 1=select, 2=sop&files, 3=success
  const [selCountry, setSelCountry] = useState('');
  const [selUniId, setSelUniId] = useState(preSelectedUniId ? String(preSelectedUniId) : '');
  const [selCourseId, setSelCourseId] = useState('');
  const [intake, setIntake] = useState('');
  const [sopText, setSopText] = useState('');
  const [files, setFiles] = useState([]);
  const [docLabels, setDocLabels] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [generating, setGenerating] = useState(false);
  const fileRef = useRef(null);

  // Derive lists from countries data
  const allUnis = countries.flatMap((c) =>
    (c.universities || []).map((u) => ({ ...u, country_name: c.name, country_slug: c.slug, country_flag: c.flag_emoji }))
  );
  const countryUnis = selCountry
    ? allUnis.filter((u) => u.country_slug === selCountry)
    : allUnis;
  const selectedUni = allUnis.find((u) => String(u.id) === String(selUniId));
  const selectedCourses = selectedUni
    ? (countries.find((c) => c.slug === selectedUni.country_slug)?.universities || [])
        .find((u) => u.id === selectedUni.id)?.courses || []
    : [];

  useEffect(() => {
    if (preSelectedUniId) {
      const uni = allUnis.find((u) => u.id === preSelectedUniId);
      if (uni) {
        setSelCountry(uni.country_slug);
        setSelUniId(String(uni.id));
      }
    }
  }, [preSelectedUniId]);

  const generateSop = async () => {
    if (!selUniId || !selCourseId) return;
    setGenerating(true);
    try {
      const d = await apiRequest('/api/sop/generate', {
        method: 'POST',
        body: JSON.stringify({
          university_id: Number(selUniId),
          course_id: Number(selCourseId),
          personal_highlights: '',
          career_goal: ''
        })
      });
      setSopText(d.draft);
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const handleFiles = (fileList) => {
    const arr = Array.from(fileList);
    setFiles((prev) => [...prev, ...arr]);
    setDocLabels((prev) => [...prev, ...arr.map((f) => f.name)]);
  };

  const removeFile = (idx) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
    setDocLabels((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async () => {
    if (!selUniId || !selCourseId) {
      setError('Please select a university and course.');
      return;
    }
    if (files.length === 0) {
      setError('Please upload at least one original document (Passport, Transcript, Language Scorecard, etc.).');
      return;
    }
    setError('');
    setSubmitting(true);

    const fd = new FormData();
    fd.append('university_id', selUniId);
    fd.append('course_id', selCourseId);
    fd.append('intake', intake || selectedUni?.intakes?.split(',')[0] || 'Upcoming Intake');
    fd.append('sop_text', sopText);
    fd.append('doc_labels', JSON.stringify(docLabels));
    files.forEach((f) => fd.append('documents', f));

    try {
      const d = await apiRequest('/api/applications', { method: 'POST', body: fd });
      setResult(d.application);
      setStep(3);
      onApplicationSubmitted?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm pt-10">
      <div className="glass-card w-full max-w-2xl rounded-3xl p-6 relative">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-xl p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <h2 className="font-display text-xl font-bold text-white mb-1 flex items-center gap-2">
          <Send className="h-5 w-5 text-cyan-400" />
          Apply for Offer Letter
        </h2>
        <p className="text-xs text-slate-400 mb-5">
          Submit your original documents directly to the university via Study Abroad Compass.
        </p>

        {/* Step indicators */}
        <div className="flex items-center gap-2 mb-6 text-xs">
          {[1, 2, 3].map((s) => (
            <React.Fragment key={s}>
              <div className={`flex h-7 w-7 items-center justify-center rounded-full font-bold text-xs transition ${
                step >= s ? 'bg-gradient-to-br from-cyan-500 to-indigo-500 text-white' : 'bg-slate-800 text-slate-500'
              }`}>
                {step > s ? <CheckCircle2 className="h-4 w-4" /> : s}
              </div>
              {s < 3 && <div className={`flex-1 h-0.5 ${step > s ? 'bg-cyan-500' : 'bg-slate-800'}`} />}
            </React.Fragment>
          ))}
        </div>

        {/* STEP 1: Select Country, University & Course */}
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">Step 1 — Filter by Country (optional)</label>
              <select
                value={selCountry}
                onChange={(e) => { setSelCountry(e.target.value); setSelUniId(''); setSelCourseId(''); }}
                className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
              >
                <option value="">All Countries</option>
                {countries.map((c) => <option key={c.slug} value={c.slug}>{c.flag_emoji} {c.name}</option>)}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">Select University *</label>
              <select
                value={selUniId}
                onChange={(e) => { setSelUniId(e.target.value); setSelCourseId(''); }}
                className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
              >
                <option value="">-- Choose University --</option>
                {countryUnis.map((u) => (
                  <option key={u.id} value={String(u.id)}>
                    {u.country_flag} {u.name} (#{u.ranking_world} World)
                  </option>
                ))}
              </select>
            </div>

            {selectedUni && (
              <div className="rounded-2xl border border-cyan-500/20 bg-cyan-500/5 p-4 text-sm space-y-2">
                <p className="font-bold text-white">{selectedUni.name}</p>
                <p className="text-xs text-slate-300">{selectedUni.description}</p>
                <div className="grid grid-cols-3 gap-2 mt-2 text-xs">
                  <div className="rounded-xl bg-slate-950/70 p-2 text-center">
                    <div className="text-slate-400">Min IELTS</div>
                    <div className="font-bold text-white">{selectedUni.min_ielts}</div>
                  </div>
                  <div className="rounded-xl bg-slate-950/70 p-2 text-center">
                    <div className="text-slate-400">Min GPA</div>
                    <div className="font-bold text-white">{selectedUni.min_gpa_percent}%</div>
                  </div>
                  <div className="rounded-xl bg-slate-950/70 p-2 text-center">
                    <div className="text-slate-400">Offer Fee</div>
                    <div className="font-bold text-cyan-300">${selectedUni.offer_letter_fee_usd}</div>
                  </div>
                </div>
              </div>
            )}

            {selectedUni && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">Select Course / Program *</label>
                <select
                  value={selCourseId}
                  onChange={(e) => setSelCourseId(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                >
                  <option value="">-- Choose Course --</option>
                  {selectedCourses.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.name} ({c.degree_level}, {c.duration}) — ${c.tuition_yearly_usd.toLocaleString()}/yr
                    </option>
                  ))}
                </select>
              </div>
            )}

            {selectedUni && selCourseId && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">Intake</label>
                <input
                  value={intake}
                  onChange={(e) => setIntake(e.target.value)}
                  placeholder={selectedUni.intakes}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>
            )}

            <button
              onClick={() => {
                if (!selUniId || !selCourseId) { setError('Select a university and course to continue.'); return; }
                setError('');
                setStep(2);
              }}
              className="w-full rounded-2xl bg-gradient-to-r from-cyan-500 to-indigo-500 py-2.5 text-sm font-bold text-white"
            >
              Next → Upload Documents & SOP
            </button>
            {error && <p className="text-xs text-rose-400">{error}</p>}
          </div>
        )}

        {/* STEP 2: SOP + File Upload */}
        {step === 2 && (
          <div className="space-y-4">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-300">Statement of Purpose (SOP)</label>
                <button
                  onClick={generateSop}
                  disabled={generating}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-300 transition hover:bg-indigo-500/20 disabled:opacity-50"
                >
                  {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                  AI Idea Outline
                </button>
              </div>
              <div className="mb-2 flex items-start gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span>
                  Please don&apos;t copy the AI-generated SOP. This is just for providing an idea about how to write an SOP. If you submit a copied or AI-generated SOP, your visa may get refused.
                </span>
              </div>
              <textarea
                value={sopText}
                onChange={(e) => setSopText(e.target.value)}
                rows={8}
                placeholder="Write your own authentic Statement of Purpose here..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-3 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none resize-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Upload Required Original Documents *
              </label>
              <div
                onClick={() => fileRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); handleFiles(e.dataTransfer.files); }}
                className="cursor-pointer rounded-2xl border-2 border-dashed border-slate-700 p-6 text-center transition hover:border-cyan-500/40 hover:bg-slate-900/50"
              >
                <Upload className="mx-auto h-8 w-8 text-slate-500 mb-2" />
                <p className="text-sm text-slate-300">Click or drag & drop your documents</p>
                <p className="text-xs text-slate-500 mt-1">Passport, Transcripts, Language Scorecard, Degree (PDF, JPG, PNG · Max 10MB each)</p>
                <input
                  ref={fileRef}
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png"
                  className="hidden"
                  onChange={(e) => handleFiles(e.target.files)}
                />
              </div>

              {files.length > 0 && (
                <div className="mt-3 space-y-2">
                  {files.map((f, idx) => (
                    <div key={idx} className="flex items-center gap-3 rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2">
                      <FileText className="h-4 w-4 flex-shrink-0 text-cyan-400" />
                      <input
                        value={docLabels[idx] || f.name}
                        onChange={(e) => {
                          const labels = [...docLabels];
                          labels[idx] = e.target.value;
                          setDocLabels(labels);
                        }}
                        className="flex-1 bg-transparent text-sm text-white focus:outline-none"
                      />
                      <span className="text-xs text-slate-500">{(f.size / 1024).toFixed(0)} KB</span>
                      <button onClick={() => removeFile(idx)} className="text-slate-500 hover:text-rose-400">
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Required documents guide */}
            {selectedUni && (
              <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4">
                <p className="mb-2 text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                  <FileCheck2 className="h-3.5 w-3.5" />
                  Required Documents for {selectedUni.name}
                </p>
                <ul className="space-y-1">
                  {(selectedUni.required_documents ||
                    (selectedUni.required_documents_json ? JSON.parse(selectedUni.required_documents_json) : [])
                  ).map((doc, i) => (
                    <li key={i} className="flex items-start gap-1.5 text-xs text-slate-300">
                      <CheckCircle2 className="mt-0.5 h-3 w-3 flex-shrink-0 text-emerald-400" />
                      {doc}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {error && <p className="text-xs text-rose-400">{error}</p>}

            <div className="flex gap-3">
              <button
                onClick={() => setStep(1)}
                className="rounded-2xl border border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-300 hover:text-white"
              >
                ← Back
              </button>
              <button
                onClick={handleSubmit}
                disabled={submitting || files.length === 0}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-500 via-indigo-500 to-fuchsia-500 py-2.5 text-sm font-bold text-white disabled:opacity-60"
              >
                {submitting ? <><Loader2 className="h-4 w-4 animate-spin" /> Submitting...</> : <><Send className="h-4 w-4" /> Submit Offer Letter Application</>}
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Success */}
        {step === 3 && result && (
          <div className="text-center space-y-5 py-4">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400/20 to-cyan-400/20 border border-emerald-400/30">
              <CheckCircle2 className="h-10 w-10 text-emerald-400" />
            </div>
            <div>
              <h3 className="font-display text-2xl font-bold text-white">Application Submitted!</h3>
              <p className="mt-2 text-sm text-slate-300">
                Your Offer Letter application for <strong className="text-cyan-300">{result.university_name}</strong> has been received.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-700 bg-slate-950/80 p-4 text-left space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Reference Code</span>
                <span className="font-mono font-bold text-cyan-300">{result.reference_code}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Status</span>
                <span className="font-semibold text-emerald-300">{result.status}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Course</span>
                <span className="text-white">{result.course_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Tuition/Year</span>
                <span className="font-bold text-cyan-300">${Number(result.tuition_yearly_usd).toLocaleString()}</span>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-full rounded-2xl bg-gradient-to-r from-cyan-500 to-indigo-500 py-2.5 text-sm font-bold text-white"
            >
              View My Applications →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
