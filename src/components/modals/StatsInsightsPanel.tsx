import React, { useMemo, useState } from 'react';
import { getGamePerformance, getRecentActivity } from '../../statsInsights';
import { createStatsBackup, parseStatsBackup, restoreStatsBackup } from '../../statsBackup';
import type { GameHistoryEntry } from '../../gameHistory';
import { formatShortDuration } from '../../stats';
import { ROSTER } from '../../data/roster';
import { StrategyCoachPanel } from './StrategyCoachPanel';
import { WeeklyChallengesPanel } from './WeeklyChallengesPanel';
import { PersonalRecordsPanel } from './PersonalRecordsPanel';
import { DailyMissionsSeasonPanel } from './DailyMissionsSeasonPanel';

export const StatsInsightsPanel: React.FC<{ history: GameHistoryEntry[] }> = ({ history }) => {
  const activity = useMemo(() => getRecentActivity(history), [history]);
  const performance = useMemo(() => getGamePerformance(history), [history]);
  const [message, setMessage] = useState('');
  const exportBackup = () => {
    const blob = new Blob([JSON.stringify(createStatsBackup(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = 'solitaire-collection-statistics.json'; link.click();
    URL.revokeObjectURL(url); setMessage('Statistics backup exported.');
  };
  const importBackup = async (file?: File) => {
    if (!file) return;
    try { restoreStatsBackup(parseStatsBackup(await file.text())); setMessage('Backup restored. Refreshing…'); window.location.reload(); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Could not restore this backup.'); }
  };
  const maxSessions = Math.max(1, ...activity.map((day) => day.sessions));
  return (
    <section aria-label="Statistics insights" className="mb-5 rounded-xl border border-amber-200/15 bg-black/10 p-4">
      <DailyMissionsSeasonPanel history={history} />
      <StrategyCoachPanel history={history} />
      <WeeklyChallengesPanel history={history} />
      <PersonalRecordsPanel history={history} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-sm font-bold text-amber-100">Your last seven days</h4>
          <p className="text-[11px] text-emerald-100/50">Based on the latest 100 sessions stored in this browser.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={exportBackup} className="rounded-lg border border-amber-200/25 px-3 py-2 text-xs font-semibold text-amber-100 hover:bg-amber-200/10">Export backup</button>
          <label className="cursor-pointer rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-emerald-100 hover:bg-white/5">
            Import backup
            <input aria-label="Import statistics backup" type="file" accept="application/json,.json" className="sr-only" onChange={(event) => void importBackup(event.target.files?.[0])} />
          </label>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-7 gap-2">
        {activity.map((day) => (
          <div key={day.date} className="text-center">
            <div className="flex h-16 items-end justify-center rounded-md bg-white/5 p-1">
              <div title={day.sessions + ' sessions, ' + day.wins + ' wins'} className="w-full rounded-sm bg-emerald-300/75" style={{ height: Math.max(4, day.sessions / maxSessions * 100) + '%' }} />
            </div>
            <p className="mt-1 text-[9px] text-emerald-100/45">{new Date(day.date + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short' })}</p>
            <p className="text-[9px] font-bold text-amber-100">{day.sessions}</p>
          </div>
        ))}
      </div>
      {performance.length > 0 && (
        <div className="mt-4 border-t border-white/10 pt-3">
          <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-emerald-100/60">Performance by game</h4>
          <div className="space-y-2">
            {performance.map((item) => {
              const game = ROSTER.find((entry) => entry.id === item.gameId);
              return (
                <div key={item.gameId} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-amber-100">{game?.title ?? item.gameId}</span>
                  <span className="text-emerald-100/60">{item.wins}/{item.completedSessions} wins · {item.winRatePercent}% · Best {item.gameId === 'bowling' ? (item.bestBowlingScore ?? '—') : formatShortDuration(item.bestTimeSeconds)} · {item.gameId === 'bowling' ? 'Bowling score' : (item.fewestMoves ?? '—') + ' moves'}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {message && <p role="status" className="mt-3 text-xs text-emerald-200">{message}</p>}
    </section>
  );
};
