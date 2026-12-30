import {
  createDeck,
  shuffleCards,
  type Card,
  type GameDefinition,
  type GameState,
  type MoveResult,
  type Pile,
} from '../types';

export interface BowlingFrame {
  frame: number;
  roll1: number | null;
  roll2: number | null;
  roll3: number | null;
  isStrike: boolean;
  isSpare: boolean;
  cumulativeScore: number | null;
}

export interface BowlingCustomState {
  frames: BowlingFrame[];
  currentFrame: number;
  currentBall: 1 | 2 | 3;
  selectedPinIds: string[];
  knockedPinIds: string[];
  usedBallPileIds: string[];
  pinsDownBeforeBall: number;
  rollsHistory: number[];
  gameOver: boolean;
  statusMessage: string;
}

// Pin indices 0..9 arranged in 4 rows:
// Row 0 (front): 0
// Row 1:         1, 2
// Row 2:         3, 4, 5
// Row 3 (back):  6, 7, 8, 9
const PIN_NEIGHBORS: Record<number, number[]> = {
  0: Array.of(1, 2),
  1: Array.of(0, 2, 3, 4),
  2: Array.of(0, 1, 4, 5),
  3: Array.of(1, 4, 6, 7),
  4: Array.of(1, 2, 3, 5, 7, 8),
  5: Array.of(2, 4, 8, 9),
  6: Array.of(3, 7),
  7: Array.of(3, 4, 6, 8),
  8: Array.of(4, 5, 7, 9),
  9: Array.of(5, 8),
};

// Outer boundary pins exposed at the start of every frame
const OUTER_PINS = new Set(Array.of(0, 1, 2, 3, 5, 6, 9));

function clonePiles(piles: Pile[]): Pile[] {
  return piles.map((p) => ({
    ...p,
    cards: p.cards.map((c) => ({ ...c })),
  }));
}

export function getBowlingCardValue(card: Card): number {
  return card.rank === 10 ? 0 : card.rank; // A=1..9, 10=0
}

export function isPinExposed(pinIndex: number, knockedSet: Set<number>): boolean {
  if (knockedSet.has(pinIndex)) return false;
  if (OUTER_PINS.has(pinIndex)) return true;
  return (PIN_NEIGHBORS[pinIndex] ?? []).some((n) => knockedSet.has(n));
}

