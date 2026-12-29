import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Sparkles,
  Copy,
  Check,
  MapPin,
  Building2,
  Briefcase,
  FileCheck2,
  Send,
  Loader2,
  AlertTriangle,
  HelpCircle,
  ListChecks
} from 'lucide-react';
import { apiRequest } from '../lib/api';

const STANDARD_SOP_MAIN_POINTS = [
  {
    step: '1. Hook & Personal Motivation',
    weight: '~15% (120–150 words)',
    detail: 'Share a real turning point, curiosity, or problem that sparked your interest in this field—never start with generic quotes.'
  },
  {
    step: '2. Academic Background & Foundation',
    weight: '~25% (180–220 words)',
    detail: 'Highlight relevant coursework, grades, capstone/research projects, and how they built your analytical readiness.'
  },
  {
    step: '3. Internships, Work & Practical Impact',
    weight: '~15% (120–150 words)',
    detail: 'Describe hands-on skills, tools, teamwork, or measurable results from jobs, labs, hackathons, or volunteering.'
  },
  {
    step: '4. Why This Specific Course & University',
    weight: '~20% (160–200 words)',
    detail: 'Name exact modules, electives, faculty research groups, or labs at this university that match your learning gaps.'
  },
  {
    step: '5. Why This Country & Study Destination',
    weight: '~10% (80–100 words)',
    detail: 'Explain why this country’s education model, industry ecosystem, or research standards beat local alternatives.'
  },
  {
    step: '6. Post-Study Career Goals & Visa Clarity',
    weight: '~15% (120–150 words)',
    detail: 'State clear short-term roles, long-term career impact, financial readiness, and genuine intent to comply with student visa rules.'
  }
];

const SOP_QUESTIONS_TO_ANSWER = [
  {
    q: 'What specific experience or project first made you choose this subject?',
    hint: 'Example: A college project, real-world problem in your community, or a subject you excelled in.'
  },
  {
    q: 'How do your past grades, degree, and skills prepare you for this program?',
    hint: 'Connect specific subjects you studied to the advanced modules in your target degree.'
  },
  {
    q: 'If you have any study gap, low score, or field switch, what is your honest explanation?',
    hint: 'Visa officers and admissions teams value transparency—explain what you learned or worked on during that period.'
  },
  {
    q: 'Why this exact university and course—and not another college or your home country?',
    hint: 'Mention specific electives, labs, professors, curriculum flexibility, or practical training.'
  },
  {
    q: 'Who is funding your education, and how will this degree pay off in your career?',
    hint: 'Align realistic target job roles, expected industry demand, and post-graduation plans in your home country or globally.'
  }
];

