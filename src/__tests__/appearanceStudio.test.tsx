import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeModal } from '../components/ThemeModal';
import { CARD_BACK_THEMES, FELT_THEMES } from '../themes';

describe('appearance studio', () => {
  afterEach(cleanup);

  it('offers six felt styles and six card backs with accessible selected states', () => {
    render(<ThemeModal open feltThemeId="emerald" cardBackId="royal-navy" onSelectFelt={vi.fn()} onSelectCardBack={vi.fn()} onClose={vi.fn()} />);
    expect(FELT_THEMES).toHaveLength(6);
    expect(CARD_BACK_THEMES).toHaveLength(6);
    const dialog = screen.getByRole('dialog', { name: 'Table & Card Styles' });
    expect(within(dialog).getByRole('button', { name: /Royal Emerald Felt/ }).getAttribute('aria-pressed')).toBe('true');
    expect(within(dialog).getByRole('button', { name: /Royal Navy & Gold/ }).getAttribute('aria-pressed')).toBe('true');
    expect(within(dialog).getByRole('region', { name: 'Live appearance preview' })).toBeTruthy();
  });

  it('sends felt and card-back selections to the app', () => {
    const onSelectFelt = vi.fn();
    const onSelectCardBack = vi.fn();
    render(<ThemeModal open feltThemeId="emerald" cardBackId="royal-navy" onSelectFelt={onSelectFelt} onSelectCardBack={onSelectCardBack} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /Pacific Ocean/ }));
    fireEvent.click(screen.getByRole('button', { name: /Arctic Silver/ }));
    expect(onSelectFelt).toHaveBeenCalledWith('ocean');
    expect(onSelectCardBack).toHaveBeenCalledWith('arctic-silver');
  });

  it('restores the classic felt and card back together', () => {
    const onSelectFelt = vi.fn();
    const onSelectCardBack = vi.fn();
    render(<ThemeModal open feltThemeId="plum" cardBackId="obsidian" onSelectFelt={onSelectFelt} onSelectCardBack={onSelectCardBack} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Restore classic look' }));
    expect(onSelectFelt).toHaveBeenCalledWith('emerald');
    expect(onSelectCardBack).toHaveBeenCalledWith('royal-navy');
  });

  it('does not render when closed', () => {
    const { container } = render(<ThemeModal open={false} feltThemeId="emerald" cardBackId="royal-navy" onSelectFelt={vi.fn()} onSelectCardBack={vi.fn()} onClose={vi.fn()} />);
    expect(container.firstChild).toBeNull();
  });
});
