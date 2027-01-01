import React from 'react';
import type { CardBackId } from '../../themes';
import type { GameDefinition, GameState, Pile } from '../../types';
import type { HintMove } from '../../utils/boardChecks';
import { PlayingCard } from '../card/Card';
import { rankLabel } from '../../types';
import type { ActiveDragInfo } from './ColumnBoard';

interface TableauZoneProps {
  activeGame: GameDefinition;
  gameState: GameState;
  colCount: number;
  cardWidthStyle: React.CSSProperties;
  cardBackId: CardBackId;
  selected: { pileId: string; cardIndex: number } | null;
  pointerDrag: ActiveDragInfo | null;
  hoverPileId: string | null;
  hintMove?: HintMove | null;
  legalMoves?: HintMove[];
  pileRefs: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
  onCardPointerDown: (e: React.PointerEvent<HTMLDivElement>, pile: Pile, idx: number) => void;
  onEmptySlotClick: (pile: Pile) => void;
  onCardKeyboard: (pile: Pile, cardIndex: number, isDouble: boolean) => void;
  onEmptySlotKeyboard: (pile: Pile) => void;
}

export const TableauZone: React.FC<TableauZoneProps> = ({
  activeGame,
  gameState,
  colCount,
  cardWidthStyle,
  cardBackId,
  selected,
  pointerDrag,
  hoverPileId,
  hintMove,
  legalMoves = [],
  pileRefs,
  onCardPointerDown,
  onEmptySlotClick,
  onCardKeyboard,
  onEmptySlotKeyboard,
}) => {
  const tableauPiles = gameState.piles.filter((p) => p.type === 'tableau');
  const isDraggingActive = Boolean(pointerDrag?.hasMoved);

  const getCardTopOffsetPx = (pile: Pile, idx: number, isFaceUp: boolean): number => {
    if (idx === 0) return 0;
    const isWideBoard = colCount >= 12;
    if (!isFaceUp) return isWideBoard ? 9 : 12;
    const baseHeaderPx = isWideBoard ? 36 : 42;
    if (pile.cards.length > 13) {
      return Math.max(
        isWideBoard ? 30 : 34,
        baseHeaderPx - Math.floor((pile.cards.length - 13) * 0.6)
      );
    }
    return baseHeaderPx;
  };

  return (
    <section className="flex w-max min-w-full flex-nowrap items-start justify-center gap-2 sm:gap-2.5">
      {tableauPiles.map((pile) => {
        const isValidDrop =
          isDraggingActive &&
          hoverPileId === pile.id &&
          pointerDrag &&
          activeGame.canDrop(gameState, pointerDrag.pileId, pointerDrag.cardIndex, pile.id);
        const isHintTarget = !isDraggingActive && hintMove?.targetPileId === pile.id;
        const isLegalTarget = !isDraggingActive && legalMoves.some((move) => move.targetPileId === pile.id);

        let totalStackOffset = 0;
        pile.cards.forEach((card, idx) => {
          if (idx > 0) totalStackOffset += getCardTopOffsetPx(pile, idx, card.faceUp);
        });

        let cumulativeTop = 0;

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
            onClick={() => pile.cards.length === 0 && onEmptySlotClick(pile)}
            role={pile.cards.length === 0 ? 'button' : undefined} tabIndex={pile.cards.length === 0 ? 0 : undefined}
            aria-label={pile.cards.length === 0 ? `Empty tableau column ${pile.id}. Activate to place a selected card.` : undefined}
            onKeyDown={(event) => { if (pile.cards.length === 0 && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); onEmptySlotKeyboard(pile); } }}
            className={`min-h-[340px] w-full min-w-0 shrink-0 rounded-lg relative flex flex-col transition-all ${
              isValidDrop
                ? 'ring-2 ring-amber-400/90 bg-amber-400/10'
                : isHintTarget
                ? 'ring-2 ring-sky-300/95 bg-sky-400/15 shadow-[0_0_18px_rgba(125,211,252,0.45)]'
                : isLegalTarget
                ? 'ring-2 ring-emerald-300/80 bg-emerald-400/10'
                : ''
            }`}
          >
            {pile.cards.length === 0 ? (
              <div className="w-full aspect-[2.5/3.5] rounded-lg border border-dashed border-amber-400/20 flex items-center justify-center text-amber-300/20 text-sm font-bold">
                K
              </div>
            ) : (
              pile.cards.map((card, idx) => {
                if (idx > 0) cumulativeTop += getCardTopOffsetPx(pile, idx, card.faceUp);
                const isSelected = selected?.pileId === pile.id && idx >= selected.cardIndex;
                const isBeingDragged =
                  isDraggingActive &&
                  pointerDrag?.pileId === pile.id &&
                  idx >= pointerDrag.cardIndex;
                const isHintSource =
                  !isDraggingActive &&
                  hintMove?.sourcePileId === pile.id &&
                  idx >= hintMove.cardIndex;
                const isLegalSource = !isDraggingActive && legalMoves.some((move) => move.sourcePileId === pile.id && idx >= move.cardIndex);

                return (
                  <div
                    key={card.id}
                    onPointerDown={(e) => onCardPointerDown(e, pile, idx)}
                    role="button" tabIndex={card.faceUp ? 0 : -1} aria-disabled={!card.faceUp}
                    aria-pressed={selected?.pileId === pile.id && idx >= selected.cardIndex}
                    aria-label={`${card.faceUp ? 'Select' : 'Hidden'} ${rankLabel(card.rank)} of ${card.suit} from tableau column ${pile.id}`}
                    onKeyDown={(event) => { if (card.faceUp && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); onCardKeyboard(pile, idx, false); } }}
                    className={`w-full touch-none select-none rounded-lg ${
                      idx === 0 ? 'relative' : 'absolute left-0 right-0'
                    } ${isBeingDragged ? 'opacity-0 pointer-events-none' : 'opacity-100'} ${
                      isHintSource ? 'ring-2 ring-sky-300 shadow-[0_0_14px_rgba(125,211,252,0.65)]' : isLegalSource ? 'ring-2 ring-emerald-300/90 shadow-[0_0_12px_rgba(110,231,183,0.35)]' : ''
                    }`}
                    style={{
                      top: idx === 0 ? undefined : `${cumulativeTop}px`,
                      zIndex: idx + 1,
                    }}
                  >
                    <PlayingCard
                      card={card}
                      cardBackId={cardBackId}
                      selected={isSelected}
                      draggable={false}
                      style={cardWidthStyle}
                    />
                  </div>
                );
              })
            )}
          </div>
        );
      })}
    </section>
  );
};
