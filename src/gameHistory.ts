export type GameSessionStatus = 'in-progress' | 'won' | 'abandoned';

export interface GameHistoryEntry {
  id: string;
  gameId: string;
  playedAt: string;
  completedAt: string | null;
  status: GameSessionStatus;
  elapsedSeconds: number | null;
  moves: number | null;
  bowlingScore: number | null;
}

const STORAGE_KEY = 'solitaire-collection-history-v1';
const MAX_HISTORY_ENTRIES = 100;

const loadHistory = (): GameHistoryEntry[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((entry): entry is GameHistoryEntry =>
      entry && typeof entry.id === 'string' &&
      typeof entry.gameId === 'string' &&
      typeof entry.playedAt === 'string' &&
      ['in-progress', 'won', 'abandoned'].includes(entry.status)
    ).slice(0, MAX_HISTORY_ENTRIES);
  } catch {
    return [];
  }
};

const saveHistory = (entries: GameHistoryEntry[]): GameHistoryEntry[] => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, MAX_HISTORY_ENTRIES)));
  } catch {
    // History is optional; gameplay must remain available when storage is unavailable.
  }
  return entries;
};

export function getGameHistory(): GameHistoryEntry[] {
  return loadHistory();
}

export function startGameSession(gameId: string): string {
  const now = new Date();
  const id = `${now.getTime().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
  const previous = loadHistory().map((entry) =>
    entry.status === 'in-progress'
      ? { ...entry, status: 'abandoned' as const, completedAt: now.toISOString() }
      : entry
  );
  const entry: GameHistoryEntry = {
    id,
    gameId,
    playedAt: now.toISOString(),
    completedAt: null,
    status: 'in-progress',
    elapsedSeconds: null,
    moves: null,
    bowlingScore: null,
  };
  saveHistory([entry, ...previous].slice(0, MAX_HISTORY_ENTRIES));
  return id;
}

export function finishGameSession(
  sessionId: string | null,
  result: { elapsedSeconds: number; moves: number; bowlingScore?: number }
): GameHistoryEntry[] {
  if (!sessionId) return loadHistory();
  const entries = loadHistory();
  const updated = entries.map((entry) =>
    entry.id === sessionId && entry.status === 'in-progress'
      ? {
          ...entry,
          status: 'won' as const,
          completedAt: new Date().toISOString(),
          elapsedSeconds: Math.max(0, Math.floor(result.elapsedSeconds)),
          moves: Math.max(0, Math.floor(result.moves)),
          bowlingScore: result.bowlingScore ?? null,
        }
      : entry
  );
  return saveHistory(updated);
}

export function clearGameHistory(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}
