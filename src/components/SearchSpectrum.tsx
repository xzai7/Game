import React from 'react';
import { getSearchSpaceMetrics } from '../engine/searchSpace';
import { GuessRecord } from '../engine/types';

interface SearchSpectrumProps {
  minBound: number;
  maxBound: number;
  lowBound: number;
  highBound: number;
  attempts: ReadonlyArray<GuessRecord>;
  revealedHintValue: number | null;
}

export const SearchSpectrum: React.FC<SearchSpectrumProps> = ({
  minBound,
  maxBound,
  lowBound,
  highBound,
  attempts,
  revealedHintValue,
}) => {
  const metrics = getSearchSpaceMetrics(lowBound, highBound);
  const totalSpan = Math.max(1, maxBound - minBound);

  const toPct = (val: number): number => {
    const clamped = Math.min(maxBound, Math.max(minBound, val));
    return ((clamped - minBound) / totalSpan) * 100;
  };

  const activeLeftPct = toPct(lowBound);
  const activeRightPct = toPct(highBound);
  const activeWidthPct = Math.max(1.2, activeRightPct - activeLeftPct);
  const midpointPct = toPct(metrics.optimalMidpoint);

  return (
    <section
      aria-label="Live binary search space visualizer"
      className="bg-[#131B2E] border border-slate-800 rounded-xl p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-base sm:text-lg text-slate-100">
            Live Search Space Interval
          </h2>
          <p className="text-xs text-slate-400">
            Each feedback narrows the feasible domain in O(1) time without scanning past guesses.
          </p>
        </div>
        <div className="font-mono text-xs tabular-nums text-slate-300">
          Active Window:{' '}
          <strong className="text-emerald-400">
            [{lowBound.toLocaleString()}, {highBound.toLocaleString()}]
          </strong>
        </div>
      </div>

      {/* Precision Spectrum Bar with Crisp Responsive Labels */}
      <div className="relative pt-7 pb-7 select-none">
        {/* Optimal Midpoint Tag */}
        {revealedHintValue !== null && (
          <div
            style={{ left: `${Math.min(92, Math.max(8, midpointPct))}%` }}
            className="absolute top-0 -translate-x-1/2 font-mono text-xs font-bold tabular-nums text-amber-300 whitespace-nowrap"
          >
            MID {revealedHintValue}
          </div>
        )}

        {/* Latest Guess Pin Labels */}
        {attempts.slice(-4).map((a, idx) => {
          const leftPct = Math.min(94, Math.max(6, toPct(a.guess)));
          const isLow = a.feedback === 'too_low';
          const isCorrect = a.feedback === 'correct';
          const colorClass = isCorrect
            ? 'text-emerald-400'
            : isLow
            ? 'text-sky-300'
            : 'text-rose-300';
          const topClass = idx % 2 === 0 ? 'top-0.5' : 'bottom-0.5';
          return (
            <div
              key={a.attemptNumber}
              style={{ left: `${leftPct}%` }}
              className={`absolute ${topClass} -translate-x-1/2 font-mono text-xs font-semibold tabular-nums whitespace-nowrap ${colorClass}`}
            >
              {a.guess}
              {isCorrect ? ' ✓' : isLow ? ' ↑' : ' ↓'}
            </div>
          );
        })}

        <svg
          viewBox="0 0 1000 32"
          preserveAspectRatio="none"
          className="w-full h-7 overflow-visible"
          role="img"
          aria-label={`Search window from ${lowBound} to ${highBound} within ${minBound} to ${maxBound}`}
        >
          {/* Base Eliminated Track */}
          <rect
            x="0"
            y="8"
            width="1000"
            height="16"
            rx="4"
            fill="#0B101B"
            stroke="#1E293B"
            strokeWidth="1.5"
          />

          {/* Eliminated Left Region */}
          {activeLeftPct > 0.2 && (
            <rect
              x="0"
              y="8"
              width={activeLeftPct * 10}
              height="16"
              rx="3"
              fill="#1E293B"
              opacity="0.55"
            />
          )}

          {/* Eliminated Right Region */}
          {activeRightPct < 99.8 && (
            <rect
              x={activeRightPct * 10}
              y="8"
              width={(100 - activeRightPct) * 10}
              height="16"
              rx="3"
              fill="#1E293B"
              opacity="0.55"
            />
          )}

          {/* Active Feasible Interval */}
          <rect
            x={activeLeftPct * 10}
            y="6"
            width={activeWidthPct * 10}
            height="20"
            rx="4"
            fill="#10B981"
            fillOpacity="0.24"
            stroke="#10B981"
            strokeWidth="2"
          />

          {/* Optimal Midpoint Guide */}
          {revealedHintValue !== null && (
            <line
              x1={midpointPct * 10}
              y1="0"
              x2={midpointPct * 10}
              y2="32"
              stroke="#F59E0B"
              strokeWidth="2.5"
              strokeDasharray="3 3"
            />
          )}

          {/* Guess Marker Lines */}
          {attempts.map((a) => {
            const x = toPct(a.guess) * 10;
            const isLow = a.feedback === 'too_low';
            const isCorrect = a.feedback === 'correct';
            const pinColor = isCorrect ? '#10B981' : isLow ? '#38BDF8' : '#FB7185';
            return (
              <line
                key={a.attemptNumber}
                x1={x}
                y1="2"
                x2={x}
                y2="30"
                stroke={pinColor}
                strokeWidth="3"
              />
            );
          })}
        </svg>

        {/* Crisp Endpoint Bounds */}
        <div className="mt-1 flex items-center justify-between font-mono text-xs tabular-nums text-slate-500">
          <span>{minBound.toLocaleString()}</span>
          <span>{maxBound.toLocaleString()}</span>
        </div>
      </div>

      {/* 4-Column Tabular Search Telemetry Strip */}
      <div className="pt-4 border-t border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div>
          <span className="block text-[11px] uppercase tracking-wider text-slate-400">
            Candidates Left
          </span>
          <span
            data-testid="candidates-remaining"
            className="font-mono text-lg font-bold tabular-nums text-slate-100"
          >
            {metrics.candidatesRemaining.toLocaleString()}
          </span>
        </div>
        <div>
          <span className="block text-[11px] uppercase tracking-wider text-slate-400">
            Shannon Entropy
          </span>
          <span className="font-mono text-lg font-bold tabular-nums text-sky-400">
            {metrics.entropyBits.toFixed(2)} bits
          </span>
        </div>
        <div>
          <span className="block text-[11px] uppercase tracking-wider text-slate-400">
            Optimal Worst-Case
          </span>
          <span className="font-mono text-lg font-bold tabular-nums text-emerald-400">
            {metrics.worstCaseProbesLeft} {metrics.worstCaseProbesLeft === 1 ? 'probe' : 'probes'}
          </span>
        </div>
        <div>
          <span className="block text-[11px] uppercase tracking-wider text-slate-400">
            Eliminated Space
          </span>
          <span className="font-mono text-lg font-bold tabular-nums text-slate-200">
            {(
              100 -
              (metrics.candidatesRemaining / Math.max(1, maxBound - minBound + 1)) * 100
            ).toFixed(1)}
            %
          </span>
        </div>
      </div>
    </section>
  );
};
