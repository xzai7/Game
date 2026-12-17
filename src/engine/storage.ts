import { PersistentStats } from './types';

export interface StorageAdapter {
  loadStats(): PersistentStats;
  saveStats(stats: PersistentStats): void;
}

export const DEFAULT_STATS: PersistentStats = {
  bestScore: 0,
  gamesPlayed: 0,
  gamesWon: 0,
  currentStreak: 0,
  bestStreak: 0,
  fastestWinMs: null,
};

const STORAGE_KEY = 'nge_persistent_stats_v1';

export class LocalStorageAdapter implements StorageAdapter {
  loadStats(): PersistentStats {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ...DEFAULT_STATS };
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return { ...DEFAULT_STATS };
      }
      const parsed = JSON.parse(raw) as Partial<PersistentStats>;
      return {
        bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
        gamesPlayed: typeof parsed.gamesPlayed === 'number' ? parsed.gamesPlayed : 0,
        gamesWon: typeof parsed.gamesWon === 'number' ? parsed.gamesWon : 0,
        currentStreak: typeof parsed.currentStreak === 'number' ? parsed.currentStreak : 0,
        bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
        fastestWinMs: typeof parsed.fastestWinMs === 'number' ? parsed.fastestWinMs : null,
      };
    } catch {
      return { ...DEFAULT_STATS };
    }
  }

  saveStats(stats: PersistentStats): void {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
    } catch {
      // Ignore quota / private browsing errors
    }
  }
}

export class MemoryStorageAdapter implements StorageAdapter {
  private stats: PersistentStats;

  constructor(initial: PersistentStats = DEFAULT_STATS) {
    this.stats = { ...initial };
  }

  loadStats(): PersistentStats {
    return { ...this.stats };
  }

  saveStats(stats: PersistentStats): void {
    this.stats = { ...stats };
  }
}
