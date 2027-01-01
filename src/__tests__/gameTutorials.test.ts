import { afterEach, describe, expect, it } from 'vitest';
import { ROSTER } from '../data/roster';
import { completeTutorial, GAME_TUTORIALS, hasCompletedTutorial } from '../gameTutorials';

describe('game tutorials', () => {
  afterEach(() => localStorage.clear());

  it('provides a multi-step guide for every playable game', () => {
    const playable = ROSTER.filter((entry) => entry.game);
    expect(playable).toHaveLength(14);
    for (const entry of playable) {
      const guide = GAME_TUTORIALS[entry.id];
      expect(guide, entry.id).toBeTruthy();
      expect(guide.objective.length).toBeGreaterThan(20);
      expect(guide.setup.length).toBeGreaterThan(20);
      expect(guide.steps.length).toBeGreaterThanOrEqual(3);
      expect(guide.firstMove.length).toBeGreaterThan(15);
    }
  });

  it('stores tutorial completion locally without duplicating game ids', () => {
    expect(hasCompletedTutorial('freecell')).toBe(false);
    completeTutorial('freecell');
    completeTutorial('freecell');
    expect(hasCompletedTutorial('freecell')).toBe(true);
    expect(JSON.parse(localStorage.getItem('solitaire-collection-tutorials-v1') || '[]')).toEqual(['freecell']);
  });
});
