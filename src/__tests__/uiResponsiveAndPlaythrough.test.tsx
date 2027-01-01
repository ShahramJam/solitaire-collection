import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { soundEngine } from '../audio';
import { ROSTER } from '../data/roster';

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
  it('keeps the game lobby within the viewport and makes its content independently scrollable', () => {
    setViewportSize(375, 667);
    const { container } = render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Games (14)' }));

    const dialog = screen.getByRole('dialog', { name: 'Solitaire Collection Lobby' });
    const [header, tabs, content] = Array.from(dialog.children) as HTMLElement[];
    expect(dialog.className).toContain('h-[94dvh]');
    expect(header.className).toContain('shrink-0');
    expect(tabs.className).toContain('shrink-0');
    expect(content.className).toContain('flex-1');
    expect(content.className).toContain('overflow-y-auto');
    expect(container.querySelectorAll('[id^="game-title-"]').length).toBeGreaterThan(0);
  });

  it('makes exposed cards keyboard-operable and announces move progress', () => {
    setViewportSize(1366, 768);
    const { container } = render(<App />);
    const exposedCard = Array.from(container.querySelectorAll('[role="button"][aria-label^="Select"]')).find((el) => (el as HTMLElement).tabIndex === 0) as HTMLElement | undefined;
    expect(exposedCard).toBeTruthy();
    expect(exposedCard?.getAttribute('aria-label')).toMatch(/Select .* from tableau column/);
    fireEvent.keyDown(exposedCard!, { key: 'Enter' });
    expect(exposedCard?.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('status').textContent).toMatch(/moves played/i);
    expect(screen.getByRole('link', { name: 'Skip to game board' })).toBeTruthy();
  });

  it('reveals and hides available legal moves with accessible status feedback', () => {
    setViewportSize(1366, 768);
    render(<App />);
    const showButton = screen.getByRole('button', { name: /Show moves/i });
    fireEvent.click(showButton);
    expect(screen.getAllByRole('status').some((status) => /available move/i.test(status.textContent || ''))).toBe(true);
    expect(screen.getByRole('button', { name: /Hide moves/i }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: /Hide moves/i }));
    expect(screen.queryByText(/Highlighted cards can move/i)).toBeNull();
  });

  it('shows the rotating daily challenge regardless of the active game', () => {
    setViewportSize(1366, 768);
    const { container } = render(<App />);
    expect(screen.getByRole('heading', { name: 'Daily Challenge' })).toBeTruthy();
    expect(container.querySelector('.daily-challenge-banner')).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Games (14)' }));
    fireEvent.click(screen.getByRole('button', { name: /^FreeCell/i }));
    expect(screen.getByRole('heading', { name: 'Daily Challenge' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Games (14)' }));
    fireEvent.click(screen.getByRole('button', { name: /^Klondike$/i }));
    expect(screen.getByRole('heading', { name: 'Daily Challenge' })).toBeTruthy();
    expect(container.querySelector('.daily-challenge-banner')).not.toBeNull();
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

      expect(screen.getByRole('button', { name: 'Games (14)' })).toBeTruthy();
      expect(screen.getByRole('button', { name: /Rules/i })).toBeTruthy();
      expect(screen.getByRole('button', { name: /Themes/i })).toBeTruthy();
      expect(screen.getByRole('button', { name: /New Deal/i })).toBeTruthy();

      fireEvent.click(screen.getByRole('button', { name: 'Games (14)' }));
      fireEvent.click(screen.getByRole('button', { name: /Quadruple Klondike/i }));

      expect(screen.getByRole('heading', { name: 'Quadruple Klondike' })).toBeTruthy();
      const boardSections = container.querySelectorAll('.board-scroll-region > div > section');
      const tableauSection = boardSections.item(1);
      expect(tableauSection).toBeTruthy();
      expect(tableauSection.children).toHaveLength(16);

      fireEvent.click(screen.getByRole('button', { name: 'Games (14)' }));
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

      fireEvent.click(screen.getByRole('button', { name: 'Games (14)' }));
      const escapedTitle = entry.title.replace(/[()]/g, '\\$&');
      const targetBtn = screen.getAllByRole('button', { name: new RegExp(escapedTitle, 'i') }).at(0)!;
      fireEvent.click(targetBtn);

      expect(screen.getByRole('heading', { name: entry.title })).toBeTruthy();

      const redoBtn = screen.getByRole('button', { name: /Redo/i }) as HTMLButtonElement;
      expect(redoBtn.disabled).toBe(true);

      if (entry.id === 'bowling') {
        const frontPin = container.querySelector('main div.cursor-pointer') as HTMLElement;
        expect(frontPin).toBeTruthy();
        fireEvent.click(frontPin);
        expect(screen.getByText(/Selected Sum:/i)).toBeTruthy();

        fireEvent.click(screen.getByRole('button', { name: /End Roll/i }));
        expect(screen.getByText(/Frame 1 • Ball 2/i)).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: /Undo/i }));
        expect(redoBtn.disabled).toBe(false);
        fireEvent.click(redoBtn);
        expect(screen.getByText(/Frame 1 • Ball 2/i)).toBeTruthy();
      } else {
        const hintBtn = screen.getByRole('button', { name: /Hint/i });
        fireEvent.click(hintBtn);

        const stockSlot = container.querySelector('.card-slot--utility');
        const stockCard = stockSlot?.querySelector('[class*="z-10"]') as HTMLElement | null;
        if (stockCard) {
          fireEvent.pointerDown(stockCard, { button: 0, pointerType: 'mouse' });
          const undoBtn = screen.getByRole('button', { name: /Undo/i }) as HTMLButtonElement;
          expect(undoBtn.disabled).toBe(false);

          fireEvent.click(undoBtn);
          expect(undoBtn.disabled).toBe(true);
          expect(redoBtn.disabled).toBe(false);
          fireEvent.click(redoBtn);
          expect(undoBtn.disabled).toBe(false);
          fireEvent.click(undoBtn);
          expect(undoBtn.disabled).toBe(true);
        }
      }

      fireEvent.click(screen.getByRole('button', { name: /New Deal/i }));
      expect(screen.getByRole('heading', { name: entry.title })).toBeTruthy();
    });
  }
});
