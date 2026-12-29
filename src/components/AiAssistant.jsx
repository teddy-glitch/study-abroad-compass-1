import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Send,
  User,
  Sparkles,
  Trash2,
  Compass,
  Loader2,
  MessageSquare
} from 'lucide-react';
import { apiRequest } from '../lib/api';

export default function AiAssistant({ user, initialPrompt, onClearPrompt }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [contextCountry, setContextCountry] = useState('');
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  // Load history
  useEffect(() => {
    apiRequest('/api/ai/history')
      .then((d) => setMessages(d.messages || []))
      .catch(() => {});
  }, []);

  // Auto-fire initial prompt from other tabs
  useEffect(() => {
    if (initialPrompt && initialPrompt.trim()) {
      setInput(initialPrompt);
      onClearPrompt?.();
      setTimeout(() => sendMessage(initialPrompt), 200);
    }
  }, [initialPrompt]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (text) => {
    const msg = (text || input).trim();
    if (!msg || loading) return;
    setInput('');
    setLoading(true);

    const tempUser = { id: 'tmp', role: 'user', message: msg, created_at: new Date().toISOString() };
    setMessages((prev) => [...prev, tempUser]);

    try {
      const res = await apiRequest('/api/ai/chat', {
        method: 'POST',
        body: JSON.stringify({ message: msg, context_country: contextCountry })
      });
      setMessages(res.messages || []);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { id: 'err', role: 'assistant', message: `Sorry, I encountered an issue: ${err.message}`, created_at: new Date().toISOString() }
      ]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleClear = async () => {
    if (!confirm('Clear your entire AI conversation history?')) return;
    await apiRequest('/api/ai/history', { method: 'DELETE' });
    setMessages([]);
  };

  const QUICK_PROMPTS = [
    `What's the easiest scholarship for my profile in ${user.preferred_country}?`,
    `Show me full cost breakdown including visa & medical fees for ${user.preferred_country}.`,
    `What are my visa rejection risks for ${user.preferred_country} and how to avoid them?`,
    `Help me write a strong SOP for a university in ${user.preferred_country}.`,
    `Which countries give me the highest chance of a full scholarship?`,
    `Compare Germany and Japan tuition and living costs for me.`
  ];

  return (
    <div className="flex h-[calc(100vh-200px)] min-h-[520px] flex-col rounded-3xl glass-card overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-indigo-600 shadow-lg shadow-cyan-500/30">
            <Bot className="h-5 w-5 text-white" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-white">AI Study Abroad Consultant</h2>
            <p className="text-xs text-slate-400">
              Zero commission · Powered by your profile · Available 24/7
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={contextCountry}
            onChange={(e) => setContextCountry(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
          >
            <option value="">Any Country</option>
            {['usa', 'uk', 'germany', 'canada', 'australia', 'japan', 'russia', 'france', 'netherlands', 'switzerland', 'ireland', 'italy'].map((s) => (
              <option key={s} value={s}>{s.toUpperCase()}</option>
            ))}
          </select>
          {messages.length > 0 && (
            <button
              onClick={handleClear}
              className="rounded-xl border border-slate-700 p-1.5 text-slate-400 transition hover:border-rose-500/50 hover:text-rose-400"
              title="Clear chat history"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && !loading && (
          <div className="flex flex-col items-center justify-center h-full text-center space-y-5 py-8">
            <img
              src="/compass-logo.jpg"
              alt="Study Abroad Compass"
              className="h-16 w-16 rounded-3xl bg-white object-cover shadow-lg shadow-cyan-500/20"
            />
            <div>
              <h3 className="font-display text-xl font-bold text-white mb-1">Ask Your AI Consultant</h3>
              <p className="text-sm text-slate-400 max-w-sm">
                I know your grades, budget, and language scores. Ask me anything about studying abroad.
              </p>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 max-w-xl w-full text-left">
              {QUICK_PROMPTS.map((p) => (
                <button
                  key={p}
                  onClick={() => sendMessage(p)}
                  className="rounded-xl border border-slate-700 bg-slate-900/80 px-3.5 py-2.5 text-xs text-slate-300 text-left transition hover:border-cyan-500/40 hover:text-white hover:bg-slate-800"
                >
                  <MessageSquare className="h-3.5 w-3.5 inline mr-1.5 text-cyan-400" />
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, idx) => (
          <div
            key={msg.id || idx}
            className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
          >
            <div className={`flex-shrink-0 h-8 w-8 rounded-2xl flex items-center justify-center ${
              msg.role === 'user'
                ? 'bg-gradient-to-br from-cyan-500 to-indigo-500'
                : 'bg-gradient-to-br from-indigo-600 to-fuchsia-600'
            }`}>
              {msg.role === 'user'
                ? <User className="h-4 w-4 text-white" />
                : <Bot className="h-4 w-4 text-white" />
              }
            </div>
            <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
              msg.role === 'user'
                ? 'bg-gradient-to-br from-cyan-600/30 to-indigo-600/30 border border-cyan-500/20 text-white'
                : 'bg-slate-900/80 border border-slate-800 text-slate-100'
            }`}>
              {msg.role === 'assistant' ? (
                <div className="prose prose-sm prose-invert max-w-none leading-relaxed">
                  <MarkdownRenderer text={msg.message} />
                </div>
              ) : (
                <p className="leading-relaxed">{msg.message}</p>
              )}
              <p className="mt-2 text-[10px] text-slate-500">
                {new Date(msg.created_at).toLocaleTimeString()}
              </p>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex gap-3">
            <div className="flex-shrink-0 h-8 w-8 rounded-2xl bg-gradient-to-br from-indigo-600 to-fuchsia-600 flex items-center justify-center">
              <Bot className="h-4 w-4 text-white" />
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3">
              <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="border-t border-slate-800 p-3 sm:p-4">
        <div className="flex gap-2">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage()}
            placeholder="Ask about scholarships, visa odds, costs, SOP help, universities..."
            className="flex-1 rounded-2xl border border-slate-700 bg-slate-950/80 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
          />
          <button
            onClick={() => sendMessage()}
            disabled={!input.trim() || loading}
            className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-indigo-500 text-white shadow-lg shadow-cyan-500/20 transition hover:opacity-95 disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </button>
        </div>
        <p className="mt-1.5 text-center text-[10px] text-slate-500">
          <Sparkles className="inline h-3 w-3 mr-0.5 text-cyan-500" />
          Free consultancy · Profile-aware · Zero commission · Anonymous to any agent
        </p>
      </div>
    </div>
  );
}

// Simple inline Markdown renderer (no external deps needed beyond basic patterns)
function MarkdownRenderer({ text }) {
  const lines = (text || '').split('\n');
  const elements = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (line.startsWith('### ')) {
      elements.push(<h3 key={i} className="text-base font-bold text-cyan-300 mt-3 mb-1">{parseBold(line.slice(4))}</h3>);
    } else if (line.startsWith('## ')) {
      elements.push(<h2 key={i} className="text-lg font-bold text-white mt-4 mb-2">{parseBold(line.slice(3))}</h2>);
    } else if (line.startsWith('**') && line.endsWith('**') && line.length > 4) {
      elements.push(<p key={i} className="font-bold text-white">{parseBold(line)}</p>);
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      elements.push(
        <div key={i} className="flex gap-2 items-start text-slate-200 my-0.5">
          <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-cyan-400" />
          <span>{parseBold(line.slice(2))}</span>
        </div>
      );
    } else if (/^\d+\. /.test(line)) {
      const num = line.match(/^(\d+)\. /)[1];
      elements.push(
        <div key={i} className="flex gap-2 items-start text-slate-200 my-0.5">
          <span className="font-bold text-cyan-400 min-w-[1.25rem]">{num}.</span>
          <span>{parseBold(line.replace(/^\d+\. /, ''))}</span>
        </div>
      );
    } else if (line.trim() === '') {
      elements.push(<div key={i} className="h-2" />);
    } else {
      elements.push(<p key={i} className="text-slate-200 leading-relaxed">{parseBold(line)}</p>);
    }
    i++;
  }

  return <div className="space-y-0.5">{elements}</div>;
}

function parseBold(text) {
  if (!text.includes('**')) return text;
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i} className="font-bold text-white">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={i} className="italic text-cyan-200">{part.slice(1, -1)}</em>;
    }
    return part;
  });
}
