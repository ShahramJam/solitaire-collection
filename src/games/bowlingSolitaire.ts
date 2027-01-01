import {
  createDeck,
  createSeededRandom,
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

type BowlingMoveResult = MoveResult & { custom?: Record<string, unknown> };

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

const OUTER_PINS = new Set(Array.of(0, 1, 2, 3, 5, 6, 9));

function parsePinIndex(pileId: string): number | null {
  if (!pileId.startsWith('pin-')) return null;
  const idx = Number(pileId.split('-').at(1));
  return Number.isInteger(idx) && idx >= 0 && idx <= 9 ? idx : null;
}

function clonePiles(piles: Pile[]): Pile[] {
  return piles.map((p) => ({
    ...p,
    cards: p.cards.map((c) => ({ ...c })),
  }));
}

export function getBowlingCardValue(card: Card): number {
  return card.rank === 10 ? 0 : card.rank;
}

export function isPinExposed(pinIndex: number, knockedSet: Set<number>): boolean {
  if (knockedSet.has(pinIndex)) return false;
  if (OUTER_PINS.has(pinIndex)) return true;
  return (PIN_NEIGHBORS[pinIndex] ?? new Array<number>()).some((n) => knockedSet.has(n));
}

function arePinsConnected(indices: number[]): boolean {
  if (indices.length <= 1) return true;
  const visited = new Set<number>(Array.of(indices.at(0)!));
  const queue = Array.of(indices.at(0)!);
  const targetSet = new Set(indices);

  while (queue.length > 0) {
    const curr = queue.shift()!;
    for (const next of PIN_NEIGHBORS[curr] ?? new Array<number>()) {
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
    const f = updated.at(i)!;
    if (rollCursor >= rolls.length) {
      f.cumulativeScore = null;
      continue;
    }

    const r1 = rolls.at(rollCursor)!;
    if (i < 9) {
      if (r1 === 10) {
        if (rollCursor + 2 < rolls.length) {
          runningTotal += 10 + rolls.at(rollCursor + 1)! + rolls.at(rollCursor + 2)!;
          f.cumulativeScore = runningTotal;
        } else {
          f.cumulativeScore = null;
        }
        rollCursor += 1;
      } else if (rollCursor + 1 < rolls.length) {
        const r2 = rolls.at(rollCursor + 1)!;
        if (r1 + r2 === 10) {
          if (rollCursor + 2 < rolls.length) {
            runningTotal += 10 + rolls.at(rollCursor + 2)!;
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
      const r2 = rolls.at(rollCursor + 1);
      const r3 = rolls.at(rollCursor + 2);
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
  nextFrame: number,
  random: () => number = Math.random
): GameState {
  const rawDeck = createDeck(0, false).filter((c) => c.rank <= 10);
  const deck = shuffleCards(rawDeck, random);

  const piles: Pile[] = new Array<Pile>();
  const rowMap = Array.of(0, 1, 1, 2, 2, 2, 3, 3, 3, 3);

  for (let i = 0; i < 10; i++) {
    const card = deck.pop()!;
    card.faceUp = true;
    piles.push({
      id: `pin-${i}`,
      type: 'pin',
      cards: Array.of(card),
      row: rowMap.at(i)!,
      col: i,
    });
  }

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
    selectedPinIds: new Array<string>(),
    knockedPinIds: new Array<string>(),
    usedBallPileIds: new Array<string>(),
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
  const frame = frames.at(frameIdx)!;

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
      const finalScore = updatedFrames.at(9)?.cumulativeScore ?? 0;
      const finalCustom: BowlingCustomState = {
        ...custom,
        frames: updatedFrames,
        rollsHistory: newRolls,
        selectedPinIds: new Array<string>(),
        usedBallPileIds: new Array<string>(),
        gameOver: true,
        statusMessage: `Game Complete! Final Score: ${finalScore}`,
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
    nextKnocked = new Array<string>();
    nextPinsDownBefore = 0;
  }

  const nextBall = (custom.currentBall + 1) as 2 | 3;
  const nextCustom: BowlingCustomState = {
    ...custom,
    frames: updatedFrames,
    currentBall: nextBall,
    selectedPinIds: new Array<string>(),
    knockedPinIds: nextKnocked,
    usedBallPileIds: new Array<string>(),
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

function updateFeedbackOnly(
  state: GameState,
  custom: BowlingCustomState,
  message: string
): BowlingMoveResult {
  const nextCustom: BowlingCustomState = { ...custom, statusMessage: message };
  return {
    piles: clonePiles(state.piles),
    moved: true,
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

  setup(seed?: number): GameState {
    const initialFrames: BowlingFrame[] = Array.from({ length: 10 }, (_, idx) => ({
      frame: idx + 1,
      roll1: null,
      roll2: null,
      roll3: null,
      isStrike: false,
      isSpare: false,
      cumulativeScore: null,
    }));

    return dealNewBowlingRound(initialFrames, new Array<number>(), 1, seed === undefined ? Math.random : createSeededRandom(seed));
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

  onCardClick(state: GameState, pileId: string): BowlingMoveResult {
    const custom = state.custom as unknown as BowlingCustomState;
    if (!custom || custom.gameOver) return { piles: state.piles, moved: false };

    const knockedSet = new Set(
      custom.knockedPinIds
        .map(parsePinIndex)
        .filter((idx): idx is number => idx !== null)
    );

    if (pileId.startsWith('pin-')) {
      const pinIdx = parsePinIndex(pileId);
      if (pinIdx === null) {
        return { piles: state.piles, moved: false };
      }
      if (!isPinExposed(pinIdx, knockedSet)) {
        return updateFeedbackOnly(
          state,
          custom,
          'That pin is blocked—knock down an outer neighboring pin first.'
        );
      }

      const alreadySelected = custom.selectedPinIds.includes(pileId);
      let nextSelected: string[];
      if (alreadySelected) {
        nextSelected = custom.selectedPinIds.filter((id) => id !== pileId);
      } else {
        if (custom.selectedPinIds.length >= 3) {
          return updateFeedbackOnly(
            state,
            custom,
            'You can select at most 3 pins per shot. Deselect a pin first.'
          );
        }
        nextSelected = [...custom.selectedPinIds, pileId];
      }

      const nextIndices = nextSelected
        .map(parsePinIndex)
        .filter((idx): idx is number => idx !== null);
      const connected = arePinsConnected(nextIndices);
      const nextMessage =
        nextSelected.length === 0
          ? `Frame ${custom.currentFrame} • Ball ${custom.currentBall}: Select 1–3 adjacent exposed pins.`
          : connected
          ? 'Pins ready—click a Ball card matching the last digit of your sum.'
          : 'Warning: Selected pins do not touch each other—add a bridge pin or deselect one.';

      const nextCustom: BowlingCustomState = {
        ...custom,
        selectedPinIds: nextSelected,
        statusMessage: nextMessage,
      };
      return {
        piles: clonePiles(state.piles),
        moved: true,
        custom: nextCustom as unknown as Record<string, unknown>,
      };
    }

    if (pileId.startsWith('ball-')) {
      if (custom.usedBallPileIds.includes(pileId)) {
        return updateFeedbackOnly(
          state,
          custom,
          'That Ball pile was already used on this roll—pick another Ball or click End Roll.'
        );
      }
      if (custom.selectedPinIds.length === 0) {
        return updateFeedbackOnly(
          state,
          custom,
          'Select 1 to 3 exposed pins first, then click a matching Ball card.'
        );
      }

      const piles = clonePiles(state.piles);
      const ballPile = piles.find((p) => p.id === pileId);
      if (!ballPile || ballPile.cards.length === 0) {
        return updateFeedbackOnly(state, custom, 'That Ball pile is empty.');
      }

      const selectedIndices = custom.selectedPinIds
        .map(parsePinIndex)
        .filter((idx): idx is number => idx !== null);
      if (selectedIndices.length === 0 || !arePinsConnected(selectedIndices)) {
        return updateFeedbackOnly(
          state,
          custom,
          'Invalid shot: Selected pins must touch each other side-by-side or diagonally.'
        );
      }

      const pinSum = selectedIndices.reduce((sum, idx) => {
        const pinPile = piles.find((p) => p.id === `pin-${idx}`);
        const card = pinPile?.cards.at(0);
        return sum + (card ? getBowlingCardValue(card) : 0);
      }, 0);

      const ballTopCard = ballPile.cards[ballPile.cards.length - 1];
      const ballDigit = getBowlingCardValue(ballTopCard);

      if (pinSum % 10 !== ballDigit) {
        const targetLabel = pinSum % 10 === 0 ? '10 (0)' : String(pinSum % 10);
        const ballLabel = ballDigit === 0 ? '10 (0)' : String(ballDigit);
        return updateFeedbackOnly(
          state,
          custom,
          `Sum is ${pinSum} (needs a ${targetLabel} Ball), but you clicked a ${ballLabel}.`
        );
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

      return {
        piles,
        moved: true,
        custom: nextCustom as unknown as Record<string, unknown>,
      };
    }

    return { piles: state.piles, moved: false };
  },

  checkWin(state: GameState): boolean {
    const custom = state.custom as unknown as BowlingCustomState | undefined;
    return Boolean(custom?.gameOver);
  },
};