function arePinsConnected(indices: number[]): boolean {
  if (indices.length <= 1) return true;
  const visited = new Set<number>(Array.of(indices[0]));
  const queue = Array.of(indices[0]);
  const targetSet = new Set(indices);

  while (queue.length > 0) {
    const curr = queue.shift()!;
    for (const next of PIN_NEIGHBORS[curr] ?? []) {
      if (targetSet.has(next) && !visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }
  return visited.size === indices.length;
}

function recalculateScoreboard(frames: BowlingFrame[], rolls: number[]): BowlingFrame[] {
  const updated = frames.map((f) => ({ ...f }));
  let rollCursor = 0;
  let runningTotal = 0;

  for (let i = 0; i < 10; i++) {
    const f = updated[i];
    if (rollCursor >= rolls.length) {
      f.cumulativeScore = null;
      continue;
    }

    const r1 = rolls[rollCursor];
    if (i < 9) {
      if (r1 === 10) {
        if (rollCursor + 2 < rolls.length) {
          runningTotal += 10 + rolls[rollCursor + 1] + rolls[rollCursor + 2];
          f.cumulativeScore = runningTotal;
        } else {
          f.cumulativeScore = null;
        }
        rollCursor += 1;
      } else if (rollCursor + 1 < rolls.length) {
        const r2 = rolls[rollCursor + 1];
        if (r1 + r2 === 10) {
          if (rollCursor + 2 < rolls.length) {
            runningTotal += 10 + rolls[rollCursor + 2];
            f.cumulativeScore = runningTotal;
          } else {
            f.cumulativeScore = null;
          }
        } else {
          runningTotal += r1 + r2;
          f.cumulativeScore = runningTotal;
        }
        rollCursor += 2;
      } else {
        f.cumulativeScore = null;
        rollCursor += 1;
      }
    } else {
      const r2 = rolls[rollCursor + 1];
      const r3 = rolls[rollCursor + 2];
      if (r1 === 10 || (r2 !== undefined && r1 + r2 === 10)) {
        if (r2 !== undefined && r3 !== undefined) {
          runningTotal += r1 + r2 + r3;
          f.cumulativeScore = runningTotal;
        } else {
          f.cumulativeScore = null;
        }
      } else if (r2 !== undefined) {
        runningTotal += r1 + r2;
        f.cumulativeScore = runningTotal;
      } else {
        f.cumulativeScore = null;
      }
    }
  }

  return updated;
}

function dealNewBowlingRound(
  existingFrames: BowlingFrame[],
  rollsHistory: number[],
  nextFrame: number
): GameState {
  // 40 cards: remove J (11), Q (12), K (13)
  const rawDeck = createDeck(0, false).filter((c) => c.rank <= 10);
  const deck = shuffleCards(rawDeck);

  const piles: Pile[] = [];
  const rowMap = Array.of(0, 1, 1, 2, 2, 2, 3, 3, 3, 3);

  for (let i = 0; i < 10; i++) {
    const card = deck.pop()!;
    card.faceUp = true;
    piles.push({
      id: `pin-${i}`,
      type: 'pin',
      cards: Array.of(card),
      row: rowMap[i],
      col: i,
    });
  }

  // 3 Ball piles of 10 cards each, top card face-up
  for (let b = 0; b < 3; b++) {
    const ballCards = deck.splice(0, 10);
    ballCards[ballCards.length - 1].faceUp = true;
    piles.push({
      id: `ball-${b}`,
      type: 'stock',
      cards: ballCards,
      label: `Ball ${b + 1}`,
    });
  }

  const custom: BowlingCustomState = {
    frames: existingFrames,
    currentFrame: nextFrame,
    currentBall: 1,
    selectedPinIds: [],
    knockedPinIds: [],
    usedBallPileIds: [],
    pinsDownBeforeBall: 0,
    rollsHistory,
    gameOver: nextFrame > 10,
    statusMessage: `Frame ${nextFrame} • Ball 1: Select 1–3 adjacent exposed pins, then click a matching Ball card.`,
  };

  return {
    piles,
    moves: 0,
    won: nextFrame > 10,
    custom: custom as unknown as Record<string, unknown>,
  };
}

export function advanceBowlingRoll(state: GameState): GameState {
  const custom = state.custom as unknown as BowlingCustomState;
  if (!custom || custom.gameOver) return state;

  const piles = clonePiles(state.piles);
  const totalKnockedNow = custom.knockedPinIds.length;
  const pinsThisBall = totalKnockedNow - custom.pinsDownBeforeBall;
  const newRolls = [...custom.rollsHistory, pinsThisBall];

  const frames = custom.frames.map((f) => ({ ...f }));
  const frameIdx = custom.currentFrame - 1;
  const frame = frames[frameIdx];

  if (custom.currentBall === 1) {
    frame.roll1 = pinsThisBall;
    if (pinsThisBall === 10) frame.isStrike = true;
  } else if (custom.currentBall === 2) {
    frame.roll2 = pinsThisBall;
    if (!frame.isStrike && (frame.roll1 ?? 0) + pinsThisBall === 10) {
      frame.isSpare = true;
    }
  } else {
    frame.roll3 = pinsThisBall;
  }

  const updatedFrames = recalculateScoreboard(frames, newRolls);

  // Flip next top card on any Ball pile used during this roll
  for (const ballId of custom.usedBallPileIds) {
    const ballPile = piles.find((p) => p.id === ballId);
    if (ballPile && ballPile.cards.length > 0) {
      ballPile.cards[ballPile.cards.length - 1].faceUp = true;
    }
  }

  const isTenth = custom.currentFrame === 10;
  let frameFinished = false;

  if (!isTenth) {
    if (frame.isStrike || custom.currentBall === 2) {
      frameFinished = true;
    }
  } else {
    if (custom.currentBall === 2 && !frame.isStrike && !frame.isSpare) {
      frameFinished = true;
    } else if (custom.currentBall === 3) {
      frameFinished = true;
    }
  }

  if (frameFinished) {
    const nextFrameNum = custom.currentFrame + 1;
    if (nextFrameNum > 10) {
      const finalCustom: BowlingCustomState = {
        ...custom,
        frames: updatedFrames,
        rollsHistory: newRolls,
        selectedPinIds: [],
        usedBallPileIds: [],
        gameOver: true,
        statusMessage: `Game Complete! Final Score: ${updatedFrames[9].cumulativeScore ?? 0}`,
      };
      return {
        ...state,
        piles,
        moves: state.moves + 1,
        won: true,
        custom: finalCustom as unknown as Record<string, unknown>,
      };
    }

    const nextRound = dealNewBowlingRound(updatedFrames, newRolls, nextFrameNum);
    return {
      ...nextRound,
      moves: state.moves + 1,
    };
  }

  let nextKnocked = [...custom.knockedPinIds];
  let nextPinsDownBefore = totalKnockedNow;
  if (isTenth && totalKnockedNow === 10) {
    const freshRound = dealNewBowlingRound(updatedFrames, newRolls, 10);
    piles.splice(0, piles.length, ...freshRound.piles);
    nextKnocked = [];
    nextPinsDownBefore = 0;
  }

  const nextBall = (custom.currentBall + 1) as 2 | 3;
  const nextCustom: BowlingCustomState = {
    ...custom,
    frames: updatedFrames,
    currentBall: nextBall,
    selectedPinIds: [],
    knockedPinIds: nextKnocked,
    usedBallPileIds: [],
    pinsDownBeforeBall: nextPinsDownBefore,
    rollsHistory: newRolls,
    statusMessage: `Frame ${custom.currentFrame} • Ball ${nextBall}: Knock down remaining pins or click End Roll.`,
  };

  return {
    ...state,
    piles,
    moves: state.moves + 1,
    custom: nextCustom as unknown as Record<string, unknown>,
  };
}

export const bowlingSolitaireGame: GameDefinition = {
  id: 'bowling',
  title: 'Bowling Solitaire',
  decks: 1,
  description:
    'Deal 10 cards into a bowling pin triangle and knock them down across 10 frames using math sums and 3 Ball piles.',
  rules: {
    objective: 'Score as high as possible (up to 300) across 10 frames of ten-pin bowling.',
    setup:
      '1 Deck with all face cards removed (40 cards: Aces = 1, 2–9 = face value, 10s = 0). Deal 10 cards into a 4-row pin triangle and 30 cards into 3 Ball piles (top card face-up).',
    gameplay: [
      'Click 1, 2, or 3 adjacent exposed pins whose values add up to match the last digit of a face-up Ball card (e.g., pins 4 + 3 = 7 matches a 7; pins 8 + 9 = 17 also matches a 7; 10s equal 0).',
      'Click the matching Ball card to knock down those pins and discard that Ball card.',
      'Continue knocking down more pins with the remaining Ball piles during the same roll, then click "End Roll" to flip new Ball cards for Ball 2.',
    ],
    emptySpaces:
      'Interior pins are blocked until at least one neighboring pin in front or beside them has been knocked down.',
    stockAndRedeals:
      'Each frame resets the 40-card deck into a fresh 10-pin triangle and 3 Ball piles.',
  },
  layoutMode: 'pyramid',
  maxColumns: 4,

  setup(): GameState {
    const initialFrames: BowlingFrame[] = Array.from({ length: 10 }, (_, idx) => ({
      frame: idx + 1,
      roll1: null,
      roll2: null,
      roll3: null,
      isStrike: false,
      isSpare: false,
      cumulativeScore: null,
    }));

    return dealNewBowlingRound(initialFrames, new Array<number>(), 1);
  },

  canDrag(): boolean {
    return false;
  },

  canDrop(): boolean {
    return false;
  },

  onDrop(state: GameState): MoveResult {
    return { piles: state.piles, moved: false };
  },

  onCardClick(state: GameState, pileId: string): MoveResult {
    const custom = state.custom as unknown as BowlingCustomState;
    if (!custom || custom.gameOver) return { piles: state.piles, moved: false };

    const knockedSet = new Set(
      custom.knockedPinIds.map((id) => Number(id.split('-').at(1)))
    );

    // 1. Clicking a Pin toggles selection if exposed
    if (pileId.startsWith('pin-')) {
      const pinIdx = Number(pileId.split('-').at(1));
      if (!isPinExposed(pinIdx, knockedSet)) {
        return { piles: state.piles, moved: false };
      }

      const alreadySelected = custom.selectedPinIds.includes(pileId);
      let nextSelected: string[];
      if (alreadySelected) {
        nextSelected = custom.selectedPinIds.filter((id) => id !== pileId);
      } else {
        if (custom.selectedPinIds.length >= 3) {
          return { piles: state.piles, moved: false };
        }
        nextSelected = [...custom.selectedPinIds, pileId];
      }

      const nextCustom: BowlingCustomState = {
        ...custom,
        selectedPinIds: nextSelected,
      };
      state.custom = nextCustom as unknown as Record<string, unknown>;
      return { piles: clonePiles(state.piles), moved: true };
    }

    // 2. Clicking a Ball pile attempts to match selected pins
    if (pileId.startsWith('ball-')) {
      if (custom.usedBallPileIds.includes(pileId)) {
        return { piles: state.piles, moved: false };
      }
      if (custom.selectedPinIds.length === 0) {
        return { piles: state.piles, moved: false };
      }

      const piles = clonePiles(state.piles);
      const ballPile = piles.find((p) => p.id === pileId);
      if (!ballPile || ballPile.cards.length === 0) {
        return { piles: state.piles, moved: false };
      }

      const selectedIndices = custom.selectedPinIds.map((id) =>
        Number(id.split('-').at(1))
      );
      if (!arePinsConnected(selectedIndices)) {
        return { piles: state.piles, moved: false };
      }

      const pinSum = selectedIndices.reduce((sum, idx) => {
        const pinPile = piles.find((p) => p.id === `pin-${idx}`);
        const card = pinPile?.cards.at(0);
        return sum + (card ? getBowlingCardValue(card) : 0);
      }, 0);

      const ballTopCard = ballPile.cards[ballPile.cards.length - 1];
      const ballDigit = getBowlingCardValue(ballTopCard);

      if (pinSum % 10 !== ballDigit) {
        return { piles: state.piles, moved: false };
      }

      ballPile.cards.pop();

      const nextKnocked = [...custom.knockedPinIds, ...custom.selectedPinIds];
      const nextUsedBalls = [...custom.usedBallPileIds, pileId];

      const nextCustom: BowlingCustomState = {
        ...custom,
        selectedPinIds: new Array<string>(),
        knockedPinIds: nextKnocked,
        usedBallPileIds: nextUsedBalls,
        statusMessage:
          nextKnocked.length === 10
            ? 'All 10 pins down! Click "End Roll" to record your Strike/Spare.'
            : `Knocked down ${selectedIndices.length} pin(s)! Continue or click "End Roll".`,
      };

      state.custom = nextCustom as unknown as Record<string, unknown>;
      return { piles, moved: true };
    }

    return { piles: state.piles, moved: false };
  },

  checkWin(state: GameState): boolean {
    const custom = state.custom as unknown as BowlingCustomState | undefined;
    return Boolean(custom?.gameOver);
  },
};

