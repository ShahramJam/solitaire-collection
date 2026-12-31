import React from 'react';
import type { BowlingCustomState } from '../../games/bowlingSolitaire';

interface BowlingScoreboardProps {
  bowlingCustom: BowlingCustomState;
}

export const BowlingScoreboard: React.FC<BowlingScoreboardProps> = ({ bowlingCustom }) => {
  return (
    <div className="w-full overflow-x-auto bg-emerald-950/90 border border-amber-400/40 rounded-lg shadow-lg">
      <div className="grid grid-cols-10 min-w-[640px] divide-x divide-amber-500/30 text-center">
        {bowlingCustom.frames.map((f) => {
          const isCurrent = f.frame === bowlingCustom.currentFrame && !bowlingCustom.gameOver;
          const r1Text = f.isStrike
            ? 'X'
            : f.roll1 === null
            ? ''
            : f.roll1 === 0
            ? '-'
            : String(f.roll1);
          const r2Text = f.isSpare
            ? '/'
            : f.roll2 === null
            ? ''
            : f.roll2 === 10
            ? 'X'
            : f.roll2 === 0
            ? '-'
            : String(f.roll2);
          const r3Text =
            f.roll3 === null
              ? ''
              : f.roll3 === 10
              ? 'X'
              : f.roll3 === 0
              ? '-'
              : String(f.roll3);

          return (
            <div
              key={f.frame}
              className={`flex flex-col ${isCurrent ? 'bg-amber-500/20' : ''}`}
            >
              <div className="text-[11px] font-bold text-amber-300/90 bg-black/30 py-0.5 border-b border-amber-500/25">
                {f.frame}
              </div>
              <div
                className={`grid ${
                  f.frame === 10 ? 'grid-cols-3' : 'grid-cols-2'
                } text-xs font-mono h-6 border-b border-amber-500/20 divide-x divide-amber-500/20`}
              >
                <span className="flex items-center justify-center">{r1Text}</span>
                <span className="flex items-center justify-center">{r2Text}</span>
                {f.frame === 10 && (
                  <span className="flex items-center justify-center">{r3Text}</span>
                )}
              </div>
              <div className="h-7 flex items-center justify-center font-bold text-sm text-amber-200">
                {f.cumulativeScore ?? ''}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
