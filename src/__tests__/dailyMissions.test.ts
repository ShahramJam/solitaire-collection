import { afterEach, describe, expect, it } from 'vitest';
import type { GameHistoryEntry } from '../gameHistory';
import {
  claimDailyMissionReward, claimSeasonalReward, getDailyMissionSummary,
  getSeasonSummary, loadEngagementRewards,
} from '../dailyMissions';

const entry = (id: string, gameId: string, playedAt: string, status: GameHistoryEntry['status'] = 'in-progress'): GameHistoryEntry => ({
  id, gameId, playedAt, completedAt: status === 'in-progress' ? null : playedAt, status,
  elapsedSeconds: null, moves: null, bowlingScore: null,
});

describe('daily missions and seasonal rewards', () => {
  afterEach(() => localStorage.clear());

  it('calculates daily play, win and variety missions on UTC dates', () => {
    const history = [
      entry('1', 'klondike', '2027-01-01T01:00:00Z'),
      entry('2', 'freecell', '2027-01-01T23:00:00Z', 'won'),
      entry('3', 'spider', '2026-12-31T23:59:59Z', 'won'),
    ];
    const summary = getDailyMissionSummary(history, new Date('2027-01-01T12:00:00Z'));
    expect(summary.date).toBe('2027-01-01');
    expect(summary.missions.map((mission) => mission.progress)).toEqual([2, 1, 2]);
    expect(summary.completedCount).toBe(3);
  });

  it('resets daily progress at UTC midnight and ignores malformed dates', () => {
    const summary = getDailyMissionSummary([
      entry('1', 'klondike', '2027-01-01T23:59:59Z'),
      entry('2', 'freecell', 'bad-date'),
    ], new Date('2027-01-02T00:00:00Z'));
    expect(summary.missions.map((mission) => mission.progress)).toEqual([0, 0, 0]);
  });

  it('awards each daily mission only once', () => {
    claimDailyMissionReward('2027-01-01', 'play-two');
    claimDailyMissionReward('2027-01-01', 'play-two');
    expect(loadEngagementRewards().tokens).toBe(10);
  });

  it('calculates quarter event points and gates collectible claims', () => {
    const history = [
      entry('1', 'klondike', '2027-01-02T10:00:00Z', 'won'),
      ...Array.from({ length: 8 }, (_, index) => entry(String(index + 2), 'freecell', `2027-02-${String(index + 1).padStart(2, '0')}T10:00:00Z`)),
    ];
    const before = getSeasonSummary(history, new Date('2027-02-10T12:00:00Z'));
    expect(before.id).toBe('2027-S1');
    expect(before.points).toBe(105);
    expect(before.rewards[0].unlocked).toBe(true);
    expect(before.rewards[1].unlocked).toBe(false);
    claimSeasonalReward(before.id, 'silver', before.points);
    expect(loadEngagementRewards().collectibles).toEqual([]);
    claimSeasonalReward(before.id, 'bronze', before.points);
    expect(loadEngagementRewards().collectibles).toEqual(['🥉']);
    expect(loadEngagementRewards().claimedSeasonal[before.id]).toEqual(['bronze']);
  });

  it('starts a new seasonal event at the next UTC quarter', () => {
    const summary = getSeasonSummary([], new Date('2027-04-01T00:00:00Z'));
    expect(summary.id).toBe('2027-S2');
    expect(summary.points).toBe(0);
  });
});
