import { describe, expect, it } from 'vitest';
import { getGamePerformance, getRecentActivity } from '../statsInsights';
import type { GameHistoryEntry } from '../gameHistory';

const entry = (id: string, playedAt: string, status: GameHistoryEntry['status'], elapsedSeconds: number | null = null, moves: number | null = null): GameHistoryEntry => ({
  id, gameId: 'klondike', playedAt, completedAt: status === 'in-progress' ? null : playedAt,
  status, elapsedSeconds, moves, bowlingScore: null,
});

describe('history-based performance insights', () => {
  it('builds a stable seven-day activity window including quiet days', () => {
    const now = new Date('2027-01-07T12:00:00.000Z');
    const activity = getRecentActivity([
      entry('a', '2027-01-07T08:00:00.000Z', 'won'),
      entry('b', '2027-01-07T09:00:00.000Z', 'abandoned'),
      entry('c', '2027-01-05T09:00:00.000Z', 'won'),
    ], now);
    expect(activity).toHaveLength(7);
    expect(activity[2]).toMatchObject({ date: '2027-01-03', sessions: 0, wins: 0 });
    expect(activity[4]).toMatchObject({ date: '2027-01-05', sessions: 1, wins: 1 });
    expect(activity[6]).toMatchObject({ date: '2027-01-07', sessions: 2, wins: 1 });
  });

  it('summarizes per-game win rate and personal records from completed history', () => {
    const performance = getGamePerformance([
      entry('a', '2027-01-01T00:00:00Z', 'won', 180, 70),
      entry('b', '2027-01-02T00:00:00Z', 'won', 150, 75),
      entry('c', '2027-01-03T00:00:00Z', 'abandoned'),
      entry('d', '2027-01-04T00:00:00Z', 'in-progress'),
    ]);
    expect(performance[0]).toMatchObject({
      gameId: 'klondike', wins: 2, completedSessions: 3, winRatePercent: 67,
      bestTimeSeconds: 150, fewestMoves: 70,
    });
  });
});
