import type { GameDefinition, GameState } from '../types';

export interface HintMove {
  sourcePileId: string;
  cardIndex: number;
  targetPileId: string;
}

const NO_AUTO_COMPLETE_GAMES = new Set(['spider', 'big-spider', 'double-canfield']);

export function findNextHintMove(game: GameDefinition, state: GameState): HintMove | null {
  if (state.won || game.layoutMode === 'pyramid') return null;

  // 1. Prioritize moving exposed cards up to a Foundation
  for (const sourcePile of state.piles) {
    if (sourcePile.type === 'foundation' || sourcePile.cards.length === 0) continue;
    const topIdx = sourcePile.cards.length - 1;
    if (!game.canDrag(state, sourcePile.id, topIdx)) continue;

    for (const targetPile of state.piles) {
      if (targetPile.type !== 'foundation') continue;
      if (game.canDrop(state, sourcePile.id, topIdx, targetPile.id)) {
        return { sourcePileId: sourcePile.id, cardIndex: topIdx, targetPileId: targetPile.id };
      }
    }
  }

  // 2. Check moves to Tableau, FreeCell, or Wrapping Row piles
  for (const sourcePile of state.piles) {
    if (sourcePile.type === 'foundation') continue;
    for (let cardIndex = 0; cardIndex < sourcePile.cards.length; cardIndex++) {
      if (!game.canDrag(state, sourcePile.id, cardIndex)) continue;
      for (const targetPile of state.piles) {
        if (sourcePile.id === targetPile.id || targetPile.type === 'foundation') continue;
        // Skip pointless move of a whole column into an empty column
        if (
          cardIndex === 0 &&
          sourcePile.type === 'tableau' &&
          targetPile.type === 'tableau' &&
          targetPile.cards.length === 0
        ) {
          continue;
        }
        if (game.canDrop(state, sourcePile.id, cardIndex, targetPile.id)) {
          return { sourcePileId: sourcePile.id, cardIndex, targetPileId: targetPile.id };
        }
      }
    }
  }

  // 3. Suggest clicking or redealing any Stock pile
  for (const stock of state.piles.filter((p) => p.type === 'stock')) {
    if (stock.cards.length > 0) {
      const topIdx = stock.cards.length - 1;
      if (game.onCardClick(state, stock.id, topIdx, false).moved) {
        return { sourcePileId: stock.id, cardIndex: topIdx, targetPileId: stock.id };
      }
    } else if (game.onEmptyPileClick?.(state, stock.id).moved) {
      return { sourcePileId: stock.id, cardIndex: 0, targetPileId: stock.id };
    }
  }

  return null;
}

export function checkHasAnyMoves(game: GameDefinition, state: GameState): boolean {
  if (state.won || game.layoutMode === 'pyramid') return true;
  if (findNextHintMove(game, state) !== null) return true;

  // Fallback check including full-column shifts if no other move exists
  for (const sourcePile of state.piles) {
    if (sourcePile.type === 'foundation') continue;
    for (let cardIndex = 0; cardIndex < sourcePile.cards.length; cardIndex++) {
      if (!game.canDrag(state, sourcePile.id, cardIndex)) continue;
      for (const targetPile of state.piles) {
        if (sourcePile.id === targetPile.id) continue;
        if (game.canDrop(state, sourcePile.id, cardIndex, targetPile.id)) return true;
      }
    }
  }
  return false;
}

export function checkCanAutoComplete(game: GameDefinition, state: GameState): boolean {
  if (state.won || game.layoutMode !== 'columns') return false;
  if (NO_AUTO_COMPLETE_GAMES.has(game.id)) return false;

  const foundations = state.piles.filter((p) => p.type === 'foundation');
  if (foundations.length === 0) return false;

  for (const pile of state.piles) {
    if (Array.of('stock', 'waste', 'reserve').includes(pile.type) && pile.cards.length > 0) {
      return false;
    }
    if (pile.type === 'tableau') {
      for (let i = 0; i < pile.cards.length; i++) {
        if (!pile.cards[i].faceUp) return false;
        if (i > 0 && pile.cards[i].rank > pile.cards[i - 1].rank) return false;
      }
    }
  }

  return state.piles.some((pile) => pile.type !== 'foundation' && pile.cards.length > 0);
}
