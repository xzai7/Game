import { Mulberry32RandomProvider } from './rng';
import { GuessFeedback } from './types';

export interface SearchSpaceMetrics {
  lowBound: number;
  highBound: number;
  candidatesRemaining: number;
  entropyBits: number;
  optimalMidpoint: number;
  worstCaseProbesLeft: number;
}

export function computeEntropyBits(candidateCount: number): number {
  if (candidateCount <= 1) {
    return 0;
  }
  return Math.log2(candidateCount);
}

export function computeOptimalMidpoint(lowBound: number, highBound: number): number {
  return Math.floor((lowBound + highBound) / 2);
}

export function getSearchSpaceMetrics(lowBound: number, highBound: number): SearchSpaceMetrics {
  const safeLow = Math.min(lowBound, highBound);
  const safeHigh = Math.max(lowBound, highBound);
  const candidatesRemaining = Math.max(1, safeHigh - safeLow + 1);
  return {
    lowBound: safeLow,
    highBound: safeHigh,
    candidatesRemaining,
    entropyBits: computeEntropyBits(candidatesRemaining),
    optimalMidpoint: computeOptimalMidpoint(safeLow, safeHigh),
    worstCaseProbesLeft: candidatesRemaining <= 1 ? 1 : Math.ceil(Math.log2(candidatesRemaining)),
  };
}

/**
 * Narrows the feasible search window [lowBound, highBound] in O(1) time.
 */
export function narrowSearchBounds(
  currentLow: number,
  currentHigh: number,
  guess: number,
  feedback: GuessFeedback
): { lowBound: number; highBound: number } {
  if (feedback === 'correct') {
    return { lowBound: guess, highBound: guess };
  }
  if (feedback === 'too_low') {
    const nextLow = Math.min(currentHigh, Math.max(currentLow, guess + 1));
    return { lowBound: nextLow, highBound: currentHigh };
  }
  // feedback === 'too_high'
  const nextHigh = Math.max(currentLow, Math.min(currentHigh, guess - 1));
  return { lowBound: currentLow, highBound: nextHigh };
}

export interface BenchmarkResultRow {
  domainMax: number;
  trials: number;
  binaryAvgProbes: number;
  binaryMaxProbes: number;
  binaryTheoreticalMax: number;
  binaryDurationMs: number;
  randomElimAvgProbes: number;
  randomElimMaxProbes: number;
  randomDurationMs: number;
  speedupFactor: number;
}

/**
 * Executes an empirical Monte Carlo simulation comparing Binary Search O(log N)
 * against Random-in-Window pruning O(N) / O(log N) expectation across domain scales.
 */
export function runSolverBenchmark(
  trials = 2500,
  scales: number[] = [100, 10000, 1000000]
): BenchmarkResultRow[] {
  const rng = new Mulberry32RandomProvider(20261217);
  const rows: BenchmarkResultRow[] = [];

  for (const domainMax of scales) {
    // 1. Binary Search pass
    const t0 = performance.now();
    let binaryTotalProbes = 0;
    let binaryMaxProbes = 0;

    for (let i = 0; i < trials; i++) {
      const target = rng.nextInt(1, domainMax);
      let lo = 1;
      let hi = domainMax;
      let probes = 0;
      while (lo <= hi) {
        probes++;
        const mid = (lo + hi) >>> 1;
        if (mid === target) {
          break;
        }
        if (mid < target) {
          lo = mid + 1;
        } else {
          hi = mid - 1;
        }
      }
      binaryTotalProbes += probes;
      if (probes > binaryMaxProbes) {
        binaryMaxProbes = probes;
      }
    }
    const binaryDurationMs = Math.max(0.01, performance.now() - t0);

    // 2. Random Guess (no bound memory / naive linear elimination) vs random-in-window
    // Use random-in-window elimination so 1,000,000 completes deterministically in <20ms
    const t1 = performance.now();
    let randTotalProbes = 0;
    let randMaxProbes = 0;

    for (let i = 0; i < trials; i++) {
      const target = rng.nextInt(1, domainMax);
      let lo = 1;
      let hi = domainMax;
      let probes = 0;
      while (lo <= hi) {
        probes++;
        const guess = rng.nextInt(lo, hi);
        if (guess === target) {
          break;
        }
        if (guess < target) {
          lo = guess + 1;
        } else {
          hi = guess - 1;
        }
      }
      randTotalProbes += probes;
      if (probes > randMaxProbes) {
        randMaxProbes = probes;
      }
    }
    const randomDurationMs = Math.max(0.01, performance.now() - t1);

    const binaryAvgProbes = binaryTotalProbes / trials;
    const randomElimAvgProbes = randTotalProbes / trials;

    rows.push({
      domainMax,
      trials,
      binaryAvgProbes: Number(binaryAvgProbes.toFixed(2)),
      binaryMaxProbes,
      binaryTheoreticalMax: Math.ceil(Math.log2(domainMax)),
      binaryDurationMs: Number(binaryDurationMs.toFixed(2)),
      randomElimAvgProbes: Number(randomElimAvgProbes.toFixed(2)),
      randomElimMaxProbes: randMaxProbes,
      randomDurationMs: Number(randomDurationMs.toFixed(2)),
      speedupFactor: Number((randomElimAvgProbes / binaryAvgProbes).toFixed(2)),
    });
  }

  return rows;
}
