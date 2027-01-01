import { clearDailyChallengeProgress, loadDailyChallengeProgress } from './dailyChallenge';
import { clearGameHistory } from './gameHistory';
export interface GameStats {
  wins: number;
  bestTimeSeconds: number | null;
  fewestMoves: number | null;
  bestBowlingScore: number | null;
  dealsStarted?: number;
  lastPlayedAt?: string;
}

export type StatsMap = Record<string, GameStats>;

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  progress: number;
  target: number;
  unlocked: boolean;
}

const STORAGE_KEY = 'solitaire-collection-stats-v1';

const emptyGameStats = (): GameStats => ({
  wins: 0,
  bestTimeSeconds: null,
  fewestMoves: null,
  bestBowlingScore: null,
  dealsStarted: 0,
});

export function loadAllStats(): StatsMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as StatsMap;
    return Object.fromEntries(
      Object.entries(parsed).map(([id, value]) => [
        id,
        { ...emptyGameStats(), ...value, dealsStarted: value.dealsStarted ?? value.wins ?? 0 },
      ])
    );
  } catch {
    return {};
  }
}

function saveStats(updated: StatsMap): StatsMap {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Keep the current session usable when browser storage is full or unavailable.
  }
  return updated;
}

export function recordGameStarted(gameId: string): StatsMap {
  const all = loadAllStats();
  const prev = { ...emptyGameStats(), ...all[gameId] };
  return saveStats({
    ...all,
    [gameId]: {
      ...prev,
      dealsStarted: (prev.dealsStarted ?? 0) + 1,
      lastPlayedAt: new Date().toISOString(),
    },
  });
}

export function recordGameWin(
  gameId: string,
  elapsedSeconds: number,
  moves: number,
  bowlingScore?: number
): StatsMap {
  const all = loadAllStats();
  const prev: GameStats = { ...emptyGameStats(), ...all[gameId] };

  const next: GameStats = {
    ...prev,
    wins: prev.wins + 1,
    dealsStarted: Math.max(prev.dealsStarted ?? 0, prev.wins + 1),
    bestTimeSeconds:
      bowlingScore !== undefined
        ? prev.bestTimeSeconds
        : prev.bestTimeSeconds === null
          ? elapsedSeconds
          : Math.min(prev.bestTimeSeconds, elapsedSeconds),
    fewestMoves:
      bowlingScore !== undefined
        ? prev.fewestMoves
        : prev.fewestMoves === null
          ? moves
          : Math.min(prev.fewestMoves, moves),
    bestBowlingScore:
      bowlingScore !== undefined
        ? prev.bestBowlingScore === null
          ? bowlingScore
          : Math.max(prev.bestBowlingScore, bowlingScore)
        : prev.bestBowlingScore,
  };

  return saveStats({ ...all, [gameId]: next });
}

export function getAchievementProgress(stats: StatsMap): Achievement[] {
  const entries = Object.values(stats);
  const totalWins = entries.reduce((sum, game) => sum + game.wins, 0);
  const distinctGamesWon = entries.filter((game) => game.wins > 0).length;
  const bestBowling = stats.bowling?.bestBowlingScore ?? 0;
  const daily = loadDailyChallengeProgress();

  const items: Achievement[] = [
    { id: 'first-win', title: 'First Victory', description: 'Win your first solitaire game.', icon: '🏆', progress: totalWins, target: 1, unlocked: totalWins >= 1 },
    { id: 'five-wins', title: 'On a Roll', description: 'Win five games across the collection.', icon: '🔥', progress: totalWins, target: 5, unlocked: totalWins >= 5 },
    { id: 'ten-wins', title: 'Table Regular', description: 'Collect ten victories.', icon: '⭐', progress: totalWins, target: 10, unlocked: totalWins >= 10 },
    { id: 'twenty-five-wins', title: 'Silver Streak', description: 'Earn twenty-five victories across the collection.', icon: '🥈', progress: totalWins, target: 25, unlocked: totalWins >= 25 },
    { id: 'fifty-wins', title: 'Golden Regular', description: 'Earn fifty victories across the collection.', icon: '🥇', progress: totalWins, target: 50, unlocked: totalWins >= 50 },
    { id: 'three-variants', title: 'Variety Player', description: 'Win three different game variants.', icon: '🃏', progress: distinctGamesWon, target: 3, unlocked: distinctGamesWon >= 3 },
    { id: 'five-variants', title: 'Master of Variety', description: 'Win five different game variants.', icon: '🎖️', progress: distinctGamesWon, target: 5, unlocked: distinctGamesWon >= 5 },
    { id: 'bowling-100', title: 'Perfect Frame', description: 'Score 100 or more in Bowling Solitaire.', icon: '🎳', progress: bestBowling, target: 100, unlocked: bestBowling >= 100 },
    { id: 'daily-first', title: 'Daily Devotee', description: 'Complete your first Daily Challenge.', icon: '📅', progress: daily.completedDates.length, target: 1, unlocked: daily.completedDates.length >= 1 },
    { id: 'daily-three', title: 'Three-Day Rhythm', description: 'Build a three-day Daily Challenge streak.', icon: '🔥', progress: daily.bestStreak, target: 3, unlocked: daily.bestStreak >= 3 },
    { id: 'daily-seven', title: 'Weekly Champion', description: 'Build a seven-day Daily Challenge streak.', icon: '👑', progress: daily.bestStreak, target: 7, unlocked: daily.bestStreak >= 7 },
    { id: 'hundred-wins', title: 'Century Club', description: 'Collect one hundred victories across the collection.', icon: '💯', progress: totalWins, target: 100, unlocked: totalWins >= 100 },
    { id: 'ten-variants', title: 'Explorer Elite', description: 'Win ten different solitaire variants.', icon: '🧭', progress: distinctGamesWon, target: 10, unlocked: distinctGamesWon >= 10 },
    { id: 'all-variants', title: 'Royal Collection', description: 'Win every playable game variant in the collection.', icon: '👑', progress: distinctGamesWon, target: 14, unlocked: distinctGamesWon >= 14 },
    { id: 'daily-thirty', title: 'Month of Mastery', description: 'Build a thirty-day Daily Challenge streak.', icon: '🌟', progress: daily.bestStreak, target: 30, unlocked: daily.bestStreak >= 30 },
  ];

  return items;
}

export function getCollectionSummary(stats: StatsMap) {
  const entries = Object.values(stats);
  const totalWins = entries.reduce((sum, game) => sum + game.wins, 0);
  const totalDeals = entries.reduce((sum, game) => sum + (game.dealsStarted ?? game.wins), 0);
  const gamesWon = entries.filter((game) => game.wins > 0).length;
  const achievements = getAchievementProgress(stats);
  return {
    totalWins,
    totalDeals,
    gamesWon,
    unlockedAchievements: achievements.filter((item) => item.unlocked).length,
    achievementCount: achievements.length,
    dailyChallengesCompleted: loadDailyChallengeProgress().completedDates.length,
    currentDailyStreak: loadDailyChallengeProgress().currentStreak,
    bestDailyStreak: loadDailyChallengeProgress().bestStreak,
    winRatePercent: totalDeals > 0 ? Math.round((totalWins / totalDeals) * 100) : 0,
  };
}

export function clearAllStats(): StatsMap {
  clearDailyChallengeProgress();
  clearGameHistory();
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
  return {};
}

export function formatShortDuration(secs: number | null): string {
  if (secs === null) return '--:--';
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}
