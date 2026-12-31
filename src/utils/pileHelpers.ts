import type { GameState, Pile } from '../types';

export function clonePiles(piles: Pile[]): Pile[] {
  return piles.map((pile) => ({
    ...pile,
    cards: pile.cards.map((card) => ({ ...card })),
  }));
}

export function cloneGameStateSnapshot(state: GameState): GameState {
  return {
    ...state,
    piles: clonePiles(state.piles),
    custom: state.custom ? structuredClone(state.custom) : undefined,
  };
}
