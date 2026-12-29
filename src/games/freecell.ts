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
  if (cards.length <= 1) return true;
  for (let i = 0; i < cards.length - 1; i++) {
    const upper = cards[i];
    const lower = cards[i + 1];
    if (isRed(upper.suit) === isRed(lower.suit) || lower.rank !== upper.rank - 1) {
      return false;
    }
  }
  return true;
}

function getMaxMovableCards(piles: Pile[], targetIsEmptyTableau: boolean): number {
  const emptyFreeCells = piles.filter(
    (p) => p.type === 'freecell' && p.cards.length === 0
  ).length;
  const emptyTableaus = piles.filter(
    (p) => p.type === 'tableau' && p.cards.length === 0
  ).length;

  const usableEmptyCols = targetIsEmptyTableau
    ? Math.max(0, emptyTableaus - 1)
    : emptyTableaus;

  return (1 + emptyFreeCells) * Math.pow(2, usableEmptyCols);
}

export const freecellGame: GameDefinition = {
  id: 'freecell',
  title: 'FreeCell',
  decks: 1,
  description:
    'All 52 cards are dealt face-up from the start. Use four free cells to temporarily hold single cards while building four suit foundations from Ace to King.',
  layoutMode: 'columns',
  maxColumns: 8,

  setup(): GameState {
    const deck = createMultiDeck(1, true);
    const piles: Pile[] = [];

    // 4 Free Cells on top-left
    for (let i = 0; i < 4; i++) {
      piles.push({
        id: `freecell-${i}`,
        type: 'freecell',
        cards: [],
        label: 'Free',
      });
    }

    // 4 Foundations on top-right
    const suits: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
    suits.forEach((s, idx) => {
      piles.push({
        id: `foundation-${idx}`,
        type: 'foundation',
        cards: [],
        label: s.toUpperCase(),
      });
    });

    // 8 Tableau columns (first 4 get 7 cards, last 4 get 6 cards)
    for (let col = 0; col < 8; col++) {
      const count = col < 4 ? 7 : 6;
      const colCards = deck.splice(0, count);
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
    const card = pile.cards[cardIndex];
    if (!card || !card.faceUp) return false;

    if (pile.type === 'freecell' || pile.type === 'foundation') {
      return cardIndex === pile.cards.length - 1;
    }

    if (pile.type === 'tableau') {
      const run = pile.cards.slice(cardIndex);
      if (!isValidAlternatingRun(run)) return false;
      const maxTheoretical = getMaxMovableCards(state.piles, false);
      return run.length <= maxTheoretical;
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
    if (movingCards.length === 0) return false;
    if (!isValidAlternatingRun(movingCards)) return false;

    const leadCard = movingCards[0];

    // FreeCell holds strictly 1 card
    if (target.type === 'freecell') {
      return movingCards.length === 1 && target.cards.length === 0;
    }

    // Foundation builds Ace -> King in same suit, 1 card at a time
    if (target.type === 'foundation') {
      if (movingCards.length !== 1) return false;
      if (target.cards.length === 0) {
        return leadCard.rank === 1;
      }
      const topTarget = target.cards[target.cards.length - 1];
      return topTarget.suit === leadCard.suit && leadCard.rank === topTarget.rank + 1;
    }

    // Tableau builds descending in alternating colors, subject to supermove limit
    if (target.type === 'tableau') {
      const targetIsEmpty = target.cards.length === 0;
      const maxAllowed = getMaxMovableCards(state.piles, targetIsEmpty);
      if (movingCards.length > maxAllowed) return false;

      if (targetIsEmpty) {
        return true; // Any valid run within capacity can move to an empty column
      }
      const topTarget = target.cards[target.cards.length - 1];
      return (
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
    const pile = state.piles.find((p) => p.id === pileId);
    if (!pile) return { piles: state.piles, moved: false };

    // Double-click: first try Foundation, otherwise send single top card to an open FreeCell
    if (isDoubleClick && cardIndex === pile.cards.length - 1) {
      const foundations = state.piles.filter((p) => p.type === 'foundation');
      for (const f of foundations) {
        if (this.canDrop(state, pileId, cardIndex, f.id)) {
          return this.onDrop(state, pileId, cardIndex, f.id);
        }
      }

      if (pile.type !== 'freecell') {
        const emptyCell = state.piles.find(
          (p) => p.type === 'freecell' && p.cards.length === 0
        );
        if (emptyCell && this.canDrop(state, pileId, cardIndex, emptyCell.id)) {
          return this.onDrop(state, pileId, cardIndex, emptyCell.id);
        }
      }
    }

    return { piles: state.piles, moved: false };
  },

  checkWin(state: GameState): boolean {
    const foundations = state.piles.filter((p) => p.type === 'foundation');
    const total = foundations.reduce((sum, p) => sum + p.cards.length, 0);
    return total === 52;
  },
};
