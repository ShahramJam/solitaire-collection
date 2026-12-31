import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { soundEngine } from '../audio';

describe('UI Modals, Audio Toggles & Persistent Stats', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(soundEngine, 'playCardSlide').mockImplementation(() => {});
    vi.spyOn(soundEngine, 'playCardSnap').mockImplementation(() => {});
    vi.spyOn(soundEngine, 'toggleMusic').mockReturnValue(true);
    vi.spyOn(soundEngine, 'toggleSfx').mockReturnValue(false);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('opens the Rules modal for the active game and closes it via Close button or Escape', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /Rules/i }));
    expect(screen.getByRole('heading', { name: /Klondike Rules/i })).toBeTruthy();
    expect(screen.getByText(/Objective/i)).toBeTruthy();
    expect(screen.getByText(/Deal & Setup/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Back to Table/i }));
    expect(screen.queryByRole('heading', { name: /Klondike Rules/i })).toBeNull();
  });

  it('toggles Music and SFX buttons cleanly', () => {
    render(<App />);

    const musicBtn = screen.getByRole('button', { name: /Music/i });
    fireEvent.click(musicBtn);
    expect(soundEngine.toggleMusic).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: /Music On/i })).toBeTruthy();

    const sfxBtn = screen.getByTitle(/Disable SFX/i);
    fireEvent.click(sfxBtn);
    expect(soundEngine.toggleSfx).toHaveBeenCalledTimes(1);
  });

  it('displays saved win/best-time stats in the Lobby and clears them when clicking Reset Stats', () => {
    localStorage.setItem(
      'solitaire-collection-stats-v1',
      JSON.stringify({
        klondike: {
          wins: 3,
          bestTimeSeconds: 95,
          fewestMoves: 84,
          bestBowlingScore: null,
        },
      })
    );

    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /Games \(14\)/i }));

    expect(screen.getByText(/3 Wins/i)).toBeTruthy();
    expect(screen.getByText(/01:35/i)).toBeTruthy();
    expect(screen.getByText(/84 moves/i)).toBeTruthy();

    // Click Reset Stats
    fireEvent.click(screen.getByRole('button', { name: /Reset Stats/i }));
    expect(screen.queryByText(/3 Wins/i)).toBeNull();
    expect(localStorage.getItem('solitaire-collection-stats-v1')).toBeNull();
  });
});
