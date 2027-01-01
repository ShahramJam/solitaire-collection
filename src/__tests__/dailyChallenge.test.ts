import { beforeEach, describe, expect, it } from 'vitest';
import {
  getDailyChallengeDate,
  getDailyChallengeSeed,
  getDailyChallengeDetails,
  getDailyPersonalGoal,
  loadDailyChallengeProgress,
  recordDailyChallengeWin,
} from '../dailyChallenge';
import { freecellGame } from '../games/freecell';

describe('daily challenge', () => {
  beforeEach(() => localStorage.clear());

  it('creates the same FreeCell deal for the same date seed', () => {
    const seed = getDailyChallengeSeed('2026-12-31');
    const first = freecellGame.setup(seed);
    const second = freecellGame.setup(seed);
    expect(first.piles).toEqual(second.piles);
    expect(first.piles.flatMap((pile) => pile.cards)).toHaveLength(52);
  });

  it('changes the deal when the date seed changes', () => {
    const first = freecellGame.setup(getDailyChallengeSeed('2026-12-31'));
    const second = freecellGame.setup(getDailyChallengeSeed('2027-01-01'));
    expect(first.piles).not.toEqual(second.piles);
  });

  it('records each completed day once and builds consecutive-day streaks', () => {
    recordDailyChallengeWin('2026-12-29');
    recordDailyChallengeWin('2026-12-30');
    const progress = recordDailyChallengeWin('2026-12-31');
    expect(progress.completedDates).toEqual(['2026-12-29', '2026-12-30', '2026-12-31']);
    expect(progress.currentStreak).toBe(3);
    expect(progress.bestStreak).toBe(3);
    expect(recordDailyChallengeWin('2026-12-31')).toEqual(progress);
    expect(loadDailyChallengeProgress()).toEqual(progress);
  });

  it('uses a UTC date key for the shared challenge', () => {
    expect(getDailyChallengeDate(new Date('2026-12-31T23:59:00-08:00'))).toBe('2027-01-01');
  });
});

describe('rotating daily challenge schedule', () => {
  const games = [
    { id: 'klondike', title: 'Klondike' },
    { id: 'freecell', title: 'FreeCell' },
    { id: 'spider', title: 'Spider Solitaire' },
    { id: 'bowling', title: 'Bowling Solitaire' },
  ];

  it('selects the same game, difficulty and seed for every player on the same UTC date', () => {
    const first = getDailyChallengeDetails(games, '2027-01-02');
    const second = getDailyChallengeDetails(games, '2027-01-02');
    expect(second).toEqual(first);
    expect(first?.seed).toBe(getDailyChallengeSeed('2027-01-02'));
    expect(first?.gameId).toBe(getDailyChallengeDetails(games, '2027-01-02')?.gameId);
  });

  it('rotates through the supplied game collection on consecutive UTC days', () => {
    const ids = games.map((_, offset) => {
      const date = new Date(Date.parse('2027-01-01T00:00:00Z') + offset * 86_400_000).toISOString().slice(0, 10);
      return getDailyChallengeDetails(games, date)?.gameId;
    });
    expect(new Set(ids).size).toBe(games.length);
  });

  it('uses the game-specific difficulty label and safe empty roster fallback', () => {
    expect(getDailyChallengeDetails(games, '2027-01-02')?.difficulty).toMatch(/Beginner|Intermediate|Advanced|Expert/);
    expect(getDailyChallengeDetails([], '2027-01-02')).toBeNull();
  });

  it('offers a local personal target based on existing records', () => {
    expect(getDailyPersonalGoal('klondike', undefined)).toContain('first personal record');
    expect(getDailyPersonalGoal('klondike', { bestTimeSeconds: 95, fewestMoves: 30, bestBowlingScore: null })).toContain('01:35');
    expect(getDailyPersonalGoal('bowling', { bestTimeSeconds: null, fewestMoves: null, bestBowlingScore: 180 })).toContain('180');
  });
});
