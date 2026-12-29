import {
  createMultiDeck,
  type Card,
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

function isSameSuitDescendingRun(cards: Card[]): boolean {
  if (cards.length <= 1) return true;
  for (let i = 0; i < cards.length - 1; i++) {
    const upper = cards[i];
    const lower = cards[i + 1];
    if (!upper.faceUp || !lower.faceUp) return false;
    if (upper.suit !== lower.suit || lower.rank !== upper.rank - 1) {
      return false;
    }
  }
  return true;
}

function checkAndClearCompletedSuit(piles: Pile[], tableauPile: Pile): void {
  const cards = tableauPile.cards;
  if (cards.length < 13) return;

  const tail = cards.slice(cards.length - 13);
  if (tail[0].rank !== 13 || tail[12].rank !== 1) return;
  if (!isSameSuitDescendingRun(tail)) return;

  // Remove completed King-to-Ace suit sequence and place it in the next empty foundation
  const completedRun = cards.splice(cards.length - 13);
  const emptyFoundation = piles.find(
    (p) => p.type === 'foundation' && p.cards.length === 0
  );
  if (emptyFoundation) {
    emptyFoundation.cards = completedRun;
  }

  // Flip newly exposed top card if needed
  if (tableauPile.cards.length > 0) {
    tableauPile.cards[tableauPile.cards.length - 1].faceUp = true;
  }
}

export const spiderGame: GameDefinition = {
  id: 'spider',
  title: 'Spider Solitaire',
  decks: 2,
  description:
    'Build eight complete King-to-Ace sequences in the same suit on the 10 columns to clear the board.',
  layoutMode: 'columns',
  maxColumns: 10,

  setup(): GameState {
    const deck = createMultiDeck(2, false);
    const piles: Pile[] = [];

    // 1 Stock pile (50 remaining cards = 5 deals of 10 cards)
    piles.push({
      id: 'stock',
      type: 'stock',
      cards: [],
      label: 'Deal Row',
    });

    // 8 Foundation slots to display completed King-to-Ace suit runs
    for (let f = 0; f < 8; f++) {
      piles.push({
        id: `foundation-${f}`,
        type: 'foundation',
        cards: [],
        label: 'K→A',
      });
    }

    // 10 Tableau columns: first 4 columns get 6 cards, last 6 columns get 5 cards (54 total)
    for (let col = 0; col < 10; col++) {
      const count = col < 4 ? 6 : 5;
      const colCards = deck.splice(0, count);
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
    if (!pile || pile.type !== 'tableau') return false;
    const card = pile.cards[cardIndex];
    if (!card || !card.faceUp) return false;

    const run = pile.cards.slice(cardIndex);
    return isSameSuitDescendingRun(run);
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
    if (!source || !target || target.type !== 'tableau') return false;

    const movingCards = source.cards.slice(cardIndex);
    if (movingCards.length === 0 || !isSameSuitDescendingRun(movingCards)) {
      return false;
    }

    // Any valid same-suit run can move onto an empty tableau column
    if (target.cards.length === 0) {
      return true;
    }

    // Can stack onto any suit as long as rank is 1 lower than target's top card
    const topTarget = target.cards[target.cards.length - 1];
    const leadCard = movingCards[0];
    return topTarget.faceUp && leadCard.rank === topTarget.rank - 1;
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

    // Flip exposed card in source column
    if (source.cards.length > 0) {
      source.cards[source.cards.length - 1].faceUp = true;
    }

    // Check if target column now ends with a complete King-to-Ace same-suit run
    checkAndClearCompletedSuit(piles, target);

    return { piles, moved: true };
  },

  onCardClick(
    state: GameState,
    pileId: string,
    _cardIndex: number,
    _isDoubleClick = false
  ): MoveResult {
    const piles = clonePiles(state.piles);
    const stock = piles.find((p) => p.id === pileId);
    if (!stock || stock.type !== 'stock' || stock.cards.length === 0) {
      return { piles: state.piles, moved: false };
    }

    const tableaus = piles.filter((p) => p.type === 'tableau');
    // Standard Spider rule: cannot deal from Stock if any tableau column is empty
    const hasEmptyColumn = tableaus.some((t) => t.cards.length === 0);
    if (hasEmptyColumn) {
      return {
        piles: state.piles,
        moved: false,
        message: 'Fill all empty columns before dealing a new row.',
      };
    }

    // Deal 1 face-up card onto each of the 10 tableau columns
    for (const col of tableaus) {
      const nextCard = stock.cards.pop();
      if (nextCard) {
        nextCard.faceUp = true;
        col.cards.push(nextCard);
        checkAndClearCompletedSuit(piles, col);
      }
    }

    return { piles, moved: true };
  },

  checkWin(state: GameState): boolean {
    const foundations = state.piles.filter((p) => p.type === 'foundation');
    const totalCleared = foundations.reduce((sum, p) => sum + p.cards.length, 0);
    return totalCleared === 104;
  },
};
