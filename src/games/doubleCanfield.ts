import {
  createMultiDeck,
  createSeededRandom,
  isRed,
  rankLabel,
  type Card,
  type GameDefinition,
  type GameState,
  type MoveResult,
  type Pile,
  type Rank,
} from '../types';

function clonePiles(piles: Pile[]): Pile[] {
  return piles.map((p) => ({
    ...p,
    cards: p.cards.map((c) => ({ ...c })),
  }));
}

function getBaseRank(state: GameState): Rank {
  const customRank = state.custom?.baseRank;
  if (typeof customRank === 'number' && customRank >= 1 && customRank <= 13) {
    return customRank as Rank;
  }
  const firstFoundation = state.piles.find((p) => p.type === 'foundation');
  if (firstFoundation && firstFoundation.cards.length > 0) {
    return firstFoundation.cards[0].rank;
  }
  return 1;
}

function isNextWrapRank(bottomRank: Rank, topRank: Rank): boolean {
  // Ascending with wrap-around: K (13) -> A (1)
  const expected = bottomRank === 13 ? 1 : ((bottomRank + 1) as Rank);
  return topRank === expected;
}

function isPrevWrapRank(upperRank: Rank, lowerRank: Rank): boolean {
  // Descending with wrap-around: A (1) -> K (13)
  const expected = upperRank === 1 ? 13 : ((upperRank - 1) as Rank);
  return lowerRank === expected;
}

function applyReserveAutoFill(piles: Pile[]): void {
  const reserve = piles.find((p) => p.type === 'reserve');
  if (!reserve || reserve.cards.length === 0) return;

  for (const pile of piles) {
    if (pile.type === 'tableau' && pile.cards.length === 0 && reserve.cards.length > 0) {
      const nextCard = reserve.cards.pop()!;
      nextCard.faceUp = true;
      pile.cards.push(nextCard);
    }
  }

  // Ensure the new top card of the Reserve pile is face-up
  if (reserve.cards.length > 0) {
    reserve.cards[reserve.cards.length - 1].faceUp = true;
  }
}

