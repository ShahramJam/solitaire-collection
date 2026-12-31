import React from 'react';
import type { CardBackId } from '../../themes';
import type { GameDefinition, GameState, Pile } from '../../types';
import type { HintMove } from '../../utils/boardChecks';
import { PlayingCard } from '../card/Card';
import type { ActiveDragInfo } from './ColumnBoard';

interface TopSlotsRowProps {
  activeGame: GameDefinition;
  gameState: GameState;
  colCount: number;
  cardWidthStyle: React.CSSProperties;
  cardBackId: CardBackId;
  selected: { pileId: string; cardIndex: number } | null;
  pointerDrag: ActiveDragInfo | null;
  hoverPileId: string | null;
  hintMove?: HintMove | null;
  pileRefs: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
  onCardPointerDown: (e: React.PointerEvent<HTMLDivElement>, pile: Pile, idx: number) => void;
  onEmptySlotClick: (pile: Pile) => void;
}

export const TopSlotsRow: React.FC<TopSlotsRowProps> = ({
  activeGame,
  gameState,
  colCount,
  cardWidthStyle,
  cardBackId,
  selected,
  pointerDrag,
  hoverPileId,
  hintMove,
  pileRefs,
  onCardPointerDown,
  onEmptySlotClick,
}) => {
  const leftTopPiles = gameState.piles.filter((p) =>
    Array.of('stock', 'waste', 'freecell', 'reserve').includes(p.type)
  );
  const foundationPiles = gameState.piles.filter((p) => p.type === 'foundation');
  const shouldSplitRows = leftTopPiles.length + foundationPiles.length > colCount + 1;
  const isDraggingActive = Boolean(pointerDrag?.hasMoved);

  const renderSlot = (pile: Pile, isFoundation: boolean) => {
    const topIdx = pile.cards.length - 1;
    const topCard = pile.cards.at(topIdx);
    const isValidDrop =
      isDraggingActive &&
      hoverPileId === pile.id &&
      pointerDrag &&
      activeGame.canDrop(gameState, pointerDrag.pileId, pointerDrag.cardIndex, pile.id);
    const isHintTarget = !isDraggingActive && hintMove?.targetPileId === pile.id;
    const isHintSource =
      !isDraggingActive &&
      hintMove?.sourcePileId === pile.id &&
      topIdx >= 0 &&
      topIdx >= hintMove.cardIndex;
    const isBeingDragged =
      isDraggingActive && pointerDrag?.pileId === pile.id && pointerDrag.cardIndex === topIdx;
    const revealedCard = isBeingDragged && topIdx > 0 ? pile.cards.at(topIdx - 1) : null;
    const canRedeal = pile.type === 'stock' && Boolean(activeGame.onEmptyPileClick);

    return (
      <div
        key={pile.id}
        ref={(el) => {
          pileRefs.current[pile.id] = el;
        }}
        style={cardWidthStyle}
        onClick={() => (isFoundation || !topCard ? onEmptySlotClick(pile) : undefined)}
        className={`card-slot ${
          isFoundation ? 'card-slot--foundation' : 'card-slot--utility'
        } ${isValidDrop ? 'card-slot--valid-drop' : ''} ${
          isHintTarget ? 'ring-2 ring-sky-300 bg-sky-400/15 shadow-[0_0_16px_rgba(125,211,252,0.5)]' : ''
        } ${!topCard && canRedeal ? 'card-slot--redeal' : ''}`}
      >
        {revealedCard && (
          <div className="w-full absolute inset-0 pointer-events-none">
            <PlayingCard card={revealedCard} cardBackId={cardBackId} draggable={false} />
          </div>
        )}
        {topCard ? (
          <div
            onPointerDown={(e) => onCardPointerDown(e, pile, topIdx)}
            className={`w-full touch-none select-none relative z-10 rounded-lg ${
              isBeingDragged ? 'opacity-0' : 'opacity-100'
            } ${isHintSource ? 'ring-2 ring-sky-300 shadow-[0_0_14px_rgba(125,211,252,0.65)]' : ''}`}
          >
            <PlayingCard
              card={topCard}
              cardBackId={cardBackId}
              selected={selected?.pileId === pile.id && selected.cardIndex === topIdx}
              draggable={false}
            />
          </div>
        ) : (
          <span className="card-slot-label">
            {isFoundation
              ? pile.label || 'A'
              : pile.type === 'stock'
              ? canRedeal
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
  };

  return (
    <section
      style={
        shouldSplitRows
          ? { maxWidth: '100%' }
          : {
              width: `calc(${colCount} * (${cardWidthStyle.width}) + ${(colCount - 1) * 10}px)`,
              maxWidth: '100%',
            }
      }
      className={`mx-auto flex gap-2.5 ${
        shouldSplitRows ? 'flex-col items-center' : 'flex-nowrap items-center justify-between'
      }`}
    >
      <div className="flex flex-nowrap items-center justify-end gap-1.5 sm:gap-2">
        {foundationPiles.map((pile) => renderSlot(pile, true))}
      </div>
      {leftTopPiles.length > 0 && (
        <div
          className={`flex flex-nowrap items-center justify-start gap-1.5 sm:gap-2 ${
            shouldSplitRows ? '' : 'order-first shrink-0'
          }`}
        >
          {leftTopPiles.map((pile) => renderSlot(pile, false))}
        </div>
      )}
    </section>
  );
};
