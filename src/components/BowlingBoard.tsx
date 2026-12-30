import React from 'react';
import { PlayingCard } from './Card';
import {
  getBowlingCardValue,
  isPinExposed,
  type BowlingCustomState,
} from '../games/bowlingSolitaire';
import type { GameState } from '../types';

interface BowlingBoardProps {
  gameState: GameState;
  bowlingCustom: BowlingCustomState;
  onCardClick: (pileId: string) => void;
  onEndRoll: () => void;
}

export const BowlingBoard: React.FC<BowlingBoardProps> = ({
  gameState,
  bowlingCustom,
  onCardClick,
  onEndRoll,
}) => {
  const knockedSet = new Set(
    bowlingCustom.knockedPinIds.map((id) => Number(id.split('-')[1]))
  );

  const selectedSum = bowlingCustom.selectedPinIds.reduce((sum, id) => {
    const pinPile = gameState.piles.find((p) => p.id === id);
    const card = pinPile?.cards[0];
    return sum + (card ? getBowlingCardValue(card) : 0);
  }, 0);

  const cardWidthStyle: React.CSSProperties = {
    width: 'clamp(64px, 8.2vw, 106px)',
  };

  return (
    <section className="flex flex-col items-center gap-4 flex-1 max-w-4xl mx-auto w-full">
      {/* 10-Frame Ten-Pin Bowling Scoreboard */}
      <div className="w-full overflow-x-auto bg-emerald-950/90 border border-amber-400/40 rounded-lg shadow-lg">
        <div className="grid grid-cols-10 min-w-[640px] divide-x divide-amber-500/30 text-center">
          {bowlingCustom.frames.map((f) => {
            const isCurrent = f.frame === bowlingCustom.currentFrame && !bowlingCustom.gameOver;
            const r1Text = f.isStrike
              ? 'X'
              : f.roll1 === null
              ? ''
              : f.roll1 === 0
              ? '-'
              : String(f.roll1);
            const r2Text = f.isSpare
              ? '/'
              : f.roll2 === null
              ? ''
              : f.roll2 === 10
              ? 'X'
              : f.roll2 === 0
              ? '-'
              : String(f.roll2);
            const r3Text =
              f.roll3 === null
                ? ''
                : f.roll3 === 10
                ? 'X'
                : f.roll3 === 0
                ? '-'
                : String(f.roll3);

            return (
              <div
                key={f.frame}
                className={`flex flex-col ${isCurrent ? 'bg-amber-500/20' : ''}`}
              >
                <div className="text-[11px] font-bold text-amber-300/90 bg-black/30 py-0.5 border-b border-amber-500/25">
                  {f.frame}
                </div>
                <div
                  className={`grid ${
                    f.frame === 10 ? 'grid-cols-3' : 'grid-cols-2'
                  } text-xs font-mono h-6 border-b border-amber-500/20 divide-x divide-amber-500/20`}
                >
                  <span className="flex items-center justify-center">{r1Text}</span>
                  <span className="flex items-center justify-center">{r2Text}</span>
                  {f.frame === 10 && (
                    <span className="flex items-center justify-center">{r3Text}</span>
                  )}
                </div>
                <div className="h-7 flex items-center justify-center font-bold text-sm text-amber-200">
                  {f.cumulativeScore ?? ''}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Status & End Roll Bar */}
      <div className="w-full flex flex-wrap items-center justify-between gap-3 bg-black/30 border border-amber-500/30 rounded-lg px-4 py-2.5">
        <div className="text-xs sm:text-sm text-emerald-100">
          <span>{bowlingCustom.statusMessage}</span>
          {bowlingCustom.selectedPinIds.length > 0 && (
            <span className="ml-2 px-2 py-0.5 rounded bg-amber-500/25 text-amber-300 font-bold">
              Selected Sum: {selectedSum} (Target Ball:{' '}
              {selectedSum % 10 === 0 ? '10' : selectedSum % 10})
            </span>
          )}
        </div>
        {!bowlingCustom.gameOver && (
          <button
            onClick={onEndRoll}
            className="px-4 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-emerald-950 font-bold text-xs sm:text-sm shadow transition cursor-pointer"
          >
            End Roll →
          </button>
        )}
      </div>

      {/* 4-Row Bowling Pin Triangle (Back Row 3 -> Front Row 0) */}
      <div className="flex flex-col items-center gap-2.5 my-1">
        {[3, 2, 1, 0].map((rowIdx) => {
          const rowPins = gameState.piles.filter(
            (p) => p.type === 'pin' && p.row === rowIdx
          );

          return (
            <div key={rowIdx} className="flex items-center justify-center gap-3">
              {rowPins.map((pinPile) => {
                const pinIdx = Number(pinPile.id.split('-')[1]);
                const isKnocked = knockedSet.has(pinIdx);
                const isSelected = bowlingCustom.selectedPinIds.includes(pinPile.id);
                const exposed = isPinExposed(pinIdx, knockedSet);
                const card = pinPile.cards[0];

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
                        selected={isSelected}
                        draggable={false}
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

      {/* 3 Ball Piles */}
      <div className="flex items-center justify-center gap-6 mt-1">
        {gameState.piles
          .filter((p) => p.id.startsWith('ball-'))
          .map((ballPile) => {
            const topCard = ballPile.cards[ballPile.cards.length - 1];
            const usedThisRoll = bowlingCustom.usedBallPileIds.includes(ballPile.id);

            return (
              <div key={ballPile.id} className="flex flex-col items-center gap-1.5">
                <div
                  style={cardWidthStyle}
                  onClick={() => !usedThisRoll && topCard && onCardClick(ballPile.id)}
                  className={`aspect-[2.5/3.5] rounded-lg border-2 border-dashed border-amber-400/35 bg-black/25 flex items-center justify-center relative transition-all ${
                    usedThisRoll
                      ? 'opacity-40 cursor-not-allowed'
                      : topCard
                      ? 'cursor-pointer hover:ring-2 hover:ring-amber-400 hover:-translate-y-1'
                      : ''
                  }`}
                >
                  {topCard ? (
                    <PlayingCard card={topCard} draggable={false} />
                  ) : (
                    <span className="text-xs text-amber-300/40">Empty</span>
                  )}
                  <span className="absolute -bottom-2 -right-2 bg-emerald-950 border border-amber-400/60 text-amber-200 text-[11px] font-bold px-1.5 py-0.5 rounded-full shadow">
                    {ballPile.cards.length}
                  </span>
                </div>
                <span className="text-xs font-semibold text-amber-200/85">
                  {ballPile.label} {usedThisRoll ? '(Used)' : ''}
                </span>
              </div>
            );
          })}
      </div>
    </section>
  );
};
