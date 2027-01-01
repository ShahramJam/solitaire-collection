import React from 'react';
import { isPinExposed, type BowlingCustomState } from '../../games/bowlingSolitaire';
import type { CardBackId } from '../../themes';
import type { GameState } from '../../types';
import { PlayingCard } from '../card/Card';

interface BowlingPinsTriangleProps {
  gameState: GameState;
  bowlingCustom: BowlingCustomState;
  cardWidthStyle: React.CSSProperties;
  cardBackId: CardBackId;
  onCardClick: (pileId: string) => void;
}

export const BowlingPinsTriangle: React.FC<BowlingPinsTriangleProps> = ({
  gameState,
  bowlingCustom,
  cardWidthStyle,
  cardBackId,
  onCardClick,
}) => {
  const knockedSet = new Set(
    bowlingCustom.knockedPinIds
      .map((id) => Number(id.split('-').at(1)))
      .filter((idx) => Number.isInteger(idx) && idx >= 0 && idx <= 9)
  );
  const triangleRows = Array.of(3, 2, 1, 0);

  return (
    <div className="flex flex-col items-center gap-2.5 my-1">
      {triangleRows.map((rowIdx) => {
        const rowPins = gameState.piles.filter((p) => p.type === 'pin' && p.row === rowIdx);

        return (
          <div key={rowIdx} className="flex items-center justify-center gap-3">
            {rowPins.map((pinPile) => {
              const pinIdx = Number(pinPile.id.split('-').at(1));
              const isKnocked = knockedSet.has(pinIdx);
              const isSelected = bowlingCustom.selectedPinIds.includes(pinPile.id);
              const exposed = isPinExposed(pinIdx, knockedSet);
              const card = pinPile.cards.at(0);

              return (
                <div
                  key={pinPile.id}
                  style={cardWidthStyle}
                  onClick={() => !isKnocked && onCardClick(pinPile.id)}
                  className={`aspect-[2.5/3.5] rounded-lg relative transition-all ${
                    isKnocked
                      ? 'opacity-15 scale-95 pointer-events-none'
                      : exposed
                      ? 'cursor-pointer hover:-translate-y-1'
                      : 'opacity-65 cursor-not-allowed'
                  }`}
                >
                  {card && (
                    <PlayingCard
                      card={card}
                      cardBackId={cardBackId}
                      selected={isSelected}
                      draggable={false}
                      style={cardWidthStyle}
                    />
                  )}
                  {!isKnocked && !exposed && (
                    <div className="absolute inset-0 bg-black/45 rounded-lg flex items-center justify-center pointer-events-none">
                      <span className="text-[10px] uppercase tracking-wider bg-black/70 text-amber-200/80 px-1.5 py-0.5 rounded">
                        Blocked
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
};
