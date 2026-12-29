import React, { useEffect, useState } from 'react';
import {
  Newspaper,
  TrendingUp,
  Shield,
  Award,
  Link2,
  Sparkles,
  RefreshCw
} from 'lucide-react';
import { apiRequest } from '../lib/api';

const CATEGORIES = [
  'All',
  'Scholarships',
  'Visa Success & Rejections',
  'University Success Rates',
  'New Recruitments',
  'New Offers',
  'University Collaborations'
];

const CATEGORY_ICONS = {
  'Scholarships': Award,
  'Visa Success & Rejections': Shield,
  'University Success Rates': TrendingUp,
  'New Recruitments': Sparkles,
  'New Offers': Sparkles,
  'University Collaborations': Link2
};

const IMPACT_COLORS = {
  default: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300',
  High: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  Alert: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  Zero: 'border-violet-500/30 bg-violet-500/10 text-violet-300'
};

function getImpactColor(tag) {
  if (!tag) return IMPACT_COLORS.default;
  const t = tag.toLowerCase();
  if (t.includes('free') || t.includes('funded') || t.includes('zero') || t.includes('save')) return IMPACT_COLORS.Zero;
  if (t.includes('alert') || t.includes('rejection') || t.includes('audit')) return IMPACT_COLORS.Alert;
  if (t.includes('%') || t.includes('high') || t.includes('up')) return IMPACT_COLORS.High;
  return IMPACT_COLORS.default;
}

export default function NewsView({ onAskAi }) {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('All');
  const [expanded, setExpanded] = useState(null);

  const loadNews = (cat) => {
    setLoading(true);
    apiRequest(`/api/news?category=${encodeURIComponent(cat === 'All' ? '' : cat)}`)
      .then((d) => setArticles(d.articles || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadNews(category); }, [category]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="glass-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
              <Newspaper className="h-5 w-5 text-pink-400" />
              News & Policy Updates
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Authentic news about scholarships, visa rates, university success, and global offers
            </p>
          </div>
          <button
            onClick={() => loadNews(category)}
            className="rounded-xl border border-slate-700 p-2 text-slate-400 transition hover:border-cyan-500/40 hover:text-cyan-300"
            title="Refresh"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              category === cat
                ? 'bg-gradient-to-r from-cyan-500 to-indigo-500 text-white shadow'
                : 'border border-slate-700 bg-slate-900/80 text-slate-400 hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Articles */}
      {loading ? (
        <div className="glass-card rounded-3xl p-10 text-center text-slate-400">Loading news...</div>
      ) : (
        <div className="space-y-4">
          {articles.length === 0 && (
            <div className="glass-card rounded-3xl p-10 text-center text-slate-400">
              No articles found in this category.
            </div>
          )}
          {articles.map((article) => {
            const Icon = CATEGORY_ICONS[article.category] || Newspaper;
            const isOpen = expanded === article.id;
            const impactColor = getImpactColor(article.impact_tag);

            return (
              <div key={article.id} className="glass-card glass-card-hover rounded-3xl p-5">
                <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-[10px] font-semibold text-slate-300">
                      <Icon className="h-3 w-3" />
                      {article.category}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {article.country_name} · {new Date(article.published_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                  </div>
                  <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${impactColor}`}>
                    {article.impact_tag}
                  </span>
                </div>

                <h3 className="font-display text-base font-bold text-white leading-snug mb-2">
                  {article.title}
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {article.summary}
                </p>

                {isOpen && (
                  <div className="mt-3 rounded-2xl border border-slate-700/70 bg-slate-900/50 p-4 text-sm text-slate-200 leading-relaxed">
                    {article.full_content}
                    <p className="mt-3 text-xs text-slate-500">Source: {article.source_name}</p>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-800 pt-3">
                  <button
                    onClick={() => setExpanded(isOpen ? null : article.id)}
                    className="text-xs font-semibold text-cyan-300 hover:text-cyan-200 transition"
                  >
                    {isOpen ? 'Show Less ↑' : 'Read Full Article ↓'}
                  </button>
                  <button
                    onClick={() => onAskAi(`What does the news about "${article.title}" mean for a student like me targeting ${article.country_name}?`)}
                    className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-300 transition hover:bg-indigo-500/20"
                  >
                    <Sparkles className="h-3 w-3" /> Ask AI About This
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
