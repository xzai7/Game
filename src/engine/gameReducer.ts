import { createRandomProvider, IRandomProvider } from './rng';
import { calculateScore } from './scoring';
import {
  computeEntropyBits,
  computeOptimalMidpoint,
  narrowSearchBounds,
} from './searchSpace';
import { DEFAULT_STATS } from './storage';
import {
  computeChancesForConfig,
  DifficultyId,
  GameState,
  GuessFeedback,
  GuessRecord,
  PersistentStats,
  WorkspaceView,
} from './types';
import { validateGuessInput } from './validator';

export type GameAction =
  | { type: 'SELECT_DIFFICULTY'; difficulty: DifficultyId }
  | { type: 'SELECT_RANGE'; min: number; max: number }
  | { type: 'SET_SEED'; seed: number | null }
  | { type: 'START_GAME'; nowMs: number; rng?: IRandomProvider }
  | { type: 'SUBMIT_GUESS'; rawInput: string; nowMs: number }
  | { type: 'REQUEST_HINT' }
  | { type: 'PAUSE_GAME'; nowMs: number }
  | { type: 'RESUME_GAME'; nowMs: number }
  | { type: 'RETURN_TO_TITLE' }
  | { type: 'SET_WORKSPACE_VIEW'; view: WorkspaceView }
  | { type: 'TOGGLE_MUTE' }
  | { type: 'CLEAR_ERROR' }
  | { type: 'HYDRATE_STATS'; stats: PersistentStats };

export interface CreateInitialStateOptions {
  difficulty?: DifficultyId;
  minBound?: number;
  maxBound?: number;
  seed?: number | null;
  stats?: PersistentStats;
  autostart?: boolean;
  nowMs?: number;
  rng?: IRandomProvider;
}

export function createInitialState(options: CreateInitialStateOptions = {}): GameState {
  const difficulty = options.difficulty ?? 'easy';
  const minBound = options.minBound ?? 1;
  const maxBound = options.maxBound ?? 100;
  const seed = options.seed ?? null;
  const maxChances = computeChancesForConfig(difficulty, minBound, maxBound);
  const nowMs = options.nowMs ?? 0;

  const baseState: GameState = {
    phase: 'title',
    workspaceView: 'arena',
    difficulty,
    minBound,
    maxBound,
    maxChances,
    secretNumber: minBound,
    seed,
    lowBound: minBound,
    highBound: maxBound,
    attempts: [],
    lastError: null,
    hintUsedCount: 0,
    revealedHintValue: null,
    startedAtMs: nowMs,
    accumulatedElapsedMs: 0,
    pausedAtMs: null,
    muted: false,
    stats: options.stats ?? { ...DEFAULT_STATS },
    lastSnapshot: null,
  };

  if (options.autostart) {
    return startNewRound(baseState, nowMs, options.rng);
  }

  return baseState;
}

function startNewRound(state: GameState, nowMs: number, customRng?: IRandomProvider): GameState {
  const rng = customRng ?? createRandomProvider(state.seed);
  const maxChances = computeChancesForConfig(state.difficulty, state.minBound, state.maxBound);
  const secretNumber = rng.nextInt(state.minBound, state.maxBound);

  return {
    ...state,
    phase: 'playing',
    maxChances,
    secretNumber,
    lowBound: state.minBound,
    highBound: state.maxBound,
    attempts: [],
    lastError: null,
    hintUsedCount: 0,
    revealedHintValue: null,
    startedAtMs: nowMs,
    accumulatedElapsedMs: 0,
    pausedAtMs: null,
    lastSnapshot: null,
  };
}

export function getElapsedMs(state: GameState, nowMs: number): number {
  if (state.phase === 'playing') {
    return state.accumulatedElapsedMs + Math.max(0, nowMs - state.startedAtMs);
  }
  return state.accumulatedElapsedMs;
}

