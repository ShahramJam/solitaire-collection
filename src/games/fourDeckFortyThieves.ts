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

export const fourDeckFortyThievesGame: GameDefinition = {
  id: 'four-deck-forty-thieves',
  title: 'Four-Deck Forty Thieves',
  decks: 4,
  description:
    'A massive, challenging 4-deck version of Forty Thieves (208 cards) with 16 foundation piles and 16 tableau columns.',
  rules: {
    objective: 'Build all 16 foundation piles up by suit from Ace to King.',
    setup:
      '4 Decks (208 cards). Deal 80 cards face-up across 16 tableau columns (5 cards per column). Remaining 128 cards form the Stock.',
    gameplay: [
      'Stack cards on the tableau in descending order in the SAME suit (e.g., 8♣ on 9♣).',
      'Strict Single-Card Rule: You may only move ONE uncovered top card at a time—never multi-card stacks.',
      'Use empty columns strategically as temporary parking spaces to shift small runs.',
    ],
    emptySpaces: 'Any single uncovered card can be placed into an empty tableau column.',
    stockAndRedeals:
      'Click the Stock to deal 1 card to the Waste pile. Only the top Waste card is playable. No redeals.',
  },
  layoutMode: 'columns',
  maxColumns: 16,

  setup(seed?: number): GameState {
    const deck = createMultiDeck(4, true, seed === undefined ? Math.random : createSeededRandom(seed));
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
      const colCards = deck.splice(0, 5).map((c) => ({ ...c, faceUp: true }));
      piles.push({
        id: `tableau-${col}`,
        type: 'tableau',
        cards: colCards,
      });
    }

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
    const card = pile.cards.at(cardIndex);
    if (!card || !card.faceUp) return false;

    if (pile.type === 'waste' || pile.type === 'foundation' || pile.type === 'tableau') {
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
    if (!this.canDrag(state, sourcePileId, cardIndex)) return false;

    const source = state.piles.find((p) => p.id === sourcePileId);
    const target = state.piles.find((p) => p.id === targetPileId);
    if (!source || !target) return false;

    const movingCards = source.cards.slice(cardIndex);
    if (movingCards.length !== 1) return false;

    const leadCard = movingCards.at(0);
    if (!leadCard || !leadCard.faceUp) return false;

    if (target.type === 'foundation') {
      if (target.cards.length === 0) {
        return leadCard.rank === 1;
      }
      const topTarget = target.cards[target.cards.length - 1];
      return topTarget.suit === leadCard.suit && leadCard.rank === topTarget.rank + 1;
    }

    if (target.type === 'tableau') {
      if (target.cards.length === 0) {
        return true;
      }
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

  checkWin(state: GameState): boolean {
    const foundations = state.piles.filter((p) => p.type === 'foundation');
    const totalFoundationCards = foundations.reduce((sum, p) => sum + p.cards.length, 0);
    return totalFoundationCards === 208;
  },
};
