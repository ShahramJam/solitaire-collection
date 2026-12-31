const STORAGE_KEY = 'solitaire-collection-daily-v1';

export interface DailyChallengeProgress {
  completedDates: string[];
  currentStreak: number;
  bestStreak: number;
  lastCompletedDate: string | null;
}

const emptyProgress = (): DailyChallengeProgress => ({
  completedDates: [],
  currentStreak: 0,
  bestStreak: 0,
  lastCompletedDate: null,
});

export function getDailyChallengeDate(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function getDailyChallengeSeed(dateKey = getDailyChallengeDate()): number {
  let hash = 2166136261;
  for (let index = 0; index < dateKey.length; index += 1) {
    hash ^= dateKey.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function dayNumber(dateKey: string): number {
  return Math.floor(Date.parse(dateKey + 'T00:00:00.000Z') / 86_400_000);
}

export function loadDailyChallengeProgress(): DailyChallengeProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyProgress();
    const parsed = JSON.parse(raw) as Partial<DailyChallengeProgress>;
    return {
      completedDates: Array.isArray(parsed.completedDates) ? parsed.completedDates.filter((value): value is string => typeof value === 'string') : [],
      currentStreak: Number.isFinite(parsed.currentStreak) ? Math.max(0, Number(parsed.currentStreak)) : 0,
      bestStreak: Number.isFinite(parsed.bestStreak) ? Math.max(0, Number(parsed.bestStreak)) : 0,
      lastCompletedDate: typeof parsed.lastCompletedDate === 'string' ? parsed.lastCompletedDate : null,
    };
  } catch {
    return emptyProgress();
  }
}

export function recordDailyChallengeWin(dateKey = getDailyChallengeDate()): DailyChallengeProgress {
  const previous = loadDailyChallengeProgress();
  if (previous.completedDates.includes(dateKey)) return previous;

  const consecutive = previous.lastCompletedDate !== null &&
    dayNumber(dateKey) - dayNumber(previous.lastCompletedDate) === 1;
  const currentStreak = consecutive ? previous.currentStreak + 1 : 1;
  const next: DailyChallengeProgress = {
    completedDates: [...previous.completedDates, dateKey].sort().slice(-366),
    currentStreak,
    bestStreak: Math.max(previous.bestStreak, currentStreak),
    lastCompletedDate: dateKey,
  };

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // The game remains playable if browser storage is unavailable.
  }
  return next;
}

export function clearDailyChallengeProgress(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}
