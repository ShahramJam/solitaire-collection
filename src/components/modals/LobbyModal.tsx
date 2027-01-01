import React, { lazy, Suspense, useMemo, useState } from 'react';
const StatsInsightsPanel = lazy(() => import('./StatsInsightsPanel').then((module) => ({ default: module.StatsInsightsPanel })));
import { GameGuideModal } from './GameGuideModal';
import { hasCompletedTutorial } from '../../gameTutorials';
import { ROSTER } from '../../data/roster';
import { getGameHistory } from '../../gameHistory';
import {
  formatShortDuration,
  getAchievementProgress,
  getCollectionSummary,
  type StatsMap,
} from '../../stats';
import type { GameDefinition } from '../../types';

interface LobbyModalProps {
  open: boolean;
  activeGameId: string;
  stats: StatsMap;
  onSelectGame: (game: GameDefinition) => void;
  onResetStats: () => void;
  favoriteGameIds: string[];
  recentGameIds: string[];
  onToggleFavorite: (gameId: string) => void;
  onClose: () => void;
}

type LobbyTab = 'games' | 'history' | 'achievements';
type DeckFilter = 'all' | '1' | '2' | '3' | '4';
type CollectionFilter = 'all' | 'favorites' | 'recent';
type AchievementFilter = 'all' | 'unlocked' | 'in-progress';

const deckLabels: Record<DeckFilter, string> = {
  all: 'All tables',
  '1': '1 deck',
  '2': '2 decks',
  '3': '3 decks',
  '4': '4 decks',
};

const statusLabels = {
  won: 'Victory',
  'in-progress': 'In progress',
  abandoned: 'Left table',
} as const;

