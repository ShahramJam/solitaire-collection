import React from 'react';
import type { CardBackId } from '../../themes';
import type { GameDefinition, GameState, Pile } from '../../types';
import type { HintMove } from '../../utils/boardChecks';
import { TableauZone } from './TableauZone';
import { TopSlotsRow } from './TopSlotsRow';
import { WrappingRowBoard } from './WrappingRowBoard';
import { getCardWidthStyle } from './cardSizing';

export interface ActiveDragInfo {
  pileId: string;
  cardIndex: number;
  hasMoved: boolean;
}

interface ColumnBoardProps {
  activeGame: GameDefinition;
  gameState: GameState;
  colCount: number;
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

export const ColumnBoard: React.FC<ColumnBoardProps> = (props) => {
  if (props.activeGame.layoutMode === 'wrapping-row') {
    return <WrappingRowBoard {...props} />;
  }

  const cardWidthStyle = getCardWidthStyle();
  const boardMinWidth = `max(100%, calc(${props.colCount} * 52px + ${(props.colCount - 1) * 8}px))`;

  return (
    <div className="board-scroll-region w-full min-w-0 overflow-x-auto overscroll-x-contain pb-2">
      <div className="mx-auto flex min-w-full flex-col gap-5" style={{ minWidth: boardMinWidth }}>
        <TopSlotsRow {...props} cardWidthStyle={cardWidthStyle} />
        <TableauZone {...props} cardWidthStyle={cardWidthStyle} />
      </div>
    </div>
  );
};
