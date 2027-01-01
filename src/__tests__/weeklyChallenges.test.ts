import { describe, expect, it } from 'vitest';
import type { GameHistoryEntry } from '../gameHistory';
import { getWeeklyChallengeSummary } from '../weeklyChallenges';

const entry = (
  id: string,
  gameId: string,
  playedAt: string,
  status: GameHistoryEntry['status'] = 'abandoned',
): GameHistoryEntry => ({
  id,
  gameId,
  playedAt,
  completedAt: status === 'in-progress' ? null : playedAt,
  status,
  elapsedSeconds: status === 'won' ? 120 : null,
  moves: status === 'won' ? 50 : null,
  bowlingScore: null,
});

describe('weekly personal challenges', () => {
  it('calculates play, win, and variety progress for the current UTC week', () => {
    const history = [
      entry('1', 'klondike', '2027-01-04T08:00:00Z', 'won'),
      entry('2', 'freecell', '2027-01-05T08:00:00Z', 'won'),
      entry('3', 'spider', '2027-01-06T08:00:00Z', 'won'),
      entry('4', 'klondike', '2027-01-07T08:00:00Z'),
      entry('5', 'freecell', '2027-01-08T08:00:00Z', 'in-progress'),
      entry('old', 'bowling', '2026-12-31T23:59:59Z', 'won'),
      entry('future', 'bowling', '2027-01-11T00:00:00Z', 'won'),
    ];

    const summary = getWeeklyChallengeSummary(history, new Date('2027-01-08T12:00:00Z'));
    expect(summary.weekStart).toBe('2027-01-04');
    expect(summary.weekEnd).toBe('2027-01-10');
    expect(summary.challenges).toMatchObject([
      { id: 'play-games', progress: 5, target: 5, completed: true },
      { id: 'win-games', progress: 3, target: 3, completed: true },
      { id: 'try-variants', progress: 3, target: 3, completed: true },
    ]);
    expect(summary.completedCount).toBe(3);
  });

  it('resets progress on Monday and ignores malformed timestamps', () => {
    const history = [
      entry('1', 'klondike', '2027-01-03T23:59:59Z', 'won'),
      entry('2', 'freecell', 'not-a-date', 'won'),
    ];
    const summary = getWeeklyChallengeSummary(history, new Date('2027-01-04T00:00:00Z'));
    expect(summary.weekStart).toBe('2027-01-04');
    expect(summary.challenges.map((challenge) => challenge.progress)).toEqual([0, 0, 0]);
    expect(summary.completedCount).toBe(0);
  });

  it('counts an in-progress deal as played but not as a win', () => {
    const summary = getWeeklyChallengeSummary([
      entry('1', 'klondike', '2027-01-05T12:00:00Z', 'in-progress'),
    ], new Date('2027-01-05T13:00:00Z'));
    expect(summary.challenges[0].progress).toBe(1);
    expect(summary.challenges[1].progress).toBe(0);
  });
});
