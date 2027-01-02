import React from 'react';
import type { AudioSettings } from '../../audioSettings';
import type { GameplaySettings } from '../../gameSettings';
import { APP_VERSION } from '../../version';

interface SettingsModalProps {
  open: boolean;
  settings: GameplaySettings;
  audioSettings: AudioSettings;
  onChange: (settings: GameplaySettings) => void;
  onAudioChange: (settings: AudioSettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ open, settings, audioSettings, onChange, onAudioChange, onClose }) => {
  if (!open) return null;
  const toggle = (key: keyof GameplaySettings) => onChange({ ...settings, [key]: !settings[key] });
  const toggleAudio = (key: 'musicEnabled' | 'sfxEnabled' | 'muted') =>
    onAudioChange({ ...audioSettings, [key]: !audioSettings[key] });
  const options: { key: keyof GameplaySettings; title: string; description: string }[] = [
    { key: 'hintsEnabled', title: 'Move hints', description: 'Show the Hint control and suggested moves.' },
    { key: 'reducedMotion', title: 'Reduce motion', description: 'Minimize card, panel and celebration animations.' },
    { key: 'celebrationsEnabled', title: 'Victory celebrations', description: 'Show confetti and animated victory effects.' },
  ];
  return <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onClick={onClose}>
    <section role="dialog" aria-modal="true" aria-label="Gameplay settings" onClick={(event) => event.stopPropagation()} className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-amber-200/25 bg-[#082f24] p-5 shadow-2xl sm:p-7">
      <div className="mb-5 flex items-center justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[0.25em] text-emerald-100/55">Personalize your table</p><h2 className="mt-1 text-xl font-bold text-amber-100">Gameplay settings</h2></div><button type="button" onClick={onClose} aria-label="Close gameplay settings" className="min-h-11 min-w-11 rounded-lg border border-white/15 text-xl text-emerald-50">×</button></div>
      <div className="space-y-3">{options.map((option) => <label key={option.key} className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-white/10 bg-black/10 p-4">
        <span><span className="block text-sm font-bold text-amber-100">{option.title}</span><span className="mt-1 block text-xs text-emerald-100/55">{option.description}</span></span>
        <input type="checkbox" checked={settings[option.key]} onChange={() => toggle(option.key)} className="h-5 w-5 shrink-0 accent-amber-300" />
      </label>)}</div>
      <div className="mt-6 border-t border-white/10 pt-5">
        <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-emerald-100/55">Sound & music</p>
        <div className="mt-3 space-y-3">
          {([
            ['musicEnabled', 'Background music', 'Play the built-in classical playlist.'],
            ['sfxEnabled', 'Card sound effects', 'Play subtle sounds for card actions.'],
            ['muted', 'Mute all audio', 'Temporarily silence music and effects.'],
          ] as const).map(([key, title, description]) => <label key={key} className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-white/10 bg-black/10 p-3">
            <span><span className="block text-sm font-bold text-amber-100">{title}</span><span className="mt-1 block text-xs text-emerald-100/55">{description}</span></span>
            <input type="checkbox" checked={audioSettings[key]} onChange={() => toggleAudio(key)} className="h-5 w-5 shrink-0 accent-amber-300" />
          </label>)}
          <label className="block rounded-xl border border-white/10 bg-black/10 p-3">
            <span className="flex items-center justify-between text-sm font-bold text-amber-100"><span>Music volume</span><output>{Math.round(audioSettings.musicVolume * 100)}%</output></span>
            <input aria-label="Music volume" type="range" min="0" max="1" step="0.01" value={audioSettings.musicVolume} onChange={(event) => onAudioChange({ ...audioSettings, musicVolume: Number(event.target.value) })} className="mt-3 w-full accent-amber-300" />
          </label>
          <label className="block rounded-xl border border-white/10 bg-black/10 p-3">
            <span className="flex items-center justify-between text-sm font-bold text-amber-100"><span>Sound effects volume</span><output>{Math.round(audioSettings.sfxVolume * 100)}%</output></span>
            <input aria-label="Sound effects volume" type="range" min="0" max="1" step="0.01" value={audioSettings.sfxVolume} onChange={(event) => onAudioChange({ ...audioSettings, sfxVolume: Number(event.target.value) })} className="mt-3 w-full accent-amber-300" />
          </label>
        </div>
      </div>
      <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-[11px] text-emerald-100/45">
        <span>Royal Solitaire Collection</span>
        <span>Version {APP_VERSION}</span>
      </div>
      <p className="mt-2 text-[11px] text-emerald-100/45">These preferences are saved only in this browser.</p>
      <div className="mt-5 flex justify-end"><button type="button" onClick={onClose} className="min-h-11 rounded-lg bg-amber-400 px-5 py-2 text-sm font-bold text-emerald-950">Done</button></div>
    </section>
  </div>;
};
