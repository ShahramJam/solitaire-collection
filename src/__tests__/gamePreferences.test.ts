import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearGamePreferences,
  loadGamePreferences,
  recordRecentGame,
  toggleFavoriteGame,
} from '../gamePreferences';

describe('browser-local game preferences', () => {
  beforeEach(() => localStorage.clear());

  it('toggles favorites without duplicates', () => {
    expect(toggleFavoriteGame('freecell').favoriteGameIds).toEqual(['freecell']);
    expect(toggleFavoriteGame('freecell').favoriteGameIds).toEqual([]);
  });

  it('keeps the most recently played games first and limits the list', () => {
    for (let index = 0; index < 8; index += 1) recordRecentGame('game-' + index);
    recordRecentGame('game-4');
    const preferences = loadGamePreferences();
    expect(preferences.recentGameIds).toHaveLength(6);
    expect(preferences.recentGameIds[0]).toBe('game-4');
    expect(preferences.recentGameIds.filter((id) => id === 'game-4')).toHaveLength(1);
  });

  it('clears only personal game preferences when requested', () => {
    toggleFavoriteGame('klondike');
    recordRecentGame('klondike');
    expect(clearGamePreferences()).toEqual({ favoriteGameIds: [], recentGameIds: [] });
  });

  it('recovers gracefully from malformed local storage', () => {
    localStorage.setItem('solitaire-collection-preferences-v1', '{broken');
    expect(loadGamePreferences()).toEqual({ favoriteGameIds: [], recentGameIds: [] });
  });
});
