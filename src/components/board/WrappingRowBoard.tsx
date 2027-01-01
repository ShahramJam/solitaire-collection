import React from 'react';
import type { CardBackId } from '../../themes';
import type { GameDefinition, GameState, Pile } from '../../types';
import type { HintMove } from '../../utils/boardChecks';
import { PlayingCard } from '../card/Card';
import { rankLabel } from '../../types';
import type { ActiveDragInfo } from './ColumnBoard';
import { getCardWidthStyle } from './cardSizing';

interface WrappingRowBoardProps {
  activeGame: GameDefinition;
  gameState: GameState;
  cardBackId: CardBackId;
  selected: { pileId: string; cardIndex: number } | null;
  pointerDrag: ActiveDragInfo | null;
  hoverPileId: string | null;
  hintMove?: HintMove | null;
  legalMoves?: HintMove[];
  pileRefs: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
  onCardPointerDown: (e: React.PointerEvent<HTMLDivElement>, pile: Pile, idx: number) => void;
  onCardKeyboard: (pile: Pile, cardIndex: number, isDouble: boolean) => void;
}

export const WrappingRowBoard: React.FC<WrappingRowBoardProps> = ({
  activeGame,
  gameState,
  cardBackId,
  selected,
  pointerDrag,
  hoverPileId,
  hintMove,
  legalMoves = [],
  pileRefs,
  onCardPointerDown,
  onCardKeyboard,
}) => {
  const rowPiles = gameState.piles.filter((p) => p.type === 'row');
  const isDraggingActive = Boolean(pointerDrag?.hasMoved);
  const activeSource = isDraggingActive
    ? { pileId: pointerDrag!.pileId, cardIndex: pointerDrag!.cardIndex }
    : selected;

  const rowCardWidthStyle = getCardWidthStyle();

  return (
    <section className="flex flex-col gap-3 flex-1">
      <div className="text-center text-xs text-emerald-200/85">
        Drag or click any card onto a matching <strong>Suit</strong> or <strong>Rank</strong>{' '}
        <strong>1 space</strong> or <strong>3 spaces</strong> to its left (or double-click to auto-jump).
      </div>

      <div className="flex flex-wrap items-start justify-center gap-2 sm:gap-2.5 pt-1">
        {rowPiles.map((pile) => {
          const topIdx = pile.cards.length - 1;
          const topCard = pile.cards.at(topIdx);
          if (!topCard) return null;

          const isBeingDragged = isDraggingActive && pointerDrag?.pileId === pile.id;
          const revealedCard = isBeingDragged && topIdx > 0 ? pile.cards.at(topIdx - 1) : null;
          const isValidTarget =
            Boolean(activeSource) &&
            activeSource!.pileId !== pile.id &&
            activeGame.canDrop(gameState, activeSource!.pileId, activeSource!.cardIndex, pile.id);
          const isHoveredDrop = isDraggingActive && hoverPileId === pile.id && isValidTarget;
          const isHintSource = !isDraggingActive && hintMove?.sourcePileId === pile.id;
          const isHintTarget = !isDraggingActive && hintMove?.targetPileId === pile.id;
          const isLegalMove = !isDraggingActive && legalMoves.some((move) => move.sourcePileId === pile.id || move.targetPileId === pile.id);

          return (
            <div
              key={pile.id}
              ref={(el) => {
                pileRefs.current[pile.id] = el;
              }}
              style={rowCardWidthStyle}
              className={`shrink-0 aspect-[2.5/3.5] rounded-lg relative transition-all ${
                isHoveredDrop
                  ? 'ring-2 ring-amber-300 scale-105 z-20'
                  : isValidTarget
                  ? 'ring-2 ring-amber-400/85 shadow-[0_0_15px_rgba(251,191,36,0.45)]'
                  : isHintTarget
                  ? 'ring-2 ring-sky-300 bg-sky-400/15 shadow-[0_0_16px_rgba(125,211,252,0.55)]'
                  : isHintSource
                  ? 'ring-2 ring-sky-200 shadow-[0_0_14px_rgba(186,230,253,0.6)]'
                  : isLegalMove
                  ? 'ring-2 ring-emerald-300/90 shadow-[0_0_12px_rgba(110,231,183,0.35)]'
                  : ''
              }`}
            >
              {revealedCard && (
                <div className="w-full absolute inset-0 pointer-events-none">
                  <PlayingCard card={revealedCard} cardBackId={cardBackId} draggable={false} style={rowCardWidthStyle} />
                </div>
              )}

              <div
                onPointerDown={(e) => onCardPointerDown(e, pile, topIdx)}
                role="button" tabIndex={topCard.faceUp ? 0 : -1} aria-disabled={!topCard.faceUp}
                aria-pressed={selected?.pileId === pile.id && selected.cardIndex === topIdx}
                aria-label={`${topCard.faceUp ? 'Select' : 'Hidden'} ${rankLabel(topCard.rank)} of ${topCard.suit} from row ${pile.id}`}
                onKeyDown={(event) => { if (topCard.faceUp && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); onCardKeyboard(pile, topIdx, false); } }}
                className={`w-full touch-none select-none relative z-10 ${isBeingDragged ? 'opacity-0' : 'opacity-100'}`}
              >
                <PlayingCard
                  card={topCard}
                  cardBackId={cardBackId}
                  selected={selected?.pileId === pile.id && selected.cardIndex === topIdx}
                  draggable={false}
                  style={rowCardWidthStyle}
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
  );
};
