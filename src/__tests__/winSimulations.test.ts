import { describe, expect, it } from 'vitest';
import { accordionGame } from '../games/accordion';
import { doubleCanfieldGame } from '../games/doubleCanfield';
import { spiderGame } from '../games/spider';
import type { Card, GameState, Pile } from '../types';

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

describe('End-to-End Win Simulations (Spider, Double Canfield, Accordion)', () => {
  it('Spider Solitaire auto-clears the 8th completed King-to-Ace suit run and triggers victory', () => {
    const base = spiderGame.setup();

    // Pre-fill 7 foundations with 13 cards each (91 cards)
    const foundations: Pile[] = Array.from({ length: 8 }, (_, idx) => ({
      id: `foundation-${idx}`,
      type: 'foundation',
      cards:
        idx < 7
          ? Array.from({ length: 13 }, (__, r) =>
              makeCard(`f-${idx}-${r}`, 'spades', (13 - r) as Card['rank'], true)
            )
          : new Array<Card>(),
    }));

    // Place King..2 of hearts in tableau-0, and Ace of hearts in tableau-1
    const kToTwo = Array.from({ length: 12 }, (_, idx) =>
      makeCard(`h-${idx}`, 'hearts', (13 - idx) as Card['rank'], true, 1)
    );
    const aceHearts = Array.of(makeCard('h-ace', 'hearts', 1, true, 1));

    const tableaus: Pile[] = Array.from({ length: 10 }, (_, idx) => ({
      id: `tableau-${idx}`,
      type: 'tableau',
      cards: idx === 0 ? kToTwo : idx === 1 ? aceHearts : new Array<Card>(),
    }));

    const state: GameState = {
      ...base,
      piles: Array.of(
        { id: 'stock', type: 'stock', cards: new Array<Card>() },
        ...foundations,
        ...tableaus
      ),
    };

    expect(spiderGame.checkWin(state)).toBe(false);

    // Drop Ace of hearts onto King..2 of hearts -> completes 13-card run -> auto-clears to foundation-7 -> 104 cards!
    const res = spiderGame.onDrop(state, 'tableau-1', 0, 'tableau-0');
    expect(res.moved).toBe(true);

    const nextState: GameState = { ...state, piles: res.piles };
    expect(spiderGame.checkWin(nextState)).toBe(true);
  });

  it('Double Canfield wraps King -> Ace -> 2 on foundations and wins at 104 cards', () => {
    const base = doubleCanfieldGame.setup();

    // Base rank is 7 (rank 7 -> 8 -> ... -> 13 -> 1 -> 2 -> 3 -> 4 -> 5 -> 6)
    // Pre-fill 7 foundations with 13 cards each (91 cards) and foundation-7 with 12 cards (7..13, 1..5), waiting for 6 of spades
    const buildFoundationRun = (prefix: string, count: number): Card[] => {
      const order = Array.of<Card['rank']>(7, 8, 9, 10, 11, 12, 13, 1, 2, 3, 4, 5, 6);
      return order
        .slice(0, count)
        .map((rank, i) => makeCard(`${prefix}-${i}`, 'spades', rank, true));
    };

    const foundations: Pile[] = Array.from({ length: 8 }, (_, idx) => ({
      id: `foundation-${idx}`,
      type: 'foundation',
      cards: buildFoundationRun(`cf-${idx}`, idx < 7 ? 13 : 12),
    }));

    const state: GameState = {
      ...base,
      custom: { baseRank: 7 },
      piles: Array.of(
        { id: 'stock', type: 'stock', cards: new Array<Card>() },
        { id: 'waste', type: 'waste', cards: new Array<Card>() },
        { id: 'reserve', type: 'reserve', cards: new Array<Card>() },
        ...foundations,
        {
          id: 'tableau-0',
          type: 'tableau',
          cards: Array.of(makeCard('final-six', 'spades', 6, true, 1)),
        }
      ),
    };

    expect(doubleCanfieldGame.checkWin(state)).toBe(false);

    const res = doubleCanfieldGame.onDrop(state, 'tableau-0', 0, 'foundation-7');
    expect(res.moved).toBe(true);

    const nextState: GameState = { ...state, piles: res.piles };
    expect(doubleCanfieldGame.checkWin(nextState)).toBe(true);
  });

   it('Accordion wins when all 52 cards collapse into 1 single pile', () => {
    const fiftyOneCards: Card[] = Array.from({ length: 51 }, (_, idx) =>
      makeCard(`ac-${idx}`, 'diamonds', ((idx % 13) + 1) as Card['rank'])
    );

    const state: GameState = {
      moves: 50,
      won: false,
      piles: Array.of(
        { id: 'row-0', type: 'row', cards: fiftyOneCards },
        { id: 'row-1', type: 'row', cards: Array.of(makeCard('ac-51', 'diamonds', 12)) }
      ),
    };

    expect(accordionGame.checkWin(state)).toBe(false);

    const res = accordionGame.onDrop(state, 'row-1', 0, 'row-0');
    expect(res.moved).toBe(true);

    const nextState: GameState = { ...state, piles: res.piles };
    expect(nextState.piles).toHaveLength(1);
    expect(nextState.piles.at(0)?.cards).toHaveLength(52);
    expect(accordionGame.checkWin(nextState)).toBe(true);
  });

});
