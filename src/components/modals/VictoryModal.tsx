import React from 'react';
import type { BowlingCustomState } from '../../games/bowlingSolitaire';
import type { GameDefinition, GameState } from '../../types';

interface VictoryModalProps {
  activeGame: GameDefinition;
  gameState: GameState;
  elapsedTimeText: string;
  bowlingCustom?: BowlingCustomState;
  onNewDeal: () => void;
  onOpenLobby: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  activeGame,
  gameState,
  elapsedTimeText,
  bowlingCustom,
  onNewDeal,
  onOpenLobby,
}) => {
  if (!gameState.won) return null;

  const finalBowlingScore = bowlingCustom?.frames?.at(-1)?.cumulativeScore ?? 0;

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center z-40 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={bowlingCustom ? '10 Frames Complete' : 'Victory'}
        className="bg-emerald-950 border-2 border-amber-400 rounded-xl p-8 max-w-md w-full text-center shadow-2xl"
      >
        <div className="text-4xl mb-2">👑</div>
        <h2 className="text-2xl font-bold text-amber-300 mb-2">
          {bowlingCustom ? '10 Frames Complete!' : 'Victory!'}
        </h2>
        <p className="text-emerald-100 mb-6">
          {bowlingCustom ? (
            <>
              Final Bowling Score:{' '}
              <span className="text-amber-300 font-bold text-xl">{finalBowlingScore}</span>
            </>
          ) : (
            <>
              You completed <strong>{activeGame.title}</strong> in{' '}
              <span className="text-amber-300 font-bold">{gameState.moves}</span> moves (
              {elapsedTimeText}).
            </>
          )}
        </p>
        <div className="flex justify-center gap-3">
          <button
            onClick={onNewDeal}
            className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-emerald-950 font-bold cursor-pointer"
          >
            Play Again
          </button>
          <button
            onClick={onOpenLobby}
            className="px-5 py-2.5 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-amber-100 font-semibold border border-amber-400/40 cursor-pointer"
          >
            Choose Another Game
          </button>
        </div>
      </div>
    </div>
  );
};
