import {
  createMultiDeck,
  createSeededRandom,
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

export const fortyThievesGame: GameDefinition = {
  id: 'forty-thieves',
  title: 'Forty Thieves',
  decks: 2,
  description:
    'Build eight foundation piles by suit from Ace to King, moving only one uncovered card at a time on the board.',
  layoutMode: 'columns',
  maxColumns: 10,

  setup(seed?: number): GameState {
    const deck = createMultiDeck(2, true, seed === undefined ? Math.random : createSeededRandom(seed));
    const piles: Pile[] = [];

    piles.push({ id: 'stock', type: 'stock', cards: [], label: 'Stock' });
    piles.push({ id: 'waste', type: 'waste', cards: [], label: 'Waste' });

    const suits: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs', 'spades', 'hearts', 'diamonds', 'clubs'];


    suits.forEach((_s, idx) => {
      piles.push({
        id: `foundation-${idx}`,  
        type: 'foundation',
        cards: new Array(),
        label: 'A',
      });
    });

 

    // Deal 40 cards face-up across 10 tableau columns (4 cards per column)
    for (let col = 0; col < 10; col++) {
      const colCards = deck.splice(0, 4).map((c) => ({ ...c, faceUp: true }));
      piles.push({
        id: `tableau-${col}`,
        type: 'tableau',
        cards: colCards,
      });
    }

    // Remaining 64 cards go face-down into the Stock
    piles[0].cards = deck.map((c) => ({ ...c, faceUp: false }));

    return {
      piles,
      moves: 0,
      won: false,
    };
  },

  canDrag(state: GameState, pileId: string, cardIndex: number): boolean {
    const pile = state.piles.find((p) => p.id === pileId);
    if (!pile) return false;
    const card = pile.cards[cardIndex];
    if (!card || !card.faceUp) return false;

    // Forty Thieves rule: ONLY single uncovered top cards can be moved
    if (pile.type === 'tableau' || pile.type === 'waste' || pile.type === 'foundation') {
      return cardIndex === pile.cards.length - 1;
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
    if (movingCards.length !== 1 || !movingCards[0].faceUp) return false;
    const leadCard = movingCards[0];

    if (target.type === 'foundation') {
      if (target.cards.length === 0) {
        return leadCard.rank === 1;
      }
      const topTarget = target.cards[target.cards.length - 1];
      return topTarget.suit === leadCard.suit && leadCard.rank === topTarget.rank + 1;
    }

    if (target.type === 'tableau') {
      // Any single card can fill an empty tableau column
      if (target.cards.length === 0) {
        return true;
      }
      // Build down strictly in the SAME suit
      const topTarget = target.cards[target.cards.length - 1];
      return (
        topTarget.faceUp &&
        topTarget.suit === leadCard.suit &&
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

    // Clicking Stock deals 1 card to Waste (no redeals in classic Forty Thieves)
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

  checkWin(state: GameState): boolean {
    const foundations = state.piles.filter((p) => p.type === 'foundation');
    const totalFoundationCards = foundations.reduce((sum, p) => sum + p.cards.length, 0);
    return totalFoundationCards === 104;
  },
};
