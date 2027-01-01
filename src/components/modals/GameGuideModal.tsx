import React, { useEffect, useState } from 'react';
import type { GameDefinition } from '../../types';
import { completeTutorial, GAME_TUTORIALS, hasCompletedTutorial } from '../../gameTutorials';

interface GameGuideModalProps {
  game: GameDefinition | null;
  onClose: () => void;
  onStartGame: (game: GameDefinition) => void;
}

export const GameGuideModal: React.FC<GameGuideModalProps> = ({ game, onClose, onStartGame }) => {
  const [step, setStep] = useState(0);
  useEffect(() => { setStep(0); }, [game?.id]);
  if (!game) return null;
  const guide = GAME_TUTORIALS[game.id];
  if (!guide) return null;
  const steps = [
    { title: 'The goal', detail: guide.objective, tip: 'Keep this goal in mind when choosing between moves.' },
    { title: 'Your starting layout', detail: guide.setup, tip: 'Take a moment to identify which cards or areas are available.' },
    ...guide.steps,
    { title: 'Your first move', detail: guide.firstMove, tip: 'You can reopen this guide at any time from the game collection.' },
  ];
  const current = steps[step];
  const finish = () => { completeTutorial(game.id); onClose(); };
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#020d09]/85 p-3 backdrop-blur-md" onClick={onClose}>
      <section role="dialog" aria-modal="true" aria-labelledby="game-guide-title" onClick={(event) => event.stopPropagation()}
        className="flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-amber-200/30 bg-[#082f24] shadow-[0_30px_100px_rgba(0,0,0,0.65)]">
        <header className="border-b border-white/10 bg-gradient-to-br from-[#124d38] to-[#08271f] px-5 py-5 sm:px-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-emerald-100/55">Learn the game · {game.decks} {game.decks === 1 ? 'deck' : 'decks'}</p>
              <h2 id="game-guide-title" className="mt-1 text-2xl font-bold text-amber-100">{game.title}</h2>
              <p className="mt-1 text-sm text-emerald-100/65">{guide.intro}</p>
            </div>
            <button type="button" onClick={onClose} aria-label="Close tutorial" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 text-lg text-emerald-50 hover:bg-white/10">×</button>
          </div>
          <div className="mt-5 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-emerald-100/55">
            <span>Lesson {step + 1} of {steps.length}</span><span>{Math.round(((step + 1) / steps.length) * 100)}% explored</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-black/30" role="progressbar" aria-label="Tutorial progress" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={step + 1}>
            <div className="h-full rounded-full bg-amber-300 transition-all" style={{ width: ((step + 1) / steps.length) * 100 + '%' }} />
          </div>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-7">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-200/65">Lesson {step + 1}</p>
          <h3 className="mt-2 text-xl font-bold text-amber-50">{current.title}</h3>
          <p className="mt-3 text-sm leading-7 text-emerald-50/85">{current.detail}</p>
          <div className="mt-6 rounded-xl border border-amber-200/20 bg-amber-200/[0.06] p-4">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-amber-200">Table tip</p>
            <p className="mt-1.5 text-sm leading-relaxed text-emerald-50/75">{current.tip}</p>
          </div>
          <div className="mt-5 flex flex-wrap gap-2" aria-label="Tutorial lessons">
            {steps.map((item, index) => <button key={item.title} type="button" onClick={() => setStep(index)} aria-label={`Go to lesson ${index + 1}: ${item.title}`} aria-current={step === index ? 'step' : undefined}
              className={`h-2.5 rounded-full transition-all ${step === index ? 'w-8 bg-amber-300' : 'w-2.5 bg-emerald-100/25 hover:bg-emerald-100/50'}`} />)}
          </div>
        </div>
        <footer className="flex flex-col-reverse gap-2 border-t border-white/10 bg-black/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <button type="button" onClick={() => onStartGame(game)} className="rounded-xl border border-amber-200/35 px-4 py-3 text-sm font-bold text-amber-100 transition hover:bg-amber-200/10">Start {game.title} →</button>
          <div className="flex items-center justify-end gap-2">
            <button type="button" onClick={() => setStep((value) => Math.max(0, value - 1))} disabled={step === 0} className="rounded-lg border border-white/15 px-3 py-2.5 text-xs font-semibold text-emerald-100 disabled:opacity-30">Back</button>
            {step < steps.length - 1
              ? <button type="button" onClick={() => setStep((value) => Math.min(steps.length - 1, value + 1))} className="rounded-lg bg-amber-200 px-4 py-2.5 text-xs font-extrabold text-emerald-950 hover:bg-amber-100">Next lesson</button>
              : <button type="button" onClick={finish} className="rounded-lg bg-amber-200 px-4 py-2.5 text-xs font-extrabold text-emerald-950 hover:bg-amber-100">{hasCompletedTutorial(game.id) ? 'Close guide' : 'Finish guide'}</button>}
          </div>
        </footer>
      </section>
    </div>
  );
};
