import type { GameDefinition, GameState, Pile } from '../types';
import { isRed } from '../types';

export interface HintMove {
  sourcePileId: string;
  cardIndex: number;
  targetPileId: string;
}

const NO_AUTO_COMPLETE_GAMES = new Set(['spider', 'big-spider', 'double-canfield']);

function isSameSuitSequence(pile: Pile, startIndex: number): boolean {
  for (let i = startIndex; i < pile.cards.length - 1; i++) {
    const curr = pile.cards[i];
    const next = pile.cards[i + 1];
    if (!curr.faceUp || !next.faceUp) return false;
    if (curr.suit !== next.suit || next.rank !== curr.rank - 1) return false;
  }
  return true;
}

function isAlternatingSequence(pile: Pile, startIndex: number): boolean {
  for (let i = startIndex; i < pile.cards.length - 1; i++) {
    const curr = pile.cards[i];
    const next = pile.cards[i + 1];
    if (!curr.faceUp || !next.faceUp) return false;
    if (isRed(curr.suit) === isRed(next.suit) || next.rank !== curr.rank - 1) return false;
  }
  return true;
}

function isPointlessTableauShift(
  game: GameDefinition,
  _state: GameState,
  sourcePile: Pile,
  cardIndex: number,
  targetPile: Pile
): boolean {
  if (sourcePile.type !== 'tableau' || targetPile.type !== 'tableau') return false;

  const movingCard = sourcePile.cards[cardIndex];
  if (!movingCard) return false;

  // Moving an entire column into an empty column does nothing.
  if (cardIndex === 0 && targetPile.cards.length === 0) return true;

  // In Spider/Spider-like games, moving a King or a same-suit run onto an empty column
  // when there's no hidden card beneath it is just churning.
  const hasHiddenBelow = sourcePile.cards.slice(0, cardIndex).some((c) => !c.faceUp);
  if (targetPile.cards.length === 0 && !hasHiddenBelow) {
    if (game.id.includes('spider')) return true;
    if (movingCard.rank === 13 && cardIndex === 0) return true;
  }

  // If movingCard is already validly stacked on a card directly beneath it,
  // check whether shifting it to targetPile actually uncovers anything or improves structure.
  if (cardIndex > 0) {
    const below = sourcePile.cards[cardIndex - 1];
    const alreadyBondedKlondike =
      below.faceUp &&
      isRed(below.suit) !== isRed(movingCard.suit) &&
      below.rank === movingCard.rank + 1 &&
      isAlternatingSequence(sourcePile, cardIndex);

    const alreadyBondedSpider =
      below.faceUp &&
      below.suit === movingCard.suit &&
      below.rank === movingCard.rank + 1 &&
      isSameSuitSequence(sourcePile, cardIndex);

    if ((alreadyBondedKlondike || alreadyBondedSpider) && !hasHiddenBelow) {
      // Only allow if it merges into a same-suit run in Spider or empties a column for a real purpose.
      if (targetPile.cards.length > 0) {
        const targetTop = targetPile.cards[targetPile.cards.length - 1];
        if (game.id.includes('spider') && targetTop.suit === movingCard.suit) {
          return false;
        }
      }
      return true;
    }
  }

  // Avoid lateral moves between two equally-ranked cards when both are already on valid parents
  // and neither exposes a face-down card.
  if (!hasHiddenBelow && targetPile.cards.length > 0) {
    const targetTop = targetPile.cards[targetPile.cards.length - 1];
    if (
      cardIndex > 0 &&
      sourcePile.cards[cardIndex - 1].faceUp &&
      targetPile.cards.length > 1 &&
      targetPile.cards[targetPile.cards.length - 2].faceUp &&
      sourcePile.cards[cardIndex - 1].rank === targetPile.cards[targetPile.cards.length - 2].rank &&
      isRed(sourcePile.cards[cardIndex - 1].suit) === isRed(targetPile.cards[targetPile.cards.length - 2].suit) &&
      sourcePile.cards[cardIndex - 1].rank === targetTop.rank + 1
    ) {
      return true;
    }
  }

  return false;
}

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

  // 2. Prioritize productive tableau moves (ones that expose a face-down card or clear a column)
  for (const sourcePile of state.piles) {
    if (sourcePile.type !== 'tableau') continue;
    for (let cardIndex = 0; cardIndex < sourcePile.cards.length; cardIndex++) {
      if (!game.canDrag(state, sourcePile.id, cardIndex)) continue;
      const exposesFaceDown = cardIndex > 0 && !sourcePile.cards[cardIndex - 1].faceUp;
      if (!exposesFaceDown) continue;

      for (const targetPile of state.piles) {
        if (sourcePile.id === targetPile.id || targetPile.type === 'foundation') continue;
        if (isPointlessTableauShift(game, state, sourcePile, cardIndex, targetPile)) continue;
        if (game.canDrop(state, sourcePile.id, cardIndex, targetPile.id)) {
          return { sourcePileId: sourcePile.id, cardIndex, targetPileId: targetPile.id };
        }
      }
    }
  }

  // 3. Check remaining moves to Tableau, FreeCell, or Wrapping Row piles (skipping redundant shifts)
  for (const sourcePile of state.piles) {
    if (sourcePile.type === 'foundation') continue;
    for (let cardIndex = 0; cardIndex < sourcePile.cards.length; cardIndex++) {
      if (!game.canDrag(state, sourcePile.id, cardIndex)) continue;
      for (const targetPile of state.piles) {
        if (sourcePile.id === targetPile.id || targetPile.type === 'foundation') continue;
        if (isPointlessTableauShift(game, state, sourcePile, cardIndex, targetPile)) continue;
        if (game.canDrop(state, sourcePile.id, cardIndex, targetPile.id)) {
          return { sourcePileId: sourcePile.id, cardIndex, targetPileId: targetPile.id };
        }
      }
    }
  }

  // 4. Suggest clicking or redealing any Stock pile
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

