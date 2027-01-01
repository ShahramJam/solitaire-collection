import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ROSTER } from '../data/roster';
import { clearSavedGame, loadSavedGame, parseSavedGame, saveActiveGame } from '../savedGame';

const game = ROSTER.find((entry) => entry.id === 'freecell')!.game!;
const state = game.setup(42);

describe('browser-local active game recovery', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('round-trips the complete game state, undo/redo history and session metadata', () => {
    const saved = {
      gameId: game.id,
      state,
      history: [state],
      redoHistory: [],
      elapsedSeconds: 125,
      dailyChallengeDate: '2027-01-01',
      sessionId: 'session-123',
    };

    expect(saveActiveGame(saved)).toBe(true);
    expect(loadSavedGame()).toMatchObject({
      ...saved,
      version: 1,
    });
  });

  it('rejects malformed, unsupported and structurally invalid saves', () => {
    expect(parseSavedGame('{broken')).toBeNull();
    expect(parseSavedGame(JSON.stringify({ version: 2 }))).toBeNull();
    expect(parseSavedGame(JSON.stringify({
      version: 1,
      gameId: 'not-a-game',
      state,
      history: [],
      redoHistory: [],
      elapsedSeconds: 0,
      dailyChallengeDate: null,
      sessionId: null,
      savedAt: new Date().toISOString(),
    }))).toBeNull();
  });

  it('removes a discarded save', () => {
    saveActiveGame({
      gameId: game.id,
      state,
      history: [],
      redoHistory: [],
      elapsedSeconds: 0,
      dailyChallengeDate: null,
      sessionId: null,
    });
    clearSavedGame();
    expect(loadSavedGame()).toBeNull();
  });
});
