import React from 'react';
import type { BowlingCustomState } from '../../games/bowlingSolitaire';
import type { GameDefinition, GameState } from '../../types';

interface VictoryModalProps {
  activeGame: GameDefinition;
  gameState: GameState;
  elapsedTimeText: string;
  bowlingCustom?: BowlingCustomState;
  dailyChallengeCompleted?: boolean;
  celebrationsEnabled?: boolean;
  personalBestLabels?: string[];
  onNewDeal: () => void;
  onOpenLobby: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  activeGame,
  gameState,
  elapsedTimeText,
  bowlingCustom,
  dailyChallengeCompleted = false,
  celebrationsEnabled = true,
  personalBestLabels = [],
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
        aria-label={dailyChallengeCompleted ? 'Daily Challenge Complete' : bowlingCustom ? '10 Frames Complete' : 'Victory'}
        className={"victory-panel relative overflow-hidden bg-emerald-950 border-2 border-amber-400 rounded-xl p-8 max-w-md w-full text-center shadow-2xl" + (celebrationsEnabled ? "" : " motion-reduce-force")}
      >
        {celebrationsEnabled && <div className="victory-confetti" aria-hidden="true">{Array.from({ length: 18 }, (_, index) => <span key={index} />)}</div>}
        <div className="relative z-10 text-4xl mb-2">{dailyChallengeCompleted ? '🌟' : '👑'}</div>
        <h2 aria-live="polite" className="relative z-10 text-2xl font-bold text-amber-300 mb-2">
          {dailyChallengeCompleted ? 'Daily Challenge Complete!' : bowlingCustom ? '10 Frames Complete!' : 'Victory!'}
        </h2>
        <p className="relative z-10 text-emerald-100 mb-6">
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
        <div className="relative z-10 mb-5">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-100/55">Your result</p>
          <div className="victory-stat-grid">
            {bowlingCustom ? (
              <div className="victory-stat col-span-2">
                <p className="victory-stat-label">Final score</p>
                <p className="victory-stat-value">{finalBowlingScore} <span className="text-sm font-medium text-emerald-100/55">/ 300</span></p>
              </div>
            ) : (
              <>
                <div className="victory-stat"><p className="victory-stat-label">Time</p><p className="victory-stat-value">{elapsedTimeText}</p></div>
                <div className="victory-stat"><p className="victory-stat-label">Moves</p><p className="victory-stat-value">{gameState.moves}</p></div>
              </>
            )}
          </div>
        </div>
        {dailyChallengeCompleted && <p className="relative z-10 mb-5 rounded-lg border border-amber-200/20 bg-amber-200/10 px-3 py-2 text-xs font-semibold text-amber-100">Today's shared deal is in the books. Come back tomorrow to keep your streak going!</p>}
        {personalBestLabels.length > 0 && (
          <div className="relative z-10 mb-5 rounded-xl border border-amber-200/35 bg-gradient-to-r from-amber-300/15 to-amber-100/[0.04] px-4 py-3 text-left">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-amber-200">Personal {personalBestLabels.length > 1 ? 'bests' : 'best'}</p>
            <ul className="mt-2 space-y-1">
              {personalBestLabels.map((label) => <li key={label} className="flex items-center gap-2 text-xs font-semibold text-amber-50"><span aria-hidden="true">✦</span>{label}</li>)}
            </ul>
          </div>
        )}
        <div className="relative z-10 flex justify-center gap-3">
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
