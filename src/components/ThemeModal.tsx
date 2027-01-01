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
  const activeFelt = FELT_THEMES.find((felt) => felt.id === feltThemeId) ?? FELT_THEMES[0];
  const activeBack = CARD_BACK_THEMES.find((back) => back.id === cardBackId) ?? CARD_BACK_THEMES[0];

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-5"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="appearance-studio-title"
        onClick={(event) => event.stopPropagation()}
        className="max-h-[94dvh] w-full max-w-3xl overflow-y-auto overscroll-contain rounded-2xl border border-amber-300/40 bg-[#082f24] p-4 shadow-2xl sm:p-6"
      >
        <header className="mb-5 flex items-center justify-between gap-3 border-b border-amber-400/20 pb-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-emerald-100/55">Make the table yours</p>
            <h2 id="appearance-studio-title" className="mt-1 text-xl font-bold text-amber-100 sm:text-2xl">Table &amp; Card Styles</h2>
            <p className="mt-1 text-xs text-emerald-100/65">Choose a felt and card back. Your choices stay in this browser.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close appearance studio" className="min-h-11 min-w-11 rounded-lg border border-white/15 text-xl text-emerald-50 hover:bg-white/10">×</button>
        </header>

        <section aria-label="Live appearance preview" className="mb-6 grid grid-cols-[1fr_auto] items-center gap-4 rounded-xl border border-amber-200/20 p-3 sm:p-4" style={{ background: activeFelt.backgroundCss }}>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/65">Live table preview</p>
            <p className="mt-1 text-sm font-bold text-white">{activeFelt.name}</p>
            <p className="text-xs text-white/65">{activeBack.name}</p>
            <div className="mt-3 flex gap-1.5" aria-hidden="true">
              {[0, 1, 2, 3].map((item) => <span key={item} className="h-1.5 flex-1 rounded-full bg-white/25" />)}
            </div>
          </div>
          <div
            aria-hidden="true"
            className="flex aspect-[2.5/3.5] w-16 items-center justify-center rounded-lg border-[3px] p-1 shadow-xl sm:w-20"
            style={{ background: `linear-gradient(135deg, ${activeBack.primary}, ${activeBack.secondary}, ${activeBack.primary})`, borderColor: activeBack.border }}
          >
            <div className="flex h-full w-full items-center justify-center rounded border text-2xl" style={{ borderColor: activeBack.accent, color: activeBack.accent }}>✦</div>
          </div>
        </section>

        <section aria-labelledby="felt-themes-heading">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 id="felt-themes-heading" className="text-xs font-bold uppercase tracking-wider text-amber-300">Table felt</h3>
            <span className="text-[10px] text-emerald-100/50">{FELT_THEMES.length} styles</span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {FELT_THEMES.map((felt) => {
              const selected = feltThemeId === felt.id;
              return (
                <button
                  key={felt.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onSelectFelt(felt.id)}
                  className={`flex min-h-14 items-center gap-3 rounded-xl border p-3 text-left transition hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-amber-200 ${selected ? 'border-amber-300 bg-amber-400/15 text-amber-100' : 'border-white/10 bg-black/20 text-emerald-50'}`}
                >
                  <span style={{ backgroundColor: felt.swatch }} className="h-8 w-8 shrink-0 rounded-lg border border-white/30 shadow-inner" />
                  <span className="min-w-0 flex-1 text-xs font-semibold">{felt.name}</span>
                  {selected && <span className="text-[10px] font-bold uppercase tracking-wide text-amber-200">Selected</span>}
                </button>
              );
            })}
          </div>
        </section>

        <section aria-labelledby="card-backs-heading" className="mt-6">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 id="card-backs-heading" className="text-xs font-bold uppercase tracking-wider text-amber-300">Card backs</h3>
            <span className="text-[10px] text-emerald-100/50">{CARD_BACK_THEMES.length} designs</span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {CARD_BACK_THEMES.map((back) => {
              const selected = cardBackId === back.id;
              return (
                <button
                  key={back.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onSelectCardBack(back.id)}
                  className={`flex min-h-14 items-center gap-3 rounded-xl border p-3 text-left transition hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-amber-200 ${selected ? 'border-amber-300 bg-amber-400/15 text-amber-100' : 'border-white/10 bg-black/20 text-emerald-50'}`}
                >
                  <span
                    style={{ background: `linear-gradient(135deg, ${back.primary}, ${back.secondary})`, borderColor: back.border }}
                    className="h-9 w-7 shrink-0 rounded border-2 shadow-md"
                  />
                  <span className="min-w-0 flex-1 text-xs font-semibold">{back.name}</span>
                  {selected && <span className="text-[10px] font-bold uppercase tracking-wide text-amber-200">Selected</span>}
                </button>
              );
            })}
          </div>
        </section>

        <footer className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
          <button type="button" onClick={() => { onSelectFelt('emerald'); onSelectCardBack('royal-navy'); }} className="min-h-11 rounded-lg border border-white/15 px-4 text-xs font-semibold text-emerald-100 hover:bg-white/5">Restore classic look</button>
          <button type="button" onClick={onClose} className="min-h-11 rounded-lg bg-amber-400 px-5 text-sm font-bold text-emerald-950 hover:bg-amber-300">Done</button>
        </footer>
      </section>
    </div>
  );
};
