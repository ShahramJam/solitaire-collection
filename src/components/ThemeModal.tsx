import React from 'react';
import {
  CARD_BACK_THEMES,
  FELT_THEMES,
  type CardBackId,
  type FeltThemeId,
} from '../themes';

interface ThemeModalProps {
  open: boolean;
  feltThemeId: FeltThemeId;
  cardBackId: CardBackId;
  onSelectFelt: (id: FeltThemeId) => void;
  onSelectCardBack: (id: CardBackId) => void;
  onClose: () => void;
}

export const ThemeModal: React.FC<ThemeModalProps> = ({
  open,
  feltThemeId,
  cardBackId,
  onSelectFelt,
  onSelectCardBack,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center z-50 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-emerald-950 border-2 border-amber-400/70 rounded-xl max-w-md w-full p-6 shadow-2xl space-y-5"
      >
        <div className="flex items-center justify-between border-b border-amber-500/30 pb-3">
          <h2 className="text-lg font-bold text-amber-300">Table &amp; Card Styles</h2>
          <button
            onClick={onClose}
            className="px-2.5 py-1 rounded bg-emerald-900 text-amber-200 text-xs cursor-pointer"
          >
            ✕ Close
          </button>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-2">
            Table Felt Color
          </h3>
          <div className="grid grid-cols-1 gap-2">
            {FELT_THEMES.map((felt) => (
              <button
                key={felt.id}
                onClick={() => onSelectFelt(felt.id)}
                className={`flex items-center gap-3 p-2.5 rounded-lg border text-left transition cursor-pointer ${
                  feltThemeId === felt.id
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                    : 'bg-black/25 border-white/10 text-emerald-100 hover:bg-black/40'
                }`}
              >
                <span
                  style={{ backgroundColor: felt.swatch }}
                  className="w-6 h-6 rounded-full border border-amber-300/60 shrink-0"
                />
                <span className="text-sm font-medium">{felt.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-2">
            Card Back Design
          </h3>
          <div className="grid grid-cols-1 gap-2">
            {CARD_BACK_THEMES.map((back) => (
              <button
                key={back.id}
                onClick={() => onSelectCardBack(back.id)}
                className={`flex items-center gap-3 p-2.5 rounded-lg border text-left transition cursor-pointer ${
                  cardBackId === back.id
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                    : 'bg-black/25 border-white/10 text-emerald-100 hover:bg-black/40'
                }`}
              >
                <span
                  style={{ backgroundColor: back.primary, borderColor: back.border }}
                  className="w-6 h-6 rounded border-2 shrink-0"
                />
                <span className="text-sm font-medium">{back.name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
