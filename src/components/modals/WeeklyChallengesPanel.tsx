import React, { useMemo } from 'react';
import type { GameHistoryEntry } from '../../gameHistory';
import { getWeeklyChallengeSummary } from '../../weeklyChallenges';

export const WeeklyChallengesPanel: React.FC<{ history: GameHistoryEntry[] }> = ({ history }) => {
  const summary = useMemo(() => getWeeklyChallengeSummary(history), [history]);
  const formatDate = (value: string) => new Date(value + 'T12:00:00Z').toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });

  return (
    <section aria-label="Weekly challenges" className="mb-5 rounded-xl border border-emerald-200/15 bg-gradient-to-br from-emerald-200/[0.07] to-black/10 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-emerald-200/65">Fresh every Monday · UTC</p>
          <h4 className="mt-1 text-base font-bold text-amber-100">Your weekly challenges</h4>
          <p className="mt-1 text-[11px] text-emerald-100/55">{formatDate(summary.weekStart)} – {formatDate(summary.weekEnd)}</p>
        </div>
        <div className="rounded-lg border border-white/10 bg-black/15 px-3 py-2 text-right">
          <p className="text-[9px] uppercase tracking-wider text-emerald-100/50">Goals completed</p>
          <p className="text-xl font-bold tabular-nums text-amber-100">{summary.completedCount}<span className="text-sm text-emerald-100/45"> / {summary.challenges.length}</span></p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
        {summary.challenges.map((challenge) => {
          const percent = Math.min(100, Math.round((challenge.progress / challenge.target) * 100));
          return (
            <div key={challenge.id} className="rounded-lg border border-white/10 bg-black/15 p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-amber-100">{challenge.title}</p>
                  <p className="mt-1 text-[10px] text-emerald-100/55">{challenge.description}</p>
                </div>
                {challenge.completed && <span aria-label="Completed" className="text-sm text-emerald-200">✓</span>}
              </div>
              <div className="mt-3 flex items-center justify-between text-[10px]">
                <span className="font-semibold tabular-nums text-emerald-100/75">{Math.min(challenge.progress, challenge.target)} / {challenge.target}</span>
                <span className={challenge.completed ? 'font-bold text-emerald-200' : 'text-emerald-100/45'}>{challenge.completed ? 'Complete' : percent + '%'}</span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label={challenge.title} aria-valuemin={0} aria-valuemax={challenge.target} aria-valuenow={Math.min(challenge.progress, challenge.target)}>
                <div className="h-full rounded-full bg-emerald-300 transition-[width]" style={{ width: percent + '%' }} />
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-[10px] text-emerald-100/40">Progress is calculated from this browser’s saved game history. No account or online tracking is used.</p>
    </section>
  );
};
