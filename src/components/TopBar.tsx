import React from 'react';
import { ROSTER } from '../data/roster';
import type { BowlingCustomState } from '../games/bowlingSolitaire';
import type { GameDefinition, GameState } from '../types';

interface TopBarProps {
  activeGame: GameDefinition;
  gameState: GameState;
  bowlingCustom?: BowlingCustomState;
  rowPilesCount: number;
  elapsedTimeText: string;
  isOutOfMoves: boolean;
  canUndo: boolean;
  canHint: boolean;
  canAutoComplete: boolean;
  autoCompleting: boolean;
  musicOn: boolean;
  sfxOn: boolean;
  muted: boolean;
  onOpenLobby: () => void;
  onOpenRules: () => void;
  onOpenThemes: () => void;
  onHint: () => void;
  onAutoComplete: () => void;
  onUndo: () => void;
  onNewDeal: () => void;
  onToggleMusic: () => void;
  onToggleSfx: () => void;
  onToggleMute: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeGame,
  gameState,
  bowlingCustom,
  rowPilesCount,
  elapsedTimeText,
  isOutOfMoves,
  canUndo,
  canHint,
  canAutoComplete,
  autoCompleting,
  musicOn,
  sfxOn,
  muted,
  onOpenLobby,
  onOpenRules,
  onOpenThemes,
  onHint,
  onAutoComplete,
  onUndo,
  onNewDeal,
  onToggleMusic,
  onToggleSfx,
  onToggleMute,
}) => {
  return (
    <header className="w-full bg-emerald-950/85 border-b border-amber-500/30 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-lg z-20">
      <div className="flex items-center gap-2 sm:gap-2.5">
        <button
          onClick={onOpenLobby}
          className="px-3.5 py-1.5 rounded-md bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 font-semibold text-sm flex items-center gap-2 transition cursor-pointer"
        >
          <span>♠</span>
          <span>Games ({ROSTER.length})</span>
        </button>
        <button
          onClick={onOpenRules}
          className="px-3 py-1.5 rounded-md bg-emerald-900/90 hover:bg-emerald-800 border border-amber-400/40 text-amber-200 font-semibold text-xs sm:text-sm flex items-center gap-1.5 transition cursor-pointer"
        >
          <span>?</span>
          <span>Rules</span>
        </button>
        <button
          onClick={onOpenThemes}
          className="px-3 py-1.5 rounded-md bg-emerald-900/90 hover:bg-emerald-800 border border-amber-400/40 text-amber-200 font-semibold text-xs sm:text-sm flex items-center gap-1.5 transition cursor-pointer"
        >
          <span>🎨</span>
          <span>Themes</span>
        </button>
        <div>
          <h1 className="text-base sm:text-lg font-bold text-amber-300 tracking-wide leading-tight">
            {activeGame.title}
          </h1>
          <p className="text-[11px] text-emerald-200/80 hidden sm:block">
            {activeGame.decks} {activeGame.decks === 1 ? 'Deck' : 'Decks'} • Royal Table Edition
          </p>
        </div>
      </div>

      <div className="flex items-center gap-4 text-xs sm:text-sm bg-black/25 px-3.5 py-1.5 rounded-full border border-amber-500/20">
        {bowlingCustom ? (
          <>
            <div>
              <span className="text-emerald-300/80 mr-1">Frame:</span>
              <span className="font-bold text-amber-200">
                {Math.min(10, bowlingCustom.currentFrame)} / 10
              </span>
            </div>
            <div className="h-3.5 w-px bg-amber-500/30" />
            <div>
              <span className="text-emerald-300/80 mr-1">Ball:</span>
              <span className="font-bold text-amber-200">{bowlingCustom.currentBall}</span>
            </div>
            <div className="h-3.5 w-px bg-amber-500/30" />
            <div>
              <span className="text-emerald-300/80 mr-1">Score:</span>
              <span className="font-bold text-amber-300">
                {[...bowlingCustom.frames]
                  .reverse()
                  .find((f) => f.cumulativeScore !== null)?.cumulativeScore ?? 0}
              </span>
            </div>
          </>
        ) : (
          <>
            <div>
              <span className="text-emerald-300/80 mr-1">Moves:</span>
              <span className="font-bold text-amber-200">{gameState.moves}</span>
            </div>
            {activeGame.layoutMode === 'wrapping-row' && (
              <>
                <div className="h-3.5 w-px bg-amber-500/30" />
                <div>
                  <span className="text-emerald-300/80 mr-1">Piles Left:</span>
                  <span className="font-bold text-amber-200">{rowPilesCount}</span>
                </div>
              </>
            )}
            <div className="h-3.5 w-px bg-amber-500/30" />
            <div>
              <span className="text-emerald-300/80 mr-1">Time:</span>
              <span className="font-bold text-amber-200 font-mono">{elapsedTimeText}</span>
            </div>
            {isOutOfMoves && (
              <>
                <div className="h-3.5 w-px bg-amber-500/30" />
                <span className="text-rose-300 font-semibold text-xs">No Moves Left</span>
              </>
            )}
          </>
        )}
      </div>

      <div className="flex items-center gap-2">
        {canAutoComplete && !autoCompleting && (
          <button
            onClick={onAutoComplete}
            title="Auto-Complete Solved Board (Space)"
            className="px-3.5 py-1.5 rounded bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-emerald-950 font-bold text-xs sm:text-sm shadow-lg animate-pulse cursor-pointer"
          >
            ✨ Auto-Complete
          </button>
        )}
        {canHint && (
          <button
            onClick={onHint}
            disabled={isOutOfMoves || gameState.won}
            title="Highlight a Legal Move (H)"
            className="px-3 py-1.5 rounded bg-emerald-900/90 hover:bg-emerald-800 disabled:opacity-40 border border-amber-400/40 text-amber-200 text-xs sm:text-sm font-medium transition cursor-pointer disabled:cursor-not-allowed"
          >
            💡 Hint
          </button>
        )}
        <button
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo Last Move (Z)"
          className="px-3 py-1.5 rounded bg-emerald-900/90 hover:bg-emerald-800 disabled:opacity-40 border border-amber-500/30 text-xs sm:text-sm font-medium transition cursor-pointer disabled:cursor-not-allowed"
        >
          ↩ Undo
        </button>
        <button
          onClick={onNewDeal}
          className="px-3 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs sm:text-sm shadow transition cursor-pointer"
        >
          New Deal
        </button>
        <button
          onClick={onToggleMusic}
          className={`px-2.5 py-1.5 rounded border text-xs sm:text-sm transition cursor-pointer ${
            musicOn
              ? 'bg-amber-500/30 border-amber-400 text-amber-200'
              : 'bg-emerald-900/70 border-amber-500/20 text-emerald-200/70'
          }`}
        >
          {musicOn ? '🎵 Music On' : '🎵 Music'}
        </button>
        <button
          onClick={onToggleSfx}
          title={sfxOn ? 'Disable SFX' : 'Enable SFX'}
          className={`px-2.5 py-1.5 rounded border text-xs sm:text-sm transition cursor-pointer ${
            sfxOn
              ? 'bg-emerald-800/80 border-amber-400/40 text-amber-100'
              : 'bg-emerald-950/60 border-amber-500/20 text-emerald-400/50'
          }`}
        >
          SFX
        </button>
        <button
          onClick={onToggleMute}
          title={muted ? 'Unmute All Audio' : 'Mute All Audio'}
          className={`px-2.5 py-1.5 rounded border text-xs sm:text-sm transition cursor-pointer ${
            !muted
              ? 'bg-emerald-800/80 border-amber-400/40 text-amber-100'
              : 'bg-emerald-950/60 border-amber-500/20 text-emerald-400/50'
          }`}
        >
          {muted ? '🔇' : '🔊'}
        </button>
      </div>
    </header>
  );
};