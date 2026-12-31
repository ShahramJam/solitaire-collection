import { describe, expect, it } from 'vitest';
import { ROSTER } from '../data/roster';
import type { Card, GameDefinition, GameState } from '../types';

const games = ROSTER.flatMap((entry) => (entry.game ? [[entry.id, entry.game] as const] : []));

function cardIds(state: GameState): string[] {
  return state.piles.flatMap((pile) => pile.cards.map((card) => card.id)).sort();
}

function expectValidInitialState(game: GameDefinition, state: GameState): void {
  const expectedCards = game.id === 'bowling' ? 40 : game.decks * 52;
  const cards = state.piles.flatMap((pile) => pile.cards);
  const pileIds = state.piles.map((pile) => pile.id);
  const ids = cards.map((card) => card.id);

  expect(state.moves, game.id).toBe(0);
  expect(state.won, game.id).toBe(false);
  expect(new Set(pileIds).size, `${game.id}: duplicate pile IDs`).toBe(pileIds.length);
  expect(cards, game.id).toHaveLength(expectedCards);
  expect(new Set(ids).size, `${game.id}: duplicate card IDs`).toBe(ids.length);
  expect(game.checkWin(state), game.id).toBe(false);

  for (const card of cards) {
    expect(card.rank, `${game.id}: invalid rank for ${card.id}`).toBeGreaterThanOrEqual(1);
    expect(card.rank, `${game.id}: invalid rank for ${card.id}`).toBeLessThanOrEqual(13);
    expect(['spades', 'hearts', 'diamonds', 'clubs'] as Card['suit'][]).toContain(card.suit);
    expect(card.deckIndex, `${game.id}: invalid deck index for ${card.id}`).toBeGreaterThanOrEqual(0);
    expect(card.deckIndex, `${game.id}: invalid deck index for ${card.id}`).toBeLessThan(game.decks);
  }
}

function findFirstLegalMove(game: GameDefinition, state: GameState) {
  for (const source of state.piles) {
    for (let cardIndex = 0; cardIndex < source.cards.length; cardIndex++) {
      if (!game.canDrag(state, source.id, cardIndex)) continue;
      for (const target of state.piles) {
        if (game.canDrop(state, source.id, cardIndex, target.id)) {
          return { sourcePileId: source.id, cardIndex, targetPileId: target.id };
        }
      }
    }
  }
  return null;
}

describe('Game engine reliability across the complete collection', () => {
  it.each(games)('%s starts with a complete, internally consistent deal', (_id, game) => {
    const state = game.setup();
    expectValidInitialState(game, state);
  });

  it.each(games)('%s preserves every card when its first legal move is applied', (_id, game) => {
    const state = game.setup();
    const before = cardIds(state);
    const originalSnapshot = JSON.stringify(state);
    const move = findFirstLegalMove(game, state);

    if (move) {
      const result = game.onDrop(
        state,
        move.sourcePileId,
        move.cardIndex,
        move.targetPileId
      );

      expect(result.moved, game.id).toBe(true);
      expect(result.piles.flatMap((pile) => pile.cards.map((card) => card.id)).sort()).toEqual(before);
      expect(JSON.stringify(state), `${game.id}: onDrop mutated its input state`).toBe(originalSnapshot);
      expect(new Set(result.piles.map((pile) => pile.id)).size, game.id).toBe(result.piles.length);
    } else {
      // Some variants can begin in a deal with no immediately available drag move.
      expect(state.piles.length, game.id).toBeGreaterThan(0);
    }
  });

  it.each(games)('%s does not mutate its deal when a move is rejected', (_id, game) => {
    const state = game.setup();
    const originalSnapshot = JSON.stringify(state);
    const firstPile = state.piles[0];

    const result = game.onDrop(state, firstPile.id, -1, firstPile.id);

    expect(result.moved, game.id).toBe(false);
    expect(JSON.stringify(state), `${game.id}: rejected move mutated its input state`).toBe(originalSnapshot);
  });

  it.each(games)('%s preserves its cards when stock interactions are attempted', (_id, game) => {
    const state = game.setup();
    const before = cardIds(state);
    const originalSnapshot = JSON.stringify(state);

    for (const stock of state.piles.filter((pile) => pile.type === 'stock' && pile.cards.length > 0)) {
      game.onCardClick(state, stock.id, stock.cards.length - 1, false);
    }

    expect(cardIds(state), game.id).toEqual(before);
    expect(JSON.stringify(state), `${game.id}: stock interaction mutated its input state`).toBe(originalSnapshot);
  });
});
