import React from 'react';
import { getBowlingCardValue, type BowlingCustomState } from '../../games/bowlingSolitaire';
import type { CardBackId } from '../../themes';
import type { GameState } from '../../types';
import { PlayingCard } from '../card/Card';
import { BowlingPinsTriangle } from './BowlingPinsTriangle';
import { BowlingScoreboard } from './BowlingScoreboard';
import { getCardWidthStyle } from '../board/cardSizing';

interface BowlingBoardProps {
  gameState: GameState;
  bowlingCustom: BowlingCustomState;
  cardBackId: CardBackId;
  onCardClick: (pileId: string) => void;
  onEndRoll: () => void;
}

export const BowlingBoard: React.FC<BowlingBoardProps> = ({
  gameState,
  bowlingCustom,
  cardBackId,
  onCardClick,
  onEndRoll,
}) => {
  const selectedSum = bowlingCustom.selectedPinIds.reduce((sum, id) => {
    const pinPile = gameState.piles.find((p) => p.id === id);
    const card = pinPile?.cards.at(0);
    return sum + (card ? getBowlingCardValue(card) : 0);
  }, 0);

  const cardWidthStyle = getCardWidthStyle();

  return (
    <section className="flex flex-col items-center gap-4 flex-1 max-w-4xl mx-auto w-full">
      <BowlingScoreboard bowlingCustom={bowlingCustom} />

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

      <BowlingPinsTriangle
        gameState={gameState}
        bowlingCustom={bowlingCustom}
        cardWidthStyle={cardWidthStyle}
        cardBackId={cardBackId}
        onCardClick={onCardClick}
      />

      <div className="flex items-center justify-center gap-6 mt-1">
        {gameState.piles
          .filter((p) => p.id.startsWith('ball-'))
          .map((ballPile) => {
            const topCard = ballPile.cards.at(ballPile.cards.length - 1);
            const usedThisRoll = bowlingCustom.usedBallPileIds.includes(ballPile.id);

            return (
              <div key={ballPile.id} className="flex flex-col items-center gap-1.5">
                <div
                  style={cardWidthStyle}
                  onClick={() => !usedThisRoll && topCard && onCardClick(ballPile.id)}
                  className={`touch-manipulation aspect-[2.5/3.5] rounded-lg border-2 border-dashed border-amber-400/35 bg-black/25 flex items-center justify-center relative transition-all ${
                    usedThisRoll
                      ? 'opacity-40 cursor-not-allowed'
                      : topCard
                      ? 'cursor-pointer hover:ring-2 hover:ring-amber-400 hover:-translate-y-1'
                      : ''
                  }`}
                >
                  {topCard ? (
                    <PlayingCard card={topCard} cardBackId={cardBackId} draggable={false} style={cardWidthStyle} />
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
