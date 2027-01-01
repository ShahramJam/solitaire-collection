import React from 'react';

interface DailyChallengeBannerProps {
  date: string;
  gameTitle: string;
  difficulty: string;
  personalGoal: string;
  currentStreak: number;
  completed: boolean;
  onPlay: () => void;
}

export const DailyChallengeBanner: React.FC<DailyChallengeBannerProps> = ({
  date, gameTitle, difficulty, personalGoal, currentStreak, completed, onPlay,
}) => (
  <section className="daily-challenge-banner mx-auto flex w-full max-w-[1750px] flex-col gap-3 rounded-xl border border-amber-200/25 bg-gradient-to-r from-[#123f31]/95 via-[#164a37]/90 to-[#173c32]/95 px-4 py-3 shadow-lg sm:flex-row sm:items-center sm:justify-between sm:px-5">
    <div className="flex min-w-0 items-center gap-3">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-200/25 bg-amber-200/10 text-2xl" aria-hidden="true">✦</div>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-extrabold tracking-wide text-amber-100">Daily Challenge</h2>
          <span className="rounded-full border border-emerald-100/15 bg-black/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-100/65">{gameTitle} · {difficulty}</span>
        </div>
        <p className="mt-0.5 text-[11px] text-emerald-100/65">
          {date} · {completed ? 'Completed today — replay any time.' : 'Same featured game and seeded deal worldwide.'}
          {currentStreak > 0 ? ` · ${currentStreak}-day streak` : ''}
        </p>
        <p className="mt-1 text-[10px] text-amber-100/65">{personalGoal}</p>
      </div>
    </div>
    <button type="button" onClick={onPlay}
      className="min-h-10 shrink-0 rounded-lg bg-amber-300 px-4 py-2 text-xs font-extrabold text-emerald-950 shadow transition hover:-translate-y-0.5 hover:bg-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-100">
      {completed ? "Replay today's deal" : "Play today's deal"} <span aria-hidden="true">→</span>
    </button>
  </section>
);
