import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_AUDIO_SETTINGS, loadAudioSettings, saveAudioSettings } from '../audioSettings';

describe('browser-local audio preferences', () => {
  beforeEach(() => localStorage.clear());

  it('uses quiet, non-autoplay defaults', () => {
    expect(loadAudioSettings()).toEqual(DEFAULT_AUDIO_SETTINGS);
    expect(DEFAULT_AUDIO_SETTINGS.musicEnabled).toBe(false);
  });

  it('persists independent music and effects settings', () => {
    const settings = { musicEnabled: true, sfxEnabled: false, muted: true, musicVolume: 0.72, sfxVolume: 0.24 };
    saveAudioSettings(settings);
    expect(loadAudioSettings()).toEqual(settings);
  });

  it('clamps volume values and safely handles malformed storage', () => {
    saveAudioSettings({ ...DEFAULT_AUDIO_SETTINGS, musicVolume: 4, sfxVolume: -2 });
    expect(loadAudioSettings().musicVolume).toBe(1);
    expect(loadAudioSettings().sfxVolume).toBe(0);
    localStorage.setItem('solitaire-collection-audio-settings-v1', '{broken');
    expect(loadAudioSettings()).toEqual(DEFAULT_AUDIO_SETTINGS);
  });

  it('uses safe defaults for invalid individual fields', () => {
    localStorage.setItem('solitaire-collection-audio-settings-v1', JSON.stringify({ musicEnabled: 'yes', musicVolume: 'loud', sfxVolume: 0.4 }));
    expect(loadAudioSettings()).toEqual({ ...DEFAULT_AUDIO_SETTINGS, sfxVolume: 0.4 });
  });
});
