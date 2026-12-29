import React from 'react';
import {
  Compass,
  ShieldCheck,
  DollarSign,
  Globe2,
  Bot,
  GraduationCap,
  Users,
  Sparkles,
  CheckCircle2,
  Smartphone,
  Database
} from 'lucide-react';

export default function PresentationAbout({ stats }) {
  const problems = [
    {
      num: '01',
      title: 'Students Need Help Along the Way, Not Just at the Start',
      desc: 'A general guide does not know your grades, budget, or subject. Compass checks eligibility, tracks deadlines and documents, and answers questions anytime so students do not apply to the wrong places or miss something important.',
      icon: GraduationCap,
      color: 'from-cyan-500/20 to-blue-500/10 border-cyan-500/30 text-cyan-300'
    },
    {
      num: '02',
      title: 'Agents Can Be Expensive and One-Sided',
      desc: 'Some agents charge high fees and push universities that pay them commissions—not the ones that suit the student. Study Abroad Compass gives honest suggestions based only on the student’s own profile.',
      icon: ShieldCheck,
      color: 'from-violet-500/20 to-indigo-500/10 border-violet-500/30 text-violet-300'
    },
    {
      num: '03',
      title: 'Information Is Hard to Find and Trust',
      desc: 'Fees, visa rules, and scholarship details sit across dozens of websites and change often. Students waste time, and wrong information can get their applications rejected.',
      icon: Globe2,
      color: 'from-pink-500/20 to-rose-500/10 border-pink-500/30 text-pink-300'
    },
    {
      num: '04',
      title: 'Families Don’t See the Full Cost',
      desc: 'Many only think about tuition. They forget visa fees, medical tests, health insurance, offer letter fees, and proof of funds. Compass shows every expense in one place so families can plan early.',
      icon: DollarSign,
      color: 'from-emerald-500/20 to-teal-500/10 border-emerald-500/30 text-emerald-300'
    }
  ];

  return (
    <div className="space-y-6">
      {/* Presentation Hero */}
      <div className="glass-card relative overflow-hidden rounded-3xl p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-cyan-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/4 h-64 w-64 rounded-full bg-fuchsia-500/15 blur-3xl" />

        <div className="relative space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <img
              src="/compass-logo.jpg"
              alt="Study Abroad Compass"
              className="h-12 w-12 rounded-2xl bg-white object-cover shadow-lg shadow-cyan-500/25"
            />
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3.5 py-1 text-xs font-bold text-cyan-300">
              Project Overview & Presentation Deck
            </div>
          </div>
          <h1 className="font-display text-2xl font-extrabold text-white sm:text-4xl">
            Study Abroad <span className="gradient-text">Compass</span>
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-slate-300">
            Going abroad to study is a big step, and most students feel confused and demotivated at the start.
            <strong className="text-white"> Where do you even begin?</strong> Study Abroad Compass guides students from the first idea
            to boarding their flight—showing eligible universities, full costs, scholarships (DAAD, MEXT, Open Doors, Chevening),
            document checklists, SOP research, direct offer letter submission, and a 24/7 AI assistant—<strong className="text-emerald-300">100% free of cost</strong>.
          </p>

          <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3.5 text-center">
              <div className="font-display text-2xl font-extrabold text-cyan-300">{stats.countriesCount}</div>
              <div className="text-xs text-slate-400">Countries Covered</div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3.5 text-center">
              <div className="font-display text-2xl font-extrabold text-indigo-300">{stats.universitiesCount}</div>
              <div className="text-xs text-slate-400">Top Universities</div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3.5 text-center">
              <div className="font-display text-2xl font-extrabold text-emerald-300">{stats.scholarshipsCount}</div>
              <div className="text-xs text-slate-400">Major Scholarships</div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3.5 text-center">
              <div className="font-display text-2xl font-extrabold text-pink-300">$0</div>
              <div className="text-xs text-slate-400">Agent Fee / Bias</div>
            </div>
          </div>
        </div>
      </div>

      {/* 4 Core Problems Solved */}
      <div className="grid gap-4 md:grid-cols-2">
        {problems.map((p) => {
          const Icon = p.icon;
          return (
            <div key={p.num} className={`glass-card rounded-3xl border bg-gradient-to-br p-5 ${p.color}`}>
              <div className="mb-3 flex items-center justify-between">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-950/70">
                  <Icon className="h-5 w-5" />
                </div>
                <span className="font-display text-xl font-extrabold opacity-40">{p.num}</span>
              </div>
              <h3 className="font-display text-base font-bold text-white">{p.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">{p.desc}</p>
            </div>
          );
        })}
      </div>

      {/* Who Can Use It & Advantages */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="glass-card rounded-3xl p-6 space-y-3">
          <h3 className="flex items-center gap-2 font-display text-lg font-bold text-white">
            <Users className="h-5 w-5 text-cyan-400" /> Who Can Use It & Where It Makes a Difference
          </h3>
          {[
            'Students from small towns with no abroad experience around them',
            'Parents who want to see the full real cost (tuition + visa + medical + insurance + proof of funds) early',
            'School & college counselors guiding students toward higher studies',
            'Families on a tight budget searching for zero/low-tuition options like Germany, Japan, Italy & Russia',
            'Small consultancies wanting transparent, structured eligibility data'
          ].map((item) => (
            <div key={item} className="flex items-start gap-2 text-xs text-slate-300">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span>{item}</span>
            </div>
          ))}
        </div>

        <div className="glass-card rounded-3xl p-6 space-y-3">
          <h3 className="flex items-center gap-2 font-display text-lg font-bold text-white">
            <Sparkles className="h-5 w-5 text-fuchsia-400" /> Key Technical Highlights (Architecture)
          </h3>
          <div className="space-y-2.5 text-xs text-slate-300">
            <div className="flex items-start gap-2.5 rounded-2xl bg-slate-950/70 p-3">
              <Database className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
              <div>
                <strong className="text-white">Relational SQLite Backend:</strong> 10 normalized tables storing users, countries, cities, universities, courses, scholarships, news, checklists, offer applications & AI chats.
              </div>
            </div>
            <div className="flex items-start gap-2.5 rounded-2xl bg-slate-950/70 p-3">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <div>
                <strong className="text-white">Verified Security & CAPTCHA:</strong> Required Passport + Email + Password account gate with server-signed "I am not a robot" verification & multipart original document upload.
              </div>
            </div>
            <div className="flex items-start gap-2.5 rounded-2xl bg-slate-950/70 p-3">
              <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
              <div>
                <strong className="text-white">Web + Android + iPhone Ready:</strong> Responsive dark cosmic UI with PWA Manifest/Service Worker and Capacitor mobile build configuration (<code className="text-cyan-300">capacitor.config.json</code>).
              </div>
            </div>
            <div className="flex items-start gap-2.5 rounded-2xl bg-slate-950/70 p-3">
              <Bot className="mt-0.5 h-4 w-4 shrink-0 text-pink-400" />
              <div>
                <strong className="text-white">24/7 AI Consultant & SOP Lab:</strong> Multi-test support (IELTS, PTE, TOEFL, German Goethe/TestDaF, Japanese JLPT) + profile-aware consultancy intelligence.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
