import type { GameHistoryEntry } from './gameHistory';
import type { StatsMap } from './stats';

const STATS_KEY = 'solitaire-collection-stats-v1';
const HISTORY_KEY = 'solitaire-collection-history-v1';
const BACKUP_FORMAT = 'solitaire-collection-stats';

export interface StatsBackup {
  format: typeof BACKUP_FORMAT;
  version: 1;
  exportedAt: string;
  stats: StatsMap;
  history: GameHistoryEntry[];
}

export function createStatsBackup(): StatsBackup {
  return {
    format: BACKUP_FORMAT,
    version: 1,
    exportedAt: new Date().toISOString(),
    stats: JSON.parse(localStorage.getItem(STATS_KEY) || '{}') as StatsMap,
    history: JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]') as GameHistoryEntry[],
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isValidStats(value: unknown): value is StatsMap {
  if (!isRecord(value)) return false;
  return Object.values(value).every((item) => isRecord(item) &&
    Number.isInteger(item.wins) && Number(item.wins) >= 0 &&
    (item.bestTimeSeconds === null || (Number.isFinite(item.bestTimeSeconds) && Number(item.bestTimeSeconds) >= 0)) &&
    (item.fewestMoves === null || (Number.isInteger(item.fewestMoves) && Number(item.fewestMoves) >= 0)) &&
    (item.bestBowlingScore === null || (Number.isInteger(item.bestBowlingScore) && Number(item.bestBowlingScore) >= 0)) &&
    (item.dealsStarted === undefined || (Number.isInteger(item.dealsStarted) && Number(item.dealsStarted) >= 0)) &&
    (item.lastPlayedAt === undefined || typeof item.lastPlayedAt === 'string'));
}

function isValidHistory(value: unknown): value is GameHistoryEntry[] {
  return Array.isArray(value) && value.length <= 100 && value.every((entry) =>
    isRecord(entry) && typeof entry.id === 'string' && typeof entry.gameId === 'string' &&
    typeof entry.playedAt === 'string' && (entry.completedAt === null || typeof entry.completedAt === 'string') &&
    ['in-progress', 'won', 'abandoned'].includes(String(entry.status)) &&
    (entry.elapsedSeconds === null || (Number.isFinite(entry.elapsedSeconds) && Number(entry.elapsedSeconds) >= 0)) &&
    (entry.moves === null || (Number.isInteger(entry.moves) && Number(entry.moves) >= 0)) &&
    (entry.bowlingScore === null || (Number.isInteger(entry.bowlingScore) && Number(entry.bowlingScore) >= 0))
  );
}

export function parseStatsBackup(raw: string): StatsBackup {
  const parsed: unknown = JSON.parse(raw);
  if (!isRecord(parsed) || parsed.format !== BACKUP_FORMAT || parsed.version !== 1 ||
      !isValidStats(parsed.stats) || !isValidHistory(parsed.history)) {
    throw new Error('This file is not a valid Solitaire Collection statistics backup.');
  }
  return parsed as unknown as StatsBackup;
}

export function restoreStatsBackup(backup: StatsBackup): void {
  // Validate again at the write boundary; imported files are untrusted input.
  const validated = parseStatsBackup(JSON.stringify(backup));
  localStorage.setItem(STATS_KEY, JSON.stringify(validated.stats));
  localStorage.setItem(HISTORY_KEY, JSON.stringify(validated.history));
}
