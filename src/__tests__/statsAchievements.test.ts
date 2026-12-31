import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  clearAllStats,
  getAchievementProgress,
  getCollectionSummary,
  loadAllStats,
  recordGameStarted,
  recordGameWin,
} from '../stats';

describe('local collection progress and achievements', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('records started deals and keeps progress after reload', () => {
    recordGameStarted('klondike');
    recordGameStarted('klondike');
    const saved = loadAllStats();
    expect(saved.klondike.dealsStarted).toBe(2);
    expect(saved.klondike.wins).toBe(0);
    expect(saved.klondike.lastPlayedAt).toBeTruthy();
  });

  it('tracks wins, best time and collection achievements', () => {
    recordGameWin('klondike', 180, 75);
    recordGameWin('klondike', 150, 70);
    recordGameWin('freecell', 240, 90);
    recordGameWin('spider', 360, 120);

    const stats = loadAllStats();
    expect(stats.klondike.wins).toBe(2);
    expect(stats.klondike.bestTimeSeconds).toBe(150);
    expect(stats.klondike.fewestMoves).toBe(70);
    expect(getAchievementProgress(stats).find((item) => item.id === 'three-variants')?.unlocked).toBe(true);
    expect(getAchievementProgress(stats).find((item) => item.id === 'five-variants')?.unlocked).toBe(false);
    expect(getCollectionSummary(stats).winRatePercent).toBe(100);
    expect(getCollectionSummary(stats)).toMatchObject({ totalWins: 4, gamesWon: 3, unlockedAchievements: 2 });
  });

  it('clears local progress cleanly', () => {
    recordGameStarted('klondike');
    clearAllStats();
    expect(loadAllStats()).toEqual({});
  });
});
