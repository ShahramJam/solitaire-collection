import { describe, expect, it } from 'vitest';
import { ROSTER } from '../data/roster';

describe('14-Game Roster & Deck Integrity', () => {
  it('registers all 14 games as playable', () => {
    expect(ROSTER).toHaveLength(14);
    for (const entry of ROSTER) {
      expect(entry.game, `${entry.title} should have a game definition`).toBeDefined();
    }
  });

  for (const entry of ROSTER) {
    it(`${entry.title} deals the exact expected number of unique cards`, () => {
      const game = entry.game!;
      const state = game.setup();
      const allCards = state.piles.flatMap((p) => p.cards);

      const expectedCount = entry.id === 'bowling' ? 40 : entry.decks * 52;
      expect(allCards).toHaveLength(expectedCount);

      const uniqueIds = new Set(allCards.map((c) => c.id));
      expect(uniqueIds.size).toBe(expectedCount);
      expect(state.won).toBe(false);
    });
  }
});
