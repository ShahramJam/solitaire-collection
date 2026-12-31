const PREFERENCES_KEY = 'solitaire-collection-preferences-v1';
const MAX_RECENT_GAMES = 6;

export interface GamePreferences {
  favoriteGameIds: string[];
  recentGameIds: string[];
}

const emptyPreferences = (): GamePreferences => ({
  favoriteGameIds: [],
  recentGameIds: [],
});

export function loadGamePreferences(): GamePreferences {
  try {
    const raw = localStorage.getItem(PREFERENCES_KEY);
    if (!raw) return emptyPreferences();
    const parsed = JSON.parse(raw) as Partial<GamePreferences>;
    return {
      favoriteGameIds: Array.isArray(parsed.favoriteGameIds)
        ? parsed.favoriteGameIds.filter((id): id is string => typeof id === 'string')
        : [],
      recentGameIds: Array.isArray(parsed.recentGameIds)
        ? parsed.recentGameIds.filter((id): id is string => typeof id === 'string').slice(0, MAX_RECENT_GAMES)
        : [],
    };
  } catch {
    return emptyPreferences();
  }
}

function savePreferences(preferences: GamePreferences): GamePreferences {
  try {
    localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
  } catch {
    // Preferences are optional; the game remains playable without storage.
  }
  return preferences;
}

export function toggleFavoriteGame(gameId: string): GamePreferences {
  const current = loadGamePreferences();
  const favoriteGameIds = current.favoriteGameIds.includes(gameId)
    ? current.favoriteGameIds.filter((id) => id !== gameId)
    : [...current.favoriteGameIds, gameId];
  return savePreferences({ ...current, favoriteGameIds });
}

export function recordRecentGame(gameId: string): GamePreferences {
  const current = loadGamePreferences();
  return savePreferences({
    ...current,
    recentGameIds: [gameId, ...current.recentGameIds.filter((id) => id !== gameId)].slice(0, MAX_RECENT_GAMES),
  });
}

export function clearGamePreferences(): GamePreferences {
  return savePreferences(emptyPreferences());
}
