import React from 'react';
import type { GameDefinition, GameState } from '../types';
import { assessDealQuality } from '../dealQuality';

export const DealQualityBanner: React.FC<{ game: GameDefinition; state: GameState }> = ({ game, state }) => {
  if (state.moves !== 0 || state.won) return null;
  const assessment = assessDealQuality(game, state);

  if (assessment.status === 'special-rules') {
    return (
      <aside aria-label="Opening deal assessment" className="mx-auto w-full max-w-[1750px] px-3 sm:px-5">
        <p role="status" className="rounded-lg border border-sky-200/20 bg-sky-950/25 px-3 py-2 text-xs text-sky-100/80">
          Opening deal check: this game uses special pin-based actions. Card-move counts do not apply.
        </p>
      </aside>
    );
  }

  const blocked = assessment.status === 'no-immediate-move';
  return (
    <aside aria-label="Opening deal assessment" className="mx-auto w-full max-w-[1750px] px-3 sm:px-5">
      <div role="status" className={`rounded-lg border px-3 py-2 text-xs ${blocked ? 'border-amber-200/30 bg-amber-950/25 text-amber-100' : 'border-emerald-200/15 bg-black/10 text-emerald-100/75'}`}>
        <span className="font-semibold">Opening deal check:</span>{' '}
        {blocked
          ? 'No immediate legal move was detected. This does not mean the deal is unwinnable.'
          : `${assessment.legalBoardMoves} legal board moves · ${assessment.stockActions} stock actions · ${assessment.faceUpCards} face-up cards`}
        <span className="ml-1 text-[10px] opacity-60">Mobility check only — not a solvability guarantee.</span>
      </div>
    </aside>
  );
};