export const LobbyModal: React.FC<LobbyModalProps> = ({
  open,
  activeGameId,
  stats,
  onSelectGame,
  onResetStats,
  favoriteGameIds,
  recentGameIds,
  onToggleFavorite,
  onClose,
}) => {
  const [tab, setTab] = useState<LobbyTab>('games');
  const [deckFilter, setDeckFilter] = useState<DeckFilter>('all');
  const [search, setSearch] = useState('');
  const [collectionFilter, setCollectionFilter] = useState<CollectionFilter>('all');
  const [achievementFilter, setAchievementFilter] = useState<AchievementFilter>('all');
  const [guideGame, setGuideGame] = useState<GameDefinition | null>(null);

  const summary = useMemo(() => getCollectionSummary(stats), [stats]);
  const achievements = useMemo(() => getAchievementProgress(stats), [stats]);
  const unlockedAchievements = useMemo(() => achievements.filter((item) => item.unlocked), [achievements]);
  const visibleAchievements = useMemo(() => achievements
    .filter((item) => achievementFilter === 'all' || (achievementFilter === 'unlocked' ? item.unlocked : !item.unlocked))
    .sort((a, b) => Number(b.unlocked) - Number(a.unlocked) || (b.progress / b.target) - (a.progress / a.target)), [achievements, achievementFilter]);
  const gameHistory = useMemo(() => getGameHistory(), [stats]);
  const visibleGames = useMemo(() => {
    const term = search.trim().toLowerCase();
    return ROSTER.filter((entry) => {
      const matchesDeck = deckFilter === 'all' || String(entry.decks) === deckFilter;
      const matchesCollection = collectionFilter === 'all' || (collectionFilter === 'favorites' ? favoriteGameIds.includes(entry.id) : recentGameIds.includes(entry.id));
      const matchesSearch = !term || entry.title.toLowerCase().includes(term) || entry.description.toLowerCase().includes(term);
      return matchesDeck && matchesSearch && matchesCollection;
    });
  }, [deckFilter, search, collectionFilter, favoriteGameIds, recentGameIds]);

  if (!open) return null;

  const tabs: { id: LobbyTab; label: string }[] = [
    { id: 'games', label: '♠ Games' },
    { id: 'history', label: '◷ History' },
    { id: 'achievements', label: '✦ Achievements' },
  ];

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#020d09]/80 p-2 backdrop-blur-md touch-auto sm:p-5"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Solitaire Collection Lobby"
        onClick={(event) => event.stopPropagation()}
        className="flex h-[94dvh] max-h-[94dvh] min-h-0 w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-amber-200/25 bg-[#082f24] shadow-[0_30px_100px_rgba(0,0,0,0.55)]"
      >
        <div className="relative shrink-0 overflow-hidden border-b border-amber-200/15 bg-gradient-to-br from-[#124d38] via-[#0b392b] to-[#08271f] px-4 py-5 sm:px-7 sm:py-6">
          <div className="pointer-events-none absolute -right-10 -top-20 h-56 w-56 rounded-full border border-amber-200/10" />
          <div className="pointer-events-none absolute -right-2 -top-12 h-40 w-40 rounded-full border border-amber-200/10" />
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.3em] text-emerald-100/60">The Royal Table</p>
              <h2 aria-label="Solitaire Collection Lobby" className="text-2xl font-bold tracking-tight text-amber-100 sm:text-3xl">Choose your next game</h2>
              <p className="mt-1 text-xs text-emerald-100/70 sm:text-sm">Four deck collections. Fourteen ways to play.</p>
            </div>
            <button onClick={onClose} aria-label="Close game lobby" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-black/15 text-lg text-emerald-50 transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200">×</button>
          </div>

          <div className="relative mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-xl border border-white/10 bg-black/15 px-3 py-2.5">
              <p className="text-[9px] font-bold uppercase tracking-widest text-emerald-100/55">Victories</p>
              <p className="mt-0.5 text-xl font-bold tabular-nums text-amber-100">{summary.totalWins}</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/15 px-3 py-2.5">
              <p className="text-[9px] font-bold uppercase tracking-widest text-emerald-100/55">Deals played</p>
              <p className="mt-0.5 text-xl font-bold tabular-nums text-amber-100">{summary.totalDeals}</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/15 px-3 py-2.5">
              <p className="text-[9px] font-bold uppercase tracking-widest text-emerald-100/55">Games mastered</p>
              <p className="mt-0.5 text-xl font-bold tabular-nums text-amber-100">{summary.gamesWon}<span className="ml-1 text-xs font-medium text-emerald-100/50">/ 14</span></p>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/15 px-3 py-2.5">
              <p className="text-[9px] font-bold uppercase tracking-widest text-emerald-100/55">Trophies</p>
              <p className="mt-0.5 text-xl font-bold tabular-nums text-amber-100">{summary.unlockedAchievements}<span className="ml-1 text-xs font-medium text-emerald-100/50">/ {summary.achievementCount}</span></p>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/15 px-3 py-2.5">
              <p className="text-[9px] font-bold uppercase tracking-widest text-emerald-100/55">Win rate</p>
              <p className="mt-0.5 text-xl font-bold tabular-nums text-amber-100">{summary.winRatePercent}%</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/15 px-3 py-2.5">
              <p className="text-[9px] font-bold uppercase tracking-widest text-emerald-100/55">Daily streak</p>
              <p className="mt-0.5 text-xl font-bold tabular-nums text-amber-100">{summary.currentDailyStreak}<span className="ml-1 text-xs font-medium text-emerald-100/50">days</span></p>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-7">
          <div className="flex flex-wrap rounded-lg border border-white/10 bg-black/15 p-1" role="tablist" aria-label="Lobby sections">
            {tabs.map((item) => (
              <button key={item.id} role="tab" aria-selected={tab === item.id} onClick={() => setTab(item.id)}
                className={`rounded-md px-3 py-2 text-xs font-bold transition sm:px-4 ${tab === item.id ? 'bg-amber-300 text-emerald-950 shadow' : 'text-emerald-100/65 hover:text-emerald-50'}`}>
                {item.label}
              </button>
            ))}
          </div>
          {(Object.keys(stats).length > 0 || gameHistory.length > 0) && (
            <button onClick={onResetStats} className="rounded-lg border border-rose-300/20 px-3 py-2 text-[10px] font-semibold text-rose-200/75 transition hover:border-rose-300/50 hover:bg-rose-400/10">Reset stats</button>
          )}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 pb-8 sm:px-7 sm:py-5">
          {tab === 'games' && (
            <>
              <div className="mb-4 flex flex-col gap-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <label className="relative block flex-1">
                    <span className="sr-only">Search solitaire games</span>
                    <span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-emerald-100/45">⌕</span>
                    <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find a game..." className="min-h-10 w-full rounded-lg border border-white/10 bg-black/20 py-2 pl-9 pr-3 text-sm text-emerald-50 outline-none placeholder:text-emerald-100/35 focus:border-amber-200/50 focus:ring-2 focus:ring-amber-200/15" />
                  </label>
                  <div className="flex flex-wrap gap-1.5" aria-label="Filter games">
                    {([{ id: 'all', label: 'All games' }, { id: 'favorites', label: '★ Favorites' }, { id: 'recent', label: 'Recently played' }] as const).map((filter) => (
                      <button key={filter.id} type="button" onClick={() => setCollectionFilter(filter.id)} aria-pressed={collectionFilter === filter.id}
                        className={`rounded-lg border px-3 py-2 text-[10px] font-bold transition ${collectionFilter === filter.id ? 'border-amber-200/60 bg-amber-300/15 text-amber-100' : 'border-white/10 bg-white/[0.03] text-emerald-100/55 hover:bg-white/[0.07]'}`}>
                        {filter.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5" aria-label="Filter by deck count">
                  {(Object.keys(deckLabels) as DeckFilter[]).map((filter) => (
                    <button key={filter} onClick={() => setDeckFilter(filter)} aria-pressed={deckFilter === filter}
                      className={`rounded-lg border px-3 py-2 text-[10px] font-bold transition ${deckFilter === filter ? 'border-amber-200/60 bg-amber-300/15 text-amber-100' : 'border-white/10 bg-white/[0.03] text-emerald-100/55 hover:bg-white/[0.07]'}`}>
                      {deckLabels[filter]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {visibleGames.map((entry) => {
                  const playable = Boolean(entry.game);
                  const isCurrent = activeGameId === entry.id;
                  const gameStat = stats[entry.id];
                  const wins = gameStat?.wins ?? 0;
                  const deals = gameStat?.dealsStarted ?? wins;
                  const winRate = deals > 0 ? Math.round((wins / deals) * 100) : 0;
                  return (
                    <div key={entry.id} className={`group relative flex min-h-44 flex-col justify-between overflow-hidden rounded-xl border p-4 text-left transition duration-200 ${isCurrent ? 'border-amber-200/70 bg-gradient-to-br from-amber-300/15 to-amber-600/5 shadow-[inset_0_0_0_1px_rgba(253,230,138,0.08)]' : playable ? 'border-white/10 bg-white/[0.035] hover:-translate-y-0.5 hover:border-amber-200/35 hover:bg-white/[0.07]' : 'border-white/5 bg-black/15 opacity-45'}`}>
                      <div className="absolute -right-5 -top-7 text-7xl text-white/[0.025] transition group-hover:text-amber-100/[0.07]" aria-hidden="true">{entry.decks === 1 ? '♠' : entry.decks === 2 ? '♥' : entry.decks === 3 ? '♦' : '♣'}</div>
                      <button type="button" disabled={!playable} onClick={() => entry.game && onSelectGame(entry.game)} aria-label={entry.title}
                        className="relative w-full text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-200 disabled:cursor-not-allowed">
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <span className="rounded-md border border-amber-200/15 bg-amber-200/[0.07] px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-amber-100/75">{entry.decks} {entry.decks === 1 ? 'deck' : 'decks'}</span>
                          {isCurrent ? <span className="rounded-full bg-amber-300 px-2 py-1 text-[9px] font-extrabold uppercase tracking-wide text-emerald-950">At this table</span> : <span className={`text-[9px] font-bold uppercase tracking-wide ${playable ? 'text-emerald-200/55' : 'text-slate-400'}`}>{playable ? 'Ready to play' : 'Coming soon'}</span>}
                        </div>
                        <h3 id={`game-title-${entry.id}`} className="text-base font-bold text-amber-100">{entry.title}</h3>
                        <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-emerald-100/55">{entry.description}</p>
                      </button>
                      <div className="relative mt-3 grid grid-cols-3 gap-2 border-t border-white/[0.08] pt-3 text-[10px]">
                        <div><p className="text-emerald-100/40">Played</p><p className="mt-0.5 font-bold tabular-nums text-amber-100/80">{deals}</p></div>
                        <div><p className="text-emerald-100/40">Win rate</p><p className="mt-0.5 font-bold tabular-nums text-amber-100/80">{winRate}%</p></div>
                        <div><p className="text-emerald-100/40">{entry.id === 'bowling' ? 'Best score' : 'Best time'}</p><p className="mt-0.5 font-mono font-bold text-amber-100/80">{entry.id === 'bowling' ? (gameStat?.bestBowlingScore ?? '—') : formatShortDuration(gameStat?.bestTimeSeconds ?? null)}</p></div>
                        <div className="col-span-2 flex items-center text-emerald-100/50">{wins} {wins === 1 ? 'Win' : 'Wins'} · {entry.id === 'bowling' ? '10-frame score' : `Best ${gameStat?.fewestMoves ?? '—'} moves`}</div>
                        <div className="flex justify-end gap-2">
                          <button type="button" disabled={!playable} onClick={() => setGuideGame(entry.game ?? null)} aria-label="Open game tutorial" aria-describedby={`game-title-${entry.id}`} title={hasCompletedTutorial(entry.id) ? 'Review game tutorial' : 'Learn this game'} className="rounded-md px-2 py-1 text-[10px] font-bold text-emerald-100/70 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 disabled:opacity-30">{hasCompletedTutorial(entry.id) ? 'Guide ✓' : 'Learn'}</button>
                          <button type="button" disabled={!playable} onClick={() => onToggleFavorite(entry.id)} aria-label={favoriteGameIds.includes(entry.id) ? 'Remove from favorites' : 'Add to favorites'} aria-describedby={`game-title-${entry.id}`} aria-pressed={favoriteGameIds.includes(entry.id)}
                            className="rounded-md px-2 py-1 text-base text-amber-200 hover:bg-amber-200/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 disabled:opacity-30">{favoriteGameIds.includes(entry.id) ? '★' : '☆'}</button>
                          <span className="self-center font-bold text-amber-200">{playable ? 'Play →' : 'Soon'}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              {visibleGames.length === 0 && <div className="rounded-xl border border-dashed border-white/15 py-12 text-center text-sm text-emerald-100/50">No games match that search. Try another name or deck count.</div>}
            </>
          )}

          {tab === 'history' && (
            <section aria-label="Recent game history">
              <div className="mb-4">
                <h3 className="text-lg font-bold text-amber-100">Recent games</h3>
                <p className="mt-1 text-xs text-emerald-100/55">Your latest 100 sessions, saved privately in this browser.</p>
              </div>
              <Suspense fallback={<p role="status" className="mb-4 text-xs text-emerald-100/55">Loading your insights…</p>}>
                <StatsInsightsPanel history={gameHistory} />
              </Suspense>
              {gameHistory.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/15 px-4 py-12 text-center">
                  <p className="text-lg font-semibold text-amber-100">Your table is waiting</p>
                  <p className="mt-2 text-sm text-emerald-100/50">Start a deal and it will appear here with its result, time and move count.</p>
                </div>
              ) : (
                <ol className="space-y-2">
                  {gameHistory.map((session) => {
                    const game = ROSTER.find((entry) => entry.id === session.gameId);
                    return (
                      <li key={session.id} className="flex flex-col gap-2 rounded-xl border border-white/10 bg-black/10 p-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <p className="font-semibold text-amber-100">{game?.title ?? session.gameId}</p>
                          <p className="mt-0.5 text-[10px] text-emerald-100/45">{new Date(session.playedAt).toLocaleString()}</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px]">
                          <span className={`font-bold uppercase tracking-wider ${session.status === 'won' ? 'text-amber-200' : session.status === 'in-progress' ? 'text-sky-200' : 'text-emerald-100/45'}`}>{statusLabels[session.status]}</span>
                          {session.status === 'won' && <>
                            {session.elapsedSeconds !== null && <span className="font-mono text-emerald-100/65">{formatShortDuration(session.elapsedSeconds)}</span>}
                            {session.moves !== null && <span className="text-emerald-100/65">{session.moves} moves</span>}
                            {session.bowlingScore !== null && <span className="text-emerald-100/65">Score {session.bowlingScore}</span>}
                          </>}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          )}

          {tab === 'achievements' && (
            <div>
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-amber-100">Your trophy cabinet</h3>
                  <p className="mt-1 text-xs text-emerald-100/55">Milestones are earned automatically as you play. Progress is saved in this browser.</p>
                </div>
                <div className="rounded-lg border border-amber-200/20 bg-amber-200/[0.06] px-3 py-2 text-right">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-emerald-100/50">Collection progress</p>
                  <p className="text-lg font-bold tabular-nums text-amber-100">{unlockedAchievements.length}<span className="text-xs text-emerald-100/45"> / {achievements.length} unlocked</span></p>
                </div>
              </div>
              <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter achievements">
                {([{ id: 'all', label: 'All milestones' }, { id: 'unlocked', label: 'Unlocked' }, { id: 'in-progress', label: 'In progress' }] as const).map((filter) => (
                  <button key={filter.id} type="button" onClick={() => setAchievementFilter(filter.id)} aria-pressed={achievementFilter === filter.id}
                    className={`rounded-lg border px-3 py-2 text-[10px] font-bold transition ${achievementFilter === filter.id ? 'border-amber-200/60 bg-amber-300/15 text-amber-100' : 'border-white/10 bg-white/[0.03] text-emerald-100/55 hover:bg-white/[0.07]'}`}>
                    {filter.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {visibleAchievements.map((achievement) => (
                  <div key={achievement.id} className={`rounded-xl border p-4 ${achievement.unlocked ? 'border-amber-200/35 bg-gradient-to-br from-amber-300/10 to-transparent' : 'border-white/10 bg-black/10'}`}>
                    <div className="flex items-start gap-3">
                      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl ${achievement.unlocked ? 'bg-amber-300/15' : 'bg-white/5 grayscale opacity-60'}`} aria-hidden="true">{achievement.icon}</div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className={`text-sm font-bold ${achievement.unlocked ? 'text-amber-100' : 'text-emerald-50/75'}`}>{achievement.title}</h4>
                          <span className={`shrink-0 text-[9px] font-extrabold uppercase tracking-wider ${achievement.unlocked ? 'text-amber-200' : 'text-emerald-100/35'}`}>{achievement.unlocked ? 'Unlocked' : 'In progress'}</span>
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-emerald-100/50">{achievement.description}</p>
                        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-black/30" role="progressbar" aria-label={achievement.title + ' progress'} aria-valuemin={0} aria-valuemax={achievement.target} aria-valuenow={Math.min(achievement.progress, achievement.target)}><div className={`h-full rounded-full transition-all ${achievement.unlocked ? 'bg-amber-300' : 'bg-emerald-300/65'}`} style={{ width: `${Math.min(100, (achievement.progress / achievement.target) * 100)}%` }} /></div>
                        <p className="mt-1 text-right font-mono text-[9px] text-emerald-100/45">{Math.min(achievement.progress, achievement.target)} / {achievement.target}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      <GameGuideModal game={guideGame} onClose={() => setGuideGame(null)} onStartGame={(game) => { setGuideGame(null); onSelectGame(game); }} />
    </div>
  );
};
