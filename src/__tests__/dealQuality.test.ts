import { describe, expect, it } from 'vitest';
import { ROSTER } from '../data/roster';
import { assessDealQuality } from '../dealQuality';

const games = ROSTER.flatMap((entry) => (entry.game ? [[entry.id, entry.game] as const] : []));

describe('reproducible deal generation and opening quality', () => {
  it.each(games)('%s produces the same complete deal for the same seed', (_id, game) => {
    const first = game.setup(20270101);
    const second = game.setup(20270101);
    expect(second).toEqual(first);
    expect(first.piles.flatMap((pile) => pile.cards)).toHaveLength(game.id === 'bowling' ? 40 : game.decks * 52);
  });

  it.each(games)('%s produces a different deal for a different seed', (_id, game) => {
    expect(game.setup(20270101)).not.toEqual(game.setup(20270102));
  });

  it.each(games)('%s reports internally consistent opening mobility metrics', (_id, game) => {
    const state = game.setup(20270101);
    const quality = assessDealQuality(game, state);
    const cards = state.piles.flatMap((pile) => pile.cards);
    expect(quality.totalCards).toBe(cards.length);
    expect(quality.faceUpCards + quality.hiddenCards).toBe(quality.totalCards);
    expect(quality.stockCards).toBe(state.piles.filter((pile) => pile.type === 'stock').reduce((n, pile) => n + pile.cards.length, 0));
    expect(quality.emptyTableauColumns).toBe(state.piles.filter((pile) => pile.type === 'tableau' && pile.cards.length === 0).length);
    expect(quality.legalBoardMoves).toBeGreaterThanOrEqual(0);
    expect(quality.stockActions).toBeGreaterThanOrEqual(0);
    expect(['playable', 'stock-dependent', 'no-immediate-move', 'special-rules']).toContain(quality.status);
  });

  it('does not describe a no-move opening as unwinnable', () => {
    const game = ROSTER.find((entry) => entry.id === 'klondike')!.game!;
    const quality = assessDealQuality(game, { piles: [], moves: 0, won: false });
    expect(quality.status).toBe('no-immediate-move');
  });
});
