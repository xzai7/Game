import React, { useState } from 'react';
import { Play, Cpu, ArrowRight } from 'lucide-react';
import { BenchmarkResultRow, runSolverBenchmark } from '../engine/searchSpace';

export const ArchitectureLab: React.FC = () => {
  const [results, setResults] = useState<BenchmarkResultRow[]>(() =>
    runSolverBenchmark(1000, [100, 10000, 1000000])
  );
  const [running, setRunning] = useState(false);

  const handleRunBenchmark = () => {
    setRunning(true);
    // Run synchronously on next frame so UI updates button state cleanly
    requestAnimationFrame(() => {
      const next = runSolverBenchmark(2500, [100, 10000, 1000000]);
      setResults(next);
      setRunning(false);
    });
  };

  const modules = [
    {
      name: 'Unbiased RNG',
      detail: 'Rejection-sampled CSPRNG + Mulberry32 seed mode; zero modulo bias.',
      complexity: 'O(1) expected',
    },
    {
      name: 'Input Validator',
      detail: 'Strict integer parser checking bounds & duplicates before state mutation.',
      complexity: 'O(1) parse',
    },
    {
      name: 'Pure FSM Reducer',
      detail: 'Immutable state transitions decoupling game rules from React & CLI I/O.',
      complexity: 'O(1) step',
    },
    {
      name: 'Interval & Entropy',
      detail: 'Tracks [low, high], candidates left, and Shannon entropy H = log₂(N).',
      complexity: 'O(log N) search',
    },
  ];

  const comparisons = [
    {
      aspect: 'Control Flow',
      before: 'Blocking while(true) console loop coupled to prompt I/O',
      after: 'Pure finite-state machine reducer driving GUI & CLI simultaneously',
    },
    {
      aspect: 'Randomness',
      before: 'Math.floor(Math.random() * 100) + 1 (modulo bias & non-reproducible)',
      after: 'Rejection-sampled Web Crypto CSPRNG + deterministic Mulberry32 seed option',
    },
    {
      aspect: 'Input Safety',
      before: 'parseInt() silently accepts "42abc" or floats; can consume turns',
      after: 'Strict integer regex + safe-integer check + zero-penalty guard',
    },
    {
      aspect: 'Scalability',
      before: 'Hardcoded 1–100 bounds and linear attempt list',
      after: 'Logarithmic chance scaling across 10² to 10⁶ domains in O(1) per turn',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Architecture Pipeline */}
      <section className="bg-[#131B2E] border border-slate-800 rounded-xl p-5 sm:p-6 space-y-5">
        <div>
          <h2 className="font-display font-bold text-lg text-slate-100">
            Refactored Engine Architecture
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Decoupled pure-TypeScript core shared across the visual arena, CLI terminal, and deterministic test suite.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-800 bg-[#0B101B] rounded-lg">
          {modules.map((mod, idx) => (
            <div
              key={mod.name}
              className="p-4 sm:p-5 flex flex-col justify-between space-y-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-amber-400 font-semibold">
                    0{idx + 1}
                  </span>
                  {idx < modules.length - 1 && (
                    <ArrowRight className="w-3.5 h-3.5 text-slate-600 hidden lg:block" aria-hidden="true" />
                  )}
                </div>
                <h3 className="font-display font-bold text-sm text-slate-100">
                  {mod.name}
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {mod.detail}
                </p>
              </div>
              <div className="pt-2 border-t border-slate-800/80 font-mono text-xs text-emerald-400">
                {mod.complexity}
              </div>
            </div>
          ))}
        </div>

        {/* Before vs After Refactoring Matrix */}
        <div className="overflow-x-auto pt-2">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="py-2.5 pr-4 font-semibold">Dimension</th>
                <th className="py-2.5 px-4 font-semibold">Naive Script</th>
                <th className="py-2.5 pl-4 font-semibold text-emerald-400">Refactored Architecture</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {comparisons.map((row) => (
                <tr key={row.aspect}>
                  <td className="py-3 pr-4 font-display font-semibold text-slate-200 whitespace-nowrap">
                    {row.aspect}
                  </td>
                  <td className="py-3 px-4 text-slate-400">{row.before}</td>
                  <td className="py-3 pl-4 text-slate-200">{row.after}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Live Monte Carlo Benchmark */}
      <section className="bg-[#131B2E] border border-slate-800 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-amber-400" aria-hidden="true" />
              <h2 className="font-display font-bold text-lg text-slate-100">
                Live Scalability Benchmark
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-400">
              Executes real Monte Carlo trials in your browser comparing deterministic Binary Search against Random-in-Window probing.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRunBenchmark}
            disabled={running}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-display font-bold text-xs sm:text-sm transition-colors whitespace-nowrap cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            <span>{running ? 'Running...' : 'Run 2,500-Trial Benchmark'}</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="py-2.5 pr-3 font-semibold">Domain [1..N]</th>
                <th className="py-2.5 px-3 font-semibold">Trials</th>
                <th className="py-2.5 px-3 font-semibold">Binary Avg</th>
                <th className="py-2.5 px-3 font-semibold">Binary Max (⌈log₂N⌉)</th>
                <th className="py-2.5 px-3 font-semibold">Random-Window Avg</th>
                <th className="py-2.5 pl-3 text-right font-semibold">Exec Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 font-mono text-xs sm:text-sm tabular-nums">
              {results.map((r) => (
                <tr key={r.domainMax} className="hover:bg-slate-800/30">
                  <td className="py-3 pr-3 font-bold text-slate-100">
                    1 – {r.domainMax.toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-slate-400">{r.trials.toLocaleString()}</td>
                  <td className="py-3 px-3 text-emerald-400 font-semibold">
                    {r.binaryAvgProbes.toFixed(2)} probes
                  </td>
                  <td className="py-3 px-3 text-slate-200">
                    {r.binaryMaxProbes} ({r.binaryTheoreticalMax})
                  </td>
                  <td className="py-3 px-3 text-sky-300">
                    {r.randomElimAvgProbes.toFixed(2)} probes
                  </td>
                  <td className="py-3 pl-3 text-right text-slate-300">
                    {r.binaryDurationMs.toFixed(2)} ms
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
