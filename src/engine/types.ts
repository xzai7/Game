export type DifficultyId = 'easy' | 'medium' | 'hard';

export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type WorkspaceView = 'arena' | 'cli' | 'architecture';

export type GuessFeedback = 'correct' | 'too_low' | 'too_high';

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  baseChances: number;
  scoreMultiplier: number;
  description: string;
}

export interface RangePreset {
  id: string;
  label: string;
  min: number;
  max: number;
  optimalMaxProbes: number;
}

export interface GuessRecord {
  attemptNumber: number;
  guess: number;
  feedback: GuessFeedback;
  lowAfter: number;
  highAfter: number;
  candidatesRemaining: number;
  entropyBeforeBits: number;
  entropyAfterBits: number;
  infoGainBits: number;
  optimalMidpointAtTurn: number;
  elapsedMs: number;
}

export interface RunSummarySnapshot {
  won: boolean;
  secretNumber: number;
  difficulty: DifficultyId;
  minBound: number;
  maxBound: number;
  attemptsUsed: number;
  maxChances: number;
  elapsedMs: number;
  score: number;
  isNewBest: boolean;
  efficiencyPct: number;
  optimalProbes: number;
}

export interface PersistentStats {
  bestScore: number;
  gamesPlayed: number;
  gamesWon: number;
  currentStreak: number;
  bestStreak: number;
  fastestWinMs: number | null;
}

export interface GameState {
  phase: GamePhase;
  workspaceView: WorkspaceView;
  difficulty: DifficultyId;
  minBound: number;
  maxBound: number;
  maxChances: number;
  secretNumber: number;
  seed: number | null;
  lowBound: number;
  highBound: number;
  attempts: GuessRecord[];
  lastError: string | null;
  hintUsedCount: number;
  revealedHintValue: number | null;
  startedAtMs: number;
  accumulatedElapsedMs: number;
  pausedAtMs: number | null;
  muted: boolean;
  stats: PersistentStats;
  lastSnapshot: RunSummarySnapshot | null;
}

export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
  easy: {
    id: 'easy',
    label: 'Easy',
    baseChances: 10,
    scoreMultiplier: 1.0,
    description: 'Generous margin exceeding binary search optimum.',
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    baseChances: 5,
    scoreMultiplier: 1.6,
    description: 'Tighter budget requiring disciplined midpoint splits.',
  },
  hard: {
    id: 'hard',
    label: 'Hard',
    baseChances: 3,
    scoreMultiplier: 2.8,
    description: 'High-stakes precision window with minimal retries.',
  },
};

export const RANGE_PRESETS: RangePreset[] = [
  {
    id: 'standard',
    label: '1 – 100',
    min: 1,
    max: 100,
    optimalMaxProbes: 7,
  },
  {
    id: 'kilo',
    label: '1 – 1,000',
    min: 1,
    max: 1000,
    optimalMaxProbes: 10,
  },
  {
    id: 'myriad',
    label: '1 – 10,000',
    min: 1,
    max: 10000,
    optimalMaxProbes: 14,
  },
];

export function computeChancesForConfig(difficulty: DifficultyId, min: number, max: number): number {
  const span = Math.max(1, max - min + 1);
  if (span === 100) {
    return DIFFICULTIES[difficulty].baseChances;
  }
  const optimal = Math.ceil(Math.log2(span));
  switch (difficulty) {
    case 'easy':
      return optimal + 3;
    case 'medium':
      return Math.max(3, Math.ceil(optimal * 0.72));
    case 'hard':
      return Math.max(3, Math.ceil(optimal * 0.45));
  }
}
