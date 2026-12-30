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

export const tripleYukonGame: GameDefinition = {
  id: 'triple-yukon',
  title: 'Triple Yukon',
  decks: 3,
  description:
    'Deal all 156 cards onto 13 tableau columns at the start and move any group of face-up cards regardless of sequence.',
  rules: {
    objective: 'Build all 12 foundation piles up by suit from Ace to King.',
    setup:
      '3 Decks (156 cards), no Stock or Waste pile. Column 1 receives 1 face-up card; Columns 2 through 13 receive 1 to 12 face-down cards plus 5 face-up cards each (totaling 156 cards).',
    gameplay: [
      'Move ANY face-up card—and all cards stacked below it—onto another column whose top card is one rank higher and of the opposite color (e.g., red 7 onto black 8).',
      'Cards underneath the dragged card do NOT need to be in sequence—they ride along as a block.',
      'Double-click any uncovered top card to send it automatically to a matching foundation.',
    ],
    emptySpaces:
      'Only a King (or any face-up group led by a King) may be moved into an empty tableau column.',
    stockAndRedeals:
      'No Stock or redeals—all 156 cards are dealt onto the board from the start.',
  },
  layoutMode: 'columns',
  maxColumns: 13,

  setup(): GameState {
    const deck = createMultiDeck(3, false);
    const piles: Pile[] = new Array<Pile>();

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

    // Column 0: 1 face-up card
    // Columns 1..12: col face-down cards + 5 face-up cards (total = 1 + (1..12) + 12*5 = 1 + 78 + 60 = 139; deal remaining 17 evenly face-up across columns)
    const columnDecks = Array.from({ length: 13 }, (_, col) => {
      const faceDownCount = col;
      const baseFaceUpCount = col === 0 ? 1 : 5;
      const downCards = deck.splice(0, faceDownCount).map((c) => ({ ...c, faceUp: false }));
      const upCards = deck.splice(0, baseFaceUpCount).map((c) => ({ ...c, faceUp: true }));
      return [...downCards, ...upCards];
    });

    // Distribute remaining 17 cards face-up across columns 0..12
    let extraIdx = 0;
    while (deck.length > 0) {
      const card = deck.pop()!;
      card.faceUp = true;
      columnDecks[extraIdx % 13].push(card);
      extraIdx++;
    }

    columnDecks.forEach((cards, col) => {
      piles.push({
        id: `tableau-${col}`,
        type: 'tableau',
        cards,
      });
    });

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

    if (pile.type === 'foundation') {
      return cardIndex === pile.cards.length - 1;
    }

    // In Yukon, any face-up card in a tableau column can be dragged along with everything on top of it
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
    const piles = clonePiles(state.piles);
    const pile = piles.find((p) => p.id === pileId);
    if (!pile) return { piles: state.piles, moved: false };

    if (isDoubleClick && cardIndex === pile.cards.length - 1 && pile.cards.at(cardIndex)?.faceUp) {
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
    return totalFoundationCards === 156;
  },
};
