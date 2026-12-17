import React, { useEffect, useRef, useState } from 'react';
import { Terminal as TerminalIcon } from 'lucide-react';
import { DIFFICULTIES, GameState } from '../engine/types';
import { parseCliCommand, validateGuessInput } from '../engine/validator';
import { computeOptimalMidpoint } from '../engine/searchSpace';
import { GameAction, getRemainingChances } from '../engine/gameReducer';

interface CliLine {
  id: number;
  kind: 'system' | 'input' | 'output' | 'error' | 'success';
  text: string;
}

interface CliTerminalProps {
  state: GameState;
  dispatch: React.Dispatch<GameAction>;
  onPlaySound: (kind: 'too_low' | 'too_high' | 'correct' | 'error' | 'defeat' | 'click') => void;
}

export const CliTerminal: React.FC<CliTerminalProps> = ({ state, dispatch, onPlaySound }) => {
  const [command, setCommand] = useState('');
  const [lines, setLines] = useState<CliLine[]>(() => [
    {
      id: 1,
      kind: 'system',
      text: 'Welcome to Number Guessing Engine CLI. Type a number to guess, or "help" for commands.',
    },
    {
      id: 2,
      kind: 'output',
      text: `Active mode: ${DIFFICULTIES[state.difficulty].label} (${state.maxChances} chances) · Range [${state.minBound}, ${state.maxBound}]`,
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const lineIdRef = useRef(3);

  const appendLines = (entries: Omit<CliLine, 'id'>[]) => {
    setLines((prev) => [
      ...prev.slice(-80),
      ...entries.map((e) => ({ ...e, id: lineIdRef.current++ })),
    ]);
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [lines]);

  useEffect(() => {
    if (state.workspaceView === 'cli' && state.phase === 'playing') {
      inputRef.current?.focus();
    }
  }, [state.workspaceView, state.phase]);

  const runCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) {
      return;
    }

    const parsed = parseCliCommand(trimmed);
    const out: Omit<CliLine, 'id'>[] = [{ kind: 'input', text: `$ ${trimmed}` }];

    switch (parsed.type) {
      case 'clear':
        setLines([]);
        return;

      case 'help':
        out.push({
          kind: 'output',
          text: 'Commands: <number> | guess <n> | hint | difficulty <easy|medium|hard> | range <100|1000|10000> | seed <n|random> | stats | reset | clear',
        });
        appendLines(out);
        return;

      case 'stats':
        out.push({
          kind: 'output',
          text: `Best: ${state.stats.bestScore} · Played: ${state.stats.gamesPlayed} · Won: ${state.stats.gamesWon} · Streak: ${state.stats.currentStreak} · Remaining: ${getRemainingChances(state)}/${state.maxChances}`,
        });
        appendLines(out);
        return;

      case 'hint': {
        const mid = computeOptimalMidpoint(state.lowBound, state.highBound);
        dispatch({ type: 'REQUEST_HINT' });
        onPlaySound('click');
        out.push({
          kind: 'system',
          text: `Optimal binary split for [${state.lowBound}, ${state.highBound}] is ${mid}.`,
        });
        appendLines(out);
        return;
      }

      case 'difficulty':
        dispatch({ type: 'SELECT_DIFFICULTY', difficulty: parsed.difficulty });
        onPlaySound('click');
        out.push({
          kind: 'system',
          text: `Switched difficulty to ${DIFFICULTIES[parsed.difficulty].label} and started a new round.`,
        });
        appendLines(out);
        return;

      case 'range':
        dispatch({ type: 'SELECT_RANGE', min: 1, max: parsed.max });
        onPlaySound('click');
        out.push({
          kind: 'system',
          text: `Scaled search domain to [1, ${parsed.max.toLocaleString()}] and started a new round.`,
        });
        appendLines(out);
        return;

      case 'seed':
        dispatch({ type: 'SET_SEED', seed: parsed.seed });
        dispatch({ type: 'START_GAME', nowMs: Date.now() });
        onPlaySound('click');
        out.push({
          kind: 'system',
          text:
            parsed.seed === null
              ? 'Switched to unbiased Web Crypto CSPRNG and started a new round.'
              : `Locked deterministic Mulberry32 seed #${parsed.seed} and started a new round.`,
        });
        appendLines(out);
        return;

      case 'reset':
        dispatch({ type: 'START_GAME', nowMs: Date.now() });
        onPlaySound('click');
        out.push({
          kind: 'system',
          text: `New round started. Guess a number between ${state.minBound} and ${state.maxBound}.`,
        });
        appendLines(out);
        return;

      case 'guess': {
        const validation = validateGuessInput(
          parsed.raw,
          state.minBound,
          state.maxBound,
          state.attempts
        );
        if (!validation.ok) {
          dispatch({ type: 'SUBMIT_GUESS', rawInput: parsed.raw, nowMs: Date.now() });
          onPlaySound('error');
          out.push({ kind: 'error', text: `Error: ${validation.message}` });
          appendLines(out);
          return;
        }

        const guess = validation.value;
        dispatch({ type: 'SUBMIT_GUESS', rawInput: parsed.raw, nowMs: Date.now() });

        if (guess === state.secretNumber) {
          onPlaySound('correct');
          out.push({
            kind: 'success',
            text: `Congratulations! ${guess} is exact (${state.attempts.length + 1} attempts).`,
          });
        } else {
          const remainingAfter = getRemainingChances(state) - 1;
          const direction = guess < state.secretNumber ? 'greater than' : 'less than';
          onPlaySound(remainingAfter <= 0 ? 'defeat' : guess < state.secretNumber ? 'too_low' : 'too_high');
          out.push({
            kind: 'output',
            text: `Incorrect. The secret number is ${direction} ${guess}. (${remainingAfter} ${
              remainingAfter === 1 ? 'chance' : 'chances'
            } left)`,
          });
        }
        appendLines(out);
        return;
      }

      case 'unknown':
        onPlaySound('error');
        out.push({ kind: 'error', text: parsed.error });
        appendLines(out);
        return;
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runCommand(command);
    setCommand('');
  };

  const quickCommands = ['help', 'hint', 'stats', 'seed 42', 'reset'];

  return (
    <section
      aria-label="Interactive CLI terminal"
      className="bg-[#0E1525] border border-slate-800 rounded-xl overflow-hidden flex flex-col"
    >
      {/* Terminal Bar */}
      <div className="px-5 py-3.5 border-b border-slate-800 bg-[#131B2E] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <TerminalIcon className="w-4 h-4 text-amber-400" aria-hidden="true" />
          <h2 className="font-display font-bold text-sm sm:text-base text-slate-100">
            Unified CLI Mode
          </h2>
          <span className="hidden sm:inline text-xs text-slate-400">
            · Bound to the same pure FSM reducer
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {quickCommands.map((qc) => (
            <button
              key={qc}
              type="button"
              onClick={() => runCommand(qc)}
              className="px-2.5 py-1 rounded bg-[#0B101B] border border-slate-700 hover:border-amber-500/60 font-mono text-xs text-slate-300 hover:text-amber-300 transition-colors cursor-pointer"
            >
              {qc}
            </button>
          ))}
        </div>
      </div>

      {/* Output Log */}
      <div
        ref={scrollRef}
        data-testid="cli-output"
        className="p-5 h-[360px] overflow-y-auto font-mono text-xs sm:text-sm space-y-2 bg-[#080C15]"
      >
        {lines.map((line) => (
          <div
            key={line.id}
            className={
              line.kind === 'input'
                ? 'text-amber-300 font-semibold'
                : line.kind === 'error'
                ? 'text-rose-400'
                : line.kind === 'success'
                ? 'text-emerald-400 font-semibold'
                : line.kind === 'system'
                ? 'text-sky-300'
                : 'text-slate-300'
            }
          >
            {line.text}
          </div>
        ))}
      </div>

      {/* Prompt Input */}
      <form
        onSubmit={handleSubmit}
        className="px-5 py-3.5 border-t border-slate-800 bg-[#0B101B] flex items-center gap-3"
      >
        <label htmlFor="cli-command-input" className="font-mono text-sm font-bold text-amber-400 select-none">
          &gt;
        </label>
        <input
          ref={inputRef}
          id="cli-command-input"
          type="text"
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          placeholder="Type a guess (e.g. 50) or command (help, hint, difficulty hard)..."
          autoComplete="off"
          className="flex-1 min-w-0 bg-transparent border-none focus:outline-none font-mono text-sm text-slate-100 placeholder:text-slate-600"
        />
        <button
          type="submit"
          className="px-4 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-xs transition-colors whitespace-nowrap cursor-pointer"
        >
          Run
        </button>
      </form>
    </section>
  );
};
