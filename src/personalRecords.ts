import type { GameHistoryEntry } from './gameHistory';

export interface PersonalRecord {
  gameId: string;
  value: number;
  achievedAt: string;
}

export interface PersonalRecords {
  fastestWin: PersonalRecord | null;
  fewestMoves: PersonalRecord | null;
  highestBowlingScore: PersonalRecord | null;
}

function isValidMetric(value: number | null): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

/** All-time records are calculated from completed wins in this browser's history. */
export function getPersonalRecords(history: GameHistoryEntry[]): PersonalRecords {
  const wins = history.filter((entry) => entry.status === 'won');
  const fastest = wins
    .filter((entry) => entry.gameId !== 'bowling' && isValidMetric(entry.elapsedSeconds))
    .sort((a, b) => a.elapsedSeconds! - b.elapsedSeconds!)[0];
  const fewest = wins
    .filter((entry) => entry.gameId !== 'bowling' && isValidMetric(entry.moves))
    .sort((a, b) => a.moves! - b.moves!)[0];
  const bowling = wins
    .filter((entry) => entry.gameId === 'bowling' && isValidMetric(entry.bowlingScore))
    .sort((a, b) => b.bowlingScore! - a.bowlingScore!)[0];

  const toRecord = (entry: GameHistoryEntry | undefined, value: number | null): PersonalRecord | null =>
    entry && value !== null
      ? { gameId: entry.gameId, value, achievedAt: entry.completedAt ?? entry.playedAt }
      : null;

  return {
    fastestWin: toRecord(fastest, fastest?.elapsedSeconds ?? null),
    fewestMoves: toRecord(fewest, fewest?.moves ?? null),
    highestBowlingScore: toRecord(bowling, bowling?.bowlingScore ?? null),
  };
}
