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
  canRedo: boolean;
  canHint: boolean;
  canShowMoves: boolean;
  showingMoves: boolean;
  canAutoComplete: boolean;
  autoCompleting: boolean;
  autoFoundationEnabled: boolean;
  canAutoFoundation: boolean;
  musicOn: boolean;
  sfxOn: boolean;
  muted: boolean;
  onOpenLobby: () => void;
  onOpenRules: () => void;
  onOpenThemes: () => void;
  onOpenSettings: () => void;
  onHint: () => void;
  onToggleMoves: () => void;
  onAutoComplete: () => void;
  onToggleAutoFoundation: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onNewDeal: () => void;
  onToggleMusic: () => void;
  onToggleSfx: () => void;
  onToggleMute: () => void;
}

const utilityButton =
  'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold tracking-wide transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-emerald-950 disabled:cursor-not-allowed disabled:opacity-40';

export const TopBar: React.FC<TopBarProps> = ({
  activeGame,
  gameState,
  bowlingCustom,
  rowPilesCount,
  elapsedTimeText,
  isOutOfMoves,
  canUndo,
  canRedo,
  canHint,
  canShowMoves,
  showingMoves,
  canAutoComplete,
  autoCompleting,
  autoFoundationEnabled,
  canAutoFoundation,
  musicOn,
  sfxOn,
  muted,
  onOpenLobby,
  onOpenRules,
  onOpenThemes,
  onOpenSettings,
  onHint,
  onToggleMoves,
  onAutoComplete,
  onToggleAutoFoundation,
  onUndo,
  onRedo,
  onNewDeal,
  onToggleMusic,
  onToggleSfx,
  onToggleMute,
}) => {
  const bowlingScore = bowlingCustom
    ? [...bowlingCustom.frames].reverse().find((frame) => frame.cumulativeScore !== null)?.cumulativeScore ?? 0
    : 0;

  return (
    <header className="sticky top-0 z-30 w-full border-b border-amber-300/20 bg-[#062d23]/90 px-3 py-3 shadow-[0_12px_35px_rgba(0,0,0,0.22)] backdrop-blur-xl sm:px-5">
      <div className="mx-auto flex w-full max-w-[1750px] flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-300/40 bg-gradient-to-br from-amber-300/20 to-amber-700/10 text-2xl text-amber-200 shadow-inner" aria-hidden="true">
              ♠
            </div>
            <div className="min-w-0">
              <p className="text-[9px] font-bold uppercase tracking-[0.28em] text-emerald-200/65">Solitaire Collection</p>
              <h1 className="truncate text-lg font-bold tracking-wide text-amber-100 sm:text-xl">{activeGame.title}</h1>
              <p className="hidden text-[10px] text-emerald-100/55 sm:block">{activeGame.decks} {activeGame.decks === 1 ? 'Deck' : 'Decks'} • Royal Table Edition</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button onClick={onOpenLobby} className={utilityButton + ' border-amber-300/35 bg-amber-300/10 text-amber-100 hover:bg-amber-300/20'} aria-label={`Games (${ROSTER.length})`}>
              <span aria-hidden="true">♣</span> Games <span className="rounded-full bg-amber-200/15 px-1.5 py-0.5 text-[10px]">{ROSTER.length}</span>
            </button>
            <button onClick={onOpenRules} className={utilityButton + ' border-white/10 bg-white/5 text-emerald-100 hover:bg-white/10'}>
              <span aria-hidden="true">ⓘ</span> Rules
            </button>
            <button onClick={onOpenThemes} className={utilityButton + ' border-white/10 bg-white/5 text-emerald-100 hover:bg-white/10'}>
              <span aria-hidden="true">✦</span> Themes
            </button>
            <button onClick={onOpenSettings} className={utilityButton + ' border-white/10 bg-white/5 text-emerald-100 hover:bg-white/10'} aria-label="Gameplay settings">
              <span aria-hidden="true">⚙</span> Settings
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex min-h-11 flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-white/10 bg-black/15 px-3 py-2 text-xs sm:px-4">
            {bowlingCustom ? (
              <>
                <span className="text-emerald-100/65">Frame: <strong className="ml-1 text-amber-100">{Math.min(10, bowlingCustom.currentFrame)} / 10</strong></span>
                <span className="hidden h-4 w-px bg-white/10 sm:block" />
                <span className="text-emerald-100/65">Ball: <strong className="ml-1 text-amber-100">{bowlingCustom.currentBall}</strong></span>
                <span className="hidden h-4 w-px bg-white/10 sm:block" />
                <span className="text-emerald-100/65">Score: <strong className="ml-1 text-amber-200">{bowlingScore}</strong></span>
              </>
            ) : (
              <>
                <span className="text-emerald-100/65">Moves: <strong className="ml-1 tabular-nums text-amber-100">{gameState.moves}</strong></span>
                {activeGame.layoutMode === 'wrapping-row' && (
                  <>
                    <span className="hidden h-4 w-px bg-white/10 sm:block" />
                    <span className="text-emerald-100/65">Piles Left: <strong className="ml-1 text-amber-100">{rowPilesCount}</strong></span>
                  </>
                )}
                <span className="hidden h-4 w-px bg-white/10 sm:block" />
                <span className="text-emerald-100/65">Time: <strong className="ml-1 font-mono tabular-nums text-amber-100">{elapsedTimeText}</strong></span>
                {isOutOfMoves && <span role="status" className="rounded-full bg-rose-400/15 px-2 py-1 font-semibold text-rose-200">No moves left</span>}
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canAutoComplete && !autoCompleting && (
              <button onClick={onAutoComplete} title="Auto-complete solved board (Space)" className={utilityButton + ' border-amber-200/60 bg-gradient-to-r from-amber-300 to-yellow-500 text-emerald-950 shadow-lg shadow-amber-950/20 hover:brightness-110'}>
                ✨ Auto-complete
              </button>
            )}
            {canAutoFoundation && (
              <button onClick={onToggleAutoFoundation} aria-pressed={autoFoundationEnabled} title="Automatically move only conservatively safe cards to foundations" className={utilityButton + (autoFoundationEnabled ? ' border-amber-200/50 bg-amber-300/15 text-amber-100' : ' border-white/10 bg-white/5 text-emerald-50 hover:bg-white/10')}>
                {autoFoundationEnabled ? '♜ Auto-foundation On' : '♜ Auto-foundation'}
              </button>
            )}
            {canShowMoves && (
              <button onClick={onToggleMoves} aria-pressed={showingMoves} title="Highlight every available legal move" className={utilityButton + (showingMoves ? ' border-amber-200/50 bg-amber-300/15 text-amber-100' : ' border-white/10 bg-white/5 text-emerald-50 hover:bg-white/10')}>
                {showingMoves ? '✕ Hide moves' : '♧ Show moves'}
              </button>
            )}
            {canHint && (
              <button onClick={onHint} disabled={isOutOfMoves || gameState.won} title="Highlight a legal move (H)" className={utilityButton + ' border-emerald-200/20 bg-emerald-900/70 text-emerald-50 hover:border-emerald-200/40 hover:bg-emerald-800'}>
                💡 Hint
              </button>
            )}
            <button onClick={onUndo} disabled={!canUndo} title="Undo last move (Z)" className={utilityButton + ' border-white/10 bg-white/5 text-emerald-50 hover:bg-white/10'}>
              ↶ Undo
            </button>
            <button onClick={onRedo} disabled={!canRedo} title="Redo last undone move (Ctrl+Y)" className={utilityButton + ' border-white/10 bg-white/5 text-emerald-50 hover:bg-white/10'}>
              ↷ Redo
            </button>
            <button onClick={onNewDeal} className={utilityButton + ' border-amber-200/50 bg-amber-500 text-emerald-950 shadow-md shadow-amber-950/20 hover:bg-amber-400'}>
              <span aria-hidden="true">＋</span> New deal
            </button>
            <span className="mx-0.5 hidden h-6 w-px bg-white/10 sm:block" />
            <button onClick={onToggleMusic} aria-pressed={musicOn} aria-label={musicOn ? 'Music On' : 'Music'} className={utilityButton + (musicOn ? ' border-amber-300/50 bg-amber-300/15 text-amber-100' : ' border-white/10 bg-white/5 text-emerald-100/70 hover:bg-white/10')}>
              ♫ <span className="hidden sm:inline">Music</span>{musicOn ? ' On' : ''}
            </button>
            <button onClick={onToggleSfx} aria-pressed={sfxOn} title={sfxOn ? 'Disable SFX' : 'Enable SFX'} aria-label={sfxOn ? 'SFX On' : 'SFX Off'} className={utilityButton + (sfxOn ? ' border-emerald-200/25 bg-emerald-900/70 text-emerald-50' : ' border-white/10 bg-white/5 text-emerald-100/45')}>
              SFX
            </button>
            <button onClick={onToggleMute} aria-pressed={muted} title={muted ? 'Unmute All Audio' : 'Mute All Audio'} aria-label={muted ? 'Unmute all audio' : 'Mute all audio'} className={utilityButton + ' min-w-10 border-white/10 bg-white/5 px-2 text-emerald-50 hover:bg-white/10'}>
              {muted ? '🔇' : '🔊'}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
