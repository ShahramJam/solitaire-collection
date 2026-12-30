import {
  createMultiDeck,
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

export const gargantuaGame: GameDefinition = {
  id: 'gargantua',
  title: 'Gargantua',
  decks: 2,
  description:
    'Double-deck Klondike with nine tableau columns, eight foundation piles, and a single redeal through the stock.',
  layoutMode: 'columns',
  maxColumns: 9,

  setup(): GameState {
    const deck = createMultiDeck(2, false);
    const piles: Pile[] = [];

    piles.push({ id: 'stock', type: 'stock', cards: [], label: 'Stock' });
    piles.push({ id: 'waste', type: 'waste', cards: [], label: 'Waste' });

    const suits: Suit[] = [
      'spades',
      'hearts',
      'diamonds',
      'clubs',
      'spades',
      'hearts',
      'diamonds',
      'clubs',
    ];
    suits.forEach((s, idx) => {
      piles.push({
        id: `foundation-${idx}`,
        type: 'foundation',
        cards: [],
        label: s === 'spades' ? '♠' : s === 'hearts' ? '♥' : s === 'diamonds' ? '♦' : '♣',
      });
    });

    // Deal 45 cards across 9 tableau columns (1 to 9 cards, top card face-up)
    for (let col = 0; col < 9; col++) {
      const colCards = deck.splice(0, col + 1);
      colCards[colCards.length - 1].faceUp = true;
      piles.push({
        id: `tableau-${col}`,
        type: 'tableau',
        cards: colCards,
      });
    }

    // Remaining 59 cards go face-down into the Stock
    piles[0].cards = deck;

    return {
      piles,
      moves: 0,
      won: false,
      custom: { redealsUsed: 0 },
    };
  },

  canDrag(state: GameState, pileId: string, cardIndex: number): boolean {
    const pile = state.piles.find((p) => p.id === pileId);
    if (!pile) return false;
    const card = pile.cards[cardIndex];
    if (!card || !card.faceUp) return false;

    if (pile.type === 'waste' || pile.type === 'foundation') {
      return cardIndex === pile.cards.length - 1;
    }

    if (pile.type === 'tableau') {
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
    const source = state.piles.find((p) => p.id === sourcePileId);
    const target = state.piles.find((p) => p.id === targetPileId);
    if (!source || !target) return false;

    const movingCards = source.cards.slice(cardIndex);
    if (movingCards.length === 0 || !movingCards[0].faceUp) return false;
    const leadCard = movingCards[0];

    if (target.type === 'foundation') {
      if (movingCards.length !== 1) return false;
      if (target.cards.length === 0) {
        return leadCard.rank === 1;
      }
      const topTarget = target.cards[target.cards.length - 1];
      return topTarget.suit === leadCard.suit && leadCard.rank === topTarget.rank + 1;
    }

    if (target.type === 'tableau') {
      // Only Kings (or stacks led by a King) may fill an empty tableau column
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
    const piles = clonePiles(state.piles);
    const pile = piles.find((p) => p.id === pileId);
    if (!pile) return { piles: state.piles, moved: false };

    // Clicking Stock deals 1 card face-up to Waste
    if (pile.type === 'stock') {
      const waste = piles.find((p) => p.type === 'waste')!;
      const topCard = pile.cards.pop();
      if (topCard) {
        topCard.faceUp = true;
        waste.cards.push(topCard);
        return { piles, moved: true };
      }
      return { piles: state.piles, moved: false };
    }

    // Double-click auto-moves top card to matching Foundation
    if (isDoubleClick && cardIndex === pile.cards.length - 1 && pile.cards[cardIndex]?.faceUp) {
      const foundations = piles.filter((p) => p.type === 'foundation');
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

    // Recycle Waste back to Stock
    pile.cards = waste.cards.reverse().map((c) => ({ ...c, faceUp: false }));
    waste.cards = [];
    return { piles, moved: true };
  },

  checkWin(state: GameState): boolean {
    const foundations = state.piles.filter((p) => p.type === 'foundation');
    const totalFoundationCards = foundations.reduce((sum, p) => sum + p.cards.length, 0);
    return totalFoundationCards === 104;
  },
};
