import { describe, expect, it } from 'vitest';
import { klondikeGame } from '../games/klondike';
import type { Card, GameState } from '../types';
import { checkCanAutoComplete, findAvailableMoves, findNextHintMove } from '../utils/boardChecks';

const makeCard = (
  id: string,
  suit: Card['suit'],
  rank: Card['rank'],
  faceUp = true,
  deckIndex: Card['deckIndex'] = 0
): Card => ({
  id,
  suit,
  rank,
  faceUp,
  deckIndex,
});



describe('Board Checks (Hints & Auto-Complete)', () => {
  it('prioritizes Ace-to-Foundation moves in findNextHintMove', () => {
    const state: GameState = {
      moves: 0,
      won: false,
      piles: Array.of(
        { id: 'foundation-0', type: 'foundation', cards: new Array<Card>() },
        { id: 'tableau-0', type: 'tableau', cards: Array.of(makeCard('ace', 'spades', 1)) }
      ),
    };

    const hint = findNextHintMove(klondikeGame, state);
    expect(hint).toEqual({
      sourcePileId: 'tableau-0',
      cardIndex: 0,
      targetPileId: 'foundation-0',
    });
  });

  it('returns legal card moves and actionable stock moves without mutating the deal', () => {
    const state = klondikeGame.setup(42);
    const before = JSON.stringify(state);
    const moves = findAvailableMoves(klondikeGame, state);
    expect(moves.length).toBeGreaterThan(0);
    for (const move of moves) {
      const source = state.piles.find((pile) => pile.id === move.sourcePileId)!;
      if (source.type === 'stock') {
        expect(klondikeGame.onCardClick(state, source.id, move.cardIndex, false).moved).toBe(true);
      } else {
        expect(klondikeGame.canDrop(state, move.sourcePileId, move.cardIndex, move.targetPileId)).toBe(true);
      }
    }
    expect(JSON.stringify(state)).toBe(before);
  });

  it('does not report moves for a completed deal', () => {
    const state: GameState = { moves: 0, won: true, piles: [] };
    expect(findAvailableMoves(klondikeGame, state)).toEqual([]);
  });

  it('enables Auto-Complete only when Stock/Waste are empty and all columns are face-up & sorted', () => {
    const unsorted: GameState = {
      moves: 0,
      won: false,
      piles: Array.of(
        { id: 'foundation-0', type: 'foundation', cards: new Array<Card>() },
        { id: 'tableau-0', type: 'tableau', cards: Array.of(makeCard('c1', 'spades', 4), makeCard('c2', 'hearts', 9)) }
      ),
    };
    expect(checkCanAutoComplete(klondikeGame, unsorted)).toBe(false);

    const sorted: GameState = {
      moves: 0,
      won: false,
      piles: Array.of(
        { id: 'foundation-0', type: 'foundation', cards: new Array<Card>() },
        { id: 'tableau-0', type: 'tableau', cards: Array.of(makeCard('c2', 'hearts', 9), makeCard('c1', 'spades', 4)) }
      ),
    };
    expect(checkCanAutoComplete(klondikeGame, sorted)).toBe(true);
  });
});
