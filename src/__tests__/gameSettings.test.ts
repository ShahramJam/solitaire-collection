import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_GAMEPLAY_SETTINGS, loadGameplaySettings, saveGameplaySettings } from '../gameSettings';

describe('browser-local gameplay settings', () => {
  beforeEach(() => localStorage.clear());
  it('uses accessible defaults when no preferences exist', () => {
    expect(loadGameplaySettings()).toEqual(DEFAULT_GAMEPLAY_SETTINGS);
  });
  it('persists each gameplay preference independently', () => {
    saveGameplaySettings({ hintsEnabled: false, reducedMotion: true, celebrationsEnabled: false });
    expect(loadGameplaySettings()).toEqual({ hintsEnabled: false, reducedMotion: true, celebrationsEnabled: false });
  });
  it('recovers safely from malformed preference data', () => {
    localStorage.setItem('solitaire-collection-game-settings-v1', '{broken');
    expect(loadGameplaySettings()).toEqual(DEFAULT_GAMEPLAY_SETTINGS);
  });
  it('normalizes non-boolean values to safe defaults', () => {
    localStorage.setItem('solitaire-collection-game-settings-v1', JSON.stringify({ hintsEnabled: 'no', reducedMotion: true }));
    expect(loadGameplaySettings()).toEqual({ hintsEnabled: true, reducedMotion: true, celebrationsEnabled: true });
  });
});
