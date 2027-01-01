import React from 'react';
import type { GameplaySettings } from '../../gameSettings';

interface SettingsModalProps {
  open: boolean;
  settings: GameplaySettings;
  onChange: (settings: GameplaySettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ open, settings, onChange, onClose }) => {
  if (!open) return null;
  const toggle = (key: keyof GameplaySettings) => onChange({ ...settings, [key]: !settings[key] });
  const options: { key: keyof GameplaySettings; title: string; description: string }[] = [
    { key: 'hintsEnabled', title: 'Move hints', description: 'Show the Hint control and suggested moves.' },
    { key: 'reducedMotion', title: 'Reduce motion', description: 'Minimize card, panel and celebration animations.' },
    { key: 'celebrationsEnabled', title: 'Victory celebrations', description: 'Show confetti and animated victory effects.' },
  ];
  return <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onClick={onClose}>
    <section role="dialog" aria-modal="true" aria-label="Gameplay settings" onClick={(event) => event.stopPropagation()} className="w-full max-w-lg rounded-2xl border border-amber-200/25 bg-[#082f24] p-5 shadow-2xl sm:p-7">
      <div className="mb-5 flex items-center justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[0.25em] text-emerald-100/55">Personalize your table</p><h2 className="mt-1 text-xl font-bold text-amber-100">Gameplay settings</h2></div><button type="button" onClick={onClose} aria-label="Close gameplay settings" className="min-h-11 min-w-11 rounded-lg border border-white/15 text-xl text-emerald-50">×</button></div>
      <div className="space-y-3">{options.map((option) => <label key={option.key} className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-white/10 bg-black/10 p-4">
        <span><span className="block text-sm font-bold text-amber-100">{option.title}</span><span className="mt-1 block text-xs text-emerald-100/55">{option.description}</span></span>
        <input type="checkbox" checked={settings[option.key]} onChange={() => toggle(option.key)} className="h-5 w-5 shrink-0 accent-amber-300" />
      </label>)}</div>
      <p className="mt-5 text-[11px] text-emerald-100/45">These preferences are saved only in this browser.</p>
      <div className="mt-5 flex justify-end"><button type="button" onClick={onClose} className="min-h-11 rounded-lg bg-amber-400 px-5 py-2 text-sm font-bold text-emerald-950">Done</button></div>
    </section>
  </div>;
};
