import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ROSTER } from '../data/roster';
import { clearSavedGame, loadSavedGame, parseSavedGame, saveActiveGame } from '../savedGame';

const games = ROSTER.flatMap((entry) => (entry.game ? [[entry.id, entry.game] as const] : []));

describe('browser-local active game recovery across the complete collection', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it.each(games)('%s round-trips board, custom state, undo/redo and session metadata', (gameId, game) => {
    const state = game.setup(32027);
    const saved = {
      gameId,
      state,
      history: [state],
      redoHistory: [state],
      elapsedSeconds: 125,
      dailyChallengeDate: gameId === 'freecell' ? '2027-01-01' : null,
      sessionId: `session-${gameId}`,
    };

    expect(saveActiveGame(saved), gameId).toBe(true);
    expect(loadSavedGame(), gameId).toMatchObject({
      ...saved,
      version: 1,
    });
    expect(parseSavedGame(JSON.stringify({ ...saved, version: 1, savedAt: new Date().toISOString() })), gameId)
      .toMatchObject(saved);
  });

  it('rejects malformed, unsupported and structurally invalid saves', () => {
    const state = games[0][1].setup(42);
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
    expect(parseSavedGame(JSON.stringify({
      version: 1,
      gameId: 'klondike',
      state: { ...state, moves: -1 },
      history: [],
      redoHistory: [],
      elapsedSeconds: 0,
      dailyChallengeDate: null,
      sessionId: null,
      savedAt: new Date().toISOString(),
    }))).toBeNull();
  });

  it('removes a discarded save', () => {
    const state = games[0][1].setup(42);
    saveActiveGame({
      gameId: games[0][0],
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
