import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { soundEngine } from '../audio';

describe('React UI & Keyboard Shortcuts', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(soundEngine, 'playCardSlide').mockImplementation(() => {});
    vi.spyOn(soundEngine, 'playCardSnap').mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders Klondike by default and opens/closes the 14-Game Lobby via button and Escape key', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Klondike' })).toBeTruthy();
    expect(screen.getByText(/Moves:/i)).toBeTruthy();

    // Open Lobby modal
    fireEvent.click(screen.getByRole('button', { name: /Games \(14\)/i }));
    expect(screen.getByRole('heading', { name: /Solitaire Collection Lobby/i })).toBeTruthy();

    // Press Escape to close Lobby modal
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('heading', { name: /Solitaire Collection Lobby/i })).toBeNull();
  });

  it('switches to Bowling Solitaire from the Lobby and displays the 10-frame scoreboard', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /Games \(14\)/i }));
    fireEvent.click(screen.getByRole('button', { name: /Bowling Solitaire/i }));

    expect(screen.getByRole('heading', { name: 'Bowling Solitaire' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /End Roll/i })).toBeTruthy();
  });

  it('persists felt and card-back theme changes in localStorage', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /Themes/i }));
    expect(screen.getByRole('heading', { name: /Table & Card Styles/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Midnight Sapphire/i }));
    fireEvent.click(screen.getByRole('button', { name: /Imperial Crimson/i }));

    expect(localStorage.getItem('solitaire-felt')).toBe('midnight');
    expect(localStorage.getItem('solitaire-back')).toBe('imperial-crimson');
  });

  it('supports keyboard shortcuts: H for Hint and Z for Undo after dealing from Stock', () => {
    render(<App />);

    const undoButton = screen.getByRole('button', { name: /Undo/i }) as HTMLButtonElement;
    expect(undoButton.disabled).toBe(true);

    // Trigger pointerDown on the top Stock card (adjacent to the Waste slot)
    const wasteSlot = screen.getByText(/waste/i).parentElement;
    const stockCardWrapper = wasteSlot?.previousElementSibling?.querySelector('[class*="z-10"]') as HTMLElement;
    fireEvent.pointerDown(stockCardWrapper, { button: 0, pointerType: 'mouse' });

    expect(undoButton.disabled).toBe(false);

    // Press 'H' to trigger Hint without crashing
    fireEvent.keyDown(window, { key: 'h' });

    // Press 'Z' to Undo the Stock deal
    fireEvent.keyDown(window, { key: 'z' });
    expect(undoButton.disabled).toBe(true);
  });

});
