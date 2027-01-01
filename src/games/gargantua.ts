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

type GargantuaMoveResult = MoveResult & { custom?: Record<string, unknown> };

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

  setup(seed?: number): GameState {
    const deck = createMultiDeck(2, false, seed === undefined ? Math.random : createSeededRandom(seed));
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
        suits.forEach((_s, idx) => {
      piles.push({
        id: `foundation-${idx}`,  
        type: 'foundation',
        cards: new Array(),
        label: 'A',
      });
    });


    for (let col = 0; col < 9; col++) {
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

    if (isDoubleClick && cardIndex === pile.cards.length - 1 && pile.cards[cardIndex]?.faceUp) {
      const foundations = state.piles.filter((p) => p.type === 'foundation');
      for (const f of foundations) {
        if (this.canDrop(state, pileId, cardIndex, f.id)) {
          return this.onDrop(state, pileId, cardIndex, f.id);
        }
      }
    }

    return { piles: state.piles, moved: false };
  },

  onEmptyPileClick(state: GameState, pileId: string): GargantuaMoveResult {
    const redealsUsed = typeof state.custom?.redealsUsed === 'number' ? state.custom.redealsUsed : 0;
    if (redealsUsed >= 1) {
      return { piles: state.piles, moved: false, message: 'No redeals remaining.' };
    }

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
    waste.cards = [];
    return {
      piles,
      moved: true,
      custom: { ...(state.custom ?? {}), redealsUsed: redealsUsed + 1 },
    };
  },

  checkWin(state: GameState): boolean {
    const foundations = state.piles.filter((p) => p.type === 'foundation');
    const totalFoundationCards = foundations.reduce((sum, p) => sum + p.cards.length, 0);
    return totalFoundationCards === 104;
  },
};
