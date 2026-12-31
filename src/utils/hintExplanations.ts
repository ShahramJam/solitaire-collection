import type { GameDefinition, GameState } from '../types';
import { rankLabel } from '../types';
import type { HintMove } from './boardChecks';

export function explainHintMove(game: GameDefinition, state: GameState, move: HintMove): string {
  const source = state.piles.find((pile) => pile.id === move.sourcePileId);
  const target = state.piles.find((pile) => pile.id === move.targetPileId);
  const card = source?.cards[move.cardIndex];

  if (!source || !target || !card) return 'Try the highlighted move to keep the game moving.';
  if (source.type === 'stock') {
    return source.cards.length > 0
      ? 'Turn over the next stock card to reveal another option.'
      : 'Recycle the stock to look for cards you can use.';
  }

  const cardName = `${rankLabel(card.rank)} of ${card.suit}`;
  if (target.type === 'foundation') {
    return `Move the ${cardName} to a foundation to build a completed suit.`;
  }
  if (source.type === 'tableau' && source.cards.slice(0, move.cardIndex).some((item) => !item.faceUp)) {
    return `Move the ${cardName} to uncover a face-down card and reveal more of the tableau.`;
  }
  if (target.cards.length === 0) {
    return `Move the ${cardName} to the empty ${target.label ?? target.type} space to open up the board.`;
  }
  if (game.id.includes('spider')) {
    return `Move the ${cardName} onto the highlighted pile to build a descending sequence.`;
  }
  if (target.type === 'freecell' || target.type === 'reserve' || target.type === 'pin') {
    return `Move the ${cardName} into the available holding space to free up the tableau.`;
  }
  return `Move the ${cardName} onto the highlighted pile to create a useful sequence.`;
}
