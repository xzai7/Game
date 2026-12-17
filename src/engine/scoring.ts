import { DIFFICULTIES, DifficultyId, GuessRecord } from './types';

export interface ScoreCalculationInput {
  won: boolean;
  difficulty: DifficultyId;
  minBound: number;
  maxBound: number;
  attemptsUsed: number;
  maxChances: number;
  elapsedMs: number;
  hintUsedCount: number;
  attempts: ReadonlyArray<GuessRecord>;
}

export interface ScoreBreakdown {
  score: number;
  efficiencyPct: number;
  optimalProbes: number;
}

export function computeInformationEfficiency(
  attempts: ReadonlyArray<GuessRecord>,
  minBound: number,
  maxBound: number
): number {
  if (attempts.length === 0) {
    return 0;
  }
  const initialEntropy = Math.log2(Math.max(2, maxBound - minBound + 1));
  let totalNormalizedDelta = 0;

  for (const record of attempts) {
    const spanBefore = Math.pow(2, record.entropyBeforeBits);
    const optimalSplitGain = spanBefore <= 1 ? 0 : 1; // Ideal binary cut yields ~1 bit per probe
    if (record.feedback === 'correct') {
      totalNormalizedDelta += 1;
    } else if (optimalSplitGain > 0) {
      // Compare actual midpoint proximity against feasible interval
      const distancePenalty = Math.min(1, record.infoGainBits / Math.max(0.5, optimalSplitGain));
      totalNormalizedDelta += distancePenalty;
    }
  }

  const avgSplitQuality = totalNormalizedDelta / attempts.length;
  const entropyBonus = Math.min(1, initialEntropy / Math.max(1, attempts.length));
  return Math.round(Math.min(100, Math.max(5, (avgSplitQuality * 0.7 + entropyBonus * 0.3) * 100)));
}

export function calculateScore(input: ScoreCalculationInput): ScoreBreakdown {
  const span = Math.max(2, input.maxBound - input.minBound + 1);
  const optimalProbes = Math.ceil(Math.log2(span));
  const efficiencyPct = computeInformationEfficiency(input.attempts, input.minBound, input.maxBound);

  if (!input.won) {
    return {
      score: 0,
      efficiencyPct,
      optimalProbes,
    };
  }

  const multiplier = DIFFICULTIES[input.difficulty].scoreMultiplier;
  const scaleFactor = Math.log10(span) / 2; // 1.0 for 100, 1.5 for 1000, 2.0 for 10000
  const unusedChances = Math.max(0, input.maxChances - input.attemptsUsed);
  const basePoints = 500 * multiplier * scaleFactor;
  const chanceBonus = unusedChances * 140 * multiplier;
  const efficiencyBonus = efficiencyPct * 3.5 * multiplier;
  const elapsedSeconds = input.elapsedMs / 1000;
  const speedBonus = Math.max(0, Math.round((45 - Math.min(45, elapsedSeconds)) * 8 * multiplier));
  const hintPenalty = input.hintUsedCount * 120;

  const rawScore = Math.round(basePoints + chanceBonus + efficiencyBonus + speedBonus - hintPenalty);
  return {
    score: Math.max(100, rawScore),
    efficiencyPct,
    optimalProbes,
  };
}
