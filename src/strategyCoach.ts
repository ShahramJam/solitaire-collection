import type { GameHistoryEntry } from './gameHistory';

export interface GameStrategyTip {
  gameId: string;
  title: string;
  tip: string;
}

export interface StrategyCoachInsights {
  totalSessions: number;
  completedSessions: number;
  wins: number;
  abandonedSessions: number;
  winRatePercent: number;
  abandonmentRatePercent: number;
  averageWinningMoves: number | null;
  recentWinRatePercent: number | null;
  previousWinRatePercent: number | null;
  trendPoints: number | null;
  strongestGameId: string | null;
  focusGameId: string | null;
  mostAbandonedGameId: string | null;
  mostAbandonedRatePercent: number | null;
  mostPlayedGameIds: string[];
}

export interface GameRecommendation {
  gameId: string;
  kind: 'practice' | 'explore';
  reason: string;
}

const STRATEGY_TIPS: Record<string, string> = {
  klondike: 'Prioritise moves that reveal face-down tableau cards. Before drawing from the stock, check whether a visible card can open a useful column or expose a hidden card.',
  freecell: 'Treat free cells as temporary parking, not permanent storage. Before moving a sequence, count the empty free cells and columns available to move it back out.',
  bowling: 'Plan each frame around the remaining pins and the rack reset. A controlled first move can preserve better options for the second ball.',
  accordion: 'Scan for matches several positions ahead before making a move. Prefer a move that creates a follow-up match rather than one that only shortens the row.',
  spider: 'Build same-suit sequences whenever possible. Empty columns are valuable working space, so avoid filling them with a sequence that does not uncover a hidden card.',
  'forty-thieves': 'Keep columns flexible and avoid blocking a playable card beneath a long sequence. Move cards to foundations when doing so does not strand a needed rank.',
  'double-canfield': 'Protect the reserve and watch the foundation base rank. Make tableau moves that expose cards while keeping a legal route for cycling the stock.',
  gargantua: 'With multiple decks, track suit and rank availability across foundations. Prioritise exposing hidden cards and avoid filling empty columns without a clear plan.',
  'triple-klondike': 'Use empty columns deliberately and expose hidden cards before cycling the stock repeatedly. With more decks, avoid committing a useful rank to a foundation too early.',
  'triple-yukon': 'Look for moves that expose buried cards, even when the moving sequence is long. Keep alternate-colour placements open so more sequences remain movable.',
  'triple-freecell': 'Plan sequence moves around all available free cells and empty columns. Move cards out of storage cells as soon as a useful tableau placement becomes available.',
  'quad-klondike': 'Manage the wider tableau patiently: uncover hidden cards and preserve empty columns. Check every visible foundation move against the tableau options before committing.',
  'big-spider': 'Build same-suit runs and use empty columns to reorganise long stacks. Avoid moving mixed-suit runs unless the move reveals hidden cards or creates useful space.',
  'four-deck-forty-thieves': 'Think several moves ahead before filling a column. Preserve access to low cards and use foundations to clear space only when the remaining tableau stays workable.',
};

export function getGameStrategyTip(gameId: string): string {
  return STRATEGY_TIPS[gameId] ?? 'Look for moves that reveal hidden cards or create useful empty space. Avoid moving cards only to reverse the same move a turn later.';
}

function rate(wins: number, completed: number): number | null {
  return completed > 0 ? Math.round((wins / completed) * 100) : null;
}

