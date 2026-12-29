import React, { useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../lib/api';

export default function CaptchaWidget({ onChange, resetKey }) {
  const [challenge, setChallenge] = useState(null);
  const [robotChecked, setRobotChecked] = useState(false);
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);

  const loadChallenge = async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/api/auth/captcha');
      setChallenge(data);
      setAnswer('');
      setRobotChecked(false);
      onChange({ captchaToken: data.captchaToken, captchaAnswer: '', robotChecked: false });
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadChallenge();
  }, [resetKey]);

  const handleCheck = (checked) => {
    setRobotChecked(checked);
    onChange({
      captchaToken: challenge?.captchaToken || '',
      captchaAnswer: answer,
      robotChecked: checked
    });
  };

  const handleAnswer = (val) => {
    setAnswer(val);
    onChange({
      captchaToken: challenge?.captchaToken || '',
      captchaAnswer: val,
      robotChecked
    });
  };

  return (
    <div className="rounded-2xl border border-slate-700/70 bg-slate-900/80 p-3.5 shadow-inner">
      <div className="flex items-center justify-between gap-3">
        <label className="flex cursor-pointer items-center gap-3 select-none">
          <button
            type="button"
            onClick={() => handleCheck(!robotChecked)}
            aria-label="I am not a robot"
            className={`flex h-6 w-6 items-center justify-center rounded-md border-2 transition ${
              robotChecked
                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                : 'border-slate-500 bg-slate-950 hover:border-cyan-400'
            }`}
          >
            {robotChecked && <CheckCircle2 className="h-4 w-4" />}
          </button>
          <span className="text-sm font-medium text-slate-200">I am not a robot</span>
        </label>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <ShieldCheck className="h-4 w-4 text-cyan-400" />
          <span>Compass Guard</span>
          <button
            type="button"
            onClick={loadChallenge}
            disabled={loading}
            title="New challenge"
            className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-800 hover:text-cyan-300"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {robotChecked && challenge && (
        <div className="mt-3 border-t border-slate-800 pt-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
              Quick Human Check
            </span>
            <span className="text-xs text-slate-400">{challenge.question}</span>
          </div>

          {challenge.mode === 'code' && Array.isArray(challenge.options) ? (
            <div className="grid grid-cols-2 gap-2">
              {challenge.options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleAnswer(opt)}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    answer === opt
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                      : 'border-slate-700 bg-slate-950/70 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          ) : (
            <input
              type="text"
              value={answer}
              onChange={(e) => handleAnswer(e.target.value)}
              placeholder="Enter answer (e.g., 12)"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          )}
        </div>
      )}
    </div>
  );
}