export function findAvailableMoves(game: GameDefinition, state: GameState): HintMove[] {
  if (state.won || game.layoutMode === 'pyramid') return [];
  const moves: HintMove[] = [];
  for (const sourcePile of state.piles) {
    if (sourcePile.type === 'foundation') continue;
    for (let cardIndex = 0; cardIndex < sourcePile.cards.length; cardIndex++) {
      if (!game.canDrag(state, sourcePile.id, cardIndex)) continue;
      for (const targetPile of state.piles) {
        if (sourcePile.id === targetPile.id) continue;
        if (isPointlessTableauShift(game, state, sourcePile, cardIndex, targetPile)) continue;
        if (game.canDrop(state, sourcePile.id, cardIndex, targetPile.id)) {
          moves.push({ sourcePileId: sourcePile.id, cardIndex, targetPileId: targetPile.id });
        }
      }
    }
  }
  for (const stock of state.piles.filter((pile) => pile.type === 'stock')) {
    const topIndex = stock.cards.length - 1;
    if (topIndex >= 0 && game.onCardClick(state, stock.id, topIndex, false).moved) {
      moves.push({ sourcePileId: stock.id, cardIndex: topIndex, targetPileId: stock.id });
    } else if (topIndex < 0 && game.onEmptyPileClick?.(state, stock.id).moved) {
      moves.push({ sourcePileId: stock.id, cardIndex: 0, targetPileId: stock.id });
    }
  }
  return moves;
}
/**
 * Rank legal moves by practical recovery value. This is guidance, not a
 * solvability proof: uncovering hidden cards and opening columns are preferred
 * over routine transfers, while foundation and stock actions remain useful.
 */
export function findBestHintMove(game: GameDefinition, state: GameState): HintMove | null {
  const moves = findAvailableMoves(game, state);
  if (moves.length === 0) return null;

  const score = (move: HintMove): number => {
    const source = state.piles.find((pile) => pile.id === move.sourcePileId);
    const target = state.piles.find((pile) => pile.id === move.targetPileId);
    const card = source?.cards[move.cardIndex];
    if (!source || !target || !card) return -1000;
    if (source.type === 'stock') return 35;
    if (target.type === 'foundation') return 75;
    const uncoversHidden = source.type === 'tableau' && move.cardIndex > 0 && !source.cards[move.cardIndex - 1].faceUp;
    if (uncoversHidden) return 100;
    if (target.type === 'tableau' && target.cards.length === 0) return 65;
    if (target.type === 'freecell' || target.type === 'reserve' || target.type === 'pin') return 45;
    if (game.id.includes('spider') && target.type === 'tableau') {
      const top = target.cards.at(-1);
      return top?.suit === card.suit ? 60 : 30;
    }
    return 25;
  };
  return moves.reduce((best, move) => score(move) > score(best) ? move : best, moves[0]);
}

/**
 * Conservative foundation automation: rank-one cards are always safe; higher
 * cards wait until both opposite-colour foundations have reached rank - 1.
 */
export function findSafeFoundationMove(game: GameDefinition, state: GameState): HintMove | null {
  if (state.won || game.layoutMode !== 'columns') return null;
  const foundations = state.piles.filter((pile) => pile.type === 'foundation');
  for (const source of state.piles) {
    if (!['tableau', 'freecell', 'reserve'].includes(source.type) || source.cards.length === 0) continue;
    const cardIndex = source.cards.length - 1;
    const card = source.cards[cardIndex];
    if (!card.faceUp || !game.canDrag(state, source.id, cardIndex)) continue;
    if (card.rank > 1) {
      const oppositeSuits = isRed(card.suit) ? ['spades', 'clubs'] : ['hearts', 'diamonds'];
      const safe = oppositeSuits.every((suit) => {
        const tops = foundations.filter((foundation) => foundation.cards.at(-1)?.suit === suit).map((foundation) => foundation.cards.at(-1)!.rank);
        return tops.length > 0 && Math.min(...tops) >= card.rank - 1;
      });
      if (!safe) continue;
    }
    for (const foundation of foundations) {
      if (game.canDrop(state, source.id, cardIndex, foundation.id)) return { sourcePileId: source.id, cardIndex, targetPileId: foundation.id };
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
