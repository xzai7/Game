import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ArrowDown, ArrowUp, CheckCircle2, Lightbulb, Send } from 'lucide-react';
import { GameState } from '../engine/types';

interface GuessConsoleProps {
  state: GameState;
  onSubmitGuess: (rawInput: string) => void;
  onRequestHint: () => void;
  onClearError: () => void;
}

export const GuessConsole: React.FC<GuessConsoleProps> = ({
  state,
  onSubmitGuess,
  onRequestHint,
  onClearError,
}) => {
  const [inputValue, setInputValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state.phase === 'playing' && state.workspaceView === 'arena') {
      inputRef.current?.focus();
    }
  }, [state.phase, state.workspaceView, state.attempts.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitGuess(inputValue);
    // Clear input only if valid (when error is null after state update, or keep for correction on error)
    setInputValue((prev) => {
      // If it's a valid integer in bounds and not duplicate, clear it; otherwise keep so user sees what failed
      const trimmed = prev.trim();
      const parsed = Number(trimmed);
      const isStrictInt = /^[+-]?\d+$/.test(trimmed);
      const isDup = state.attempts.some((a) => a.guess === parsed);
      if (
        isStrictInt &&
        Number.isSafeInteger(parsed) &&
        parsed >= state.minBound &&
        parsed <= state.maxBound &&
        !isDup
      ) {
        return '';
      }
      return prev;
    });
  };

  const latestAttempt = state.attempts.length > 0 ? state.attempts[state.attempts.length - 1] : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: Input & Live Feedback Console */}
      <section className="lg:col-span-5 bg-[#131B2E] border border-slate-800 rounded-xl p-5 sm:p-6 flex flex-col justify-between space-y-5">
        <div className="space-y-4">
          <div>
            <h2 className="font-display font-bold text-lg text-slate-100">
              Submit Your Guess
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Enter an integer between {state.minBound.toLocaleString()} and{' '}
              {state.maxBound.toLocaleString()}.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3" noValidate>
            <div>
              <label htmlFor="guess-input" className="sr-only">
                Guess a number between {state.minBound} and {state.maxBound}
              </label>
              <div className="flex items-stretch gap-2.5">
                <input
                  ref={inputRef}
                  id="guess-input"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  value={inputValue}
                  onChange={(e) => {
                    setInputValue(e.target.value);
                    if (state.lastError) {
                      onClearError();
                    }
                  }}
                  placeholder={`${state.lowBound} – ${state.highBound}`}
                  aria-invalid={state.lastError ? 'true' : 'false'}
                  aria-describedby={state.lastError ? 'guess-error-msg' : undefined}
                  className="flex-1 min-w-0 px-4 py-3 rounded-lg bg-[#0B101B] border border-slate-700 focus:border-amber-400 focus:outline-none font-mono text-lg font-bold tabular-nums text-slate-50 placeholder:text-slate-600"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-slate-950 font-display font-bold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>Guess</span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={onRequestHint}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#0B101B] border border-slate-800 hover:border-slate-600 text-xs font-medium text-slate-300 hover:text-amber-300 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Lightbulb className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                <span>Optimal Split Hint</span>
              </button>

              {state.revealedHintValue !== null && (
                <button
                  type="button"
                  onClick={() => setInputValue(String(state.revealedHintValue))}
                  className="text-xs font-mono tabular-nums text-amber-300 hover:text-amber-200 underline underline-offset-4 cursor-pointer"
                >
                  Midpoint: {state.revealedHintValue} (click to fill)
                </button>
              )}
            </div>
          </form>

          {/* Validation Error Banner (never wastes a chance) */}
          {state.lastError && (
            <div
              id="guess-error-msg"
              role="alert"
              data-testid="validation-error"
              className="flex items-start gap-2.5 p-3.5 rounded-lg bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs leading-relaxed"
            >
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{state.lastError}</span>
            </div>
          )}
        </div>

        {/* Latest Feedback Banner */}
        <div className="pt-4 border-t border-slate-800">
          {latestAttempt ? (
            <div
              data-testid="latest-feedback"
              className={`flex items-start gap-3 p-3.5 rounded-lg border ${
                latestAttempt.feedback === 'too_low'
                  ? 'bg-sky-950/40 border-sky-500/30 text-sky-100'
                  : latestAttempt.feedback === 'too_high'
                  ? 'bg-rose-950/40 border-rose-500/30 text-rose-100'
                  : 'bg-emerald-950/40 border-emerald-500/30 text-emerald-100'
              }`}
            >
              {latestAttempt.feedback === 'too_low' ? (
                <ArrowUp className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
              ) : latestAttempt.feedback === 'too_high' ? (
                <ArrowDown className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div className="space-y-0.5 text-sm">
                <p className="font-semibold">
                  {latestAttempt.feedback === 'too_low'
                    ? `Higher! Secret number is greater than ${latestAttempt.guess.toLocaleString()}.`
                    : latestAttempt.feedback === 'too_high'
                    ? `Lower! Secret number is less than ${latestAttempt.guess.toLocaleString()}.`
                    : `Exact match! Found ${latestAttempt.guess.toLocaleString()}.`}
                </p>
                <p className="text-xs font-mono tabular-nums text-slate-300">
                  Information gained: +{latestAttempt.infoGainBits.toFixed(2)} bits · Remaining window [{latestAttempt.lowAfter.toLocaleString()}, {latestAttempt.highAfter.toLocaleString()}]
                </p>
              </div>
            </div>
          ) : (
            <div className="p-3.5 rounded-lg bg-[#0B101B] border border-slate-800/80 text-xs text-slate-400 leading-relaxed">
              Awaiting first probe. Starting at the midpoint (
              <span className="font-mono text-slate-200 tabular-nums">
                {Math.floor((state.minBound + state.maxBound) / 2)}
              </span>
              ) cuts the search space in half immediately.
            </div>
          )}
        </div>
      </section>

      {/* Right: Attempt Ledger */}
      <section className="lg:col-span-7 bg-[#131B2E] border border-slate-800 rounded-xl p-5 sm:p-6 flex flex-col">
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 className="font-display font-bold text-lg text-slate-100">
            Attempt Ledger
          </h2>
          <span className="font-mono text-xs tabular-nums text-slate-400">
            {state.attempts.length} recorded
          </span>
        </div>

        {state.attempts.length === 0 ? (
          <div className="flex-1 min-h-[200px] flex items-center justify-center border border-dashed border-slate-800 rounded-lg p-6 text-center text-sm text-slate-500">
            No guesses submitted yet. Your moves, directional cues, and bit-reduction metrics will appear here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 pr-3 font-semibold">#</th>
                  <th className="py-2.5 px-3 font-semibold">Guess</th>
                  <th className="py-2.5 px-3 font-semibold">Result</th>
                  <th className="py-2.5 px-3 font-semibold">Next Window</th>
                  <th className="py-2.5 pl-3 text-right font-semibold">Info Gain</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-sm font-mono tabular-nums">
                {[...state.attempts].reverse().map((row) => (
                  <tr key={row.attemptNumber} className="hover:bg-slate-800/30">
                    <td className="py-2.5 pr-3 text-slate-500">{row.attemptNumber}</td>
                    <td className="py-2.5 px-3 font-bold text-slate-100">
                      {row.guess.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3">
                      {row.feedback === 'too_low' ? (
                        <span className="inline-flex items-center gap-1 text-sky-300">
                          <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Too Low</span>
                        </span>
                      ) : row.feedback === 'too_high' ? (
                        <span className="inline-flex items-center gap-1 text-rose-300">
                          <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Too High</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Exact</span>
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-slate-300">
                      [{row.lowAfter.toLocaleString()}, {row.highAfter.toLocaleString()}]
                    </td>
                    <td className="py-2.5 pl-3 text-right text-emerald-400">
                      +{row.infoGainBits.toFixed(2)} b
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
