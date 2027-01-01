import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createStatsBackup, parseStatsBackup, restoreStatsBackup } from '../statsBackup';
import { recordGameStarted } from '../stats';

describe('portable local statistics backup', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('exports and restores stats and game history in a versioned format', () => {
    recordGameStarted('klondike');
    const backup = createStatsBackup();
    localStorage.clear();
    restoreStatsBackup(parseStatsBackup(JSON.stringify(backup)));
    expect(JSON.parse(localStorage.getItem('solitaire-collection-stats-v1') || '{}').klondike.dealsStarted).toBe(1);
    expect(JSON.parse(localStorage.getItem('solitaire-collection-history-v1') || '[]')).toEqual([]);
  });

  it('rejects malformed or unsupported backup files before writing', () => {
    expect(() => parseStatsBackup(JSON.stringify({ format: 'wrong', version: 2, stats: {}, history: [] }))).toThrow(/not a valid/i);
    expect(() => parseStatsBackup('{broken')).toThrow();
    expect(localStorage.length).toBe(0);
  });
});
