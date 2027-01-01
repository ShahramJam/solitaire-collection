import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { recordDailyChallengeWin } from '../dailyChallenge';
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

  it('unlocks long-term collection and daily streak milestones', () => {
    for (let index = 0; index < 100; index += 1) recordGameWin('klondike', 180, 75);
    const gameIds = ['klondike', 'freecell', 'bowling', 'accordion', 'spider', 'forty-thieves', 'double-canfield', 'gargantua', 'triple-klondike', 'triple-yukon', 'triple-freecell', 'quad-klondike', 'big-spider', 'four-deck-forty-thieves'];
    for (const id of gameIds) recordGameWin(id, 180, 75);
    const start = new Date('2026-12-01T00:00:00.000Z');
    for (let index = 0; index < 30; index += 1) {
      const date = new Date(start);
      date.setUTCDate(date.getUTCDate() + index);
      recordDailyChallengeWin(date.toISOString().slice(0, 10));
    }
    const achievements = getAchievementProgress(loadAllStats());
    expect(achievements.find((item) => item.id === 'hundred-wins')?.unlocked).toBe(true);
    expect(achievements.find((item) => item.id === 'ten-variants')?.unlocked).toBe(true);
    expect(achievements.find((item) => item.id === 'all-variants')?.unlocked).toBe(true);
    expect(achievements.find((item) => item.id === 'daily-thirty')?.unlocked).toBe(true);
  });

  it('clears local progress cleanly', () => {
    recordGameStarted('klondike');
    clearAllStats();
    expect(loadAllStats()).toEqual({});
  });
});
