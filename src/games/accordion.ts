import {
  createMultiDeck,
  createSeededRandom,
  type GameDefinition,
  type GameState,
  type MoveResult,
  type Pile,
} from '../types';

function clonePiles(piles: Pile[]): Pile[] {
  return piles.map((p) => ({
    ...p,
    cards: p.cards.map((c) => ({ ...c })),
  }));
}

function reindexRowPiles(piles: Pile[]): Pile[] {
  return piles.map((p, idx) => ({
    ...p,
    id: `row-${idx}`,
    col: idx,
  }));
}

export const accordionGame: GameDefinition = {
  id: 'accordion',
  title: 'Accordion',
  decks: 1,
  description:
    'Lay all 52 cards in a continuous sequence and compress them leftward onto matching ranks or suits 1 or 3 spaces away until only one pile remains.',
  rules: {
    objective: 'Compress all 52 cards into a single pile.',
    setup:
      '1 Deck (52 cards). All 52 cards are dealt face-up into 52 individual single-card piles laid out in a continuous sequence from left to right.',
    gameplay: [
      'You may move the top card (and its entire pile) onto another pile to its LEFT that matches either its SUIT or its RANK.',
      'A pile can ONLY move onto the pile immediately to its left (1 space back) OR three positions to its left (3 spaces back).',
      'Whenever a pile moves, the empty space disappears and all piles to its right slide left to close the gap—creating new 1-space and 3-space neighbors.',
    ],
    emptySpaces:
      'There are never empty spaces in Accordion—piles automatically shift left to stay in an unbroken sequence.',
    stockAndRedeals:
      'No Stock or Foundations—all 52 cards are in play from the start. Use Undo to explore different compression paths!',
  },
  layoutMode: 'wrapping-row',
  maxColumns: 13,

  setup(seed?: number): GameState {
    const deck = createMultiDeck(1, true, seed === undefined ? Math.random : createSeededRandom(seed));
    const piles: Pile[] = deck.map((card, idx) => ({
      id: `row-${idx}`,
      type: 'row',
      cards: [card],
      col: idx,
    }));

    return {
      piles,
      moves: 0,
      won: false,
    };
  },

  canDrag(state: GameState, pileId: string, cardIndex: number): boolean {
    const pile = state.piles.find((p) => p.id === pileId);
    if (!pile || pile.type !== 'row' || pile.cards.length === 0) return false;
    return cardIndex === pile.cards.length - 1;
  },

  canDrop(
    state: GameState,
    sourcePileId: string,
    cardIndex: number,
    targetPileId: string
  ): boolean {
    if (sourcePileId === targetPileId) return false;
    const sourceIdx = state.piles.findIndex((p) => p.id === sourcePileId);
    const targetIdx = state.piles.findIndex((p) => p.id === targetPileId);
    if (sourceIdx === -1 || targetIdx === -1) return false;

    const source = state.piles[sourceIdx];
    const target = state.piles[targetIdx];
    if (source.type !== 'row' || target.type !== 'row') return false;
    if (cardIndex !== source.cards.length - 1) return false;

    const distance = sourceIdx - targetIdx;
    if (distance !== 1 && distance !== 3) return false;

    const sourceTop = source.cards[source.cards.length - 1];
    const targetTop = target.cards[target.cards.length - 1];
    if (!sourceTop || !targetTop) return false;

    return sourceTop.suit === targetTop.suit || sourceTop.rank === targetTop.rank;
  },

  onDrop(
    state: GameState,
    sourcePileId: string,
    cardIndex: number,
    targetPileId: string
  ): MoveResult {
    if (!this.canDrop(state, sourcePileId, cardIndex, targetPileId)) {
      return { piles: state.piles, moved: false };
    }

    const cloned = clonePiles(state.piles);
    const sourceIdx = cloned.findIndex((p) => p.id === sourcePileId);
    const targetIdx = cloned.findIndex((p) => p.id === targetPileId);
    if (sourceIdx === -1 || targetIdx === -1) {
      return { piles: state.piles, moved: false };
    }

    const sourcePile = cloned[sourceIdx];
    const targetPile = cloned[targetIdx];

    targetPile.cards.push(...sourcePile.cards);
    cloned.splice(sourceIdx, 1);
    const reindexed = reindexRowPiles(cloned);

    return { piles: reindexed, moved: true };
  },

  onCardClick(
    state: GameState,
    pileId: string,
    cardIndex: number,
    isDoubleClick = false
  ): MoveResult {
    if (isDoubleClick) {
      const idx = state.piles.findIndex((p) => p.id === pileId);
      if (idx >= 3) {
        const target3 = state.piles[idx - 3];
        if (this.canDrop(state, pileId, cardIndex, target3.id)) {
          return this.onDrop(state, pileId, cardIndex, target3.id);
        }
      }
      if (idx >= 1) {
        const target1 = state.piles[idx - 1];
        if (this.canDrop(state, pileId, cardIndex, target1.id)) {
          return this.onDrop(state, pileId, cardIndex, target1.id);
        }
      }
    }
    return { piles: state.piles, moved: false };
  },

  checkWin(state: GameState): boolean {
    const rowPiles = state.piles.filter((p) => p.type === 'row');
    return rowPiles.length === 1 && rowPiles[0].cards.length === 52;
  },
};
