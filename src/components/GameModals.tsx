import React from 'react';
import { Award, Play, RotateCcw, Home, XCircle } from 'lucide-react';
import { DIFFICULTIES, GameState } from '../engine/types';

interface GameModalsProps {
  state: GameState;
  onResume: () => void;
  onRestart: () => void;
  onReturnToTitle: () => void;
}

export const GameModals: React.FC<GameModalsProps> = ({
  state,
  onResume,
  onRestart,
  onReturnToTitle,
}) => {
  if (state.phase === 'paused') {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pause-modal-title"
      >
        <div className="w-full max-w-md bg-[#131B2E] border border-slate-700 rounded-xl p-6 sm:p-7 space-y-6 shadow-2xl">
          <div className="space-y-1.5">
            <h2 id="pause-modal-title" className="font-display font-bold text-2xl text-slate-50">
              Game Paused
            </h2>
            <p className="text-sm text-slate-400">
              {DIFFICULTIES[state.difficulty].label} · Range {state.minBound.toLocaleString()}–
              {state.maxBound.toLocaleString()} · {state.attempts.length} of {state.maxChances} attempts used
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={onResume}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>Resume Game</span>
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B101B] border border-slate-700 hover:border-slate-500 text-slate-200 font-medium text-sm transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Restart Round</span>
            </button>
            <button
              type="button"
              onClick={onReturnToTitle}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-slate-400 hover:text-slate-100 font-medium text-sm transition-colors cursor-pointer"
            >
              <Home className="w-4 h-4" aria-hidden="true" />
              <span>Back to Title</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (state.phase === 'gameover' && state.lastSnapshot) {
    const snap = state.lastSnapshot;
    const seconds = (snap.elapsedMs / 1000).toFixed(1);

    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gameover-modal-title"
      >
        <div className="w-full max-w-lg bg-[#131B2E] border border-slate-700 rounded-xl p-6 sm:p-8 space-y-6 shadow-2xl">
          <div className="flex items-start gap-4">
            <div
              className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 border ${
                snap.won
                  ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-400'
                  : 'bg-rose-950/60 border-rose-500/40 text-rose-400'
              }`}
            >
              {snap.won ? <Award className="w-6 h-6" /> : <XCircle className="w-6 h-6" />}
            </div>
            <div className="space-y-1">
              <h2
                id="gameover-modal-title"
                className="font-display font-extrabold text-2xl text-slate-50"
              >
                {snap.won ? 'Target Found' : 'Out of Chances'}
              </h2>
              <p className="text-sm text-slate-300">
                {snap.won
                  ? `You guessed ${snap.secretNumber.toLocaleString()} in ${snap.attemptsUsed} ${
                      snap.attemptsUsed === 1 ? 'attempt' : 'attempts'
                    }.`
                  : `The secret number was ${snap.secretNumber.toLocaleString()}.`}
              </p>
            </div>
          </div>

          {/* 3 Tabular Mastery / Progress Tiles */}
          <div className="grid grid-cols-3 gap-3 bg-[#0B101B] border border-slate-800 rounded-lg p-4">
            <div>
              <span className="block text-[11px] uppercase tracking-wider text-slate-400">
                {snap.won ? 'Score' : 'Attempts'}
              </span>
              <span className="font-mono text-xl font-bold tabular-nums text-amber-400">
                {snap.won
                  ? snap.score.toLocaleString()
                  : `${snap.attemptsUsed}/${snap.maxChances}`}
              </span>
              {snap.isNewBest && (
                <span className="block text-[11px] font-mono text-emerald-400 mt-0.5">
                  New Best
                </span>
              )}
            </div>
            <div>
              <span className="block text-[11px] uppercase tracking-wider text-slate-400">
                Efficiency
              </span>
              <span className="font-mono text-xl font-bold tabular-nums text-slate-100">
                {snap.efficiencyPct}%
              </span>
              <span className="block text-[11px] font-mono text-slate-500 mt-0.5">
                Opt: ≤{snap.optimalProbes}
              </span>
            </div>
            <div>
              <span className="block text-[11px] uppercase tracking-wider text-slate-400">
                Clear Time
              </span>
              <span className="font-mono text-xl font-bold tabular-nums text-slate-100">
                {seconds}s
              </span>
              <span className="block text-[11px] font-mono text-slate-500 mt-0.5">
                {DIFFICULTIES[snap.difficulty].label}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              data-start="true"
              onClick={onRestart}
              className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Play Again</span>
            </button>
            <button
              type="button"
              onClick={onReturnToTitle}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#0B101B] border border-slate-700 hover:border-slate-500 text-slate-200 font-medium text-sm transition-colors whitespace-nowrap cursor-pointer"
            >
              <Home className="w-4 h-4" aria-hidden="true" />
              <span>Title Menu</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
