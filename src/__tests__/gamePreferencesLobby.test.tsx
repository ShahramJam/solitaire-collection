import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { soundEngine } from '../audio';

describe('personal game collection', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(soundEngine, 'playCardSlide').mockImplementation(() => {});
    vi.spyOn(soundEngine, 'playCardSnap').mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('lets players favorite games and filter the lobby to favorites', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Games \(14\)/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Add Klondike to favorites' }));
    fireEvent.click(screen.getByRole('button', { name: '★ Favorites' }));
    expect(screen.getByRole('button', { name: 'Play Klondike' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Play FreeCell' })).toBeNull();
  });

  it('records a played game in the recently played filter', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Games \(14\)/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Play FreeCell' }));
    fireEvent.click(screen.getByRole('button', { name: /Games \(14\)/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Recently played' }));
    expect(screen.getByRole('button', { name: 'Play FreeCell' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Play Klondike' })).toBeNull();
  });
});
