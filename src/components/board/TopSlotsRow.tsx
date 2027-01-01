import React from 'react';
import type { CardBackId } from '../../themes';
import type { GameDefinition, GameState, Pile } from '../../types';
import type { HintMove } from '../../utils/boardChecks';
import { PlayingCard } from '../card/Card';
import { rankLabel } from '../../types';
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
  legalMoves?: HintMove[];
  pileRefs: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
  onCardPointerDown: (e: React.PointerEvent<HTMLDivElement>, pile: Pile, idx: number) => void;
  onEmptySlotClick: (pile: Pile) => void;
  onCardKeyboard: (pile: Pile, cardIndex: number, isDouble: boolean) => void;
  onEmptySlotKeyboard: (pile: Pile) => void;
}

export const TopSlotsRow: React.FC<TopSlotsRowProps> = ({
  activeGame,
  gameState,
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
  const leftTopPiles = gameState.piles.filter((p) =>
    Array.of('stock', 'waste', 'freecell', 'reserve').includes(p.type)
  );
  const foundationPiles = gameState.piles.filter((p) => p.type === 'foundation');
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
    const isLegalTarget = !isDraggingActive && legalMoves.some((move) => move.targetPileId === pile.id);
    const isHintSource =
      !isDraggingActive &&
      hintMove?.sourcePileId === pile.id &&
      topIdx >= 0 &&
      topIdx >= hintMove.cardIndex;
    const isLegalSource = !isDraggingActive && legalMoves.some((move) => move.sourcePileId === pile.id && move.cardIndex === topIdx);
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
        role={!topCard || isFoundation ? 'button' : undefined}
        tabIndex={!topCard || isFoundation ? 0 : undefined}
        aria-label={!topCard || isFoundation ? `${topCard ? 'Foundation' : 'Empty'} ${pile.type} pile ${pile.label || ''}. Activate to place a selected card.` : undefined}
        onKeyDown={(event) => {
          if ((!topCard || isFoundation) && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); onEmptySlotKeyboard(pile); }
        }}
        className={`card-slot ${
          isFoundation ? 'card-slot--foundation' : 'card-slot--utility'
        } ${isValidDrop ? 'card-slot--valid-drop' : ''} ${
          isHintTarget ? 'ring-2 ring-sky-300 bg-sky-400/15 shadow-[0_0_16px_rgba(125,211,252,0.5)]' : isLegalTarget ? 'ring-2 ring-emerald-300/80 bg-emerald-400/10' : ''
        } ${!topCard && canRedeal ? 'card-slot--redeal' : ''}`}
      >
        {revealedCard && (
          <div className="w-full absolute inset-0 pointer-events-none">
            <PlayingCard card={revealedCard} cardBackId={cardBackId} draggable={false} style={cardWidthStyle} />
          </div>
        )}
        {topCard ? (
          <div
            onPointerDown={(e) => onCardPointerDown(e, pile, topIdx)}
            role={pile.type === 'foundation' ? undefined : "button"} tabIndex={(topCard.faceUp || pile.type === 'stock') && pile.type !== 'foundation' ? 0 : -1} aria-disabled={(!topCard.faceUp && pile.type !== 'stock') || pile.type === 'foundation'}
            aria-pressed={selected?.pileId === pile.id && selected.cardIndex === topIdx}
            aria-label={pile.type === 'stock' ? 'Draw from stock pile' : `${topCard.faceUp ? 'Select' : 'Hidden'} ${rankLabel(topCard.rank)} of ${topCard.suit} from ${pile.type} pile`}
            onKeyDown={(event) => { if (pile.type !== 'foundation' && (topCard.faceUp || pile.type === 'stock') && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); onCardKeyboard(pile, topIdx, false); } }}
            className={`w-full touch-none select-none relative z-10 rounded-lg ${
              isBeingDragged ? 'opacity-0' : 'opacity-100'
            } ${isHintSource ? 'ring-2 ring-sky-300 shadow-[0_0_14px_rgba(125,211,252,0.65)]' : isLegalSource ? 'ring-2 ring-emerald-300/90 shadow-[0_0_12px_rgba(110,231,183,0.35)]' : ''}`}
          >
            <PlayingCard
              card={topCard}
              cardBackId={cardBackId}
              selected={selected?.pileId === pile.id && selected.cardIndex === topIdx}
              draggable={false}
              style={cardWidthStyle}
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
    <section className="mx-auto flex w-full flex-wrap items-start justify-center gap-x-8 gap-y-2">
      {leftTopPiles.length > 0 && (
        <div className="flex max-w-full flex-wrap items-center justify-center gap-1.5 sm:gap-2">
          {leftTopPiles.map((pile) => renderSlot(pile, false))}
        </div>
      )}
      <div className="flex max-w-full flex-wrap items-center justify-center gap-1.5 sm:gap-2">
        {foundationPiles.map((pile) => renderSlot(pile, true))}
      </div>
    </section>
  );
};