export const doubleCanfieldGame: GameDefinition = {
  id: 'double-canfield',
  title: 'Canfield (Double)',
  decks: 2,
  description:
    'Fast-paced 2-deck Canfield featuring a 13-card Reserve pile, 3-card Stock deals, and a randomly chosen starting Foundation rank with wrap-around building.',
  rules: {
    objective:
      'Build all 8 foundation piles up by suit (13 cards each) starting from the randomly dealt Base Rank, wrapping from King around to Ace.',
    setup:
      '2 Decks (104 cards). Deal 13 cards to the Reserve pile (top card face-up), 1 card face-up to the first Foundation to set the Base Rank for all 8 foundations, and 1 face-up card to each of the 5 tableau columns. Remaining 85 cards go to the Stock.',
    gameplay: [
      'Tableau columns build DOWN in alternating colors, wrapping around from Ace to King if needed (e.g., a black King onto a red Ace).',
      'Only the top card of the Reserve pile, the top card of the Waste pile, or an ENTIRE tableau column sequence may be moved (partial tableau stack splits are not allowed).',
      'Foundations build UP in the same suit from the Base Rank shown on empty slots, wrapping from King to Ace.',
    ],
    emptySpaces:
      'Empty tableau columns are AUTOMATICALLY filled from the Reserve pile until the Reserve is empty. Once the Reserve is empty, any single card or whole tableau sequence may fill an empty column.',
    stockAndRedeals:
      'Click the Stock to deal 3 cards at a time to the Waste pile. Unlimited redeals are allowed.',
  },
  layoutMode: 'columns',
  maxColumns: 9,

  setup(seed?: number): GameState {
    const deck = createMultiDeck(2, false, seed === undefined ? Math.random : createSeededRandom(seed));
    const piles: Pile[] = [];

    // 1. Stock & Waste
    piles.push({ id: 'stock', type: 'stock', cards: [], label: 'Stock' });
    piles.push({ id: 'waste', type: 'waste', cards: [], label: 'Waste' });

    // 2. Reserve Pile (13 cards, top card face-up)
    const reserveCards = deck.splice(0, 13);
    reserveCards[reserveCards.length - 1].faceUp = true;
    piles.push({
      id: 'reserve-0',
      type: 'reserve',
      cards: reserveCards,
      label: 'Reserve',
    });

    // 3. Deal starter Foundation card to establish the Base Rank for all 8 Foundations
    const starterCard = deck.pop()!;
    starterCard.faceUp = true;
    const baseRank = starterCard.rank;
    const baseLabel = rankLabel(baseRank);

    for (let i = 0; i < 8; i++) {
      piles.push({
        id: `foundation-${i}`,
        type: 'foundation',
        cards: i === 0 ? [starterCard] : [],
        label: baseLabel,
      });
    }

    // 4. Five Tableau Columns (1 face-up card each)
    for (let col = 0; col < 5; col++) {
      const card = deck.pop()!;
      card.faceUp = true;
      piles.push({
        id: `tableau-${col}`,
        type: 'tableau',
        cards: [card],
      });
    }

    // 5. Remaining 85 cards go face-down into the Stock
    piles[0].cards = deck;

    return {
      piles,
      moves: 0,
      won: false,
      custom: { baseRank },
    };
  },

  canDrag(state: GameState, pileId: string, cardIndex: number): boolean {
    const pile = state.piles.find((p) => p.id === pileId);
    if (!pile) return false;
    const card = pile.cards[cardIndex];
    if (!card || !card.faceUp) return false;

    if (pile.type === 'waste' || pile.type === 'reserve' || pile.type === 'foundation') {
      return cardIndex === pile.cards.length - 1;
    }

    // In strict Canfield, a tableau column moves as an entire unit (from cardIndex 0)
    if (pile.type === 'tableau') {
      return cardIndex === 0;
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

    if (!this.canDrag(state, sourcePileId, cardIndex)) return false;

    const movingCards = source.cards.slice(cardIndex);
    if (movingCards.length === 0) return false;
    const leadCard = movingCards[0];
    const baseRank = getBaseRank(state);

    if (target.type === 'foundation') {
      if (movingCards.length !== 1) return false;
      if (target.cards.length === 0) {
        return leadCard.rank === baseRank;
      }
      const topTarget = target.cards[target.cards.length - 1];
      return (
        topTarget.suit === leadCard.suit &&
        isNextWrapRank(topTarget.rank, leadCard.rank)
      );
    }

    if (target.type === 'tableau') {
      if (target.cards.length === 0) {
        // Empty columns are auto-filled by Reserve; once Reserve is empty, any valid unit may fill it
        const reserve = state.piles.find((p) => p.type === 'reserve');
        return !reserve || reserve.cards.length === 0;
      }
      const topTarget = target.cards[target.cards.length - 1];
      return (
        topTarget.faceUp &&
        isRed(topTarget.suit) !== isRed(leadCard.suit) &&
        isPrevWrapRank(topTarget.rank, leadCard.rank)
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

    // Reveal next Reserve card if moved from Reserve, and auto-fill any empty tableau spaces
    const reserve = piles.find((p) => p.type === 'reserve');
    if (reserve && reserve.cards.length > 0) {
      reserve.cards[reserve.cards.length - 1].faceUp = true;
    }
    applyReserveAutoFill(piles);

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

    // Clicking Stock deals up to 3 cards face-up onto the Waste pile
    if (pile.type === 'stock') {
      if (pile.cards.length === 0) return { piles: state.piles, moved: false };
      const waste = piles.find((p) => p.type === 'waste')!;
      const dealCount = Math.min(3, pile.cards.length);
      const dealt: Card[] = [];
      for (let i = 0; i < dealCount; i++) {
        const card = pile.cards.pop()!;
        card.faceUp = true;
        dealt.push(card);
      }
      waste.cards.push(...dealt);
      return { piles, moved: true };
    }

    // Double-click auto-moves top exposed card to a matching Foundation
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

    // Unlimited passes: flip Waste back into Stock preserving order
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
