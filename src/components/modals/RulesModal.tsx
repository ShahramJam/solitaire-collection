import React from 'react';
import { RULES_BY_GAME_ID } from '../../data/rules';
import type { GameDefinition } from '../../types';

interface RulesModalProps {
  open: boolean;
  activeGame: GameDefinition;
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ open, activeGame, onClose }) => {
  if (!open) return null;
  const activeRules = activeGame.rules || RULES_BY_GAME_ID[activeGame.id];

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center z-50 p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${activeGame.title} Rules`}
        onClick={(e) => e.stopPropagation()}
        className="bg-emerald-950 border-2 border-amber-400/70 rounded-xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-amber-500/30 flex items-center justify-between bg-black/30">
          <div>
            <div className="text-xs uppercase tracking-wider text-amber-400 font-semibold">
              How to Play • {activeGame.decks} {activeGame.decks === 1 ? 'Deck' : 'Decks'}
            </div>
            <h2 className="text-xl font-bold text-amber-200">{activeGame.title} Rules</h2>
          </div>
          <button
            onClick={onClose}
            className="px-3 py-1 rounded bg-emerald-900 hover:bg-emerald-800 text-amber-200 text-sm cursor-pointer"
          >
            ✕ Close
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 text-sm text-emerald-100/95 leading-relaxed">
          {activeRules ? (
            <>
              <div className="bg-black/25 border border-amber-500/25 rounded-lg p-3.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-1">
                  Objective
                </h3>
                <p className="text-amber-50 font-medium">{activeRules.objective}</p>
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-1">
                  Deal &amp; Setup
                </h3>
                <p>{activeRules.setup}</p>
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-1.5">
                  Card Movement &amp; Building
                </h3>
                <ul className="list-disc pl-5 space-y-1.5">
                  {activeRules.gameplay.map((rule, i) => (
                    <li key={i}>{rule}</li>
                  ))}
                </ul>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="bg-emerald-900/40 border border-amber-500/20 rounded-lg p-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-1">
                    Empty Spaces
                  </h4>
                  <p className="text-xs">{activeRules.emptySpaces}</p>
                </div>
                <div className="bg-emerald-900/40 border border-amber-500/20 rounded-lg p-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-1">
                    Stock &amp; Redeals
                  </h4>
                  <p className="text-xs">{activeRules.stockAndRedeals}</p>
                </div>
              </div>
            </>
          ) : (
            <p>{activeGame.description}</p>
          )}
        </div>

        <div className="px-6 py-3 border-t border-amber-500/25 bg-black/20 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-emerald-950 font-bold text-sm cursor-pointer"
          >
            Back to Table
          </button>
        </div>
      </div>
    </div>
  );
};
