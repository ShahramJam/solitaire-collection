import { describe, expect, it } from 'vitest';
import { klondikeGame } from '../games/klondike';
import type { Card, GameState } from '../types';
import { findNextHintMove } from '../utils/boardChecks';
import { explainHintMove } from '../utils/hintExplanations';

const ace: Card = {
  id: 'ace-spades',
  suit: 'spades',
  rank: 1,
  deckIndex: 0,
  faceUp: true,
};

describe('Hint explanations', () => {
  it('explains why an exposed Ace should move to a foundation', () => {
    const state: GameState = {
      moves: 0,
      won: false,
      piles: [
        { id: 'foundation-0', type: 'foundation', cards: [] },
        { id: 'tableau-0', type: 'tableau', cards: [ace] },
      ],
    };

    const hint = findNextHintMove(klondikeGame, state);
    expect(hint).not.toBeNull();
    expect(explainHintMove(klondikeGame, state, hint!)).toContain('foundation');
    expect(explainHintMove(klondikeGame, state, hint!)).toContain('A of spades');
  });

  it('provides a safe fallback when a hint no longer matches the board', () => {
    const state: GameState = { moves: 0, won: false, piles: [] };
    expect(explainHintMove(klondikeGame, state, {
      sourcePileId: 'missing-source',
      cardIndex: 0,
      targetPileId: 'missing-target',
    })).toContain('highlighted move');
  });
});
