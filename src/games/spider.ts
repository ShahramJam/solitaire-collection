import {
  createMultiDeck,
  createSeededRandom,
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

  const completedRun = cards.splice(cards.length - 13);
  const emptyFoundation = piles.find(
    (p) => p.type === 'foundation' && p.cards.length === 0
  );
  if (emptyFoundation) {
    emptyFoundation.cards = completedRun;
  }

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

  setup(seed?: number): GameState {
    const deck = createMultiDeck(2, false, seed === undefined ? Math.random : createSeededRandom(seed));
    const piles: Pile[] = [];

    piles.push({
      id: 'stock',
      type: 'stock',
      cards: [],
      label: 'Deal Row',
    });

    for (let f = 0; f < 8; f++) {
      piles.push({
        id: `foundation-${f}`,
        type: 'foundation',
        cards: [],
        label: 'K→A',
      });
    }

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
    if (!this.canDrag(state, sourcePileId, cardIndex)) return false;

    const source = state.piles.find((p) => p.id === sourcePileId);
    const target = state.piles.find((p) => p.id === targetPileId);
    if (!source || !target || target.type !== 'tableau') return false;

    const movingCards = source.cards.slice(cardIndex);
    if (movingCards.length === 0 || !isSameSuitDescendingRun(movingCards)) {
      return false;
    }

    if (target.cards.length === 0) {
      return true;
    }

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

    if (source.cards.length > 0) {
      source.cards[source.cards.length - 1].faceUp = true;
    }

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
    const hasEmptyColumn = tableaus.some((t) => t.cards.length === 0);
    if (hasEmptyColumn) {
      return {
        piles: state.piles,
        moved: false,
        message: 'Fill all empty columns before dealing a new row.',
      };
    }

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
