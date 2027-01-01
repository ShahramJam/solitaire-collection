import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { soundEngine } from '../audio';

describe('collection lobby experience', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(soundEngine, 'playCardSlide').mockImplementation(() => {});
    vi.spyOn(soundEngine, 'playCardSnap').mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('switches between the searchable game collection and achievement cabinet', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Games \(14\)/i }));

    expect(screen.getByRole('heading', { name: /Solitaire Collection Lobby/i })).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: /Achievements/i }));
    expect(screen.getByRole('heading', { name: /Your trophy cabinet/i })).toBeTruthy();
    expect(screen.getByText('First Victory')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Games/i }));
    fireEvent.click(screen.getByRole('button', { name: '2 decks' }));
    expect(screen.getByRole('button', { name: /Spider Solitaire/i })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Klondike/i })).toBeNull();
  });

  it('filters the trophy cabinet and prioritizes unlocked milestones', () => {
    localStorage.setItem('solitaire-collection-stats-v1', JSON.stringify({
      klondike: { wins: 1, bestTimeSeconds: 120, fewestMoves: 30, bestBowlingScore: null, dealsStarted: 1 },
    }));
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Games \(14\)/i }));
    fireEvent.click(screen.getByRole('tab', { name: /Achievements/i }));

    const progressSummary = screen.getByText('Collection progress').parentElement?.textContent ?? '';
    expect(progressSummary).toContain('1');
    expect(progressSummary).toContain('15 unlocked');
    fireEvent.click(screen.getByRole('button', { name: 'Unlocked' }));
    expect(screen.getByText('First Victory')).toBeTruthy();
    expect(screen.queryByText('On a Roll')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'In progress' }));
    expect(screen.queryByText('First Victory')).toBeNull();
    expect(screen.getByText('On a Roll')).toBeTruthy();
  });

  it('shows recent sessions in the lobby history tab', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /New Deal/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Games (14)' }));
    fireEvent.click(screen.getByRole('tab', { name: /History/i }));

    expect(screen.getByRole('heading', { name: /Recent games/i })).toBeTruthy();
    expect(screen.getAllByText('Klondike').length).toBeGreaterThan(1);
    expect(screen.getAllByText('In progress').length).toBeGreaterThan(0);
  });

  it('filters game cards by search text', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Games \(14\)/i }));
    fireEvent.change(screen.getByRole('textbox', { name: /Search solitaire games/i }), { target: { value: 'FreeCell' } });
    expect(screen.getByRole('button', { name: /^FreeCell$/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Klondike/i })).toBeNull();
  });
});
