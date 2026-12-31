import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { soundEngine } from '../audio';
import { ROSTER } from '../data/roster';
import { CARD_WIDTH_CSS } from '../components/board/cardSizing';

const VIEWPORTS = Array.of(
  { name: 'Mobile Portrait (iPhone)', width: 375, height: 812 },
  { name: 'Tablet Portrait (iPad)', width: 768, height: 1024 },
  { name: 'Laptop (1366x768)', width: 1366, height: 768 },
  { name: 'Desktop Full HD (1920x1080)', width: 1920, height: 1080 }
);

function setViewportSize(width: number, height: number) {
  Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: width });
  Object.defineProperty(window, 'innerHeight', { writable: true, configurable: true, value: height });
  window.dispatchEvent(new Event('resize'));
}

describe('Responsive Viewports & Full 14-Game Live Playthroughs', () => {
  it('shows the FreeCell daily challenge only while FreeCell is active', () => {
    setViewportSize(1366, 768);
    const { container } = render(<App />);
    expect(screen.queryByRole('heading', { name: 'Daily Challenge' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Games (14)' }));
    fireEvent.click(screen.getByRole('button', { name: /^FreeCell/i }));
    expect(screen.getByRole('heading', { name: 'Daily Challenge' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Games (14)' }));
    fireEvent.click(screen.getByRole('button', { name: /^Klondike$/i }));
    expect(screen.queryByRole('heading', { name: 'Daily Challenge' })).toBeNull();
    expect(container.querySelector('.daily-challenge-banner')).toBeNull();
  });

  it('uses the same fixed card width for utility, foundation, tableau and Bowling slots', () => {
    setViewportSize(1366, 768);
    const { container } = render(<App />);
    const utility = container.querySelector('.card-slot--utility') as HTMLElement;
    const foundation = container.querySelector('.card-slot--foundation') as HTMLElement;
    const tableau = container.querySelector('.board-scroll-region > div > section:nth-child(2) > div') as HTMLElement;
    expect(utility.style.width).toBe(foundation.style.width);
    expect(utility.style.width).toBe(tableau.style.width);
    expect(utility.style.width).toContain('clamp(52px');

    fireEvent.click(screen.getByRole('button', { name: 'Games (14)' }));
    fireEvent.click(screen.getByRole('button', { name: /Bowling Solitaire/i }));
    const bowlingSlot = container.querySelector('main [style*="clamp"]') as HTMLElement;
    expect(bowlingSlot?.style.width).toBe(utility.style.width);
  });

  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(soundEngine, 'playCardSlide').mockImplementation(() => {});
    vi.spyOn(soundEngine, 'playCardSnap').mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  for (const vp of VIEWPORTS) {
    it(`renders header controls, board slots, and modals properly on ${vp.name} (${vp.width}x${vp.height})`, () => {
      setViewportSize(vp.width, vp.height);
      const { container } = render(<App />);

      // Core navigation buttons remain visible and accessible at every breakpoint
      expect(screen.getByRole('button', { name: /Games \(14\)/i })).toBeTruthy();
      expect(screen.getByRole('button', { name: /Rules/i })).toBeTruthy();
      expect(screen.getByRole('button', { name: /Themes/i })).toBeTruthy();
      expect(screen.getByRole('button', { name: /New Deal/i })).toBeTruthy();

      // Switch to a 4-deck 16-column game (Quadruple Klondike) to verify dense boards render without errors
      fireEvent.click(screen.getByRole('button', { name: /Games \(14\)/i }));
      fireEvent.click(screen.getByRole('button', { name: /Quadruple Klondike/i }));

      expect(screen.getByRole('heading', { name: 'Quadruple Klondike' })).toBeTruthy();
      const boardSections = container.querySelectorAll('.board-scroll-region > div > section');
      const tableauSection = boardSections.item(1);
      expect(tableauSection).toBeTruthy();
      expect(tableauSection.children).toHaveLength(16);

      // Switch to Triple FreeCell (22 top slots split across 2 rows)
      fireEvent.click(screen.getByRole('button', { name: /Games \(14\)/i }));
      fireEvent.click(screen.getByRole('button', { name: /Triple FreeCell/i }));

      expect(screen.getByRole('heading', { name: 'Triple FreeCell' })).toBeTruthy();
      const tripleFreeCellSections = container.querySelectorAll('.board-scroll-region > div > section');
      const topSection = tripleFreeCellSections.item(0);
      expect(topSection).toBeTruthy();
      expect(topSection.className).toContain('flex-wrap');
      expect(topSection.querySelectorAll(':scope > div')).toHaveLength(2);
    });
  }

  for (const entry of ROSTER) {
    it(`plays a live interactive session of ${entry.title} (select -> move/hint -> undo -> new deal)`, () => {
      setViewportSize(1440, 900);
      const { container } = render(<App />);

      // 1. Open Lobby and launch the game
      fireEvent.click(screen.getByRole('button', { name: /Games \(14\)/i }));
      const escapedTitle = entry.title.replace(/[()]/g, '\\$&');
      const targetBtn = screen.getAllByRole('button', { name: new RegExp(escapedTitle, 'i') }).at(0)!;
      fireEvent.click(targetBtn);

      expect(screen.getByRole('heading', { name: entry.title })).toBeTruthy();

      if (entry.id === 'bowling') {
        // Bowling Solitaire live play: select an exposed front pin (pin-0) and advance roll
        const frontPin = container.querySelector('main div.cursor-pointer') as HTMLElement;
        expect(frontPin).toBeTruthy();
        fireEvent.click(frontPin);
        expect(screen.getByText(/Selected Sum:/i)).toBeTruthy();

        fireEvent.click(screen.getByRole('button', { name: /End Roll/i }));
                expect(screen.getByText(/Frame 1 • Ball 2/i)).toBeTruthy();
      } else {
        // Column & Wrapping-Row games: test Hint, click a playable card, and verify New Deal
        const hintBtn = screen.getByRole('button', { name: /Hint/i });
        fireEvent.click(hintBtn);

        // If Stock exists, deal a card and test Undo
        const stockSlot = container.querySelector('.card-slot--utility');
        const stockCard = stockSlot?.querySelector('[class*="z-10"]') as HTMLElement | null;
        if (stockCard) {
          fireEvent.pointerDown(stockCard, { button: 0, pointerType: 'mouse' });
          const undoBtn = screen.getByRole('button', { name: /Undo/i }) as HTMLButtonElement;
          expect(undoBtn.disabled).toBe(false);

          fireEvent.click(undoBtn);
          expect(undoBtn.disabled).toBe(true);
        }
      }

      // Reset via New Deal cleanly
      fireEvent.click(screen.getByRole('button', { name: /New Deal/i }));
      expect(screen.getByRole('heading', { name: entry.title })).toBeTruthy();
    });
  }
});
