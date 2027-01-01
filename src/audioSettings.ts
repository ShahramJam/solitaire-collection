const AUDIO_SETTINGS_KEY = 'solitaire-collection-audio-settings-v1';

export interface AudioSettings {
  musicEnabled: boolean;
  sfxEnabled: boolean;
  muted: boolean;
  musicVolume: number;
  sfxVolume: number;
}

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  musicEnabled: false,
  sfxEnabled: true,
  muted: false,
  musicVolume: 0.35,
  sfxVolume: 0.65,
};

const clampVolume = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(1, Math.max(0, value))
    : fallback;

export function loadAudioSettings(): AudioSettings {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(AUDIO_SETTINGS_KEY) || 'null');
    if (!value || typeof value !== 'object' || Array.isArray(value)) return { ...DEFAULT_AUDIO_SETTINGS };
    const saved = value as Partial<AudioSettings>;
    return {
      musicEnabled: typeof saved.musicEnabled === 'boolean' ? saved.musicEnabled : false,
      sfxEnabled: typeof saved.sfxEnabled === 'boolean' ? saved.sfxEnabled : true,
      muted: typeof saved.muted === 'boolean' ? saved.muted : false,
      musicVolume: clampVolume(saved.musicVolume, DEFAULT_AUDIO_SETTINGS.musicVolume),
      sfxVolume: clampVolume(saved.sfxVolume, DEFAULT_AUDIO_SETTINGS.sfxVolume),
    };
  } catch {
    return { ...DEFAULT_AUDIO_SETTINGS };
  }
}

export function saveAudioSettings(settings: AudioSettings): AudioSettings {
  const safe: AudioSettings = {
    musicEnabled: Boolean(settings.musicEnabled),
    sfxEnabled: Boolean(settings.sfxEnabled),
    muted: Boolean(settings.muted),
    musicVolume: clampVolume(settings.musicVolume, DEFAULT_AUDIO_SETTINGS.musicVolume),
    sfxVolume: clampVolume(settings.sfxVolume, DEFAULT_AUDIO_SETTINGS.sfxVolume),
  };
  try { localStorage.setItem(AUDIO_SETTINGS_KEY, JSON.stringify(safe)); } catch { /* Optional local preference storage. */ }
  return safe;
}
