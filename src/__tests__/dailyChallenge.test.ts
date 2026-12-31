import { beforeEach, describe, expect, it } from 'vitest';
import {
  getDailyChallengeDate,
  getDailyChallengeSeed,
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
