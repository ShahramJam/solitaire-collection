import type { GameHistoryEntry } from './gameHistory';

export interface WeeklyChallenge {
  id: 'play-games' | 'win-games' | 'try-variants';
  title: string;
  description: string;
  progress: number;
  target: number;
  completed: boolean;
}

export interface WeeklyChallengeSummary {
  weekStart: string;
  weekEnd: string;
  challenges: WeeklyChallenge[];
  completedCount: number;
}

function utcDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function getMonday(date: Date): Date {
  const monday = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = monday.getUTCDay();
  monday.setUTCDate(monday.getUTCDate() - ((day + 6) % 7));
  return monday;
}

/**
 * Builds a repeatable set of weekly goals from the latest browser-local game
 * history. Weeks use UTC, matching the collection's Daily Challenge calendar.
 */
export function getWeeklyChallengeSummary(
  history: GameHistoryEntry[],
  now = new Date(),
): WeeklyChallengeSummary {
  const weekStartDate = getMonday(now);
  const nextWeekDate = new Date(weekStartDate);
  nextWeekDate.setUTCDate(nextWeekDate.getUTCDate() + 7);
  const weekStart = utcDateKey(weekStartDate);
  const weekEnd = utcDateKey(new Date(nextWeekDate.getTime() - 1));

  const thisWeek = history.filter((entry) => {
    const timestamp = Date.parse(entry.playedAt);
    return Number.isFinite(timestamp) && timestamp >= weekStartDate.getTime() && timestamp < nextWeekDate.getTime();
  });
  const wins = thisWeek.filter((entry) => entry.status === 'won').length;
  const variants = new Set(thisWeek.map((entry) => entry.gameId));

  const challenges: WeeklyChallenge[] = [
    {
      id: 'play-games',
      title: 'Take your seat',
      description: 'Start 5 games this week.',
      progress: thisWeek.length,
      target: 5,
      completed: thisWeek.length >= 5,
    },
    {
      id: 'win-games',
      title: 'Make it count',
      description: 'Win 3 games this week.',
      progress: wins,
      target: 3,
      completed: wins >= 3,
    },
    {
      id: 'try-variants',
      title: 'Mix up the table',
      description: 'Play 3 different game variants.',
      progress: variants.size,
      target: 3,
      completed: variants.size >= 3,
    },
  ];

  return {
    weekStart,
    weekEnd,
    challenges,
    completedCount: challenges.filter((challenge) => challenge.completed).length,
  };
}
