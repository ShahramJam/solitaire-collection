import { describe, expect, it } from 'vitest';
import { ROSTER } from '../data/roster';
import { rankLabel, type Rank } from '../types';

const ACE_TO_KING_GAME_IDS = new Set([
  'klondike',
  'freecell',
  'forty-thieves',
  'gargantua',
  'triple-klondike',
  'triple-yukon',
  'triple-freecell',
  'quad-klondike',
  'four-deck-forty-thieves',
]);

describe('Foundation Slot Labels Consistency', () => {
  for (const entry of ROSTER) {
    const game = entry.game!;
    if (!game || entry.id === 'bowling' || entry.id === 'accordion') continue;

    it(`${entry.title} uses consistent foundation placeholder labels`, () => {
      const state = game.setup();
      const foundations = state.piles.filter((p) => p.type === 'foundation');
      expect(foundations.length).toBeGreaterThan(0);

      if (ACE_TO_KING_GAME_IDS.has(entry.id)) {
        for (const f of foundations) {
          expect(f.label).toBe('A');
        }
      } else if (entry.id === 'spider' || entry.id === 'big-spider') {
        for (const f of foundations) {
          expect(f.label).toBe('K→A');
        }
      } else if (entry.id === 'double-canfield') {
        const baseRank = state.custom?.baseRank as Rank;
        const expectedLabel = rankLabel(baseRank);
        for (const f of foundations) {
          expect(f.label).toBe(expectedLabel);
        }
      }
    });
  }
});
