import { describe, expect, it } from 'vitest';
import type { GameHistoryEntry } from '../gameHistory';
import { getPersonalRecords } from '../personalRecords';

const entry = (
  id: string,
  gameId: string,
  status: GameHistoryEntry['status'],
  elapsedSeconds: number | null,
  moves: number | null,
  bowlingScore: number | null = null,
): GameHistoryEntry => ({
  id, gameId, status, elapsedSeconds, moves, bowlingScore,
  playedAt: '2027-01-01T10:00:00.000Z',
  completedAt: '2027-01-01T10:05:00.000Z',
});

describe('all-time personal records', () => {
  it('selects the fastest win, fewest moves, and highest Bowling score', () => {
    const records = getPersonalRecords([
      entry('a', 'klondike', 'won', 240, 80),
      entry('b', 'freecell', 'won', 180, 95),
      entry('c', 'spider', 'won', 300, 65),
      entry('d', 'bowling', 'won', null, null, 245),
      entry('e', 'bowling', 'won', null, null, 210),
      entry('f', 'freecell', 'in-progress', 30, 2),
      entry('g', 'spider', 'abandoned', 10, 1),
    ]);
    expect(records.fastestWin).toMatchObject({ gameId: 'freecell', value: 180 });
    expect(records.fewestMoves).toMatchObject({ gameId: 'spider', value: 65 });
    expect(records.highestBowlingScore).toMatchObject({ gameId: 'bowling', value: 245 });
  });

  it('returns empty records when there are no valid wins', () => {
    expect(getPersonalRecords([
      entry('a', 'klondike', 'won', -1, Number.NaN),
      entry('b', 'bowling', 'won', null, null, null),
      entry('c', 'freecell', 'in-progress', 1, 1),
    ])).toEqual({ fastestWin: null, fewestMoves: null, highestBowlingScore: null });
  });
});
