import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { clearAllStats } from '../stats';
import { finishGameSession, getGameHistory, startGameSession } from '../gameHistory';

describe('browser-local game session history', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('records a completed session with its result, time and move count', () => {
    const sessionId = startGameSession('klondike');
    expect(getGameHistory()[0]).toMatchObject({ gameId: 'klondike', status: 'in-progress' });

    finishGameSession(sessionId, { elapsedSeconds: 184, moves: 72 });
    expect(getGameHistory()[0]).toMatchObject({
      id: sessionId,
      gameId: 'klondike',
      status: 'won',
      elapsedSeconds: 184,
      moves: 72,
      bowlingScore: null,
    });
    expect(getGameHistory()[0].completedAt).toBeTruthy();
  });

  it('marks an unfinished deal as abandoned when another deal starts', () => {
    const first = startGameSession('klondike');
    const second = startGameSession('freecell');
    expect(getGameHistory()[0]).toMatchObject({ id: second, gameId: 'freecell', status: 'in-progress' });
    expect(getGameHistory()[1]).toMatchObject({ id: first, gameId: 'klondike', status: 'abandoned' });
  });

  it('stores Bowling scores and clears history with the collection reset', () => {
    const sessionId = startGameSession('bowling');
    finishGameSession(sessionId, { elapsedSeconds: 420, moves: 20, bowlingScore: 187 });
    expect(getGameHistory()[0].bowlingScore).toBe(187);

    clearAllStats();
    expect(getGameHistory()).toEqual([]);
  });
});
