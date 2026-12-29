import React, { useCallback, useEffect, useState } from 'react';
import {
  Compass,
  LayoutDashboard,
  Globe2,
  Award,
  Newspaper,
  FileCheck2,
  Bot,
  Send,
  LogOut,
  Menu,
  X,
  RefreshCw,
  CheckCircle2,
  BookOpen,
  Presentation,
  ShieldCheck
} from 'lucide-react';

import { apiRequest, getAuthToken, setAuthToken } from './lib/api';
import AuthGate from './components/AuthGate';
import DashboardView from './components/DashboardView';
import CountriesExplorer from './components/CountriesExplorer';
import ScholarshipsView from './components/ScholarshipsView';
import NewsView from './components/NewsView';
import DocumentChecklist from './components/DocumentChecklist';
import AiAssistant from './components/AiAssistant';
import ApplicationsView from './components/ApplicationsView';
import OfferLetterApply from './components/OfferLetterApply';
import SopResearchLab from './components/SopResearchLab';
import PresentationAbout from './components/PresentationAbout';
import SecurityCenter from './components/SecurityCenter';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'countries', label: 'Countries', icon: Globe2 },
  { id: 'scholarships', label: 'Scholarships', icon: Award },
  { id: 'sop', label: 'SOP & Research', icon: BookOpen },
  { id: 'news', label: 'News', icon: Newspaper },
  { id: 'checklist', label: 'Checklist', icon: FileCheck2 },
  { id: 'applications', label: 'Applications', icon: Send },
  { id: 'ai', label: 'AI Consultant', icon: Bot },
  { id: 'security', label: 'Security', icon: ShieldCheck },
  { id: 'about', label: 'Pitch / About', icon: Presentation }
];

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [tab, setTab] = useState('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Global app data
  const [recommendations, setRecommendations] = useState(null);
  const [countries, setCountries] = useState([]);
  const [dataLoading, setDataLoading] = useState(false);

  // Cross-tab state
  const [selectedCountrySlug, setSelectedCountrySlug] = useState('');
  const [offerLetterUniId, setOfferLetterUniId] = useState(null);
  const [sopUniId, setSopUniId] = useState(null);
  const [aiInitialPrompt, setAiInitialPrompt] = useState('');
  const [appsRefreshKey, setAppsRefreshKey] = useState(0);
  const [stats, setStats] = useState({ countriesCount: 12, universitiesCount: 23, scholarshipsCount: 14 });

  // Check existing token on mount
  useEffect(() => {
    const token = getAuthToken();
    if (!token) { setAuthLoading(false); return; }
    apiRequest('/api/auth/me')
      .then((d) => setUser(d.user))
      .catch(() => setAuthToken(null))
      .finally(() => setAuthLoading(false));
  }, []);

  // Load data when authenticated
  useEffect(() => {
    if (!user) return;
    setDataLoading(true);
    Promise.all([
      apiRequest('/api/recommendations').then(setRecommendations),
      apiRequest('/api/countries').then((d) => setCountries(d.countries || [])),
      apiRequest('/api/overview/public').then(setStats)
    ])
      .catch(() => {})
      .finally(() => setDataLoading(false));
  }, [user]);

  const handleAuthenticated = (u) => {
    setUser(u);
  };

  const handleUserUpdated = useCallback((updatedUser) => {
    setUser(updatedUser);
    // Re-fetch recommendations with new profile
    apiRequest('/api/recommendations').then(setRecommendations).catch(() => {});
  }, []);

  const handleOpenCountry = (slug) => {
    setSelectedCountrySlug(slug);
    setTab('countries');
    setMobileNavOpen(false);
  };

  const handleStartOfferLetter = (uniId) => {
    setOfferLetterUniId(uniId);
  };

  const handleOpenAiWithPrompt = (prompt) => {
    setAiInitialPrompt(prompt);
    setTab('ai');
    setMobileNavOpen(false);
  };

  const handleLogout = async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore if token already expired
    }
    setAuthToken(null);
    setUser(null);
    setRecommendations(null);
    setCountries([]);
    setTab('dashboard');
  };

  const switchTab = (id) => {
    setTab(id);
    setMobileNavOpen(false);
  };

  // ---- Loading / Auth state ----
  if (authLoading) {
    return (
      <div className="cosmic-bg flex min-h-screen items-center justify-center">
        <div className="text-center space-y-4">
          <img
            src="/compass-logo.jpg"
            alt="Study Abroad Compass"
            className="mx-auto h-16 w-16 rounded-3xl bg-white object-cover shadow-2xl shadow-cyan-500/30 animate-pulse"
          />
          <p className="text-sm text-slate-400">Loading Study Abroad Compass...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthGate onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="cosmic-bg min-h-screen">
      {/* Mobile Top Bar */}
      <div className="sticky top-0 z-40 border-b border-slate-800/60 bg-slate-950/90 backdrop-blur-md lg:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <img
              src="/compass-logo.jpg"
              alt="Study Abroad Compass"
              className="h-9 w-9 rounded-xl bg-white object-cover shadow-md shadow-cyan-500/20"
            />
            <span className="font-display text-sm font-bold text-white">
              Study Abroad <span className="gradient-text">Compass</span>
            </span>
          </div>
          <button
            onClick={() => setMobileNavOpen((v) => !v)}
            className="rounded-xl border border-slate-700 p-2 text-slate-400"
          >
            {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileNavOpen && (
          <div className="border-t border-slate-800 bg-slate-950 px-4 py-3 space-y-1 pb-safe">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => switchTab(item.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                    tab === item.id
                      ? 'bg-gradient-to-r from-cyan-500/20 to-indigo-500/20 border border-cyan-500/25 text-white'
                      : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon className="h-5 w-5" /> {item.label}
                </button>
              );
            })}
            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-rose-400 hover:bg-rose-500/10"
            >
              <LogOut className="h-5 w-5" /> Sign Out
            </button>
          </div>
        )}
      </div>

      {/* Layout */}
      <div className="flex min-h-screen">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:w-60 xl:w-64 flex-col fixed top-0 left-0 h-screen border-r border-slate-800/50 bg-slate-950/80 backdrop-blur-xl z-30">
          {/* Brand */}
          <div className="flex items-center gap-3 px-5 py-5 border-b border-slate-800/60">
            <img
              src="/compass-logo.jpg"
              alt="Study Abroad Compass"
              className="h-11 w-11 rounded-2xl bg-white object-cover shadow-lg shadow-cyan-500/25"
            />
            <div>
              <span className="font-display text-sm font-bold text-white">Study Abroad</span>
              <br />
              <span className="font-display text-sm font-bold gradient-text">Compass</span>
            </div>
          </div>

          {/* User pill */}
          <div className="mx-3 mt-4 rounded-2xl border border-slate-800 bg-slate-900/80 px-3 py-2.5">
            <p className="text-xs font-bold text-white truncate">{user.full_name}</p>
            <p className="text-[10px] text-slate-500 truncate">{user.email}</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                <CheckCircle2 className="h-2.5 w-2.5" />
                {user.auth_provider === 'google'
                  ? 'Google Verified'
                  : user.auth_provider === 'apple'
                    ? 'Apple Verified'
                    : 'Email Verified'}
              </span>
              {user.phone_verified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-fuchsia-500/15 px-2 py-0.5 text-[10px] font-semibold text-fuchsia-300">
                  <CheckCircle2 className="h-2.5 w-2.5" /> Mobile OTP
                </span>
              )}
            </div>
          </div>

          {/* Nav items */}
          <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => switchTab(item.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                    active
                      ? 'bg-gradient-to-r from-cyan-500/15 to-indigo-500/15 border border-cyan-500/20 text-white shadow'
                      : 'text-slate-400 hover:bg-slate-800/60 hover:text-white'
                  }`}
                >
                  <Icon className={`h-4.5 w-4.5 ${active ? 'text-cyan-400' : ''}`} />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Footer */}
          <div className="border-t border-slate-800/60 px-3 py-4 space-y-1">
            <div className="rounded-xl bg-slate-900/80 px-3 py-2 text-[10px] text-slate-500 leading-relaxed">
              100% Free · Zero Commission Bias<br />
              Web · Android · iPhone PWA
            </div>
            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-400"
            >
              <LogOut className="h-4 w-4" /> Sign Out
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 lg:ml-60 xl:ml-64 min-w-0">
          <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
            {dataLoading && (
              <div className="mb-4 flex items-center gap-2 rounded-2xl border border-cyan-500/20 bg-cyan-500/5 px-4 py-2.5 text-xs text-cyan-300">
                <RefreshCw className="h-4 w-4 animate-spin" />
                Calculating personalized recommendations for your profile...
              </div>
            )}

            {tab === 'dashboard' && (
              <DashboardView
                user={user}
                recommendations={recommendations}
                onUserUpdated={handleUserUpdated}
                onOpenCountry={handleOpenCountry}
                onStartOfferLetter={handleStartOfferLetter}
                onOpenAiWithPrompt={handleOpenAiWithPrompt}
              />
            )}

            {tab === 'countries' && (
              <CountriesExplorer
                countries={countries}
                selectedSlug={selectedCountrySlug}
                onSelectSlug={setSelectedCountrySlug}
                onStartOfferLetter={handleStartOfferLetter}
                onStartSopForUniversity={(uniId) => {
                  setSopUniId(uniId);
                  setTab('sop');
                }}
                onChecklistSynced={() => {}}
                onAskAi={handleOpenAiWithPrompt}
              />
            )}

            {tab === 'scholarships' && (
              <ScholarshipsView
                user={user}
                onAskAi={handleOpenAiWithPrompt}
              />
            )}

            {tab === 'sop' && (
              <SopResearchLab
                countries={countries}
                preSelectedUniId={sopUniId}
                user={user}
                onStartOfferLetter={handleStartOfferLetter}
              />
            )}

            {tab === 'news' && (
              <NewsView onAskAi={handleOpenAiWithPrompt} />
            )}

            {tab === 'checklist' && (
              <DocumentChecklist
                user={user}
                selectedCountrySlug={selectedCountrySlug}
              />
            )}

            {tab === 'applications' && (
              <ApplicationsView
                key={appsRefreshKey}
                onNewApplication={() => setOfferLetterUniId(-1)}
              />
            )}

            {tab === 'ai' && (
              <AiAssistant
                user={user}
                initialPrompt={aiInitialPrompt}
                onClearPrompt={() => setAiInitialPrompt('')}
              />
            )}

            {tab === 'security' && (
              <SecurityCenter user={user} />
            )}

            {tab === 'about' && (
              <PresentationAbout stats={stats} />
            )}
          </div>

          {/* Mobile bottom nav */}
          <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-800/70 bg-slate-950/95 backdrop-blur-xl pb-safe lg:hidden">
            <div className="flex justify-around px-2 pt-2 pb-1">
              {NAV_ITEMS.slice(0, 5).map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => switchTab(item.id)}
                    className={`flex flex-col items-center gap-0.5 px-2 py-1.5 transition ${
                      active ? 'text-cyan-400' : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    <span className="text-[9px] font-semibold">{item.label}</span>
                  </button>
                );
              })}
              <button
                onClick={() => switchTab('ai')}
                className={`flex flex-col items-center gap-0.5 px-2 py-1.5 transition ${
                  tab === 'ai' ? 'text-fuchsia-400' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                <Bot className="h-5 w-5" />
                <span className="text-[9px] font-semibold">AI</span>
              </button>
              <button
                onClick={() => switchTab('applications')}
                className={`flex flex-col items-center gap-0.5 px-2 py-1.5 transition ${
                  tab === 'applications' ? 'text-indigo-400' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                <Send className="h-5 w-5" />
                <span className="text-[9px] font-semibold">Apply</span>
              </button>
            </div>
          </div>
          <div className="h-20 lg:hidden" />
        </main>
      </div>

      {/* Offer Letter Apply Modal */}
      {offerLetterUniId !== null && (
        <OfferLetterApply
          countries={countries}
          preSelectedUniId={offerLetterUniId > 0 ? offerLetterUniId : null}
          user={user}
          onClose={() => setOfferLetterUniId(null)}
          onApplicationSubmitted={() => {
            setOfferLetterUniId(null);
            setAppsRefreshKey((k) => k + 1);
            setTab('applications');
          }}
        />
      )}
    </div>
  );
}
