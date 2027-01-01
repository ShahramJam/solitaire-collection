import type { GameDefinition, GameState } from './types';
import { findAvailableMoves } from './utils/boardChecks';

export interface DealQualityAssessment {
  totalCards: number;
  faceUpCards: number;
  hiddenCards: number;
  stockCards: number;
  emptyTableauColumns: number;
  legalBoardMoves: number;
  stockActions: number;
  status: 'playable' | 'stock-dependent' | 'no-immediate-move' | 'special-rules';
}

/**
 * Describes only the opening position's visible mobility. It is deliberately
 * not a solver and never labels a deal winnable or unwinnable.
 */
export function assessDealQuality(game: GameDefinition, state: GameState): DealQualityAssessment {
  const cards = state.piles.flatMap((pile) => pile.cards);
  const moves = game.id === 'bowling' ? [] : findAvailableMoves(game, state);
  const legalBoardMoves = moves.filter((move) => move.sourcePileId !== move.targetPileId).length;
  const stockActions = moves.length - legalBoardMoves;
  const status = game.id === 'bowling'
    ? 'special-rules'
    : legalBoardMoves > 0
      ? 'playable'
      : stockActions > 0
        ? 'stock-dependent'
        : 'no-immediate-move';

  return {
    totalCards: cards.length,
    faceUpCards: cards.filter((card) => card.faceUp).length,
    hiddenCards: cards.filter((card) => !card.faceUp).length,
    stockCards: state.piles.filter((pile) => pile.type === 'stock').reduce((total, pile) => total + pile.cards.length, 0),
    emptyTableauColumns: state.piles.filter((pile) => pile.type === 'tableau' && pile.cards.length === 0).length,
    legalBoardMoves,
    stockActions,
    status,
  };
}
