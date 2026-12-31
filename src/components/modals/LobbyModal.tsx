import React from 'react';
import { ROSTER } from '../../data/roster';
import { formatShortDuration, type StatsMap } from '../../stats';
import type { GameDefinition } from '../../types';

interface LobbyModalProps {
  open: boolean;
  activeGameId: string;
  stats: StatsMap;
  onSelectGame: (game: GameDefinition) => void;
  onResetStats: () => void;
  onClose: () => void;
}

export const LobbyModal: React.FC<LobbyModalProps> = ({
  open,
  activeGameId,
  stats,
  onSelectGame,
  onResetStats,
  onClose,
}) => {
  if (!open) return null;
  const deckTiers = Array.of<1 | 2 | 3 | 4>(1, 2, 3, 4);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/75 flex items-center justify-center z-50 p-4 touch-auto"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Solitaire Collection Lobby"
        onClick={(e) => e.stopPropagation()}
        className="bg-emerald-950 border-2 border-amber-500/50 rounded-xl max-w-4xl w-full max-h-[88vh] min-h-0 flex flex-col shadow-2xl"
      >
        <div className="px-6 py-4 border-b border-amber-500/30 flex items-center justify-between bg-black/25">
          <div>
            <h2 className="text-xl font-bold text-amber-300">Solitaire Collection Lobby</h2>
            <p className="text-xs text-emerald-200/80">Select a table by deck count (1 to 4 Decks)</p>
          </div>
          <div className="flex items-center gap-2">
            {Object.keys(stats).length > 0 && (
              <button
                onClick={onResetStats}
                className="px-2.5 py-1 rounded bg-rose-950/80 hover:bg-rose-900 border border-rose-500/40 text-rose-200 text-xs cursor-pointer"
              >
                Reset Stats
              </button>
            )}
            <button
              onClick={onClose}
              className="px-3 py-1 rounded bg-emerald-900 hover:bg-emerald-800 text-amber-200 text-sm cursor-pointer"
            >
              ✕ Close
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto overscroll-contain flex-1 min-h-0 space-y-6">
          {deckTiers.map((deckCount) => (
            <div key={deckCount}>
              <h3 className="text-sm font-bold uppercase tracking-wider text-amber-400 border-b border-amber-500/20 pb-1.5 mb-3">
                {deckCount} {deckCount === 1 ? 'Deck (52 Cards)' : `Decks (${deckCount * 52} Cards)`}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ROSTER.filter((r) => r.decks === deckCount).map((entry) => {
                  const playable = Boolean(entry.game);
                  const isCurrent = activeGameId === entry.id;
                  const gameStat = stats[entry.id];

                  return (
                    <button
                      key={entry.id}
                      disabled={!playable}
                      onClick={() => entry.game && onSelectGame(entry.game)}
                      className={`text-left p-3.5 rounded-lg border transition flex flex-col justify-between ${
                        playable
                          ? isCurrent
                            ? 'bg-amber-500/20 border-amber-400 cursor-pointer'
                            : 'bg-emerald-900/50 hover:bg-emerald-800/70 border-amber-500/30 cursor-pointer'
                          : 'bg-black/25 border-white/10 opacity-60 cursor-not-allowed'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-bold text-amber-200">{entry.title}</span>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                              playable
                                ? 'bg-emerald-600/60 text-emerald-100 border border-emerald-400/40'
                                : 'bg-white/10 text-gray-300'
                            }`}
                          >
                            {playable ? 'Playable' : 'Coming Soon'}
                          </span>
                        </div>
                        <p className="text-xs text-emerald-100/80 leading-relaxed">
                          {entry.description}
                        </p>
                      </div>

                      {gameStat && (
                        <div className="mt-2.5 pt-1.5 border-t border-amber-500/20 flex items-center gap-3 text-[11px] text-amber-300/95 font-mono">
                          <span>🏆 {gameStat.wins} {gameStat.wins === 1 ? 'Win' : 'Wins'}</span>
                          {entry.id === 'bowling' ? (
                            <span>🎳 Best: {gameStat.bestBowlingScore ?? 0}</span>
                          ) : (
                            <>
                              <span>⏱ {formatShortDuration(gameStat.bestTimeSeconds)}</span>
                              <span>🎯 {gameStat.fewestMoves ?? '--'} moves</span>
                            </>
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
