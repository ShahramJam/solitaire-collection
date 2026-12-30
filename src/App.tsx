import React, { useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from './audio';
import { BowlingBoard } from './components/BowlingBoard';
import { PlayingCard } from './components/Card';
import { accordionGame } from './games/accordion';
import { bigSpiderGame } from './games/bigSpider';
import {
  advanceBowlingRoll,
  bowlingSolitaireGame,
  type BowlingCustomState,
} from './games/bowlingSolitaire';
import { doubleCanfieldGame } from './games/doubleCanfield';
import { fortyThievesGame } from './games/fortyThieves';
import { freecellGame } from './games/freecell';
import { gargantuaGame } from './games/gargantua';
import { klondikeGame } from './games/klondike';
import { spiderGame } from './games/spider';
import { tripleKlondikeGame } from './games/tripleKlondike';
import { tripleYukonGame } from './games/tripleYukon';


import type { Card, GameDefinition, GameRulesGuide, GameState, Pile } from './types';

interface RosterEntry {
  id: string;
  title: string;
  decks: 1 | 2 | 3 | 4;
  description: string;
  game?: GameDefinition;
}

interface PointerDragState {
  pileId: string;
  cardIndex: number;
  cards: Card[];
  cardWidth: number;
  startX: number;
  startY: number;
  offsetX: number;
  offsetY: number;
  currentX: number;
  currentY: number;
  hasMoved: boolean;
}

const RULES_BY_GAME_ID: Record<string, GameRulesGuide> = {
  klondike: {
    objective: 'Build all 4 foundation piles up by suit from Ace to King.',
    setup: '1 Deck (52 cards). Deal 28 cards across 7 tableau columns (1 to 7 cards, top card face-up). Remaining 24 cards form the Stock.',
    gameplay: [
      'Stack cards on the tableau in descending order with alternating colors (e.g., black 7 on red 8).',
      'Move any single face-up card or a whole sequence of face-up cards together.',
      'Double-click any exposed card to send it automatically to a valid foundation pile.',
    ],
    emptySpaces: 'Only a King (or a stack led by a King) may be placed into an empty tableau column.',
    stockAndRedeals: 'Click the Stock to deal 1 card to the Waste pile. Unlimited redeals are allowed.',
  },
  freecell: {
    objective: 'Move all 52 cards to the 4 foundation piles, building up by suit from Ace to King.',
    setup: '1 Deck (52 cards). All 52 cards are dealt face-up across 8 tableau columns (4 columns of 7 cards, 4 columns of 6 cards). Four empty Free Cells sit at the top-left.',
    gameplay: [
      'Stack cards on the tableau in descending order with alternating colors.',
      'Use the 4 Free Cells to temporarily hold one card each while maneuvering stacks.',
      'You can drag multi-card sequences at once if enough empty Free Cells and open columns exist to move them one by one.',
    ],
    emptySpaces: 'Any single card (or valid movable sequence) can be placed into an empty tableau column.',
    stockAndRedeals: 'No Stock or Waste pile—every card is visible from the very first move.',
  },
  spider: {
    objective: 'Assemble 8 complete King-to-Ace sequences in the same suit to clear the entire board.',
    setup: '2 Decks (104 cards). Deal 54 cards across 10 columns (4 columns of 6 cards, 6 columns of 5 cards, top card face-up). Remaining 50 cards form the Stock.',
    gameplay: [
      'Place any card onto a card one rank higher regardless of suit (e.g., 7♥ on 8♠).',
      'You may ONLY drag multiple cards together if they form a descending sequence in the SAME suit.',
      'Whenever you complete a full King-to-Ace run in the same suit, it automatically clears to a foundation slot.',
    ],
    emptySpaces: 'Any single card or valid same-suit run may fill an empty column.',
    stockAndRedeals: 'Click the Stock to deal 10 cards (1 to each column). Every column must contain at least 1 card before dealing. No redeals.',
  },
  'forty-thieves': {
    objective: 'Build all 8 foundation piles up by suit from Ace to King.',
    setup: '2 Decks (104 cards). Deal 40 cards face-up across 10 tableau columns (4 cards per column). Remaining 64 cards form the Stock.',
    gameplay: [
      'Stack cards on the tableau in descending order in the SAME suit (e.g., 8♣ on 9♣).',
      'Strict Single-Card Rule: You may only move ONE uncovered top card at a time—never multi-card stacks.',
      'Use empty columns strategically as temporary parking spaces to shift small runs.',
    ],
    emptySpaces: 'Any single uncovered card can be placed into an empty tableau column.',
    stockAndRedeals: 'Click the Stock to deal 1 card to the Waste pile. Only the top Waste card is playable. No redeals.',
  },
  gargantua: {
    objective: 'Build all 8 foundation piles up by suit from Ace to King.',
    setup: '2 Decks (104 cards). Deal 45 cards across 9 tableau columns (1 to 9 cards, top card face-up). Remaining 59 cards form the Stock.',
    gameplay: [
      'Stack cards on the tableau in descending order with alternating colors.',
      'Move any single face-up card or full descending alternating-color sequence together.',
      'Double-click exposed cards to auto-move them to matching foundations.',
    ],
    emptySpaces: 'Only a King (or a stack led by a King) may be placed into an empty tableau column.',
    stockAndRedeals: 'Click the Stock to deal 1 card at a time to the Waste pile.',
  },
  'big-spider': {
    objective: 'Assemble 16 complete King-to-Ace sequences in the same suit across 4 decks.',
    setup: '4 Decks (208 cards). Deal 96 cards across 16 tableau columns (6 cards per column, top card face-up). Remaining 112 cards form the Stock.',
    gameplay: [
      'Place any card onto any card one rank higher regardless of suit.',
      'Only descending sequences of the SAME suit can be dragged together as a group.',
      'Completed King-to-Ace runs of the same suit clear automatically to the 16 top foundation slots.',
    ],
    emptySpaces: 'Any single card or valid same-suit sequence may fill an empty column.',
    stockAndRedeals: 'Click the Stock to deal 16 cards (1 per column). All 16 columns must be non-empty before dealing. No redeals.',
  },
};

const ROSTER: RosterEntry[] = [/*  */
  { id: 'klondike', title: 'Klondike', decks: 1, description: klondikeGame.description, game: klondikeGame },
  { id: 'freecell', title: 'FreeCell', decks: 1, description: freecellGame.description, game: freecellGame },
  { id: 'bowling', title: 'Bowling Solitaire', decks: 1, description: bowlingSolitaireGame.description, game: bowlingSolitaireGame },
  { id: 'accordion', title: 'Accordion', decks: 1, description: accordionGame.description, game: accordionGame },
  { id: 'spider', title: 'Spider Solitaire', decks: 2, description: spiderGame.description, game: spiderGame },
  { id: 'forty-thieves', title: 'Forty Thieves', decks: 2, description: fortyThievesGame.description, game: fortyThievesGame },
  { id: 'double-canfield', title: 'Canfield (Double)', decks: 2, description: doubleCanfieldGame.description, game: doubleCanfieldGame },
  { id: 'gargantua', title: 'Gargantua', decks: 2, description: gargantuaGame.description, game: gargantuaGame },
  { id: 'triple-klondike', title: 'Triple Klondike', decks: 3, description: tripleKlondikeGame.description, game: tripleKlondikeGame },

  { id: 'triple-yukon', title: 'Triple Yukon', decks: 3, description: tripleYukonGame.description, game: tripleYukonGame },

  { id: 'triple-freecell', title: 'Triple FreeCell', decks: 3, description: 'Massive FreeCell with 12 foundation piles and 10 free spaces.' },
  { id: 'quad-klondike', title: 'Quadruple Klondike', decks: 4, description: 'Marathon Solitaire with 16 foundation piles and 16 columns.' },
  { id: 'big-spider', title: 'Big Spider', decks: 4, description: bigSpiderGame.description, game: bigSpiderGame },
  { id: 'four-deck-forty-thieves', title: 'Four-Deck Forty Thieves', decks: 4, description: 'Massive Forty Thieves with 16 foundations and 16 columns.' },
];

function checkHasAnyMoves(game: GameDefinition, state: GameState): boolean {
  if (state.won || game.layoutMode === 'pyramid') return true;

  const stock = state.piles.find((p) => p.type === 'stock');
  if (stock) {
    if (stock.cards.length > 0) {
      const res = game.onCardClick(state, stock.id, stock.cards.length - 1, false);
      if (res.moved) return true;
    } else if (game.onEmptyPileClick) {
      const res = game.onEmptyPileClick(state, stock.id);
      if (res.moved) return true;
    }
  }

  for (const sourcePile of state.piles) {
    for (let cardIndex = 0; cardIndex < sourcePile.cards.length; cardIndex++) {
      if (!game.canDrag(state, sourcePile.id, cardIndex)) continue;

      for (const targetPile of state.piles) {
        if (sourcePile.id === targetPile.id) continue;
        if (sourcePile.type === 'foundation' && targetPile.type === 'foundation') continue;

        if (game.canDrop(state, sourcePile.id, cardIndex, targetPile.id)) {
          return true;
        }
      }
    }
  }

  return false;
}

export function App() {
  const [activeGame, setActiveGame] = useState<GameDefinition>(klondikeGame);
  const [gameState, setGameState] = useState<GameState>(() => klondikeGame.setup());
  const [history, setHistory] = useState<GameState[]>(new Array<GameState>());
  const [selected, setSelected] = useState<{ pileId: string; cardIndex: number } | null>(null);
  const [pointerDrag, setPointerDrag] = useState<PointerDragState | null>(null);
  const [hoverPileId, setHoverPileId] = useState<string | null>(null);
  const [lobbyOpen, setLobbyOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const [sfxOn, setSfxOn] = useState(true);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [dismissedStuckAtMove, setDismissedStuckAtMove] = useState<number | null>(null);

  const pileRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const lastClickRef = useRef<{ time: number; pileId: string; cardIndex: number } | null>(null);

  const isOutOfMoves = useMemo(() => {
    if (gameState.won || activeGame.layoutMode === 'pyramid') return false;
    return !checkHasAnyMoves(activeGame, gameState);
  }, [activeGame, gameState]);

  const [autoCompleting, setAutoCompleting] = useState(false);

  const canAutoComplete = useMemo(() => {
    if (gameState.won || activeGame.layoutMode !== 'columns') return false;
    const foundations = gameState.piles.filter((p) => p.type === 'foundation');
    if (foundations.length === 0) return false;

    // Require Stock, Waste, and Reserve to be empty, and all Tableau cards to be face-up
    for (const p of gameState.piles) {
      if (['stock', 'waste', 'reserve'].includes(p.type) && p.cards.length > 0) {
        return false;
      }
      if (p.type === 'tableau' && p.cards.some((c) => !c.faceUp)) {
        return false;
      }
    }

    // Must have at least one card left outside foundations
    return gameState.piles.some(
      (p) => p.type !== 'foundation' && p.cards.length > 0
    );
  }, [activeGame, gameState]);

  useEffect(() => {
    if (!autoCompleting) return;
    if (gameState.won) {
      setAutoCompleting(false);
      return;
    }

    const timer = window.setTimeout(() => {
      const foundations = gameState.piles.filter((p) => p.type === 'foundation');
      const sourcePiles = gameState.piles.filter((p) =>
        ['tableau', 'freecell'].includes(p.type)
      );

      for (const src of sourcePiles) {
        if (src.cards.length === 0) continue;
        const topIdx = src.cards.length - 1;
        for (const f of foundations) {
          if (activeGame.canDrop(gameState, src.id, topIdx, f.id)) {
            const res = activeGame.onDrop(gameState, src.id, topIdx, f.id);
            if (res.moved) {
              applyNewState(res.piles);
              return;
            }
          }
        }
      }

      // Stop if no more cards can legally move up
      setAutoCompleting(false);
    }, 65);

    return () => window.clearTimeout(timer);
  }, [autoCompleting, gameState, activeGame]);



  useEffect(() => {
    if (gameState.won || isOutOfMoves || rulesOpen || lobbyOpen) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [gameState.won, isOutOfMoves, rulesOpen, lobbyOpen, activeGame]);

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const applyNewState = (nextPiles: Pile[], nextCustom?: Record<string, unknown>) => {
    const candidateState: GameState = {
      ...gameState,
      piles: nextPiles,
      custom: nextCustom ?? gameState.custom,
    };
    const nextWon = activeGame.checkWin(candidateState);
    setHistory((prev) => [...prev, gameState]);
    setGameState({
      ...candidateState,
      moves: gameState.moves + 1,
      won: nextWon,
    });
    setSelected(null);
    setDismissedStuckAtMove(null);
    soundEngine.playCardSnap();
  };

  const handleNewGame = (game: GameDefinition = activeGame) => {
    setActiveGame(game);
    setGameState(game.setup());
    setHistory(new Array<GameState>());
    setSelected(null);
    setPointerDrag(null);
    setHoverPileId(null);
    setElapsedSeconds(0);
    setDismissedStuckAtMove(null);
    setLobbyOpen(false);
    setRulesOpen(false);
    setAutoCompleting(false);
    soundEngine.playCardSlide();
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setGameState(previous);
    setSelected(null);
    setPointerDrag(null);
    setDismissedStuckAtMove(null);
    setAutoCompleting(false);
    soundEngine.playCardSlide();
  };

  const handleBowlingCardClick = (pileId: string) => {
    const snapshot: GameState = {
      ...gameState,
      piles: gameState.piles.map((p) => ({ ...p, cards: p.cards.map((c) => ({ ...c })) })),
      custom: gameState.custom ? structuredClone(gameState.custom) : undefined,
    };
    const res = activeGame.onCardClick(snapshot, pileId, 0, false);
    if (res.moved) {
      applyNewState(res.piles, snapshot.custom);
    }
  };

  const handleBowlingEndRoll = () => {
    setHistory((prev) => [...prev, gameState]);
    const nextState = advanceBowlingRoll(gameState);
    setGameState(nextState);
    soundEngine.playCardSlide();
  };

  const handleCardClickAction = (pile: Pile, cardIndex: number, isDouble: boolean) => {
    if (pile.type === 'stock') {
      const res = activeGame.onCardClick(gameState, pile.id, cardIndex, false);
      if (res.moved) applyNewState(res.piles);
      return;
    }

    if (isDouble) {
      const res = activeGame.onCardClick(gameState, pile.id, cardIndex, true);
      if (res.moved) {
        applyNewState(res.piles);
        return;
      }
    }

    if (selected) {
      if (selected.pileId === pile.id && selected.cardIndex === cardIndex) {
        setSelected(null);
        return;
      }
      const res = activeGame.onDrop(gameState, selected.pileId, selected.cardIndex, pile.id);
      if (res.moved) {
        applyNewState(res.piles);
        return;
      }
    }

    if (activeGame.canDrag(gameState, pile.id, cardIndex)) {
      setSelected({ pileId: pile.id, cardIndex });
      soundEngine.playCardSlide();
    } else {
      setSelected(null);
    }
  };

  const handleEmptySlotClick = (pile: Pile) => {
    if (selected) {
      const res = activeGame.onDrop(gameState, selected.pileId, selected.cardIndex, pile.id);
      if (res.moved) {
        applyNewState(res.piles);
        return;
      }
      setSelected(null);
    }

    if (activeGame.onEmptyPileClick) {
      const res = activeGame.onEmptyPileClick(gameState, pile.id);
      if (res.moved) applyNewState(res.piles);
    }
  };

  const findPileAtPoint = (x: number, y: number, excludePileId?: string): string | null => {
    let bestPileId: string | null = null;
    let bestDistance = Infinity;

    for (const [pileId, el] of Object.entries(pileRefs.current)) {
      if (!el || pileId === excludePileId) continue;
      const rect = el.getBoundingClientRect();
      const padX = 12;
      const padY = 18;

      let effectiveBottom = rect.bottom;
      if (activeGame.layoutMode === 'columns') {
        const lastCardEl = el.lastElementChild as HTMLElement | null;
        if (lastCardEl) {
          const lastCardRect = lastCardEl.getBoundingClientRect();
          if (lastCardRect.bottom > effectiveBottom) {
            effectiveBottom = lastCardRect.bottom;
          }
        }
      }

      if (
        x >= rect.left - padX &&
        x <= rect.right + padX &&
        y >= rect.top - padY &&
        y <= effectiveBottom + padY
      ) {
        const centerX = rect.left + rect.width / 2;
        const centerY = Math.min(effectiveBottom, Math.max(rect.top, y));
        const dist = Math.hypot(x - centerX, y - centerY);
        if (dist < bestDistance) {
          bestDistance = dist;
          bestPileId = pileId;
        }
      }
    }
    return bestPileId;
  };

  const handleCardPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    pile: Pile,
    cardIndex: number
  ) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.stopPropagation();

    if (pile.type === 'stock') {
      handleCardClickAction(pile, cardIndex, false);
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const draggable = activeGame.canDrag(gameState, pile.id, cardIndex);

    if (!draggable) {
      handleCardClickAction(pile, cardIndex, false);
      return;
    }

    const firstReferenceId =
      activeGame.layoutMode === 'wrapping-row'
        ? gameState.piles.find((p) => p.type === 'row')?.id
        : gameState.piles.find((p) => p.type === 'tableau')?.id;

    const referenceWidth = firstReferenceId
      ? pileRefs.current[firstReferenceId]?.getBoundingClientRect().width
      : undefined;
    const targetDragWidth = referenceWidth || rect.width;

    const relX = rect.width > 0 ? (e.clientX - rect.left) / rect.width : 0.5;
    const relY = rect.height > 0 ? (e.clientY - rect.top) / rect.height : 0.2;
    const targetDragHeight = targetDragWidth * 1.4;

    setPointerDrag({
      pileId: pile.id,
      cardIndex,
      cards:
        activeGame.layoutMode === 'wrapping-row'
          ? Array.of(pile.cards[pile.cards.length - 1])
          : pile.cards.slice(cardIndex),
      cardWidth: targetDragWidth,
      startX: e.clientX,
      startY: e.clientY,
      offsetX: relX * targetDragWidth,
      offsetY: relY * targetDragHeight,
      currentX: e.clientX,
      currentY: e.clientY,
      hasMoved: false,
    });
  };

  useEffect(() => {
    if (!pointerDrag) return;

    const handleWindowPointerMove = (e: PointerEvent) => {
      const dx = e.clientX - pointerDrag.startX;
      const dy = e.clientY - pointerDrag.startY;
      const moved = pointerDrag.hasMoved || Math.hypot(dx, dy) > 6;

      if (moved && !pointerDrag.hasMoved) {
        soundEngine.playCardSlide();
      }

      setPointerDrag((prev) =>
        prev
          ? {
            ...prev,
            currentX: e.clientX,
            currentY: e.clientY,
            hasMoved: moved,
          }
          : null
      );

      if (moved) {
        const targetId = findPileAtPoint(e.clientX, e.clientY, pointerDrag.pileId);
        setHoverPileId(targetId);
      }
    };

    const handleWindowPointerUp = (e: PointerEvent) => {
      const drag = pointerDrag;
      setPointerDrag(null);
      setHoverPileId(null);

      if (!drag.hasMoved) {
        const now = Date.now();
        const last = lastClickRef.current;
        const isDouble =
          Boolean(last) &&
          last!.pileId === drag.pileId &&
          last!.cardIndex === drag.cardIndex &&
          now - last!.time < 340;

        lastClickRef.current = isDouble
          ? null
          : { time: now, pileId: drag.pileId, cardIndex: drag.cardIndex };

        const pile = gameState.piles.find((p) => p.id === drag.pileId);
        if (pile) {
          handleCardClickAction(pile, drag.cardIndex, isDouble);
        }
        return;
      }

      const targetId = findPileAtPoint(e.clientX, e.clientY, drag.pileId);
      if (targetId) {
        const res = activeGame.onDrop(gameState, drag.pileId, drag.cardIndex, targetId);
        if (res.moved) {
          applyNewState(res.piles);
        }
      }
    };

    window.addEventListener('pointermove', handleWindowPointerMove);
    window.addEventListener('pointerup', handleWindowPointerUp);
    return () => {
      window.removeEventListener('pointermove', handleWindowPointerMove);
      window.removeEventListener('pointerup', handleWindowPointerUp);
    };
  });

  const leftTopPiles = useMemo(
    () =>
      gameState.piles.filter((p) =>
        Array.of('stock', 'waste', 'freecell', 'reserve').includes(p.type)
      ),
    [gameState.piles]
  );

  const foundationPiles = useMemo(
    () => gameState.piles.filter((p) => p.type === 'foundation'),
    [gameState.piles]
  );

  const tableauPiles = useMemo(
    () => gameState.piles.filter((p) => p.type === 'tableau'),
    [gameState.piles]
  );

  const rowPiles = useMemo(
    () => gameState.piles.filter((p) => p.type === 'row'),
    [gameState.piles]
  );

  const colCount = Math.max(activeGame.maxColumns, tableauPiles.length, 7);
  const totalTopSlots = leftTopPiles.length + foundationPiles.length;
  const shouldCompactTopRow = totalTopSlots > colCount + 1;

  const topSlotDivisor = totalTopSlots + 1;

  const rowCardWidthStyle: React.CSSProperties = {
    width: `clamp(52px, calc((92vw - 12 * 8px) / 13), 102px)`,
  };
  const cardWidthStyle: React.CSSProperties = {
    width: `clamp(48px, calc((94vw - ${(colCount - 1) * 10}px) / ${colCount}), 126px)`,
  };

  const topCardWidthStyle: React.CSSProperties = shouldCompactTopRow
    ? {
      width: `clamp(38px, calc((92vw - ${(topSlotDivisor - 1) * 6}px) / ${topSlotDivisor}), 96px)`,
    }
    : cardWidthStyle;

  const getCardTopOffsetPx = (pile: Pile, idx: number, isFaceUp: boolean): number => {
    if (idx === 0) return 0;
    const isWideBoard = colCount >= 12;
    const totalCards = pile.cards.length;

    if (!isFaceUp) {
      return isWideBoard ? 9 : 12;
    }

    const baseHeaderPx = isWideBoard ? 36 : 42;
    if (totalCards > 13) {
      return Math.max(isWideBoard ? 30 : 34, baseHeaderPx - Math.floor((totalCards - 13) * 0.6));
    }
    return baseHeaderPx;
  };

  const isDraggingActive = Boolean(pointerDrag?.hasMoved);
  const showOutOfMovesModal = isOutOfMoves && dismissedStuckAtMove !== gameState.moves;
  const activeRules = activeGame.rules || RULES_BY_GAME_ID[activeGame.id];

  const activeSourceForHints = isDraggingActive
    ? { pileId: pointerDrag!.pileId, cardIndex: pointerDrag!.cardIndex }
    : selected;

  const bowlingCustom =
    activeGame.layoutMode === 'pyramid'
      ? (gameState.custom as unknown as BowlingCustomState | undefined)
      : undefined;

  const deckTiers = Array.of<1 | 2 | 3 | 4>(1, 2, 3, 4);

  return (
    <div className="min-h-screen w-full felt-table text-amber-50 flex flex-col overflow-x-hidden touch-none">
      {/* Top Luxury Command Bar */}
      <header className="w-full bg-emerald-950/85 border-b border-amber-500/30 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-lg z-20">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            onClick={() => setLobbyOpen(true)}
            className="px-3.5 py-1.5 rounded-md bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 font-semibold text-sm flex items-center gap-2 transition cursor-pointer"
          >
            <span>♠</span>
            <span>Games ({ROSTER.length})</span>
          </button>
          <button
            onClick={() => setRulesOpen(true)}
            title="View Rules for Current Game"
            className="px-3 py-1.5 rounded-md bg-emerald-900/90 hover:bg-emerald-800 border border-amber-400/40 text-amber-200 font-semibold text-xs sm:text-sm flex items-center gap-1.5 transition cursor-pointer"
          >
            <span>?</span>
            <span>Rules</span>
          </button>
          <div>
            <h1 className="text-base sm:text-lg font-bold text-amber-300 tracking-wide leading-tight">
              {activeGame.title}
            </h1>
            <p className="text-[11px] text-emerald-200/80 hidden sm:block">
              {activeGame.decks} {activeGame.decks === 1 ? 'Deck' : 'Decks'} • Royal Table Edition
            </p>
          </div>
        </div>

        {/* Center Stats */}
        <div className="flex items-center gap-4 text-xs sm:text-sm bg-black/25 px-3.5 py-1.5 rounded-full border border-amber-500/20">
          {bowlingCustom ? (
            <>
              <div>
                <span className="text-emerald-300/80 mr-1">Frame:</span>
                <span className="font-bold text-amber-200">
                  {Math.min(10, bowlingCustom.currentFrame)} / 10
                </span>
              </div>
              <div className="h-3.5 w-px bg-amber-500/30" />
              <div>
                <span className="text-emerald-300/80 mr-1">Ball:</span>
                <span className="font-bold text-amber-200">{bowlingCustom.currentBall}</span>
              </div>
              <div className="h-3.5 w-px bg-amber-500/30" />
              <div>
                <span className="text-emerald-300/80 mr-1">Score:</span>
                <span className="font-bold text-amber-300">
                  {[...bowlingCustom.frames]
                    .reverse()
                    .find((f) => f.cumulativeScore !== null)?.cumulativeScore ?? 0}
                </span>
              </div>
            </>
          ) : (
            <>
              <div>
                <span className="text-emerald-300/80 mr-1">Moves:</span>
                <span className="font-bold text-amber-200">{gameState.moves}</span>
              </div>
              {activeGame.layoutMode === 'wrapping-row' && (
                <>
                  <div className="h-3.5 w-px bg-amber-500/30" />
                  <div>
                    <span className="text-emerald-300/80 mr-1">Piles Left:</span>
                    <span className="font-bold text-amber-200">{rowPiles.length}</span>
                  </div>
                </>
              )}
              <div className="h-3.5 w-px bg-amber-500/30" />
              <div>
                <span className="text-emerald-300/80 mr-1">Time:</span>
                <span className="font-bold text-amber-200 font-mono">
                  {formatTime(elapsedSeconds)}
                </span>
              </div>
              {isOutOfMoves && (
                <>
                  <div className="h-3.5 w-px bg-amber-500/30" />
                  <span className="text-rose-300 font-semibold text-xs">No Moves Left</span>
                </>
              )}
            </>
          )}
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          {canAutoComplete && !autoCompleting && (
            <button
              onClick={() => setAutoCompleting(true)}
              className="px-3.5 py-1.5 rounded bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-emerald-950 font-bold text-xs sm:text-sm shadow-lg animate-pulse cursor-pointer"
            >
              ✨ Auto-Complete
            </button>
          )}

          <button
            onClick={handleUndo}
            disabled={history.length === 0}
            className="px-3 py-1.5 rounded bg-emerald-900/90 hover:bg-emerald-800 disabled:opacity-40 border border-amber-500/30 text-xs sm:text-sm font-medium transition cursor-pointer disabled:cursor-not-allowed"
          >
            ↩ Undo
          </button>
          <button
            onClick={() => handleNewGame(activeGame)}
            className="px-3 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs sm:text-sm shadow transition cursor-pointer"
          >
            New Deal
          </button>
          <button
            onClick={() => setMusicOn(soundEngine.toggleMusic())}
            title="Toggle Soft Classical Piano"
            className={`px-2.5 py-1.5 rounded border text-xs sm:text-sm transition cursor-pointer ${musicOn
              ? 'bg-amber-500/30 border-amber-400 text-amber-200'
              : 'bg-emerald-900/70 border-amber-500/20 text-emerald-200/70'
              }`}
          >
            {musicOn ? '🎵 Music On' : '🎵 Music'}
          </button>
          <button
            onClick={() => setSfxOn(soundEngine.toggleSfx())}
            title="Toggle Card Sound Effects"
            className={`px-2.5 py-1.5 rounded border text-xs sm:text-sm transition cursor-pointer ${sfxOn
              ? 'bg-emerald-800/80 border-amber-400/40 text-amber-100'
              : 'bg-emerald-950/60 border-amber-500/20 text-emerald-400/50'
              }`}
          >
            {sfxOn ? '🔊' : '🔇'}
          </button>
        </div>
      </header>

      {/* Main Card Table Area */}
      <main className="flex-1 w-full max-w-[1750px] mx-auto px-3 sm:px-5 py-4 flex flex-col gap-5" onDoubleClick={() => canAutoComplete && setAutoCompleting(true)}>
        {activeGame.layoutMode === 'pyramid' && bowlingCustom ? (
          <BowlingBoard
            gameState={gameState}
            bowlingCustom={bowlingCustom}
            onCardClick={handleBowlingCardClick}
            onEndRoll={handleBowlingEndRoll}
          />
        ) : activeGame.layoutMode === 'wrapping-row' ? (
          /* Wrapping Horizontal Row Mode (Accordion) */
          <section className="flex flex-col gap-3 flex-1">
            <div className="text-center text-xs text-emerald-200/85">
              Drag or click any card onto a matching <strong>Suit</strong> or <strong>Rank</strong>{' '}
              <strong>1 space</strong> or <strong>3 spaces</strong> to its left (or double-click to auto-jump).
            </div>

            <div className="flex flex-wrap items-start justify-center gap-2 sm:gap-2.5 pt-1">
              {rowPiles.map((pile) => {
                const topIdx = pile.cards.length - 1;
                const topCard = pile.cards[topIdx];
                if (!topCard) return null;

                const isBeingDragged = isDraggingActive && pointerDrag?.pileId === pile.id;
                const revealedCard = isBeingDragged && topIdx > 0 ? pile.cards[topIdx - 1] : null;

                const isValidHintTarget =
                  Boolean(activeSourceForHints) &&
                  activeSourceForHints!.pileId !== pile.id &&
                  activeGame.canDrop(
                    gameState,
                    activeSourceForHints!.pileId,
                    activeSourceForHints!.cardIndex,
                    pile.id
                  );

                const isHoveredDrop = isDraggingActive && hoverPileId === pile.id && isValidHintTarget;

                return (
                  <div
                    key={pile.id}
                    ref={(el) => {
                      pileRefs.current[pile.id] = el;
                    }}
                    style={rowCardWidthStyle}
                    className={`aspect-[2.5/3.5] rounded-lg relative transition-all ${isHoveredDrop
                      ? 'ring-3 ring-amber-300 scale-105 z-20'
                      : isValidHintTarget
                        ? 'ring-2 ring-amber-400/85 shadow-[0_0_15px_rgba(251,191,36,0.45)]'
                        : ''
                      }`}
                  >
                    {revealedCard && (
                      <div className="w-full absolute inset-0 pointer-events-none">
                        <PlayingCard card={revealedCard} draggable={false} />
                      </div>
                    )}

                    <div
                      onPointerDown={(e) => handleCardPointerDown(e, pile, topIdx)}
                      className={`w-full relative z-10 ${isBeingDragged ? 'opacity-0' : 'opacity-100'}`}
                    >
                      <PlayingCard
                        card={topCard}
                        selected={selected?.pileId === pile.id}
                        draggable={false}
                      />
                    </div>

                    {pile.cards.length > 1 && !isBeingDragged && (
                      <div className="absolute -bottom-1.5 -right-1.5 z-20 bg-emerald-950 border border-amber-400 text-amber-200 text-[10px] font-bold px-1.5 py-0.5 rounded-full shadow">
                        {pile.cards.length}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        ) : (
          /* Standard Column-Based Games */
          <>
            <section className="flex flex-nowrap items-center justify-between gap-2 w-full">
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                {leftTopPiles.map((pile) => {
                  const topIdx = pile.cards.length - 1;
                  const topCard = pile.cards[topIdx];
                  const isValidDrop =
                    isDraggingActive &&
                    hoverPileId === pile.id &&
                    pointerDrag &&
                    activeGame.canDrop(gameState, pointerDrag.pileId, pointerDrag.cardIndex, pile.id);
                  const isBeingDragged =
                    isDraggingActive &&
                    pointerDrag?.pileId === pile.id &&
                    pointerDrag.cardIndex === topIdx;

                  const revealedCard = isBeingDragged && topIdx > 0 ? pile.cards[topIdx - 1] : null;
                  const canRedealStock = pile.type === 'stock' && Boolean(activeGame.onEmptyPileClick);

                  return (
                    <div
                      key={pile.id}
                      ref={(el) => {
                        pileRefs.current[pile.id] = el;
                      }}
                      style={topCardWidthStyle}
                      onClick={() => !topCard && handleEmptySlotClick(pile)}
                      className={`aspect-[2.5/3.5] rounded-lg border-2 border-dashed border-amber-400/30 bg-black/20 flex items-center justify-center relative transition-all ${isValidDrop ? 'ring-2 ring-amber-400 bg-amber-400/20 scale-105' : ''
                        } ${!topCard && canRedealStock ? 'cursor-pointer hover:border-amber-400/60' : ''}`}
                    >
                      {revealedCard && (
                        <div className="w-full absolute inset-0 pointer-events-none">
                          <PlayingCard card={revealedCard} draggable={false} />
                        </div>
                      )}

                      {topCard ? (
                        <div
                          onPointerDown={(e) => handleCardPointerDown(e, pile, topIdx)}
                          className={`w-full relative z-10 ${isBeingDragged ? 'opacity-0' : 'opacity-100'}`}
                        >
                          <PlayingCard
                            card={topCard}
                            selected={selected?.pileId === pile.id && selected.cardIndex === topIdx}
                            draggable={false}
                          />
                        </div>
                      ) : (
                        <span className="text-[10px] uppercase tracking-wider text-amber-300/45 text-center px-1 leading-tight">
                          {pile.type === 'stock'
                            ? canRedealStock
                              ? '↻ Redeal'
                              : 'No Redeal'
                            : pile.label || pile.type}
                        </span>
                      )}

                      {pile.type === 'reserve' && pile.cards.length > 0 && !isBeingDragged && (
                        <div className="absolute -bottom-1.5 -right-1.5 z-20 bg-emerald-950 border border-amber-400 text-amber-200 text-[10px] font-bold px-1.5 rounded-full shadow">
                          {pile.cards.length}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-nowrap items-center justify-end gap-1 sm:gap-1.5">
                {foundationPiles.map((pile) => {
                  const topIdx = pile.cards.length - 1;
                  const topCard = pile.cards[topIdx];
                  const isValidDrop =
                    isDraggingActive &&
                    hoverPileId === pile.id &&
                    pointerDrag &&
                    activeGame.canDrop(gameState, pointerDrag.pileId, pointerDrag.cardIndex, pile.id);
                  const isBeingDragged =
                    isDraggingActive &&
                    pointerDrag?.pileId === pile.id &&
                    pointerDrag.cardIndex === topIdx;

                  const revealedCard = isBeingDragged && topIdx > 0 ? pile.cards[topIdx - 1] : null;

                  return (
                    <div
                      key={pile.id}
                      ref={(el) => {
                        pileRefs.current[pile.id] = el;
                      }}
                      style={topCardWidthStyle}
                      onClick={() => handleEmptySlotClick(pile)}
                      className={`aspect-[2.5/3.5] rounded-lg border border-amber-400/35 bg-black/25 flex items-center justify-center relative transition-all ${isValidDrop ? 'ring-2 ring-amber-400 bg-amber-400/20 scale-105' : ''
                        }`}
                    >
                      {revealedCard && (
                        <div className="w-full absolute inset-0 pointer-events-none">
                          <PlayingCard card={revealedCard} draggable={false} />
                        </div>
                      )}

                      {topCard ? (
                        <div
                          onPointerDown={(e) => handleCardPointerDown(e, pile, topIdx)}
                          className={`w-full relative z-10 ${isBeingDragged ? 'opacity-0' : 'opacity-100'}`}
                        >
                          <PlayingCard
                            card={topCard}
                            selected={selected?.pileId === pile.id && selected.cardIndex === topIdx}
                            draggable={false}
                          />
                        </div>
                      ) : (
                        <span className="text-xs sm:text-base font-bold text-amber-400/30">
                          {pile.label || 'A'}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Tableau Columns Zone */}
            <section className="flex items-start justify-center gap-2 sm:gap-2.5 flex-1">
              {tableauPiles.map((pile) => {
                const isValidDrop =
                  isDraggingActive &&
                  hoverPileId === pile.id &&
                  pointerDrag &&
                  activeGame.canDrop(gameState, pointerDrag.pileId, pointerDrag.cardIndex, pile.id);

                let totalStackOffset = 0;
                pile.cards.forEach((card, idx) => {
                  if (idx > 0) {
                    totalStackOffset += getCardTopOffsetPx(pile, idx, card.faceUp);
                  }
                });

                return (
                  <div
                    key={pile.id}
                    ref={(el) => {
                      pileRefs.current[pile.id] = el;
                    }}
                    style={{
                      ...cardWidthStyle,
                      paddingBottom: pile.cards.length > 1 ? `${totalStackOffset}px` : undefined,
                    }}
                    onClick={() => pile.cards.length === 0 && handleEmptySlotClick(pile)}
                    className={`min-h-[340px] rounded-lg relative flex flex-col transition-all ${isValidDrop ? 'ring-2 ring-amber-400/90 bg-amber-400/10' : ''
                      }`}
                  >
                    {pile.cards.length === 0 ? (
                      <div className="w-full aspect-[2.5/3.5] rounded-lg border border-dashed border-amber-400/20 flex items-center justify-center text-amber-300/20 text-sm font-bold">
                        K
                      </div>
                    ) : (
                      (() => {
                        let cumulativeTop = 0;
                        return pile.cards.map((card, idx) => {
                          if (idx > 0) {
                            cumulativeTop += getCardTopOffsetPx(pile, idx, card.faceUp);
                          }
                          const isSelected =
                            selected?.pileId === pile.id && idx >= selected.cardIndex;
                          const isBeingDragged =
                            isDraggingActive &&
                            pointerDrag?.pileId === pile.id &&
                            idx >= pointerDrag.cardIndex;

                          return (
                            <div
                              key={card.id}
                              onPointerDown={(e) => handleCardPointerDown(e, pile, idx)}
                              className={`w-full ${idx === 0 ? 'relative' : 'absolute left-0 right-0'
                                } ${isBeingDragged ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
                              style={{
                                top: idx === 0 ? undefined : `${cumulativeTop}px`,
                                zIndex: idx + 1,
                              }}
                            >
                              <PlayingCard
                                card={card}
                                selected={isSelected}
                                draggable={false}
                              />
                            </div>
                          );
                        });
                      })()
                    )}
                  </div>
                );
              })}
            </section>
          </>
        )}
      </main>

      {/* Smooth Floating Drag Overlay */}
      {isDraggingActive && pointerDrag && (
        <div
          style={{
            position: 'fixed',
            left: pointerDrag.currentX - pointerDrag.offsetX,
            top: pointerDrag.currentY - pointerDrag.offsetY,
            width: pointerDrag.cardWidth,
            zIndex: 9999,
            pointerEvents: 'none',
          }}
          className="drop-shadow-[0_18px_24px_rgba(0,0,0,0.55)]"
        >
          {pointerDrag.cards.map((card, idx) => {
            const stepPx = colCount >= 12 ? 36 : 42;
            return (
              <div
                key={card.id}
                className={idx === 0 ? 'relative w-full' : 'absolute left-0 right-0 w-full'}
                style={{
                  top: idx === 0 ? undefined : `${idx * stepPx}px`,
                  zIndex: idx + 1,
                }}
              >
                <PlayingCard card={card} draggable={false} />
              </div>
            );
          })}
        </div>
      )}

      {/* Game Rules Modal */}
      {rulesOpen && (
        <div
          onClick={() => setRulesOpen(false)}
          className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center z-50 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-emerald-950 border-2 border-amber-400/70 rounded-xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-amber-500/30 flex items-center justify-between bg-black/30">
              <div>
                <div className="text-xs uppercase tracking-wider text-amber-400 font-semibold">
                  How to Play • {activeGame.decks} {activeGame.decks === 1 ? 'Deck' : 'Decks'}
                </div>
                <h2 className="text-xl font-bold text-amber-200">{activeGame.title} Rules</h2>
              </div>
              <button
                onClick={() => setRulesOpen(false)}
                className="px-3 py-1 rounded bg-emerald-900 hover:bg-emerald-800 text-amber-200 text-sm cursor-pointer"
              >
                ✕ Close
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-sm text-emerald-100/95 leading-relaxed">
              {activeRules ? (
                <>
                  <div className="bg-black/25 border border-amber-500/25 rounded-lg p-3.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-1">
                      Objective
                    </h3>
                    <p className="text-amber-50 font-medium">{activeRules.objective}</p>
                  </div>
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-1">
                      Deal &amp; Setup
                    </h3>
                    <p>{activeRules.setup}</p>
                  </div>
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-1.5">
                      Card Movement &amp; Building
                    </h3>
                    <ul className="list-disc pl-5 space-y-1.5">
                      {activeRules.gameplay.map((rule, i) => (
                        <li key={i}>{rule}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div className="bg-emerald-900/40 border border-amber-500/20 rounded-lg p-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-1">
                        Empty Spaces
                      </h4>
                      <p className="text-xs">{activeRules.emptySpaces}</p>
                    </div>
                    <div className="bg-emerald-900/40 border border-amber-500/20 rounded-lg p-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-1">
                        Stock &amp; Redeals
                      </h4>
                      <p className="text-xs">{activeRules.stockAndRedeals}</p>
                    </div>
                  </div>
                </>
              ) : (
                <p>{activeGame.description}</p>
              )}
            </div>

            <div className="px-6 py-3 border-t border-amber-500/25 bg-black/20 flex justify-end">
              <button
                onClick={() => setRulesOpen(false)}
                className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-emerald-950 font-bold text-sm cursor-pointer"
              >
                Back to Table
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Out of Moves / Deadlock Overlay */}
      {showOutOfMovesModal && (
        <div className="fixed inset-0 bg-black/65 backdrop-blur-xs flex items-center justify-center z-40 p-4">
          <div className="bg-emerald-950 border-2 border-amber-500/70 rounded-xl p-7 max-w-md w-full text-center shadow-2xl">
            <div className="text-3xl mb-2">♠</div>
            <h2 className="text-2xl font-bold text-amber-300 mb-2">No More Moves Left</h2>
            <p className="text-emerald-100/90 text-sm mb-6 leading-relaxed">
              There are no legal moves remaining on the board. You can step back with{' '}
              <strong>Undo</strong> to try a different path, or start a fresh deal.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              {history.length > 0 && (
                <button
                  onClick={handleUndo}
                  className="px-4 py-2.5 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-amber-100 font-semibold border border-amber-400/40 cursor-pointer"
                >
                  ↩ Undo Last Move
                </button>
              )}
              <button
                onClick={() => handleNewGame(activeGame)}
                className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-emerald-950 font-bold cursor-pointer"
              >
                New Deal
              </button>
              <button
                onClick={() => setDismissedStuckAtMove(gameState.moves)}
                className="px-3.5 py-2.5 rounded-lg bg-black/30 hover:bg-black/45 text-emerald-200/80 text-xs cursor-pointer"
              >
                Inspect Board
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Victory Overlay */}
      {gameState.won && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center z-40 p-4">
          <div className="bg-emerald-950 border-2 border-amber-400 rounded-xl p-8 max-w-md w-full text-center shadow-2xl">
            <div className="text-4xl mb-2">👑</div>
            <h2 className="text-2xl font-bold text-amber-300 mb-2">
              {bowlingCustom ? '10 Frames Complete!' : 'Victory!'}
            </h2>
            <p className="text-emerald-100 mb-6">
              {bowlingCustom ? (
                <>
                  Final Bowling Score:{' '}
                  <span className="text-amber-300 font-bold text-xl">
                    {bowlingCustom.frames.at(9)?.cumulativeScore ?? 0}
                  </span>
                </>
              ) : (
                <>
                  You completed <strong>{activeGame.title}</strong> in{' '}
                  <span className="text-amber-300 font-bold">{gameState.moves}</span> moves (
                  {formatTime(elapsedSeconds)}).
                </>
              )}
            </p>
            <div className="flex justify-center gap-3">
              <button
                onClick={() => handleNewGame(activeGame)}
                className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-emerald-950 font-bold cursor-pointer"
              >
                Play Again
              </button>
              <button
                onClick={() => setLobbyOpen(true)}
                className="px-5 py-2.5 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-amber-100 font-semibold border border-amber-400/40 cursor-pointer"
              >
                Choose Another Game
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 14-Game Selector Lobby Modal */}
      {lobbyOpen && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-emerald-950 border-2 border-amber-500/50 rounded-xl max-w-4xl w-full max-h-[88vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-amber-500/30 flex items-center justify-between bg-black/25">
              <div>
                <h2 className="text-xl font-bold text-amber-300">Solitaire Collection Lobby</h2>
                <p className="text-xs text-emerald-200/80">Select a table by deck count (1 to 4 Decks)</p>
              </div>
              <button
                onClick={() => setLobbyOpen(false)}
                className="px-3 py-1 rounded bg-emerald-900 hover:bg-emerald-800 text-amber-200 text-sm cursor-pointer"
              >
                ✕ Close
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              {deckTiers.map((deckCount) => (
                <div key={deckCount}>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-amber-400 border-b border-amber-500/20 pb-1.5 mb-3">
                    {deckCount} {deckCount === 1 ? 'Deck (52 Cards)' : `Decks (${deckCount * 52} Cards)`}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {ROSTER.filter((r) => r.decks === deckCount).map((entry) => {
                      const playable = Boolean(entry.game);
                      const isCurrent = activeGame.id === entry.id;
                      return (
                        <button
                          key={entry.id}
                          disabled={!playable}
                          onClick={() => entry.game && handleNewGame(entry.game)}
                          className={`text-left p-3.5 rounded-lg border transition flex flex-col justify-between ${playable
                            ? isCurrent
                              ? 'bg-amber-500/20 border-amber-400 cursor-pointer'
                              : 'bg-emerald-900/50 hover:bg-emerald-800/70 border-amber-500/30 cursor-pointer'
                            : 'bg-black/25 border-white/10 opacity-60 cursor-not-allowed'
                            }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="font-bold text-amber-200">{entry.title}</span>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${playable
                                ? 'bg-emerald-600/60 text-emerald-100 border border-emerald-400/40'
                                : 'bg-white/10 text-gray-300'
                                }`}
                            >
                              {playable ? 'Playable' : 'Coming Soon'}
                            </span>
                          </div>
                          <p className="text-xs text-emerald-100/80 leading-relaxed">
                            {entry.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;



