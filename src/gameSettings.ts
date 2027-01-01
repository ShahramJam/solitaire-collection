const SETTINGS_KEY = 'solitaire-collection-game-settings-v1';

export interface GameplaySettings {
  hintsEnabled: boolean;
  reducedMotion: boolean;
  celebrationsEnabled: boolean;
}

export const DEFAULT_GAMEPLAY_SETTINGS: GameplaySettings = {
  hintsEnabled: true,
  reducedMotion: false,
  celebrationsEnabled: true,
};

export function loadGameplaySettings(): GameplaySettings {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
    if (!value || typeof value !== 'object' || Array.isArray(value)) return { ...DEFAULT_GAMEPLAY_SETTINGS };
    const saved = value as Partial<GameplaySettings>;
    return {
      hintsEnabled: typeof saved.hintsEnabled === 'boolean' ? saved.hintsEnabled : true,
      reducedMotion: typeof saved.reducedMotion === 'boolean' ? saved.reducedMotion : false,
      celebrationsEnabled: typeof saved.celebrationsEnabled === 'boolean' ? saved.celebrationsEnabled : true,
    };
  } catch {
    return { ...DEFAULT_GAMEPLAY_SETTINGS };
  }
}

export function saveGameplaySettings(settings: GameplaySettings): GameplaySettings {
  const safe = {
    hintsEnabled: Boolean(settings.hintsEnabled),
    reducedMotion: Boolean(settings.reducedMotion),
    celebrationsEnabled: Boolean(settings.celebrationsEnabled),
  };
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(safe)); } catch { /* Optional local preference storage. */ }
  return safe;
}
