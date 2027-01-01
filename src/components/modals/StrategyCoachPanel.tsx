import React, { useMemo } from 'react';
import { ROSTER } from '../../data/roster';
import type { GameHistoryEntry } from '../../gameHistory';
import { getGameRecommendations, getGameStrategyTip, getStrategyCoachInsights } from '../../strategyCoach';

export const StrategyCoachPanel: React.FC<{ history: GameHistoryEntry[] }> = ({ history }) => {
  const insights = useMemo(() => getStrategyCoachInsights(history), [history]);
  const recommendations = useMemo(
    () => getGameRecommendations(history, ROSTER.map((game) => game.id)),
    [history],
  );
  const nameFor = (id: string | null) => ROSTER.find((game) => game.id === id)?.title ?? id ?? '—';
  const tipIds = insights.mostPlayedGameIds.length > 0
    ? insights.mostPlayedGameIds
    : ['klondike', 'freecell', 'spider'];

  return (
    <section aria-label="Strategy coach" className="mb-5 rounded-xl border border-amber-200/20 bg-gradient-to-br from-amber-200/[0.08] to-black/10 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-amber-200/65">Personal strategy coach</p>
          <h4 className="mt-1 text-base font-bold text-amber-100">Learn from your table time</h4>
          <p className="mt-1 text-[11px] text-emerald-100/55">Insights are calculated from this browser’s latest 100 game sessions.</p>
        </div>
        <div className="rounded-lg border border-white/10 bg-black/15 px-3 py-2 text-right">
          <p className="text-[9px] uppercase tracking-wider text-emerald-100/50">Overall win rate</p>
          <p className="text-xl font-bold tabular-nums text-amber-100">{insights.winRatePercent}%</p>
          <p className="text-[9px] text-emerald-100/45">{insights.wins} wins · {insights.completedSessions} completed</p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-white/10 bg-black/15 p-3">
          <p className="text-[9px] font-bold uppercase tracking-wider text-emerald-100/50">Recent trend</p>
          {insights.trendPoints === null
            ? <p className="mt-1 text-xs font-semibold text-amber-100">Keep playing to establish a trend</p>
            : <p className="mt-1 text-sm font-bold text-amber-100">{insights.trendPoints > 0 ? '+' : ''}{insights.trendPoints} percentage points</p>}
          <p className="mt-1 text-[10px] text-emerald-100/45">Last 7 days vs previous 7</p>
        </div>
        <div className="rounded-lg border border-white/10 bg-black/15 p-3">
          <p className="text-[9px] font-bold uppercase tracking-wider text-emerald-100/50">Strongest table</p>
          <p className="mt-1 truncate text-xs font-semibold text-amber-100">{nameFor(insights.strongestGameId)}</p>
          <p className="mt-1 text-[10px] text-emerald-100/45">{insights.strongestGameId ? 'Best win rate · at least 3 completed games' : 'Complete 3 games of a variant to compare'}</p>
        </div>
        <div className="rounded-lg border border-white/10 bg-black/15 p-3">
          <p className="text-[9px] font-bold uppercase tracking-wider text-emerald-100/50">Move efficiency</p>
          <p className="mt-1 text-xs font-semibold text-amber-100">{insights.averageWinningMoves === null ? 'Not enough data yet' : `Average ${insights.averageWinningMoves} moves per win`}</p>
          <p className="mt-1 text-[10px] text-emerald-100/45">Across recorded victories</p>
        </div>
        <div className="rounded-lg border border-white/10 bg-black/15 p-3">
          <p className="text-[9px] font-bold uppercase tracking-wider text-emerald-100/50">Left unfinished</p>
          <p className="mt-1 text-xs font-semibold text-amber-100">{insights.abandonmentRatePercent}% of completed sessions</p>
          <p className="mt-1 text-[10px] text-emerald-100/45">{insights.abandonedSessions} abandoned · {insights.mostAbandonedGameId ? `highest: ${nameFor(insights.mostAbandonedGameId)} (${insights.mostAbandonedRatePercent}%)` : 'Need 3 games per variant for a pattern'}</p>
        </div>
      </div>

      {insights.focusGameId && (
        <div className="mt-3 rounded-lg border border-amber-200/15 bg-amber-200/[0.06] p-3">
          <p className="text-[9px] font-bold uppercase tracking-wider text-amber-200/65">Opportunity to improve</p>
          <p className="mt-1 text-xs text-emerald-50">Your lowest win rate among frequently played variants is <strong className="text-amber-100">{nameFor(insights.focusGameId)}</strong>. Try slowing down before stock or waste moves and look for plays that uncover hidden cards or create useful empty space.</p>
        </div>
      )}

      <div className="mt-4 border-t border-white/10 pt-3">
        <h5 className="mb-2 text-[10px] font-bold uppercase tracking-wider text-emerald-100/60">Recommended next games</h5>
        {recommendations.length > 0 ? (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {recommendations.map((recommendation) => (
              <div key={recommendation.kind} className="rounded-lg border border-amber-200/10 bg-black/10 px-3 py-3">
                <p className="text-[9px] font-bold uppercase tracking-wider text-amber-200/65">{recommendation.kind === 'practice' ? 'Practice recommendation' : 'Explore recommendation'}</p>
                <p className="mt-1 text-xs font-bold text-amber-100">{nameFor(recommendation.gameId)}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-emerald-100/65">{recommendation.reason}</p>
                <p className="mt-2 text-[10px] leading-relaxed text-emerald-100/50">{getGameStrategyTip(recommendation.gameId)}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[11px] text-emerald-100/55">Play a few games to unlock recommendations based on your results.</p>
        )}
      </div>

      <div className="mt-4 border-t border-white/10 pt-3">
        <h5 className="mb-2 text-[10px] font-bold uppercase tracking-wider text-emerald-100/60">Strategy tips for your games</h5>
        <div className="space-y-2">
          {tipIds.map((id) => (
            <div key={id} className="rounded-lg bg-black/10 px-3 py-2">
              <p className="text-xs font-bold text-amber-100">{nameFor(id)}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-emerald-100/65">{getGameStrategyTip(id)}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
