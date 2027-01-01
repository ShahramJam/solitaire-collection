export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs';

export type Rank = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13;

export type DeckIndex = 0 | 1 | 2 | 3;

export interface Card {
  id: string;
  suit: Suit;
  rank: Rank;
  deckIndex: DeckIndex;
  faceUp: boolean;
}

export type PileType =
  | 'stock'
  | 'waste'
  | 'foundation'
  | 'tableau'
  | 'reserve'
  | 'pin'
  | 'row'
  | 'freecell';

export interface Pile {
  id: string;
  type: PileType;
  cards: Card[];
  label?: string;
  row?: number;
  col?: number;
}

export interface MoveResult {
  piles: Pile[];
  moved: boolean;
  message?: string;
}

export interface GameState {
  piles: Pile[];
  moves: number;
  won: boolean;
  custom?: Record<string, unknown>;
}

export type LayoutMode = 'columns' | 'wrapping-row' | 'pyramid';

export interface GameRulesGuide {
  objective: string;
  setup: string;
  gameplay: string[];
  emptySpaces: string;
  stockAndRedeals: string;
}

export interface GameDefinition {
  id: string;
  title: string;
  decks: 1 | 2 | 3 | 4;
  description: string;
  rules?: GameRulesGuide;
  layoutMode: LayoutMode;
  maxColumns: number;
  setup: (seed?: number) => GameState;
  canDrag: (state: GameState, pileId: string, cardIndex: number) => boolean;
  canDrop: (
    state: GameState,
    sourcePileId: string,
    cardIndex: number,
    targetPileId: string
  ) => boolean;
  onDrop: (
    state: GameState,
    sourcePileId: string,
    cardIndex: number,
    targetPileId: string
  ) => MoveResult;
  onCardClick: (
    state: GameState,
    pileId: string,
    cardIndex: number,
    isDoubleClick?: boolean
  ) => MoveResult;
  onEmptyPileClick?: (state: GameState, pileId: string) => MoveResult;
  checkWin: (state: GameState) => boolean;
}


/** A small deterministic PRNG used for reproducible deals and regression tests. */
export function createSeededRandom(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value += 0x6D2B79F5;
    let next = value;
    next = Math.imul(next ^ (next >>> 15), next | 1);
    next ^= next + Math.imul(next ^ (next >>> 7), next | 61);
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
}

export function createDeck(deckIndex: DeckIndex, faceUp = false): Card[] {
  const suits: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
  const cards: Card[] = [];
  for (const suit of suits) {
    for (let r = 1; r <= 13; r++) {
      const rank = r as Rank;
      cards.push({
        id: `${deckIndex}-${suit}-${rank}`,
        suit,
        rank,
        deckIndex,
        faceUp,
      });
    }
  }
  return cards;
}

export function createMultiDeck(
  deckCount: 1 | 2 | 3 | 4,
  faceUp = false,
  random: () => number = Math.random
): Card[] {
  let all: Card[] = [];
  for (let d = 0; d < deckCount; d++) {
    all = all.concat(createDeck(d as DeckIndex, faceUp));
  }
  return shuffleCards(all, random);
}

export function shuffleCards<T>(items: T[], random: () => number = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function isRed(suit: Suit): boolean {
  return suit === 'hearts' || suit === 'diamonds';
}

export function rankLabel(rank: Rank): string {
  switch (rank) {
    case 1:
      return 'A';
    case 11:
      return 'J';
    case 12:
      return 'Q';
    case 13:
      return 'K';
    default:
      return String(rank);
  }
}
