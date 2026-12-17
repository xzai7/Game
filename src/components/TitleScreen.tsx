import React from 'react';
import { Play, ShieldCheck, Layers, Cpu } from 'lucide-react';
import {
  computeChancesForConfig,
  DIFFICULTIES,
  DifficultyId,
  PersistentStats,
  RANGE_PRESETS,
} from '../engine/types';

interface TitleScreenProps {
  difficulty: DifficultyId;
  minBound: number;
  maxBound: number;
  stats: PersistentStats;
  onSelectDifficulty: (d: DifficultyId) => void;
  onSelectRange: (min: number, max: number) => void;
  onStart: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  difficulty,
  minBound,
  maxBound,
  stats,
  onSelectDifficulty,
  onSelectRange,
  onStart,
}) => {
  const difficultyList = Object.values(DIFFICULTIES);

  return (
    <main className="min-h-screen w-full flex flex-col justify-between bg-[#0B101B] text-slate-100 px-6 py-8 lg:px-12 lg:py-10">
      {/* Top minimal mark */}
      <div className="max-w-6xl w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <svg
            viewBox="0 0 36 36"
            className="w-9 h-9 shrink-0"
            aria-hidden="true"
          >
            <rect
              x="2"
              y="2"
              width="32"
              height="32"
              rx="6"
              fill="#131B2E"
              stroke="#F59E0B"
              strokeWidth="1.5"
            />
            <path
              d="M10 18h16M18 10v16"
              stroke="#334155"
              strokeWidth="1.25"
              strokeLinecap="round"
            />
            <circle cx="18" cy="18" r="4.5" fill="#F59E0B" />
            <path
              d="M11 11l3 3M25 25l-3-3"
              stroke="#10B981"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
          <span className="font-display font-bold tracking-tight text-lg text-slate-100 whitespace-nowrap">
            Number Guessing Engine
          </span>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono tabular-nums text-slate-400">
          <span>Best Score: <strong className="text-slate-100">{stats.bestScore.toLocaleString()}</strong></span>
          <span aria-hidden="true">·</span>
          <span>Wins: <strong className="text-slate-100">{stats.gamesWon}</strong>/{stats.gamesPlayed}</span>
        </div>
      </div>

      {/* Center Interactive Hero Showcase */}
      <div className="max-w-6xl w-full mx-auto my-auto py-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Left: Focal Title & Configuration */}
        <section className="lg:col-span-7 space-y-8">
          <div className="space-y-4">
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-50 leading-[1.1] text-balance">
              Build &amp; Master the Number Guessing Game
            </h1>
            <p className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
              The computer picks a secret integer within your chosen bounds. Narrow the search
              space before your chances run out — powered by an O(1) state-machine core,
              unbiased CSPRNG, and real-time binary search analytics.
            </p>
          </div>

          {/* Difficulty Selector */}
          <div className="space-y-3">
            <span className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Select Difficulty Level
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" role="radiogroup" aria-label="Difficulty level">
              {difficultyList.map((item) => {
                const chances = computeChancesForConfig(item.id, minBound, maxBound);
                const selected = difficulty === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => onSelectDifficulty(item.id)}
                    className={`text-left p-4 rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                      selected
                        ? 'bg-[#162036] border-amber-500 text-slate-50'
                        : 'bg-[#131B2E] border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-display font-bold text-base whitespace-nowrap">
                        {item.label}
                      </span>
                      <span
                        className={`font-mono text-xs tabular-nums whitespace-nowrap ${
                          selected ? 'text-amber-400' : 'text-slate-400'
                        }`}
                      >
                        {chances} chances
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-400 leading-snug">
                      {item.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Domain Scale Selector */}
          <div className="space-y-3">
            <span className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Search Space Scale
            </span>
            <div className="inline-flex flex-wrap items-center gap-2 p-1 bg-[#131B2E] border border-slate-800 rounded-lg">
              {RANGE_PRESETS.map((preset) => {
                const active = minBound === preset.min && maxBound === preset.max;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSelectRange(preset.min, preset.max)}
                    className={`px-4 py-2 text-xs font-mono tabular-nums rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                      active
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                    }`}
                  >
                    {preset.label} (max {preset.optimalMaxProbes} probes)
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Action */}
          <div className="pt-2 flex flex-wrap items-center gap-4">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-lg bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-slate-950 font-display font-bold text-base transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>Start Game</span>
            </button>
            <span className="text-sm text-slate-400 font-mono tabular-nums">
              Press Enter or Space to start
            </span>
          </div>
        </section>

        {/* Right: Concise Rules & Engineering Highlights */}
        <aside className="lg:col-span-5 bg-[#131B2E] border border-slate-800 rounded-xl p-6 lg:p-7 space-y-6">
          <div>
            <h2 className="font-display font-bold text-lg text-slate-100">
              Rules &amp; Architecture
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Classic CLI specification engineered for deterministic predictability and O(log N) scale.
            </p>
          </div>

          <ol className="space-y-4 text-sm text-slate-300">
            <li className="flex items-start gap-3">
              <span className="font-mono text-xs font-semibold text-amber-400 mt-0.5 shrink-0">01</span>
              <span>
                The engine selects a secret integer uniformly between{' '}
                <strong className="font-mono tabular-nums text-slate-100">
                  {minBound.toLocaleString()}
                </strong>{' '}
                and{' '}
                <strong className="font-mono tabular-nums text-slate-100">
                  {maxBound.toLocaleString()}
                </strong>{' '}
                using rejection sampling to eliminate modulo bias.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="font-mono text-xs font-semibold text-amber-400 mt-0.5 shrink-0">02</span>
              <span>
                Each wrong guess tells you whether the target is{' '}
                <strong className="text-sky-300">higher</strong> or{' '}
                <strong className="text-rose-300">lower</strong> and updates the live feasible search
                interval and Shannon entropy in O(1) time.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="font-mono text-xs font-semibold text-amber-400 mt-0.5 shrink-0">03</span>
              <span>
                Non-integers, out-of-bounds numbers, and duplicate guesses are caught by strict
                validation and never consume a chance.
              </span>
            </li>
          </ol>

          <div className="pt-4 border-t border-slate-800 grid grid-cols-3 gap-4 text-xs">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-slate-400">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                <span>CSPRNG</span>
              </div>
              <p className="font-mono text-slate-200 tabular-nums">Zero bias</p>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-slate-400">
                <Layers className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                <span>Pure FSM</span>
              </div>
              <p className="font-mono text-slate-200 tabular-nums">O(1) step</p>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-slate-400">
                <Cpu className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                <span>CLI + GUI</span>
              </div>
              <p className="font-mono text-slate-200 tabular-nums">1 core</p>
            </div>
          </div>
        </aside>
      </div>

      {/* Bottom Flat Control Hint Line */}
      <div className="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-slate-500">
        <span>Enter Start / Submit · P Pause · R Restart · M Mute</span>
        <span>Optimal strategy: Binary Search (⌈log₂ N⌉ probes)</span>
      </div>
    </main>
  );
};