export default function SopResearchLab({ countries, preSelectedUniId, user, onStartOfferLetter }) {
  const allUnis = countries.flatMap((c) =>
    (c.universities || []).map((u) => {
      const city = (c.cities || []).find((ci) => ci.id === u.city_id);
      return {
        ...u,
        country_name: c.name,
        country_slug: c.slug,
        flag_emoji: c.flag_emoji,
        city
      };
    })
  );

  const [selectedUniId, setSelectedUniId] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [highlights, setHighlights] = useState('');
  const [careerGoal, setCareerGoal] = useState('');
  const [draft, setDraft] = useState('');
  const [researchGuide, setResearchGuide] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (preSelectedUniId && allUnis.some((u) => u.id === preSelectedUniId)) {
      const u = allUnis.find((x) => x.id === preSelectedUniId);
      setSelectedUniId(String(u.id));
      if (u.courses?.[0]) setSelectedCourseId(String(u.courses[0].id));
    } else if (!selectedUniId && allUnis.length > 0) {
      setSelectedUniId(String(allUnis[0].id));
      if (allUnis[0].courses?.[0]) setSelectedCourseId(String(allUnis[0].courses[0].id));
    }
  }, [preSelectedUniId, countries.length]);

  const activeUni = allUnis.find((u) => String(u.id) === String(selectedUniId));
  const activeCourse = activeUni?.courses?.find((c) => String(c.id) === String(selectedCourseId));

  const handleUniChange = (id) => {
    setSelectedUniId(id);
    const u = allUnis.find((x) => String(x.id) === String(id));
    setSelectedCourseId(u?.courses?.[0] ? String(u.courses[0].id) : '');
    setDraft('');
    setResearchGuide(null);
  };

  const handleGenerate = async () => {
    if (!selectedUniId || !selectedCourseId) {
      setError('Please choose both a university and a course.');
      return;
    }
    setError('');
    setGenerating(true);
    try {
      const res = await apiRequest('/api/sop/generate', {
        method: 'POST',
        body: JSON.stringify({
          university_id: Number(selectedUniId),
          course_id: Number(selectedCourseId),
          personal_highlights: highlights,
          career_goal: careerGoal
        })
      });
      setDraft(res.draft);
      setResearchGuide(res.researchGuide);
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = () => {
    if (!draft) return;
    navigator.clipboard.writeText(draft);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-xl font-bold text-white">
              <BookOpen className="h-5 w-5 text-fuchsia-400" />
              SOP & University / City Research Lab
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Research the city, university labs, and course outcomes first—then generate a personalized Statement of Purpose from your verified profile.
            </p>
          </div>
          {activeUni && (
            <button
              onClick={() => onStartOfferLetter(activeUni.id)}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-500 to-indigo-500 px-4 py-2 text-xs font-bold text-white"
            >
              <Send className="h-3.5 w-3.5" /> Apply to {activeUni.name.split('(')[0].trim()}
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Place, University & Course Research Intel */}
        <div className="space-y-4 lg:col-span-5">
          <div className="glass-card rounded-3xl p-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">Select Target University</label>
              <select
                value={selectedUniId}
                onChange={(e) => handleUniChange(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
              >
                {allUnis.map((u) => (
                  <option key={u.id} value={String(u.id)}>
                    {u.flag_emoji} {u.name} ({u.country_name})
                  </option>
                ))}
              </select>
            </div>

            {activeUni && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">Select Target Course</label>
                <select
                  value={selectedCourseId}
                  onChange={(e) => setSelectedCourseId(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                >
                  {(activeUni.courses || []).map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.name} ({c.degree_level})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {activeUni && (
              <div className="space-y-3 pt-2 border-t border-slate-800">
                <div className="rounded-2xl border border-fuchsia-500/25 bg-fuchsia-500/8 p-4">
                  <div className="mb-1 flex items-center gap-1.5 text-xs font-bold text-fuchsia-300">
                    <Building2 className="h-3.5 w-3.5" /> What Admissions Committees Look For
                  </div>
                  <p className="text-xs leading-relaxed text-slate-200">{activeUni.sop_research_notes}</p>
                </div>

                {activeUni.city && (
                  <div className="rounded-2xl border border-cyan-500/20 bg-cyan-500/5 p-4">
                    <div className="mb-1 flex items-center gap-1.5 text-xs font-bold text-cyan-300">
                      <MapPin className="h-3.5 w-3.5" /> Place & City Research: {activeUni.city.name}
                    </div>
                    <p className="text-xs text-slate-300">{activeUni.city.highlights}</p>
                    <p className="mt-1.5 text-[11px] text-slate-400">
                      <strong className="text-slate-200">Jobs & Internships:</strong> {activeUni.city.part_time_jobs}
                    </p>
                  </div>
                )}

                {activeCourse && (
                  <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4">
                    <div className="mb-1 flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                      <Briefcase className="h-3.5 w-3.5" /> Course Career Outcomes
                    </div>
                    <p className="text-xs text-slate-200">{activeCourse.career_outcomes}</p>
                    <p className="mt-1 text-[11px] text-slate-400">
                      {activeCourse.duration} · {activeCourse.language_of_instruction} · ${activeCourse.tuition_yearly_usd.toLocaleString()}/yr
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right: SOP Builder & Editor */}
        <div className="space-y-4 lg:col-span-7">
          {/* Mandatory Anti-Plagiarism & Visa Refusal Disclaimer */}
          <div className="rounded-3xl border border-amber-500/45 bg-amber-500/10 p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
              <div className="space-y-1">
                <h3 className="font-display text-sm font-bold text-amber-300">
                  Important Disclaimer — Do Not Copy AI-Generated SOPs
                </h3>
                <p className="text-xs leading-relaxed text-amber-100">
                  Please don&apos;t copy the AI-generated SOP. This is just for providing an idea about how to write an SOP. If you submit a copied or AI-generated SOP, your visa may get refused.
                </p>
              </div>
            </div>
          </div>

          {/* Standard SOP Main Points + Questions to Describe */}
          <div className="glass-card rounded-3xl p-5 space-y-5">
            <div>
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
                <ListChecks className="h-4 w-4 text-cyan-400" />
                Main Points of a Standard SOP (Structure Blueprint)
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Aim for 800–1,000 words written in your own authentic voice covering these 6 core pillars:
              </p>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {STANDARD_SOP_MAIN_POINTS.map((item) => (
                  <div key={item.step} className="rounded-2xl border border-slate-800 bg-slate-950/65 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-cyan-300">{item.step}</span>
                      <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-300">
                        {item.weight}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-300">{item.detail}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-800 pt-4">
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
                <HelpCircle className="h-4 w-4 text-fuchsia-400" />
                Key Questions to Answer in Your Own Words
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Before writing your personal draft, answer each of these questions honestly using your own real examples:
              </p>
              <div className="mt-3 space-y-2">
                {SOP_QUESTIONS_TO_ANSWER.map((item, idx) => (
                  <div key={idx} className="rounded-2xl border border-slate-800 bg-slate-950/65 px-3.5 py-2.5">
                    <p className="text-xs font-semibold text-white">
                      {idx + 1}. {item.q}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">{item.hint}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="glass-card rounded-3xl p-5 space-y-4">
            <h3 className="font-display text-base font-bold text-white">
              Idea Outline Generator ({user.full_name} · {user.gpa_percentage} {user.gpa_scale} · {user.language_test_type} {user.language_score})
            </h3>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Key Projects / Achievements (Optional)</label>
                <input
                  type="text"
                  value={highlights}
                  onChange={(e) => setHighlights(e.target.value)}
                  placeholder="e.g., Built an ML traffic predictor, 6-mo internship..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">Post-Graduation Career Goal (Optional)</label>
                <input
                  type="text"
                  value={careerGoal}
                  onChange={(e) => setCareerGoal(e.target.value)}
                  placeholder="e.g., Lead AI Systems Architect in healthcare..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>

            {error && <p className="text-xs text-rose-400">{error}</p>}

            <button
              onClick={handleGenerate}
              disabled={generating}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-fuchsia-500 via-indigo-500 to-cyan-500 py-2.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/20 transition hover:opacity-95 disabled:opacity-60"
            >
              {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {generating ? 'Researching & Building SOP Idea...' : 'Generate Sample SOP Idea (Reference Only)'}
            </button>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300">
                  Sample SOP Idea Outline (Rewrite in Your Own Words)
                </span>
                {draft && (
                  <button
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-semibold text-cyan-300 hover:border-cyan-400"
                  >
                    {copied ? <><Check className="h-3.5 w-3.5 text-emerald-400" /> Copied</> : <><Copy className="h-3.5 w-3.5" /> Copy Reference</>}
                  </button>
                )}
              </div>
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={13}
                placeholder="Click 'Generate Sample SOP Idea (Reference Only)' to see how to structure your Statement of Purpose—then write your own authentic version. Never submit copied or AI-generated text."
                className="w-full rounded-2xl border border-slate-700 bg-slate-950/80 p-4 text-xs leading-relaxed text-slate-100 placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            {researchGuide?.requiredDocuments && (
              <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-amber-300">
                  <FileCheck2 className="h-3.5 w-3.5" /> Supporting Documents Required Alongside This SOP
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {researchGuide.requiredDocuments.map((d, i) => (
                    <span key={i} className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-300">
                      {d}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