export function getStrategyCoachInsights(history: GameHistoryEntry[], now = new Date()): StrategyCoachInsights {
  const completed = history.filter((entry) => entry.status === 'won' || entry.status === 'abandoned');
  const wins = completed.filter((entry) => entry.status === 'won');
  const abandoned = completed.filter((entry) => entry.status === 'abandoned');
  const winningMoves = wins.map((entry) => entry.moves).filter((value): value is number => value !== null && Number.isFinite(value));
  const nowMs = now.getTime();
  const recent = completed.filter((entry) => {
    const time = Date.parse(entry.playedAt);
    return Number.isFinite(time) && time >= nowMs - 7 * 86400000 && time <= nowMs;
  });
  const previous = completed.filter((entry) => {
    const time = Date.parse(entry.playedAt);
    return Number.isFinite(time) && time >= nowMs - 14 * 86400000 && time < nowMs - 7 * 86400000;
  });
  const recentWins = recent.filter((entry) => entry.status === 'won').length;
  const previousWins = previous.filter((entry) => entry.status === 'won').length;

  const perGame = new Map<string, { played: number; wins: number; abandoned: number }>();
  for (const entry of completed) {
    const value = perGame.get(entry.gameId) ?? { played: 0, wins: 0, abandoned: 0 };
    value.played += 1;
    if (entry.status === 'won') value.wins += 1;
    else value.abandoned += 1;
    perGame.set(entry.gameId, value);
  }
  const qualified = [...perGame.entries()].filter(([, value]) => value.played >= 3);
  const strongest = qualified.slice().sort((a, b) => (b[1].wins / b[1].played) - (a[1].wins / a[1].played) || b[1].played - a[1].played)[0];
  const focus = qualified.slice().sort((a, b) => (a[1].wins / a[1].played) - (b[1].wins / b[1].played) || b[1].played - a[1].played)[0];
  const mostAbandoned = qualified.slice().sort((a, b) => (b[1].abandoned / b[1].played) - (a[1].abandoned / a[1].played) || b[1].played - a[1].played)[0];
  const mostPlayedGameIds = [...perGame.entries()]
    .sort((a, b) => b[1].played - a[1].played || a[0].localeCompare(b[0]))
    .slice(0, 3)
    .map(([gameId]) => gameId);

  return {
    totalSessions: history.length,
    completedSessions: completed.length,
    wins: wins.length,
    abandonedSessions: abandoned.length,
    winRatePercent: rate(wins.length, completed.length) ?? 0,
    abandonmentRatePercent: rate(abandoned.length, completed.length) ?? 0,
    averageWinningMoves: winningMoves.length ? Math.round(winningMoves.reduce((sum, value) => sum + value, 0) / winningMoves.length) : null,
    recentWinRatePercent: rate(recentWins, recent.length),
    previousWinRatePercent: rate(previousWins, previous.length),
    trendPoints: recent.length > 0 && previous.length > 0
      ? (rate(recentWins, recent.length) ?? 0) - (rate(previousWins, previous.length) ?? 0)
      : null,
    strongestGameId: strongest?.[0] ?? null,
    focusGameId: focus?.[0] ?? null,
    mostAbandonedGameId: mostAbandoned?.[0] ?? null,
    mostAbandonedRatePercent: mostAbandoned ? rate(mostAbandoned[1].abandoned, mostAbandoned[1].played) : null,
    mostPlayedGameIds,
  };
}

export function getGameRecommendations(
  history: GameHistoryEntry[],
  availableGameIds: string[],
): GameRecommendation[] {
  const completed = history.filter((entry) => entry.status === 'won' || entry.status === 'abandoned');
  const byGame = new Map<string, { played: number; wins: number }>();
  for (const entry of completed) {
    const current = byGame.get(entry.gameId) ?? { played: 0, wins: 0 };
    current.played += 1;
    if (entry.status === 'won') current.wins += 1;
    byGame.set(entry.gameId, current);
  }

  const recommendations: GameRecommendation[] = [];
  const qualified = [...byGame.entries()].filter(([, value]) => value.played >= 3);
  const practice = qualified.sort((a, b) =>
    (a[1].wins / a[1].played) - (b[1].wins / b[1].played) || b[1].played - a[1].played
  )[0];
  if (practice) {
    const percent = Math.round((practice[1].wins / practice[1].played) * 100);
    recommendations.push({
      gameId: practice[0],
      kind: 'practice',
      reason: `Your win rate here is ${percent}% across ${practice[1].played} completed games. A few focused attempts could help strengthen this result.`,
    });
  }

  const untried = availableGameIds.find((gameId) => !byGame.has(gameId));
  if (untried) {
    recommendations.push({
      gameId: untried,
      kind: 'explore',
      reason: 'You have not recorded a completed game in this variant yet. Try it to broaden your collection and discover a new style of play.',
    });
  } else {
    const leastPlayed = availableGameIds
      .map((gameId, index) => ({ gameId, index, played: byGame.get(gameId)?.played ?? 0 }))
      .sort((a, b) => a.played - b.played || a.index - b.index)[0];
    if (leastPlayed) {
      recommendations.push({
        gameId: leastPlayed.gameId,
        kind: 'explore',
        reason: `You have completed only ${leastPlayed.played} ${leastPlayed.played === 1 ? 'game' : 'games'} in this variant, fewer than the rest of your collection. Give it another session.`,
      });
    }
  }
  return recommendations;
}
