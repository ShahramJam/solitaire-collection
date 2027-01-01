import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ROSTER } from '../data/roster';
import { GameGuideModal } from '../components/modals/GameGuideModal';

describe('game guide modal', () => {
  afterEach(() => { cleanup(); localStorage.clear(); });

  it('navigates through lessons and records completion', () => {
    const onClose = vi.fn();
    const game = ROSTER.find((entry) => entry.id === 'freecell')!.game!;
    render(<GameGuideModal game={game} onClose={onClose} onStartGame={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'The goal' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Next lesson' }));
    expect(screen.getByRole('heading', { name: 'Your starting layout' })).toBeTruthy();
    const lastLesson = screen.getByRole('button', { name: /Go to lesson 6:/i });
    fireEvent.click(lastLesson);
    fireEvent.click(screen.getByRole('button', { name: 'Finish guide' }));
    expect(onClose).toHaveBeenCalledOnce();
    expect(JSON.parse(localStorage.getItem('solitaire-collection-tutorials-v1') || '[]')).toContain('freecell');
  });

  it('starts the selected game directly from the guide', () => {
    const onStartGame = vi.fn();
    const game = ROSTER.find((entry) => entry.id === 'klondike')!.game!;
    render(<GameGuideModal game={game} onClose={vi.fn()} onStartGame={onStartGame} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start Klondike →' }));
    expect(onStartGame).toHaveBeenCalledWith(game);
  });
});
