import React, { useEffect, useState } from 'react';
import {
  FileCheck2,
  Plus,
  Trash2,
  CheckCircle2,
  Clock,
  AlertCircle,
  RefreshCw,
  ListChecks
} from 'lucide-react';
import { apiRequest } from '../lib/api';

const STATUS_STYLES = {
  completed: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  in_progress: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  pending: 'bg-slate-800/80 text-slate-400 border-slate-700'
};

const STATUS_ICONS = {
  completed: CheckCircle2,
  in_progress: Clock,
  pending: AlertCircle
};

export default function DocumentChecklist({ user, selectedCountrySlug }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState('');
  const [newDoc, setNewDoc] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterCountry, setFilterCountry] = useState('all');

  const loadItems = async () => {
    try {
      const d = await apiRequest('/api/checklist');
      setItems(d.items || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadItems(); }, []);

  useEffect(() => {
    if (selectedCountrySlug && selectedCountrySlug !== 'all') {
      setFilterCountry(selectedCountrySlug);
    }
  }, [selectedCountrySlug]);

  const handleSync = async (slug) => {
    if (!slug || slug === 'all') return;
    setSyncing(true);
    setSyncMsg('');
    try {
      const d = await apiRequest('/api/checklist/sync-country', {
        method: 'POST',
        body: JSON.stringify({ country_slug: slug })
      });
      setItems(d.items || []);
      setSyncMsg(`Added ${d.added} document(s) for ${slug.toUpperCase()}.`);
      setTimeout(() => setSyncMsg(''), 3500);
    } catch (err) {
      setSyncMsg(err.message);
    } finally {
      setSyncing(false);
    }
  };

  const toggleStatus = async (item) => {
    const nextStatus =
      item.status === 'pending' ? 'in_progress'
      : item.status === 'in_progress' ? 'completed'
      : 'pending';
    try {
      const d = await apiRequest(`/api/checklist/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus })
      });
      setItems((prev) => prev.map((x) => (x.id === item.id ? d.item : x)));
    } catch {}
  };

  const deleteItem = async (id) => {
    await apiRequest(`/api/checklist/${id}`, { method: 'DELETE' });
    setItems((prev) => prev.filter((x) => x.id !== id));
  };

  const addCustomDoc = async (e) => {
    e.preventDefault();
    if (!newDoc.trim()) return;
    try {
      const d = await apiRequest('/api/checklist', {
        method: 'POST',
        body: JSON.stringify({
          doc_name: newDoc.trim(),
          country_slug: filterCountry !== 'all' ? filterCountry : 'general',
          category: 'Custom'
        })
      });
      setItems((prev) => [...prev, d.item]);
      setNewDoc('');
    } catch {}
  };

  const countries = [...new Set(items.map((x) => x.country_slug))].filter(Boolean);
  const filtered = items.filter((item) => {
    const matchStatus = filterStatus === 'all' || item.status === filterStatus;
    const matchCountry = filterCountry === 'all' || item.country_slug === filterCountry;
    return matchStatus && matchCountry;
  });

  const stats = {
    total: items.length,
    completed: items.filter((x) => x.status === 'completed').length,
    in_progress: items.filter((x) => x.status === 'in_progress').length,
    pending: items.filter((x) => x.status === 'pending').length
  };
  const pct = stats.total ? Math.round((stats.completed / stats.total) * 100) : 0;

  if (loading) {
    return (
      <div className="glass-card rounded-3xl p-8 text-center">
        <RefreshCw className="mx-auto h-7 w-7 animate-spin text-cyan-400" />
        <p className="mt-2 text-sm text-slate-400">Loading your document checklist...</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header & Progress */}
      <div className="glass-card rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-xl font-bold text-white">
              <ListChecks className="h-5 w-5 text-cyan-400" />
              Document Checklist & Application Tracker
            </h2>
            <p className="text-xs text-slate-400">
              Track all required documents for your visa, application & enrollment
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              value={filterCountry}
              onChange={(e) => setFilterCountry(e.target.value)}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
            >
              <option value="all">All Countries</option>
              {countries.map((c) => (
                <option key={c} value={c}>{c.toUpperCase()}</option>
              ))}
            </select>
            {filterCountry !== 'all' && (
              <button
                onClick={() => handleSync(filterCountry)}
                disabled={syncing}
                className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/20 disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
                Sync {filterCountry.toUpperCase()} Docs
              </button>
            )}
          </div>
        </div>

        {syncMsg && (
          <div className="mb-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
            {syncMsg}
          </div>
        )}

        {/* Progress Bar */}
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="text-slate-400">Overall Progress</span>
          <span className="font-bold text-white">{pct}% Complete ({stats.completed}/{stats.total})</span>
        </div>
        <div className="h-3 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
          {[
            { label: 'Pending', count: stats.pending, color: 'text-slate-300' },
            { label: 'In Progress', count: stats.in_progress, color: 'text-cyan-300' },
            { label: 'Completed', count: stats.completed, color: 'text-emerald-300' }
          ].map((s) => (
            <div key={s.label} className="rounded-xl bg-slate-950/70 py-2">
              <div className={`font-display text-lg font-bold ${s.color}`}>{s.count}</div>
              <div className="text-[10px] text-slate-500">{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {['all', 'pending', 'in_progress', 'completed'].map((s) => (
          <button
            key={s}
            onClick={() => setFilterStatus(s)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              filterStatus === s
                ? 'bg-gradient-to-r from-cyan-500 to-indigo-500 text-white shadow'
                : 'border border-slate-700 bg-slate-900/80 text-slate-400 hover:text-white'
            }`}
          >
            {s === 'all' ? 'All Documents' : s.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
          </button>
        ))}
      </div>

      {/* Document List */}
      <div className="space-y-2">
        {filtered.length === 0 && (
          <div className="glass-card rounded-2xl p-8 text-center text-sm text-slate-400">
            No documents found. Add a custom document below or sync a country's checklist above.
          </div>
        )}
        {filtered.map((item) => {
          const Icon = STATUS_ICONS[item.status] || AlertCircle;
          return (
            <div
              key={item.id}
              className="glass-card flex flex-wrap items-center gap-3 rounded-2xl p-3.5 sm:p-4"
            >
              <button
                onClick={() => toggleStatus(item)}
                className={`flex-shrink-0 rounded-xl border px-2.5 py-1 text-xs font-semibold transition ${STATUS_STYLES[item.status] || STATUS_STYLES.pending}`}
                title="Click to advance status"
              >
                <Icon className="inline h-3.5 w-3.5 mr-1" />
                {item.status.replace('_', ' ')}
              </button>

              <div className="min-w-0 flex-1">
                <p className={`text-sm font-semibold ${item.status === 'completed' ? 'line-through text-slate-500' : 'text-white'}`}>
                  {item.doc_name}
                </p>
                <div className="flex flex-wrap gap-2 mt-0.5">
                  <span className="text-[10px] text-slate-500">{item.country_slug?.toUpperCase()}</span>
                  <span className="text-[10px] text-slate-600">·</span>
                  <span className="text-[10px] text-slate-500">{item.category}</span>
                  {item.deadline && (
                    <>
                      <span className="text-[10px] text-slate-600">·</span>
                      <span className="text-[10px] text-amber-400">Due: {item.deadline}</span>
                    </>
                  )}
                  {item.notes && (
                    <span className="text-[10px] text-slate-500 truncate max-w-[200px]">{item.notes}</span>
                  )}
                </div>
              </div>

              <button
                onClick={() => deleteItem(item.id)}
                className="ml-auto flex-shrink-0 rounded-lg p-1.5 text-slate-600 transition hover:bg-slate-800 hover:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Add Custom Document */}
      <form onSubmit={addCustomDoc} className="glass-card flex gap-3 rounded-2xl p-4">
        <input
          value={newDoc}
          onChange={(e) => setNewDoc(e.target.value)}
          placeholder="Add a custom document (e.g., Bank Statement, Employment Letter)..."
          className="flex-1 rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
        />
        <button
          type="submit"
          disabled={!newDoc.trim()}
          className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"
        >
          <Plus className="h-4 w-4" /> Add
        </button>
      </form>
    </div>
  );
}
