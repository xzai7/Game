import React from 'react';
import { Volume2, VolumeX, Pause, RotateCcw, Terminal, Activity, Crosshair } from 'lucide-react';
import { DIFFICULTIES, GameState, WorkspaceView } from '../engine/types';
import { getRemainingChances } from '../engine/gameReducer';

interface GameHudProps {
  state: GameState;
  elapsedSecondsDisplay: number;
  onSetWorkspaceView: (view: WorkspaceView) => void;
  onToggleMute: () => void;
  onPause: () => void;
  onRestart: () => void;
  onReturnToTitle: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  state,
  elapsedSecondsDisplay,
  onSetWorkspaceView,
  onToggleMute,
  onPause,
  onRestart,
  onReturnToTitle,
}) => {
  const remaining = getRemainingChances(state);
  const diffConfig = DIFFICULTIES[state.difficulty];

  const views: { id: WorkspaceView; label: string; icon: React.ReactNode }[] = [
    { id: 'arena', label: 'Play Arena', icon: <Crosshair className="w-3.5 h-3.5" aria-hidden="true" /> },
    { id: 'cli', label: 'CLI Console', icon: <Terminal className="w-3.5 h-3.5" aria-hidden="true" /> },
    { id: 'architecture', label: 'Architecture', icon: <Activity className="w-3.5 h-3.5" aria-hidden="true" /> },
  ];

  return (
    <div className="w-full border-b border-slate-800 bg-[#0F1624] px-4 sm:px-6 lg:px-8 py-2.5">
      <div className="max-w-[1360px] mx-auto flex flex-wrap lg:flex-nowrap items-center justify-between gap-3 lg:gap-4">
        {/* Left: Game Identity & Live Difficulty / Bounds */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onReturnToTitle}
            className="flex items-center gap-2 text-left group focus-visible:outline-2 focus-visible:outline-amber-400 rounded-md shrink-0 cursor-pointer"
            title="Return to Title Screen"
          >
            <svg viewBox="0 0 28 28" className="w-7 h-7 shrink-0" aria-hidden="true">
              <rect
                x="1.5"
                y="1.5"
                width="25"
                height="25"
                rx="5"
                fill="#131B2E"
                stroke="#F59E0B"
                strokeWidth="1.5"
              />
              <circle cx="14" cy="14" r="3.5" fill="#F59E0B" />
            </svg>
            <span className="font-display font-bold text-sm sm:text-base text-slate-100 group-hover:text-amber-300 transition-colors whitespace-nowrap">
              Number Guessing Engine
            </span>
          </button>

          <div className="hidden 2xl:flex items-center gap-1.5 text-xs text-slate-400 font-mono tabular-nums whitespace-nowrap">
            <span>{diffConfig.label}</span>
            <span aria-hidden="true">·</span>
            <span>
              {state.minBound.toLocaleString()}–{state.maxBound.toLocaleString()}
            </span>
            <span aria-hidden="true">·</span>
            <span>{state.seed !== null ? `Seed #${state.seed}` : 'CSPRNG'}</span>
          </div>
        </div>

        {/* Center: Workspace Mode Switch */}
        <div
          className="order-3 lg:order-2 w-full lg:w-auto flex items-center justify-center gap-1 p-1 bg-[#0B101B] border border-slate-800 rounded-lg shrink-0"
          role="tablist"
          aria-label="Workspace mode"
        >
          {views.map((v) => {
            const active = state.workspaceView === v.id;
            return (
              <button
                key={v.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSetWorkspaceView(v.id)}
                className={`flex-1 lg:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  active
                    ? 'bg-[#1D2842] text-slate-50 border border-slate-700'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {v.icon}
                <span>{v.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right: Chances, Tabular Metrics & Utility Controls */}
        <div className="order-2 lg:order-3 flex items-center gap-3 sm:gap-4 shrink-0">
          {/* Discrete Chance Sockets */}
          <div
            className="flex items-center gap-2"
            aria-label={`Chances remaining: ${remaining} of ${state.maxChances}`}
          >
            <span className="hidden sm:inline text-[11px] uppercase tracking-wider font-semibold text-slate-400 whitespace-nowrap">
              Chances
            </span>
            <div className="hidden sm:flex items-center gap-1" aria-hidden="true">
              {Array.from({ length: state.maxChances }).map((_, idx) => {
                const isRemaining = idx < remaining;
                const isLow = remaining <= 2 && isRemaining;
                return (
                  <span
                    key={idx}
                    className={`w-2 h-3 rounded-xs border transition-colors ${
                      isRemaining
                        ? isLow
                          ? 'bg-rose-500 border-rose-400'
                          : 'bg-amber-500 border-amber-400'
                        : 'bg-slate-900 border-slate-700'
                    }`}
                  />
                );
              })}
            </div>
            <span
              data-testid="chances-remaining"
              className={`font-mono text-xs sm:text-sm font-bold tabular-nums whitespace-nowrap ${
                remaining <= 2 ? 'text-rose-400' : 'text-slate-100'
              }`}
            >
              {remaining}/{state.maxChances}
            </span>
          </div>

          <div className="hidden xl:flex items-center gap-3 text-xs font-mono tabular-nums text-slate-400">
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500">TIME</span>
              <span className="text-slate-100 font-semibold">{elapsedSecondsDisplay}s</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500">BEST</span>
              <span className="text-emerald-400 font-semibold">
                {state.stats.bestScore.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label={state.muted ? 'Unmute audio (M)' : 'Mute audio (M)'}
              title={state.muted ? 'Unmute (M)' : 'Mute (M)'}
              className="w-8 h-8 sm:w-9 sm:h-9 inline-flex items-center justify-center rounded-md bg-[#131B2E] border border-slate-800 hover:border-slate-600 text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              {state.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              aria-label="Pause game (P)"
              title="Pause (P)"
              className="w-8 h-8 sm:w-9 sm:h-9 inline-flex items-center justify-center rounded-md bg-[#131B2E] border border-slate-800 hover:border-slate-600 text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onRestart();
              }}
              aria-label="Restart round (R)"
              title="Restart (R)"
              className="w-8 h-8 sm:w-9 sm:h-9 inline-flex items-center justify-center rounded-md bg-[#131B2E] border border-slate-800 hover:border-slate-600 text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
