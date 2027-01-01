import React, { useState } from 'react';
import type { GameDefinition, GameState } from '../types';
import { assessDealQuality } from '../dealQuality';

export const DealQualityBanner: React.FC<{ game: GameDefinition; state: GameState }> = ({ game, state }) => {
  const [isOpen, setIsOpen] = useState(false);
  if (state.moves !== 0 || state.won) return null;

  const assessment = assessDealQuality(game, state);
  const blocked = assessment.status === 'no-immediate-move';
  const summary = assessment.status === 'special-rules'
    ? 'This game uses special pin-based actions. Card-move counts do not apply.'
    : blocked
      ? 'No immediate legal move was detected. This does not mean the deal is unwinnable.'
      : `${assessment.legalBoardMoves} legal board moves · ${assessment.stockActions} stock actions · ${assessment.faceUpCards} face-up cards`;

  return (
    <div className="relative z-20 mx-auto flex h-10 w-full max-w-[1750px] items-center justify-end px-3 sm:px-5">
      <div className="relative">
        <button
          type="button"
          aria-label="Opening deal information"
          aria-expanded={isOpen}
          aria-controls="opening-deal-information"
          onClick={() => setIsOpen((open) => !open)}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-emerald-100/20 bg-emerald-950/70 text-sm font-semibold text-emerald-100/80 shadow-sm transition hover:border-emerald-100/40 hover:bg-emerald-900/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
          title="Opening deal information"
        >
          i
        </button>
        {isOpen && (
          <section
            id="opening-deal-information"
            aria-label="Opening deal assessment"
            className={`absolute right-0 top-10 w-[min(21rem,calc(100vw-2rem))] rounded-xl border p-3 text-xs shadow-xl backdrop-blur-md ${blocked ? 'border-amber-200/30 bg-amber-950/95 text-amber-100' : 'border-emerald-100/20 bg-emerald-950/95 text-emerald-50'}`}
          >
            <p className="font-semibold">Opening deal check</p>
            <p className="mt-1 leading-relaxed">{summary}</p>
            <p className="mt-2 text-[10px] opacity-65">Mobility check only — not a solvability guarantee.</p>
          </section>
        )}
      </div>
    </div>
  );
};
