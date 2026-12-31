import { describe, expect, it } from 'vitest';
import {
  advanceBowlingRoll,
  bowlingSolitaireGame,
  type BowlingCustomState,
} from '../games/bowlingSolitaire';
import type { Card, GameState, MoveResult, Pile } from '../types';

type BowlingResult = MoveResult & { custom?: Record<string, unknown> };

const makeCard = (
  id: string,
  suit: Card['suit'],
  rank: Card['rank'],
  faceUp = true
): Card => ({
  id,
  suit,
  rank,
  faceUp,
  deckIndex: 0,
});

function clickBowling(state: GameState, pileId: string): GameState {
  const res = bowlingSolitaireGame.onCardClick(state, pileId, 0, false) as BowlingResult;
  return {
    ...state,
    piles: res.piles,
    custom: res.custom ?? state.custom,
  };
}

function buildRiggedStrikeBoard(baseState: GameState): GameState {
  const piles: Pile[] = baseState.piles.map((p) => {
    if (p.type === 'pin') {
      return { ...p, cards: Array.of(makeCard(`${p.id}-ten`, 'spades', 10, true)) };
    }
    if (p.id.startsWith('ball-')) {
      return {
        ...p,
        cards: Array.of(
          makeCard(`${p.id}-b1`, 'hearts', 10, true),
          makeCard(`${p.id}-b2`, 'diamonds', 10, true)
        ),
      };
    }
    return p;
  });

  return { ...baseState, piles };
}

function clearNinePinsOnCurrentBall(state: GameState): GameState {
  let s = buildRiggedStrikeBoard(state);

  for (const id of Array.of('pin-0', 'pin-1', 'pin-2')) s = clickBowling(s, id);
  s = clickBowling(s, 'ball-0');

  for (const id of Array.of('pin-3', 'pin-4', 'pin-5')) s = clickBowling(s, id);
  s = clickBowling(s, 'ball-1');

  for (const id of Array.of('pin-6', 'pin-7', 'pin-8')) s = clickBowling(s, id);
  s = clickBowling(s, 'ball-2');

  return s;
}

describe('Bowling Solitaire 10-Frame Scoring & Mechanics', () => {
  it('simulates a full 10-frame game with spares and verifies cumulative ten-pin scoring', () => {
    let state = bowlingSolitaireGame.setup();

    for (let frame = 1; frame <= 9; frame++) {
      state = clearNinePinsOnCurrentBall(state);
      state = advanceBowlingRoll(state);
      state = clickBowling(state, 'pin-9');
      state = clickBowling(state, 'ball-0');
      state = advanceBowlingRoll(state);
    }

    state = clearNinePinsOnCurrentBall(state);
    state = advanceBowlingRoll(state);
    state = clickBowling(state, 'pin-9');
    state = clickBowling(state, 'ball-0');
    state = advanceBowlingRoll(state);

    state = clearNinePinsOnCurrentBall(state);
    state = advanceBowlingRoll(state);

    const custom = state.custom as unknown as BowlingCustomState;
    expect(state.won).toBe(true);
    expect(custom.gameOver).toBe(true);
    expect(custom.frames.at(9)?.cumulativeScore).toBe(190);
  });

  it('provides clear feedback messages when non-adjacent pins or mismatched Ball cards are clicked', () => {
    let state = bowlingSolitaireGame.setup();

    const piles = state.piles.map((p) => {
      if (p.id === 'pin-0') return { ...p, cards: Array.of(makeCard('p0', 'spades', 4)) };
      if (p.id === 'pin-6') return { ...p, cards: Array.of(makeCard('p6', 'hearts', 3)) };
      if (p.id === 'ball-0') return { ...p, cards: Array.of(makeCard('b0', 'clubs', 7)) };
      return p;
    });
    state = { ...state, piles };

    state = clickBowling(state, 'pin-0');
    state = clickBowling(state, 'pin-6');

    const afterWarning = state.custom as unknown as BowlingCustomState;
    expect(afterWarning.statusMessage).toContain('do not touch');

    state = clickBowling(state, 'ball-0');
    const afterShotAttempt = state.custom as unknown as BowlingCustomState;
    expect(afterShotAttempt.statusMessage).toContain('must touch each other');
  });
});
