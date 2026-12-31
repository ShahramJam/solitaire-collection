export interface GameStats {
  wins: number;
  bestTimeSeconds: number | null;
  fewestMoves: number | null;
  bestBowlingScore: number | null;
}

export type StatsMap = Record<string, GameStats>;

const STORAGE_KEY = 'solitaire-collection-stats-v1';

export function loadAllStats(): StatsMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as StatsMap;
  } catch {
    return {};
  }
}

export function recordGameWin(
  gameId: string,
  elapsedSeconds: number,
  moves: number,
  bowlingScore?: number
): StatsMap {
  const all = loadAllStats();
  const prev: GameStats = all[gameId] || {
    wins: 0,
    bestTimeSeconds: null,
    fewestMoves: null,
    bestBowlingScore: null,
  };

  const next: GameStats = {
    wins: prev.wins + 1,
    bestTimeSeconds:
      bowlingScore !== undefined
        ? prev.bestTimeSeconds
        : prev.bestTimeSeconds === null
        ? elapsedSeconds
        : Math.min(prev.bestTimeSeconds, elapsedSeconds),
    fewestMoves:
      bowlingScore !== undefined
        ? prev.fewestMoves
        : prev.fewestMoves === null
        ? moves
        : Math.min(prev.fewestMoves, moves),
    bestBowlingScore:
      bowlingScore !== undefined
        ? prev.bestBowlingScore === null
          ? bowlingScore
          : Math.max(prev.bestBowlingScore, bowlingScore)
        : prev.bestBowlingScore,
  };

  const updated: StatsMap = { ...all, [gameId]: next };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function clearAllStats(): StatsMap {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
  return {};
}

export function formatShortDuration(secs: number | null): string {
  if (secs === null) return '--:--';
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}
