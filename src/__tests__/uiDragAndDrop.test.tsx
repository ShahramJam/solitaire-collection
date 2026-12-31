import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { soundEngine } from '../audio';
import { klondikeGame } from '../games/klondike';
import type { Card, GameState } from '../types';

const makeCard = (
  id: string,
  suit: Card['suit'],
  rank: Card['rank'],
  faceUp = true
): Card => ({
  id,
  suit,
  rank,
  faceUp,
  deckIndex: 0,
});

function buildDeterministicKlondikeState(): GameState {
  return {
    moves: 0,
    won: false,
    piles: Array.of(
      { id: 'stock', type: 'stock', cards: Array.of(makeCard('st-1', 'clubs', 3, false)), label: 'Stock' },
      { id: 'waste', type: 'waste', cards: new Array<Card>(), label: 'Waste' },
      { id: 'foundation-0', type: 'foundation', cards: new Array<Card>(), label: 'A' },
      { id: 'foundation-1', type: 'foundation', cards: new Array<Card>(), label: 'A' },
      { id: 'foundation-2', type: 'foundation', cards: new Array<Card>(), label: 'A' },
      { id: 'foundation-3', type: 'foundation', cards: new Array<Card>(), label: 'A' },
      // tableau-0 has Black 8 at x = 100..200
      { id: 'tableau-0', type: 'tableau', cards: Array.of(makeCard('t0-8s', 'spades', 8, true)) },
      // tableau-1 has Red 7 at x = 250..350 (valid drop onto tableau-0!)
      { id: 'tableau-1', type: 'tableau', cards: Array.of(makeCard('t1-7h', 'hearts', 7, true)) },
      // tableau-2 has Black 7 at x = 400..500 (invalid same-color drop onto tableau-0!)
      { id: 'tableau-2', type: 'tableau', cards: Array.of(makeCard('t2-7c', 'clubs', 7, true)) },
      // tableau-3 has Ace of Spades at x = 550..650 (valid drop onto foundation-0!)
      { id: 'tableau-3', type: 'tableau', cards: Array.of(makeCard('t3-as', 'spades', 1, true)) },
      { id: 'tableau-4', type: 'tableau', cards: new Array<Card>() },
      { id: 'tableau-5', type: 'tableau', cards: new Array<Card>() },
      { id: 'tableau-6', type: 'tableau', cards: new Array<Card>() }
    ),
  };
}

describe('UI Pointer Drag-and-Drop Across Columns & Foundations', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(soundEngine, 'playCardSlide').mockImplementation(() => {});
    vi.spyOn(soundEngine, 'playCardSnap').mockImplementation(() => {});
    vi.spyOn(klondikeGame, 'setup').mockImplementation(buildDeterministicKlondikeState);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  function mockBoardGeometry(container: HTMLElement) {
    // Assign deterministic bounding rects to top slots and tableau columns in jsdom
    const sections = container.querySelectorAll('.board-scroll-region > div > section');
    const topSection = sections.item(0);
    const tableauSection = sections.item(1);
    if (!topSection || !tableauSection) {
      throw new Error('Expected the responsive board top-slot and tableau sections');
    }

    const foundationSlots = topSection.querySelectorAll('.card-slot--foundation');
    foundationSlots.forEach((el, idx) => {
      vi.spyOn(el, 'getBoundingClientRect').mockReturnValue({
        left: 300 + idx * 120,
        right: 400 + idx * 120,
        top: 80,
        bottom: 220,
        width: 100,
        height: 140,
        x: 300 + idx * 120,
        y: 80,
        toJSON: () => {},
      });
    });

    const tableauCols = Array.from(tableauSection.children);
    tableauCols.forEach((colEl, idx) => {
      const left = 100 + idx * 150;
      vi.spyOn(colEl, 'getBoundingClientRect').mockReturnValue({
        left,
        right: left + 100,
        top: 260,
        bottom: 600,
        width: 100,
        height: 340,
        x: left,
        y: 260,
        toJSON: () => {},
      });

      const cards = colEl.querySelectorAll('[class*="z-"]');
      cards.forEach((cardEl) => {
        vi.spyOn(cardEl, 'getBoundingClientRect').mockReturnValue({
          left,
          right: left + 100,
          top: 260,
          bottom: 400,
          width: 100,
          height: 140,
          x: left,
          y: 260,
          toJSON: () => {},
        });
      });
    });

    return { tableauCols, foundationSlots };
  }

  it('moves Red 7 onto Black 8 via pointerDown -> pointerMove -> pointerUp and increments Moves', () => {
    const { container } = render(<App />);
    const { tableauCols } = mockBoardGeometry(container);

    const redSevenCard = tableauCols.at(1)!.querySelector('[class*="z-1"]') as HTMLElement;
    expect(redSevenCard).toBeTruthy();

    // Drag from tableau-1 (x=300, y=300) onto tableau-0 (x=150, y=300)
    fireEvent.pointerDown(redSevenCard, {
      button: 0,
      pointerType: 'mouse',
      clientX: 300,
      clientY: 300,
    });
    fireEvent.pointerMove(window, { clientX: 150, clientY: 300 });
    fireEvent.pointerUp(window, { clientX: 150, clientY: 300 });

    // Moves should increment from 0 to 1, and tableau-0 should now contain both Black 8 and Red 7
    expect(screen.getByText('1')).toBeTruthy();
    expect(tableauCols.at(0)!.querySelectorAll(':scope > div')).toHaveLength(2);
    // tableau-1 is now empty and displays the 'K' empty-column placeholder
    expect(tableauCols.at(1)!.textContent).toBe('K');
  });

  it('rejects an invalid same-color drag (Black 7 onto Black 8) and keeps Moves at 0', () => {
    const { container } = render(<App />);
    const { tableauCols } = mockBoardGeometry(container);

    const blackSevenCard = tableauCols.at(2)!.querySelector('[class*="z-1"]') as HTMLElement;

    // Drag Black 7 from tableau-2 (x=450, y=300) onto Black 8 in tableau-0 (x=150, y=300)
    fireEvent.pointerDown(blackSevenCard, {
      button: 0,
      pointerType: 'mouse',
      clientX: 450,
      clientY: 300,
    });
    fireEvent.pointerMove(window, { clientX: 150, clientY: 300 });
    fireEvent.pointerUp(window, { clientX: 150, clientY: 300 });

    // Move is rejected: Moves stays 0 and tableau-2 still holds Black 7
    expect(screen.getByText('0')).toBeTruthy();
   expect(tableauCols.at(2)!.querySelectorAll(':scope > div')).toHaveLength(1);
  });

  it('drags an Ace from a tableau column onto an empty Foundation slot', () => {
    const { container } = render(<App />);
    const { tableauCols, foundationSlots } = mockBoardGeometry(container);

    const aceCard = tableauCols.at(3)!.querySelector('[class*="z-1"]') as HTMLElement;

    // Drag Ace of Spades from tableau-3 (x=600, y=300) to foundation-0 (x=350, y=150)
    fireEvent.pointerDown(aceCard, {
      button: 0,
      pointerType: 'mouse',
      clientX: 600,
      clientY: 300,
    });
    fireEvent.pointerMove(window, { clientX: 350, clientY: 150 });
    fireEvent.pointerUp(window, { clientX: 350, clientY: 150 });

    expect(screen.getByText('1')).toBeTruthy();
    expect(foundationSlots.item(0).querySelector('[class*="z-10"]')).toBeTruthy();
    expect(tableauCols.at(3)!.textContent).toBe('K');
  });
});
