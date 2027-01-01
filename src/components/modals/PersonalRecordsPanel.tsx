import React from 'react';
import type { GameHistoryEntry } from '../../gameHistory';
import { getPersonalRecords, type PersonalRecord } from '../../personalRecords';
import { formatShortDuration } from '../../stats';
import { ROSTER } from '../../data/roster';

interface PersonalRecordsPanelProps {
  history: GameHistoryEntry[];
}

export const PersonalRecordsPanel: React.FC<PersonalRecordsPanelProps> = ({ history }) => {
  const records = getPersonalRecords(history);
  const cards: { id: string; title: string; record: PersonalRecord | null; format: (value: number) => string }[] = [
    { id: 'fastest', title: 'Fastest victory', record: records.fastestWin, format: formatShortDuration },
    { id: 'moves', title: 'Fewest moves', record: records.fewestMoves, format: (value) => String(value) },
    { id: 'bowling', title: 'Bowling high score', record: records.highestBowlingScore, format: (value) => String(value) + ' / 300' },
  ];

  return (
    <section aria-label="Personal records" className="mb-5 rounded-xl border border-amber-200/20 bg-gradient-to-br from-amber-200/[0.08] to-black/10 p-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-amber-200/65">Your all-time best</p>
          <h4 className="mt-1 text-base font-bold text-amber-100">Personal records</h4>
        </div>
        <p className="text-[10px] text-emerald-100/45">Earned wins only · stored on this device</p>
      </div>
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
        {cards.map((card) => {
          const game = card.record ? ROSTER.find((item) => item.id === card.record?.gameId) : undefined;
          return (
            <div key={card.id} className="rounded-lg border border-white/10 bg-black/20 p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-100/55">{card.title}</p>
              {card.record ? (
                <>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-amber-200">{card.format(card.record.value)}</p>
                  <p className="mt-1 text-xs font-semibold text-emerald-100/80">{game?.title ?? card.record.gameId}</p>
                  <p className="mt-1 text-[10px] text-emerald-100/40">{new Date(card.record.achievedAt).toLocaleDateString()}</p>
                </>
              ) : (
                <p className="mt-2 text-sm text-emerald-100/40">Play and win to set a record.</p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
