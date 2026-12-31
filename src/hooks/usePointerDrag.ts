import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio';
import type { Card, GameDefinition, GameState, Pile } from '../types';
import { findPileAtPoint } from '../utils/hitTest';

export interface PointerDragState {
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

export function usePointerDrag(
  activeGame: GameDefinition,
  gameState: GameState,
  onCardClickAction: (pile: Pile, cardIndex: number, isDouble: boolean) => void,
  onDropSuccess: (nextPiles: Pile[], nextCustom?: Record<string, unknown>) => void
) {
  const [pointerDrag, setPointerDrag] = useState<PointerDragState | null>(null);
  const [hoverPileId, setHoverPileId] = useState<string | null>(null);

  const pileRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const lastClickRef = useRef<{ time: number; pileId: string; cardIndex: number } | null>(null);
  const dragRef = useRef<PointerDragState | null>(null);
  const latestRef = useRef({ activeGame, gameState, onCardClickAction, onDropSuccess });
  latestRef.current = { activeGame, gameState, onCardClickAction, onDropSuccess };

  const handleCardPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    pile: Pile,
    cardIndex: number
  ) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.stopPropagation();
    if (e.isPrimary === false) return;
    if (e.pointerType === 'touch') {
      e.preventDefault();
      if (typeof e.currentTarget.setPointerCapture === 'function') {
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* Pointer may already be released. */ }
      }
    }

    if (pile.type === 'stock') {
      onCardClickAction(pile, cardIndex, false);
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    if (!activeGame.canDrag(gameState, pile.id, cardIndex)) {
      onCardClickAction(pile, cardIndex, false);
      return;
    }

    const refId =
      activeGame.layoutMode === 'wrapping-row'
        ? gameState.piles.find((p) => p.type === 'row')?.id
        : gameState.piles.find((p) => p.type === 'tableau')?.id;
    const targetDragWidth =
      (refId ? pileRefs.current[refId]?.getBoundingClientRect().width : undefined) || rect.width;

    const relX = rect.width > 0 ? (e.clientX - rect.left) / rect.width : 0.5;
    const relY = rect.height > 0 ? (e.clientY - rect.top) / rect.height : 0.2;

    const nextDrag: PointerDragState = {
      pileId: pile.id,
      cardIndex,
      cards:
        activeGame.layoutMode === 'wrapping-row'
          ? [pile.cards[pile.cards.length - 1]]
          : pile.cards.slice(cardIndex),
      cardWidth: targetDragWidth,
      startX: e.clientX,
      startY: e.clientY,
      offsetX: relX * targetDragWidth,
      offsetY: relY * (targetDragWidth * 1.4),
      currentX: e.clientX,
      currentY: e.clientY,
      hasMoved: false,
    };

    dragRef.current = nextDrag;
    setPointerDrag(nextDrag);
  };

  const isDragging = Boolean(pointerDrag);

  useEffect(() => {
    if (!isDragging) return;

    const onMove = (e: PointerEvent) => {
      const current = dragRef.current;
      if (!current) return;

      const moved =
        current.hasMoved ||
        Math.hypot(e.clientX - current.startX, e.clientY - current.startY) > 6;
      if (moved && !current.hasMoved) soundEngine.playCardSlide();

      const updated: PointerDragState = {
        ...current,
        currentX: e.clientX,
        currentY: e.clientY,
        hasMoved: moved,
      };
      dragRef.current = updated;
      setPointerDrag(updated);

      if (moved) {
        const { activeGame: game } = latestRef.current;
        setHoverPileId(
          findPileAtPoint(pileRefs.current, game.layoutMode, e.clientX, e.clientY, current.pileId)
        );
      }
    };

    const onUp = (e: PointerEvent) => {
      const drag = dragRef.current;
      dragRef.current = null;
      setPointerDrag(null);
      setHoverPileId(null);
      if (!drag) return;

      const { activeGame: game, gameState: state, onCardClickAction: onClick, onDropSuccess: onDrop } =
        latestRef.current;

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
        const pile = state.piles.find((p) => p.id === drag.pileId);
        if (pile) onClick(pile, drag.cardIndex, isDouble);
        return;
      }

      const targetId = findPileAtPoint(
        pileRefs.current,
        game.layoutMode,
        e.clientX,
        e.clientY,
        drag.pileId
      );
      if (targetId) {
        const res = game.onDrop(state, drag.pileId, drag.cardIndex, targetId);
        if (res.moved) {
          onDrop(res.piles, (res as { custom?: Record<string, unknown> }).custom);
        }
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [isDragging]);

  const resetDrag = () => {
    dragRef.current = null;
    setPointerDrag(null);
    setHoverPileId(null);
  };

  return { pointerDrag, hoverPileId, pileRefs, handleCardPointerDown, resetDrag };
}
