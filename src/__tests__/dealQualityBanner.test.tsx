import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { DealQualityBanner } from '../components/DealQualityBanner';
import { klondikeGame } from '../games/klondike';

describe('opening deal information control', () => {
  afterEach(cleanup);

  it('keeps the assessment collapsed until the player opens the info control', () => {
    render(<DealQualityBanner game={klondikeGame} state={klondikeGame.setup(42)} />);
    const button = screen.getByRole('button', { name: 'Opening deal information' });
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('region', { name: 'Opening deal assessment' })).toBeNull();

    fireEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('region', { name: 'Opening deal assessment' })).toBeTruthy();
    expect(screen.getByText(/Mobility check only — not a solvability guarantee/)).toBeTruthy();

    fireEvent.click(button);
    expect(screen.queryByRole('region', { name: 'Opening deal assessment' })).toBeNull();
  });

  it('does not show the opening assessment after the game has started', () => {
    const state = { ...klondikeGame.setup(42), moves: 1 };
    const { container } = render(<DealQualityBanner game={klondikeGame} state={state} />);
    expect(container.firstChild).toBeNull();
  });
});
