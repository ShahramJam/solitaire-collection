import type { GameHistoryEntry } from './gameHistory';

export interface ActivityDay {
  date: string;
  sessions: number;
  wins: number;
}

export interface GamePerformance {
  gameId: string;
  wins: number;
  completedSessions: number;
  winRatePercent: number;
  bestTimeSeconds: number | null;
  fewestMoves: number | null;
  bestBowlingScore: number | null;
}

export function getRecentActivity(history: GameHistoryEntry[], now = new Date(), days = 7): ActivityDay[] {
  const count = Math.max(1, Math.min(30, Math.floor(days)));
  const buckets = new Map<string, ActivityDay>();
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const date = new Date(now);
    date.setDate(date.getDate() - offset);
    const key = date.toISOString().slice(0, 10);
    buckets.set(key, { date: key, sessions: 0, wins: 0 });
  }
  for (const entry of history) {
    const key = entry.playedAt.slice(0, 10);
    const day = buckets.get(key);
    if (!day) continue;
    day.sessions += 1;
    if (entry.status === 'won') day.wins += 1;
  }
  return [...buckets.values()];
}

export function getGamePerformance(history: GameHistoryEntry[]): GamePerformance[] {
  const byGame = new Map<string, GameHistoryEntry[]>();
  for (const entry of history) {
    const entries = byGame.get(entry.gameId) ?? [];
    entries.push(entry);
    byGame.set(entry.gameId, entries);
  }
  return [...byGame.entries()].map(([gameId, entries]) => {
    const completed = entries.filter((entry) => entry.status === 'won' || entry.status === 'abandoned');
    const wins = entries.filter((entry) => entry.status === 'won');
    const timed = wins.map((entry) => entry.elapsedSeconds).filter((value): value is number => value !== null);
    const moved = wins.map((entry) => entry.moves).filter((value): value is number => value !== null);
    const scores = wins.map((entry) => entry.bowlingScore).filter((value): value is number => value !== null);
    return {
      gameId,
      wins: wins.length,
      completedSessions: completed.length,
      winRatePercent: completed.length ? Math.round((wins.length / completed.length) * 100) : 0,
      bestTimeSeconds: timed.length ? Math.min(...timed) : null,
      fewestMoves: moved.length ? Math.min(...moved) : null,
      bestBowlingScore: scores.length ? Math.max(...scores) : null,
    };
  }).sort((a, b) => b.wins - a.wins || a.gameId.localeCompare(b.gameId));
}