export function getRemainingChances(state: GameState): number {
  return Math.max(0, state.maxChances - state.attempts.length);
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'SELECT_DIFFICULTY': {
      const maxChances = computeChancesForConfig(action.difficulty, state.minBound, state.maxBound);
      if (state.phase === 'playing' || state.phase === 'paused') {
        return startNewRound(
          {
            ...state,
            difficulty: action.difficulty,
            maxChances,
          },
          Date.now()
        );
      }
      return {
        ...state,
        difficulty: action.difficulty,
        maxChances,
      };
    }

    case 'SELECT_RANGE': {
      const minBound = Math.min(action.min, action.max);
      const maxBound = Math.max(action.min, action.max);
      const maxChances = computeChancesForConfig(state.difficulty, minBound, maxBound);
      if (state.phase === 'playing' || state.phase === 'paused') {
        return startNewRound(
          {
            ...state,
            minBound,
            maxBound,
            maxChances,
          },
          Date.now()
        );
      }
      return {
        ...state,
        minBound,
        maxBound,
        lowBound: minBound,
        highBound: maxBound,
        maxChances,
      };
    }

    case 'SET_SEED': {
      return {
        ...state,
        seed: action.seed,
      };
    }

    case 'START_GAME': {
      return startNewRound(state, action.nowMs, action.rng);
    }

    case 'SUBMIT_GUESS': {
      if (state.phase !== 'playing') {
        return state;
      }

      const validation = validateGuessInput(
        action.rawInput,
        state.minBound,
        state.maxBound,
        state.attempts
      );

      if (!validation.ok) {
        return {
          ...state,
          lastError: validation.message,
        };
      }

      const guess = validation.value;
      const elapsedMs = getElapsedMs(state, action.nowMs);
      const feedback: GuessFeedback =
        guess === state.secretNumber
          ? 'correct'
          : guess < state.secretNumber
          ? 'too_low'
          : 'too_high';

      const prevCount = Math.max(1, state.highBound - state.lowBound + 1);
      const entropyBeforeBits = computeEntropyBits(prevCount);
      const optimalMidpointAtTurn = computeOptimalMidpoint(state.lowBound, state.highBound);

      const { lowBound: nextLow, highBound: nextHigh } = narrowSearchBounds(
        state.lowBound,
        state.highBound,
        guess,
        feedback
      );

      const nextCount = feedback === 'correct' ? 1 : Math.max(1, nextHigh - nextLow + 1);
      const entropyAfterBits = feedback === 'correct' ? 0 : computeEntropyBits(nextCount);
      const infoGainBits = Math.max(0, Number((entropyBeforeBits - entropyAfterBits).toFixed(2)));

      const record: GuessRecord = {
        attemptNumber: state.attempts.length + 1,
        guess,
        feedback,
        lowAfter: nextLow,
        highAfter: nextHigh,
        candidatesRemaining: nextCount,
        entropyBeforeBits: Number(entropyBeforeBits.toFixed(2)),
        entropyAfterBits: Number(entropyAfterBits.toFixed(2)),
        infoGainBits,
        optimalMidpointAtTurn,
        elapsedMs,
      };

      const nextAttempts = [...state.attempts, record];
      const won = feedback === 'correct';
      const exhausted = nextAttempts.length >= state.maxChances;

      if (!won && !exhausted) {
        return {
          ...state,
          lowBound: nextLow,
          highBound: nextHigh,
          attempts: nextAttempts,
          lastError: null,
          revealedHintValue: null,
        };
      }

      // Terminal state: finalize immutable snapshot and update persistent stats
      const scoreBreakdown = calculateScore({
        won,
        difficulty: state.difficulty,
        minBound: state.minBound,
        maxBound: state.maxBound,
        attemptsUsed: nextAttempts.length,
        maxChances: state.maxChances,
        elapsedMs,
        hintUsedCount: state.hintUsedCount,
        attempts: nextAttempts,
      });

      const isNewBest = won && scoreBreakdown.score > state.stats.bestScore;
      const nextStreak = won ? state.stats.currentStreak + 1 : 0;
      const nextFastest =
        won && (state.stats.fastestWinMs === null || elapsedMs < state.stats.fastestWinMs)
          ? elapsedMs
          : state.stats.fastestWinMs;

      const nextStats: PersistentStats = {
        bestScore: Math.max(state.stats.bestScore, scoreBreakdown.score),
        gamesPlayed: state.stats.gamesPlayed + 1,
        gamesWon: state.stats.gamesWon + (won ? 1 : 0),
        currentStreak: nextStreak,
        bestStreak: Math.max(state.stats.bestStreak, nextStreak),
        fastestWinMs: nextFastest,
      };

      return {
        ...state,
        phase: 'gameover',
        lowBound: nextLow,
        highBound: nextHigh,
        attempts: nextAttempts,
        lastError: null,
        revealedHintValue: null,
        accumulatedElapsedMs: elapsedMs,
        stats: nextStats,
        lastSnapshot: {
          won,
          secretNumber: state.secretNumber,
          difficulty: state.difficulty,
          minBound: state.minBound,
          maxBound: state.maxBound,
          attemptsUsed: nextAttempts.length,
          maxChances: state.maxChances,
          elapsedMs,
          score: scoreBreakdown.score,
          isNewBest,
          efficiencyPct: scoreBreakdown.efficiencyPct,
          optimalProbes: scoreBreakdown.optimalProbes,
        },
      };
    }

    case 'REQUEST_HINT': {
      if (state.phase !== 'playing') {
        return state;
      }
      const midpoint = computeOptimalMidpoint(state.lowBound, state.highBound);
      const alreadyRevealedThisTurn = state.revealedHintValue === midpoint;
      return {
        ...state,
        hintUsedCount: alreadyRevealedThisTurn ? state.hintUsedCount : state.hintUsedCount + 1,
        revealedHintValue: midpoint,
        lastError: null,
      };
    }

    case 'PAUSE_GAME': {
      if (state.phase !== 'playing') {
        return state;
      }
      return {
        ...state,
        phase: 'paused',
        accumulatedElapsedMs: getElapsedMs(state, action.nowMs),
        pausedAtMs: action.nowMs,
      };
    }

    case 'RESUME_GAME': {
      if (state.phase !== 'paused') {
        return state;
      }
      return {
        ...state,
        phase: 'playing',
        startedAtMs: action.nowMs,
        pausedAtMs: null,
      };
    }

    case 'RETURN_TO_TITLE': {
      return {
        ...state,
        phase: 'title',
        attempts: [],
        lastError: null,
        revealedHintValue: null,
        lowBound: state.minBound,
        highBound: state.maxBound,
        accumulatedElapsedMs: 0,
        pausedAtMs: null,
        lastSnapshot: null,
      };
    }

    case 'SET_WORKSPACE_VIEW': {
      return {
        ...state,
        workspaceView: action.view,
      };
    }

    case 'TOGGLE_MUTE': {
      return {
        ...state,
        muted: !state.muted,
      };
    }

    case 'CLEAR_ERROR': {
      if (state.lastError === null) {
        return state;
      }
      return {
        ...state,
        lastError: null,
      };
    }

    case 'HYDRATE_STATS': {
      return {
        ...state,
        stats: action.stats,
      };
    }
  }
}
