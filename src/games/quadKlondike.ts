import {
  createMultiDeck,
  createSeededRandom,
  isRed,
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

function flipTopIfNeeded(pile: Pile): void {
  if (pile.type === 'tableau' && pile.cards.length > 0) {
    pile.cards[pile.cards.length - 1].faceUp = true;
  }
}

export const quadKlondikeGame: GameDefinition = {
  id: 'quad-klondike',
  title: 'Quadruple Klondike',
  decks: 4,
  description:
    'A huge, marathon version of classic Klondike (208 cards) with 16 foundation piles and 16 tableau columns.',
  rules: {
    objective: 'Build all 16 foundation piles up by suit from Ace to King.',
    setup:
      '4 Decks (208 cards). Deal 136 cards across 16 tableau columns (1 card in Column 1 up to 16 cards in Column 16, top card face-up). Remaining 72 cards form the Stock.',
    gameplay: [
      'Stack cards on the tableau in descending order with alternating colors (e.g., black 7 on red 8).',
      'Drag any single face-up card or full descending alternating-color sequence together.',
      'Double-click any exposed card to send it automatically to a valid foundation pile.',
    ],
    emptySpaces:
      'Only a King (or a stack led by a King) may be placed into an empty tableau column.',
    stockAndRedeals:
      'Click the Stock to deal 1 card at a time to the Waste pile. Unlimited redeals are allowed.',
  },
  layoutMode: 'columns',
  maxColumns: 16,

  setup(seed?: number): GameState {
    const deck = createMultiDeck(4, false, seed === undefined ? Math.random : createSeededRandom(seed));
    const piles: Pile[] = new Array<Pile>();

    piles.push({ id: 'stock', type: 'stock', cards: new Array(), label: 'Stock' });
    piles.push({ id: 'waste', type: 'waste', cards: new Array(), label: 'Waste' });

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

    for (let col = 0; col < 16; col++) {
      const colCards = deck.splice(0, col + 1);
      colCards[colCards.length - 1].faceUp = true;
      piles.push({
        id: `tableau-${col}`,
        type: 'tableau',
        cards: colCards,
      });
    }

    piles[0].cards = deck;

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

    if (pile.type === 'waste' || pile.type === 'foundation') {
      return cardIndex === pile.cards.length - 1;
    }

    if (pile.type === 'tableau') {
      const slice = pile.cards.slice(cardIndex);
      for (let i = 0; i < slice.length - 1; i++) {
        if (
          !slice[i + 1].faceUp ||
          isRed(slice[i].suit) === isRed(slice[i + 1].suit) ||
          slice[i + 1].rank !== slice[i].rank - 1
        ) {
          return false;
        }
      }
      return true;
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
    if (!this.canDrag(state, sourcePileId, cardIndex)) return false;

    const source = state.piles.find((p) => p.id === sourcePileId);
    const target = state.piles.find((p) => p.id === targetPileId);
    if (!source || !target) return false;

    const movingCards = source.cards.slice(cardIndex);
    const leadCard = movingCards.at(0);
    if (!leadCard || !leadCard.faceUp) return false;

    if (target.type === 'foundation') {
      if (movingCards.length !== 1) return false;
      if (target.cards.length === 0) {
        return leadCard.rank === 1;
      }
      const topTarget = target.cards[target.cards.length - 1];
      return topTarget.suit === leadCard.suit && leadCard.rank === topTarget.rank + 1;
    }

    if (target.type === 'tableau') {
      if (target.cards.length === 0) {
        return leadCard.rank === 13;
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
    flipTopIfNeeded(source);

    return { piles, moved: true };
  },

  onCardClick(
    state: GameState,
    pileId: string,
    cardIndex: number,
    isDoubleClick = false
  ): MoveResult {
    const pile = state.piles.find((p) => p.id === pileId);
    if (!pile) return { piles: state.piles, moved: false };

    if (pile.type === 'stock') {
      const piles = clonePiles(state.piles);
      const stock = piles.find((p) => p.id === pileId)!;
      const waste = piles.find((p) => p.type === 'waste')!;
      const topCard = stock.cards.pop();
      if (topCard) {
        topCard.faceUp = true;
        waste.cards.push(topCard);
        return { piles, moved: true };
      }
      return { piles: state.piles, moved: false };
    }

    if (isDoubleClick && cardIndex === pile.cards.length - 1 && pile.cards.at(cardIndex)?.faceUp) {
      const foundations = state.piles.filter((p) => p.type === 'foundation');
      for (const f of foundations) {
        if (this.canDrop(state, pileId, cardIndex, f.id)) {
          return this.onDrop(state, pileId, cardIndex, f.id);
        }
      }
    }

    return { piles: state.piles, moved: false };
  },

  onEmptyPileClick(state: GameState, pileId: string): MoveResult {
    const piles = clonePiles(state.piles);
    const pile = piles.find((p) => p.id === pileId);
    if (!pile || pile.type !== 'stock' || pile.cards.length > 0) {
      return { piles: state.piles, moved: false };
    }

    const waste = piles.find((p) => p.type === 'waste')!;
    if (waste.cards.length === 0) {
      return { piles: state.piles, moved: false };
    }

    pile.cards = waste.cards.reverse().map((c) => ({ ...c, faceUp: false }));
    waste.cards = new Array();
    return { piles, moved: true };
  },

  checkWin(state: GameState): boolean {
    const foundations = state.piles.filter((p) => p.type === 'foundation');
    const totalFoundationCards = foundations.reduce((sum, p) => sum + p.cards.length, 0);
    return totalFoundationCards === 208;
  },
};
