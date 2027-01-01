import React, { useMemo, useState } from 'react';
import type { GameHistoryEntry } from '../../gameHistory';
import {
  claimDailyMissionReward, claimSeasonalReward, getDailyMissionSummary,
  getSeasonSummary, loadEngagementRewards,
} from '../../dailyMissions';

export const DailyMissionsSeasonPanel: React.FC<{ history: GameHistoryEntry[] }> = ({ history }) => {
  const daily = useMemo(() => getDailyMissionSummary(history), [history]);
  const [rewards, setRewards] = useState(loadEngagementRewards);
  const season = useMemo(() => getSeasonSummary(history, new Date(), rewards), [history, rewards]);
  const claimDaily = (id: 'play-two' | 'win-one' | 'try-two') => setRewards(claimDailyMissionReward(daily.date, id));
  const claimSeason = (id: string) => setRewards(claimSeasonalReward(season.id, id, season.points));
  const dailyClaimed = rewards.claimedDaily[daily.date] ?? [];

  return (
    <section aria-label="Daily missions and seasonal event" className="mb-5 rounded-xl border border-amber-200/20 bg-gradient-to-br from-amber-200/[0.08] via-black/10 to-emerald-200/[0.04] p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-amber-200/65">New missions every day · UTC</p>
          <h4 className="mt-1 text-base font-bold text-amber-100">Daily missions</h4>
          <p className="mt-1 text-[11px] text-emerald-100/55">{daily.date} · Complete goals and collect tokens.</p>
        </div>
        <div className="rounded-lg border border-white/10 bg-black/15 px-3 py-2 text-right">
          <p className="text-[9px] uppercase tracking-wider text-emerald-100/50">Your tokens</p>
          <p className="text-xl font-bold tabular-nums text-amber-100">✦ {rewards.tokens}</p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
        {daily.missions.map((mission) => {
          const claimed = dailyClaimed.includes(mission.id);
          const progress = Math.min(mission.progress, mission.target);
          return (
            <div key={mission.id} className="rounded-lg border border-white/10 bg-black/15 p-3">
              <p className="text-xs font-bold text-amber-100">{mission.title}</p>
              <p className="mt-1 text-[10px] text-emerald-100/55">{mission.description}</p>
              <div className="mt-3 flex items-center justify-between text-[10px]">
                <span className="font-semibold tabular-nums text-emerald-100/75">{progress}/{mission.target}</span>
                <span className="text-amber-200">+{mission.reward} ✦</span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label={mission.title} aria-valuemin={0} aria-valuemax={mission.target} aria-valuenow={progress}>
                <div className="h-full rounded-full bg-amber-300" style={{ width: (progress / mission.target * 100) + '%' }} />
              </div>
              <button type="button" disabled={!mission.completed || claimed} onClick={() => claimDaily(mission.id)}
                className="mt-3 min-h-9 w-full rounded-md border border-amber-200/20 px-2 py-1.5 text-[10px] font-bold text-amber-100 transition hover:bg-amber-200/10 disabled:cursor-not-allowed disabled:opacity-40">
                {claimed ? 'Reward collected ✓' : mission.completed ? 'Collect reward' : 'In progress'}
              </button>
            </div>
          );
        })}
      </div>
      <div className="mt-5 border-t border-white/10 pt-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-emerald-200/60">Quarterly event · {season.start} – {season.end}</p>
            <h4 className="mt-1 text-base font-bold text-amber-100">{season.title}</h4>
            <p className="mt-1 text-[11px] text-emerald-100/55">Earn 10 points per game played and 15 bonus points per victory.</p>
          </div>
          <p className="text-sm font-bold tabular-nums text-amber-100">{season.points} pts</p>
        </div>
        <div className="mt-3 space-y-2">
          {season.rewards.map((reward) => (
            <div key={reward.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-black/15 px-3 py-2">
              <div className="flex min-w-0 items-center gap-2">
                <span className="text-xl" aria-hidden="true">{reward.collectible}</span>
                <div><p className="text-xs font-bold text-amber-100">{reward.title}</p><p className="text-[10px] text-emerald-100/50">{reward.points} points · {reward.description}</p></div>
              </div>
              <button type="button" disabled={!reward.unlocked || reward.claimed} onClick={() => claimSeason(reward.id)}
                className="min-h-9 rounded-md border border-emerald-200/20 px-3 py-1.5 text-[10px] font-bold text-emerald-100 hover:bg-emerald-200/10 disabled:cursor-not-allowed disabled:opacity-40">
                {reward.claimed ? 'Collected ✓' : reward.unlocked ? 'Collect' : 'Locked'}
              </button>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-4 border-t border-white/10 pt-3">
        <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-100/55">Your collectible shelf</p>
        <div className="mt-2 flex min-h-9 flex-wrap items-center gap-2">
          {rewards.collectibles.length ? rewards.collectibles.map((item, index) => <span key={item + index} title="Collected seasonal reward" className="rounded-lg border border-amber-200/15 bg-amber-200/[0.06] px-3 py-1.5 text-xl">{item}</span>) : <span className="text-[10px] text-emerald-100/40">Your first seasonal collectible is waiting to be earned.</span>}
        </div>
        <p className="mt-2 text-[10px] text-emerald-100/40">All progress, tokens and collectibles are saved only in this browser. Events use UTC dates and never require an account.</p>
      </div>
    </section>
  );
};
