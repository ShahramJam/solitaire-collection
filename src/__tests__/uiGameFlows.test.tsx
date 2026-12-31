import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { soundEngine } from '../audio';
import { ROSTER } from '../data/roster';

describe('UI Game Switching & Live Board Interactions', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(soundEngine, 'playCardSlide').mockImplementation(() => {});
    vi.spyOn(soundEngine, 'playCardSnap').mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('switches to every single one of the 14 games in the Lobby and renders its board cleanly', () => {
    render(<App />);

    for (const entry of ROSTER) {
      fireEvent.click(screen.getByRole('button', { name: /Games \(14\)/i }));
      const gameButtons = screen.getAllByRole('button', { name: new RegExp(entry.title.replace(/[()]/g, '\\$&'), 'i') });
      fireEvent.click(gameButtons.at(0)!);

      expect(screen.getByRole('heading', { name: entry.title })).toBeTruthy();
      expect(screen.getByText(new RegExp(`${entry.decks} ${entry.decks === 1 ? 'Deck' : 'Decks'}`, 'i'))).toBeTruthy();
    }
  });

  it('renders Accordion with Piles Left: 52 and instructional banner', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /Games \(14\)/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Accordion/i }));

    expect(screen.getByRole('heading', { name: 'Accordion' })).toBeTruthy();
    expect(screen.getByText(/Piles Left:/i)).toBeTruthy();
    expect(screen.getByText('52')).toBeTruthy();
    expect(screen.getByText(/1 space/i)).toBeTruthy();
  });

  it('handles Bowling Solitaire pin clicks, blocked pin feedback, and End Roll progression in the UI', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /Games \(14\)/i }));
    fireEvent.click(screen.getByRole('button', { name: /Bowling Solitaire/i }));

    // Initial Frame 1, Ball 1
    expect(screen.getByText(/Frame:/i)).toBeTruthy();
    expect(screen.getByText('1 / 10')).toBeTruthy();

    // Clicking a "Blocked" interior pin shows the blocked explanation message
    const blockedBadges = screen.getAllByText(/Blocked/i);
    expect(blockedBadges).toHaveLength(3);
    fireEvent.click(blockedBadges.at(0)!.parentElement!);
    expect(screen.getByText(/That pin is blocked/i)).toBeTruthy();

    // Clicking "End Roll →" advances from Ball 1 to Ball 2
    fireEvent.click(screen.getByRole('button', { name: /End Roll/i }));
    expect(screen.getByText(/Frame 1 • Ball 2/i)).toBeTruthy();

    // Clicking "End Roll →" again advances to Frame 2 • Ball 1
    fireEvent.click(screen.getByRole('button', { name: /End Roll/i }));
    expect(screen.getByText('2 / 10')).toBeTruthy();
    expect(screen.getByText(/Frame 2 • Ball 1/i)).toBeTruthy();
  });

  it('resets Moves to 0 and disables Undo when clicking New Deal', () => {
    render(<App />);

    const wasteSlot = screen.getByText(/waste/i).parentElement;
    const stockCardWrapper = wasteSlot?.previousElementSibling?.querySelector('[class*="z-10"]') as HTMLElement;
    fireEvent.pointerDown(stockCardWrapper, { button: 0, pointerType: 'mouse' });

    const undoButton = screen.getByRole('button', { name: /Undo/i }) as HTMLButtonElement;
    expect(undoButton.disabled).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: /New Deal/i }));
    expect(undoButton.disabled).toBe(true);
    expect(screen.getByText('0')).toBeTruthy();
  });
});
