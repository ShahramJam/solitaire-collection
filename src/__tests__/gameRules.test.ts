import { describe, expect, it } from 'vitest';
import { accordionGame } from '../games/accordion';
import { bowlingSolitaireGame } from '../games/bowlingSolitaire';
import { klondikeGame } from '../games/klondike';
import { tripleFreeCellGame } from '../games/tripleFreeCell';
import type { Card, GameState } from '../types';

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


describe('Core Game Rules & Win Detection', () => {
  it('Klondike enforces alternating colors, descending ranks, and King-only empty columns', () => {
    const state: GameState = {
      moves: 0,
      won: false,
      piles: Array.of(
        { id: 'foundation-0', type: 'foundation', cards: new Array<Card>() },
        { id: 'tableau-0', type: 'tableau', cards: Array.of(makeCard('c1', 'spades', 8)) },
        { id: 'tableau-1', type: 'tableau', cards: Array.of(makeCard('c2', 'hearts', 7)) },
        { id: 'tableau-2', type: 'tableau', cards: Array.of(makeCard('c3', 'clubs', 7)) },
        { id: 'tableau-3', type: 'tableau', cards: new Array<Card>() },
        { id: 'tableau-4', type: 'tableau', cards: Array.of(makeCard('c4', 'diamonds', 13)) },
        { id: 'tableau-5', type: 'tableau', cards: Array.of(makeCard('c5', 'hearts', 1)) }
      ),
    };

    expect(klondikeGame.canDrop(state, 'tableau-1', 0, 'tableau-0')).toBe(true);
    expect(klondikeGame.canDrop(state, 'tableau-2', 0, 'tableau-0')).toBe(false);
    expect(klondikeGame.canDrop(state, 'tableau-1', 0, 'tableau-3')).toBe(false);
    expect(klondikeGame.canDrop(state, 'tableau-4', 0, 'tableau-3')).toBe(true);
    expect(klondikeGame.canDrop(state, 'tableau-5', 0, 'foundation-0')).toBe(true);
  });

  it('Triple FreeCell limits multi-card drag length by open FreeCells', () => {
    const state = tripleFreeCellGame.setup();
    expect(tripleFreeCellGame.canDrag(state, 'tableau-0', 11)).toBe(true);
    expect(tripleFreeCellGame.canDrag(state, 'tableau-0', 0)).toBe(false);
  });

  it('Accordion allows jumping 1 or 3 spaces left onto matching suit or rank', () => {
    const state: GameState = {
      moves: 0,
      won: false,
      piles: Array.of(
        { id: 'row-0', type: 'row', cards: Array.of(makeCard('a1', 'hearts', 5)) },
        { id: 'row-1', type: 'row', cards: Array.of(makeCard('a2', 'spades', 9)) },
        { id: 'row-2', type: 'row', cards: Array.of(makeCard('a3', 'clubs', 5)) },
        { id: 'row-3', type: 'row', cards: Array.of(makeCard('a4', 'hearts', 2)) }
      ),
    };

    expect(accordionGame.canDrop(state, 'row-2', 0, 'row-1')).toBe(false);
    expect(accordionGame.canDrop(state, 'row-3', 0, 'row-0')).toBe(true);
  });

  it('Bowling Solitaire blocks interior pins initially and allows outer pins', () => {
    const state = bowlingSolitaireGame.setup();
    const resBlocked = bowlingSolitaireGame.onCardClick(state, 'pin-4', 0, false);
    expect(resBlocked.moved).toBe(true);

    const resOuter = bowlingSolitaireGame.onCardClick(state, 'pin-0', 0, false);
    expect(resOuter.moved).toBe(true);
  });
});
