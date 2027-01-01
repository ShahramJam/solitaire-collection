import type { GameState } from './types';
import { ROSTER } from './data/roster';

const STORAGE_KEY = 'solitaire-collection-active-game-v1';
const SAVE_VERSION = 1;

export interface SavedGame {
  version: 1;
  gameId: string;
  state: GameState;
  history: GameState[];
  redoHistory: GameState[];
  elapsedSeconds: number;
  dailyChallengeDate: string | null;
  sessionId: string | null;
  savedAt: string;
}

function isGameState(value: unknown): value is GameState {
  if (!value || typeof value !== 'object') return false;
  const state = value as Partial<GameState>;
  if (!Array.isArray(state.piles) || typeof state.moves !== 'number' || !Number.isInteger(state.moves) || state.moves < 0 || typeof state.won !== 'boolean') return false;
  return state.piles.every((pile) =>
    pile && typeof pile.id === 'string' &&
    ['stock', 'waste', 'foundation', 'tableau', 'reserve', 'pin', 'row', 'freecell'].includes(pile.type) &&
    Array.isArray(pile.cards) &&
    pile.cards.every((card) =>
      card && typeof card.id === 'string' &&
      ['spades', 'hearts', 'diamonds', 'clubs'].includes(card.suit) &&
      Number.isInteger(card.rank) && card.rank >= 1 && card.rank <= 13 &&
      Number.isInteger(card.deckIndex) && card.deckIndex >= 0 && card.deckIndex <= 3 &&
      typeof card.faceUp === 'boolean'
    )
  );
}

export function parseSavedGame(raw: string): SavedGame | null {
  try {
    const value = JSON.parse(raw) as Partial<SavedGame>;
    if (value.version !== SAVE_VERSION || typeof value.gameId !== 'string' ||
      !ROSTER.some((entry) => entry.id === value.gameId && entry.game) ||
      !isGameState(value.state) || !Array.isArray(value.history) ||
      !value.history.every(isGameState) || !Array.isArray(value.redoHistory) ||
      !value.redoHistory.every(isGameState) || !Number.isInteger(value.elapsedSeconds) ||
      (value.elapsedSeconds ?? -1) < 0 ||
      !(value.dailyChallengeDate === null || typeof value.dailyChallengeDate === 'string') ||
      !(value.sessionId === null || typeof value.sessionId === 'string') ||
      typeof value.savedAt !== 'string') return null;
    return value as SavedGame;
  } catch {
    return null;
  }
}

export function loadSavedGame(): SavedGame | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const saved = parseSavedGame(raw);
    if (!saved) localStorage.removeItem(STORAGE_KEY);
    return saved;
  } catch {
    return null;
  }
}

export function saveActiveGame(save: Omit<SavedGame, 'version' | 'savedAt'>): boolean {
  try {
    const value: SavedGame = { ...save, version: SAVE_VERSION, savedAt: new Date().toISOString() };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function clearSavedGame(): void {
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* Storage is optional. */ }
}

export function getSavedGameTitle(saved: SavedGame): string {
  return ROSTER.find((entry) => entry.id === saved.gameId)?.title ?? saved.gameId;
}
