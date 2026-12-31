import {
  createMultiDeck,
  isRed,
  type Card,
  type GameDefinition,
  type GameState,
  type MoveResult,
  type Pile,
  type Suit,
} from '../types';

function clonePiles(piles: Pile[]): Pile[] {
  return piles.map((p) => ({
    ...p,
    cards: p.cards.map((c) => ({ ...c })),
  }));
}

function isValidAlternatingRun(cards: Card[]): boolean {
  for (let i = 0; i < cards.length - 1; i++) {
    const upper = cards[i];
    const lower = cards[i + 1];
    if (isRed(upper.suit) === isRed(lower.suit) || lower.rank !== upper.rank - 1) {
      return false;
    }
  }
  return true;
}

function getMaxMovableCards(state: GameState, targetIsEmptyTableau: boolean): number {
  const emptyFreeCells = state.piles.filter(
    (p) => p.type === 'freecell' && p.cards.length === 0
  ).length;
  let emptyTableaus = state.piles.filter(
    (p) => p.type === 'tableau' && p.cards.length === 0
  ).length;

  if (targetIsEmptyTableau && emptyTableaus > 0) {
    emptyTableaus -= 1;
  }

  return (1 + emptyFreeCells) * Math.pow(2, emptyTableaus);
}

export const tripleFreeCellGame: GameDefinition = {
  id: 'triple-freecell',
  title: 'Triple FreeCell',
  decks: 3,
  description:
    'A massive 3-deck version of FreeCell (156 cards) featuring 12 foundation piles, 10 temporary free spaces, and 13 columns.',
  rules: {
    objective: 'Move all 156 cards to the 12 foundation piles, building up by suit from Ace to King.',
    setup:
      '3 Decks (156 cards). All 156 cards are dealt face-up across 13 tableau columns (12 cards per column). Ten empty Free Cells sit at the top-left.',
    gameplay: [
      'Stack cards on the tableau in descending order with alternating colors (e.g., red 9 on black 10).',
      'Use the 10 Free Cells to temporarily hold one card each while sorting stacks.',
      'You can drag multi-card alternating-color sequences at once when enough empty Free Cells and open tableau columns are available to move them one by one.',
    ],
    emptySpaces:
      'Any single card (or valid movable sequence) may be placed into an empty tableau column.',
    stockAndRedeals:
      'No Stock or Waste pile—all 156 cards are visible from the very first move.',
  },
  layoutMode: 'columns',
  maxColumns: 13,

  setup(): GameState {
    const deck = createMultiDeck(3, true);
    const piles: Pile[] = new Array<Pile>();

    // 10 Free Cells
    for (let fc = 0; fc < 10; fc++) {
      piles.push({
        id: `freecell-${fc}`,
        type: 'freecell',
        cards: new Array(),
        label: 'Free',
      });
    }

    // 12 Foundations (3 per suit)
    const suits = Array.of<Suit>('spades', 'hearts', 'diamonds', 'clubs');
    for (let d = 0; d < 3; d++) {
      suits.forEach((_s, idx) => {
        piles.push({
          id: `foundation-${d}-${idx}`,
          type: 'foundation',
          cards: new Array(),
          label: 'A',
        });
      });
    }

    // 13 Tableau Columns (156 / 13 = exactly 12 cards per column)
    for (let col = 0; col < 13; col++) {
      const colCards = deck.splice(0, 12);
      piles.push({
        id: `tableau-${col}`,
        type: 'tableau',
        cards: colCards,
      });
    }

    return {
      piles,
      moves: 0,
      won: false,
    };
  },

  canDrag(state: GameState, pileId: string, cardIndex: number): boolean {
    const pile = state.piles.find((p) => p.id === pileId);
    if (!pile) return false;
    const card = pile.cards.at(cardIndex);
    if (!card || !card.faceUp) return false;

    if (pile.type === 'freecell' || pile.type === 'foundation') {
      return cardIndex === pile.cards.length - 1;
    }

    if (pile.type === 'tableau') {
      const slice = pile.cards.slice(cardIndex);
      if (!isValidAlternatingRun(slice)) return false;
      const maxAllowable = getMaxMovableCards(state, false);
      return slice.length <= maxAllowable;
    }

    return false;
  },

  canDrop(
    state: GameState,
    sourcePileId: string,
    cardIndex: number,
    targetPileId: string
  ): boolean {
    if (sourcePileId === targetPileId) return false;
    const source = state.piles.find((p) => p.id === sourcePileId);
    const target = state.piles.find((p) => p.id === targetPileId);
    if (!source || !target) return false;

    const movingCards = source.cards.slice(cardIndex);
    const leadCard = movingCards.at(0);
    if (!leadCard || !leadCard.faceUp) return false;

    if (target.type === 'freecell') {
      return movingCards.length === 1 && target.cards.length === 0;
    }

    if (target.type === 'foundation') {
      if (movingCards.length !== 1) return false;
      if (target.cards.length === 0) {
        return leadCard.rank === 1;
      }
      const topTarget = target.cards[target.cards.length - 1];
      return topTarget.suit === leadCard.suit && leadCard.rank === topTarget.rank + 1;
    }

    if (target.type === 'tableau') {
      if (!isValidAlternatingRun(movingCards)) return false;
      const isEmptyTarget = target.cards.length === 0;
      const maxMovable = getMaxMovableCards(state, isEmptyTarget);
      if (movingCards.length > maxMovable) return false;

      if (isEmptyTarget) {
        return true;
      }
      const topTarget = target.cards[target.cards.length - 1];
      return (
        topTarget.faceUp &&
        isRed(topTarget.suit) !== isRed(leadCard.suit) &&
        leadCard.rank === topTarget.rank - 1
      );
    }

    return false;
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

    const piles = clonePiles(state.piles);
    const source = piles.find((p) => p.id === sourcePileId)!;
    const target = piles.find((p) => p.id === targetPileId)!;

    const movedCards = source.cards.splice(cardIndex);
    target.cards.push(...movedCards);

    return { piles, moved: true };
  },

  onCardClick(
    state: GameState,
    pileId: string,
    cardIndex: number,
    isDoubleClick = false
  ): MoveResult {
    const piles = clonePiles(state.piles);
    const pile = piles.find((p) => p.id === pileId);
    if (!pile) return { piles: state.piles, moved: false };

    if (isDoubleClick && cardIndex === pile.cards.length - 1 && pile.cards.at(cardIndex)?.faceUp) {
      // 1. Try Foundations first
      const foundations = piles.filter((p) => p.type === 'foundation');
      for (const f of foundations) {
        if (this.canDrop(state, pileId, cardIndex, f.id)) {
          return this.onDrop(state, pileId, cardIndex, f.id);
        }
      }

      // 2. Otherwise move single top card to an open Free Cell
      if (pile.type !== 'freecell') {
        const freeCells = piles.filter((p) => p.type === 'freecell');
        for (const fc of freeCells) {
          if (this.canDrop(state, pileId, cardIndex, fc.id)) {
            return this.onDrop(state, pileId, cardIndex, fc.id);
          }
        }
      }
    }

    return { piles: state.piles, moved: false };
  },

  checkWin(state: GameState): boolean {
    const foundations = state.piles.filter((p) => p.type === 'foundation');
    const totalFoundationCards = foundations.reduce((sum, p) => sum + p.cards.length, 0);
    return totalFoundationCards === 156;
  },
};
