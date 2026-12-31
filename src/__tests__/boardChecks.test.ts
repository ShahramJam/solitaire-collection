import { describe, expect, it } from 'vitest';
import { klondikeGame } from '../games/klondike';
import type { Card, GameState } from '../types';
import { checkCanAutoComplete, findNextHintMove } from '../utils/boardChecks';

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
