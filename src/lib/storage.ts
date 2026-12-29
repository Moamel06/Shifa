import type { LevelData, PersistedUserState } from '../types';

export const STORAGE_KEY = 'shifa_arabisch_state_v1';
export const STATE_VERSION = 2;
export const USER_PIN = '111107';
export const ADMIN_PIN = '999999';
export const PASSING_SCORE = 14; // Out of 20
export const POINTS_PER_QUESTION = 2;
export const TOTAL_QUIZ_QUESTIONS = 10;
export const MAX_QUIZ_SCORE = TOTAL_QUIZ_QUESTIONS * POINTS_PER_QUESTION; // 20

/**
 * Storage adapter interface.
 * Swap this implementation for Firebase/Supabase later without touching UI components.
 */
export interface StorageAdapter {
  load(): PersistedUserState | null;
  save(state: PersistedUserState): void;
  clear(): void;
}

export function getTodayDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getDateKeyDiffDays(fromKey: string, toKey: string): number {
  const from = new Date(`${fromKey}T00:00:00`);
  const to = new Date(`${toKey}T00:00:00`);
  const diffMs = to.getTime() - from.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function createInitialState(): PersistedUserState {
  const now = new Date();
  return {
    version: STATE_VERSION,
    learnerName: 'Leerling',
    xp: 0,
    streak: 0,
    bestStreak: 0,
    lastActiveDate: null,
    lastActiveTimestamp: null,
    programStartDate: now.toISOString(),
    demoUnlockAll: true,
    manuallyUnlockedLevels: [],
    masteredLevels: [],
    learnedPhraseIds: [],
    quizHistory: [],
    mistakesLog: [],
    darkMode: false,
    speechRate: 0.9,
    showTransliterationInQuiz: true,
    totalReviewsCompleted: 0,
  };
}

export const localStorageAdapter: StorageAdapter = {
  load(): PersistedUserState | null {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<PersistedUserState>;
      const parsedVersion = typeof parsed.version === 'number' ? parsed.version : 1;
      const shouldUnlockAll = parsedVersion < 2 ? true : Boolean(parsed.demoUnlockAll);
      return {
        ...createInitialState(),
        ...parsed,
        version: STATE_VERSION,
        demoUnlockAll: shouldUnlockAll,
        manuallyUnlockedLevels: Array.isArray(parsed.manuallyUnlockedLevels)
          ? parsed.manuallyUnlockedLevels
          : [],
        masteredLevels: Array.isArray(parsed.masteredLevels)
          ? parsed.masteredLevels
          : [],
        learnedPhraseIds: Array.isArray(parsed.learnedPhraseIds)
          ? parsed.learnedPhraseIds
          : [],
        quizHistory: Array.isArray(parsed.quizHistory) ? parsed.quizHistory : [],
        mistakesLog: Array.isArray(parsed.mistakesLog) ? parsed.mistakesLog : [],
      };
    } catch {
      return null;
    }
  },
  save(state: PersistedUserState): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors gracefully
    }
  },
  clear(): void {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore errors
    }
  },
};

export function loadState(): PersistedUserState {
  return localStorageAdapter.load() ?? createInitialState();
}

export function saveState(state: PersistedUserState): void {
  localStorageAdapter.save(state);
}

/**
 * Updates lastActiveTimestamp and recalculates the daily streak.
 */
export function touchUserActivity(state: PersistedUserState): PersistedUserState {
  const now = new Date();
  const todayKey = getTodayDateKey(now);
  let nextStreak = state.streak;

  if (!state.lastActiveDate) {
    nextStreak = 1;
  } else {
    const diff = getDateKeyDiffDays(state.lastActiveDate, todayKey);
    if (diff === 1) {
      nextStreak = Math.max(1, state.streak) + 1;
    } else if (diff > 1) {
      nextStreak = 1;
    } else if (diff === 0 && nextStreak === 0) {
      nextStreak = 1;
    }
  }

  return {
    ...state,
    streak: nextStreak,
    bestStreak: Math.max(state.bestStreak, nextStreak),
    lastActiveDate: todayKey,
    lastActiveTimestamp: now.toISOString(),
  };
}

export interface LevelUnlockStatus {
  unlocked: boolean;
  reason: 'initial' | 'demo' | 'manual' | 'schedule' | 'locked';
  unlockDate: Date;
  daysRemaining: number;
  hoursRemaining: number;
}

export function getLevelUnlockStatus(
  level: LevelData,
  state: PersistedUserState,
  now: Date = new Date()
): LevelUnlockStatus {
  const start = new Date(state.programStartDate);
  const unlockDate = new Date(start.getTime() + level.weekIndex * 7 * 24 * 60 * 60 * 1000);

  if (level.weekIndex === 0) {
    return {
      unlocked: true,
      reason: 'initial',
      unlockDate,
      daysRemaining: 0,
      hoursRemaining: 0,
    };
  }

  if (state.demoUnlockAll) {
    return {
      unlocked: true,
      reason: 'demo',
      unlockDate,
      daysRemaining: 0,
      hoursRemaining: 0,
    };
  }

  if (state.manuallyUnlockedLevels.includes(level.id)) {
    return {
      unlocked: true,
      reason: 'manual',
      unlockDate,
      daysRemaining: 0,
      hoursRemaining: 0,
    };
  }

  const diffMs = unlockDate.getTime() - now.getTime();
  if (diffMs <= 0) {
    return {
      unlocked: true,
      reason: 'schedule',
      unlockDate,
      daysRemaining: 0,
      hoursRemaining: 0,
    };
  }

  const totalHours = Math.ceil(diffMs / (1000 * 60 * 60));
  const daysRemaining = Math.floor(totalHours / 24);
  const hoursRemaining = totalHours % 24;

  return {
    unlocked: false,
    reason: 'locked',
    unlockDate,
    daysRemaining,
    hoursRemaining,
  };
}
