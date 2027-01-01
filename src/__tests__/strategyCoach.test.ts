import { describe, expect, it } from 'vitest';
import type { GameHistoryEntry } from '../gameHistory';
import { getGameRecommendations, getGameStrategyTip, getStrategyCoachInsights } from '../strategyCoach';

const entry = (id: string, gameId: string, playedAt: string, status: GameHistoryEntry['status'], moves: number | null = null): GameHistoryEntry => ({
  id, gameId, playedAt, completedAt: status === 'in-progress' ? null : playedAt,
  status, elapsedSeconds: status === 'won' ? 120 : null, moves, bowlingScore: null,
});

describe('personal strategy coach', () => {
  it('calculates overall results, winning move efficiency, and seven-day trend', () => {
    const now = new Date('2027-01-15T12:00:00.000Z');
    const history = [
      entry('a', 'klondike', '2027-01-15T10:00:00.000Z', 'won', 60),
      entry('b', 'klondike', '2027-01-14T10:00:00.000Z', 'abandoned'),
      entry('c', 'klondike', '2027-01-08T10:00:00.000Z', 'won', 80),
      entry('d', 'freecell', '2027-01-07T10:00:00.000Z', 'abandoned'),
      entry('e', 'freecell', '2027-01-01T10:00:00.000Z', 'won', 70),
    ];
    expect(getStrategyCoachInsights(history, now)).toMatchObject({
      totalSessions: 5, completedSessions: 5, wins: 3, abandonedSessions: 2,
      winRatePercent: 60, abandonmentRatePercent: 40,
      averageWinningMoves: 70, recentWinRatePercent: 50, previousWinRatePercent: 50,
      trendPoints: 0, mostPlayedGameIds: ['klondike', 'freecell'],
    });
  });

  it('identifies strongest and focus variants only after three completed games', () => {
    const history = [
      entry('a', 'klondike', '2027-01-01T00:00:00Z', 'won'),
      entry('b', 'klondike', '2027-01-02T00:00:00Z', 'won'),
      entry('c', 'klondike', '2027-01-03T00:00:00Z', 'abandoned'),
      entry('d', 'freecell', '2027-01-01T00:00:00Z', 'abandoned'),
      entry('e', 'freecell', '2027-01-02T00:00:00Z', 'abandoned'),
      entry('f', 'freecell', '2027-01-03T00:00:00Z', 'won'),
    ];
    const insights = getStrategyCoachInsights(history, new Date('2027-01-04T00:00:00Z'));
    expect(insights.strongestGameId).toBe('klondike');
    expect(insights.focusGameId).toBe('freecell');
    expect(insights.mostAbandonedGameId).toBe('freecell');
    expect(insights.mostAbandonedRatePercent).toBe(67);
  });

  it('provides a safe fallback strategy tip for unknown variants', () => {
    expect(getGameStrategyTip('unknown-game')).toContain('hidden cards');
    expect(getGameStrategyTip('spider')).toContain('same-suit');
  });

  it('does not count unfinished sessions in the win-rate denominator', () => {
    const history = [
      entry('a', 'klondike', '2027-01-01T00:00:00Z', 'won', 55),
      entry('b', 'klondike', '2027-01-02T00:00:00Z', 'in-progress'),
    ];
    expect(getStrategyCoachInsights(history).winRatePercent).toBe(100);
    expect(getStrategyCoachInsights(history).completedSessions).toBe(1);
  });

  it('recommends a focus variant and an untried variant', () => {
    const history = [
      entry('a', 'klondike', '2027-01-01T00:00:00Z', 'won'),
      entry('b', 'klondike', '2027-01-02T00:00:00Z', 'abandoned'),
      entry('c', 'klondike', '2027-01-03T00:00:00Z', 'abandoned'),
      entry('d', 'freecell', '2027-01-01T00:00:00Z', 'won'),
    ];
    expect(getGameRecommendations(history, ['klondike', 'freecell', 'spider'])).toEqual([
      { gameId: 'klondike', kind: 'practice', reason: 'Your win rate here is 33% across 3 completed games. A few focused attempts could help strengthen this result.' },
      { gameId: 'spider', kind: 'explore', reason: 'You have not recorded a completed game in this variant yet. Try it to broaden your collection and discover a new style of play.' },
    ]);
  });

  it('recommends the least-played variant after every game has been tried', () => {
    const history = [
      entry('a', 'klondike', '2027-01-01T00:00:00Z', 'won'),
      entry('b', 'freecell', '2027-01-01T00:00:00Z', 'won'),
    ];
    expect(getGameRecommendations(history, ['klondike', 'freecell'])).toContainEqual({
      gameId: 'klondike', kind: 'explore',
      reason: 'You have completed only 1 games in this variant, fewer than the rest of your collection. Give it another session.',
    });
  });
});
