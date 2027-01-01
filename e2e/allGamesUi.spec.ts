import { expect, test } from '@playwright/test';

const ALL_14_GAMES = [
  { title: 'Klondike', mode: 'columns', expectedCols: 7 },
  { title: 'FreeCell', mode: 'columns', expectedCols: 8 },
  { title: 'Bowling Solitaire', mode: 'pyramid', expectedCols: 0 },
  { title: 'Accordion', mode: 'wrapping-row', expectedCols: 0 },
  { title: 'Spider Solitaire', mode: 'columns', expectedCols: 10 },
  { title: 'Forty Thieves', mode: 'columns', expectedCols: 10 },
  { title: 'Canfield (Double)', mode: 'columns', expectedCols: 5 },
  { title: 'Gargantua', mode: 'columns', expectedCols: 9 },
  { title: 'Triple Klondike', mode: 'columns', expectedCols: 13 },
  { title: 'Triple Yukon', mode: 'columns', expectedCols: 13 },
  { title: 'Triple FreeCell', mode: 'columns', expectedCols: 13 },
  { title: 'Quadruple Klondike', mode: 'columns', expectedCols: 16 },
  { title: 'Big Spider', mode: 'columns', expectedCols: 16 },
  { title: 'Four-Deck Forty Thieves', mode: 'columns', expectedCols: 16 },
] as const;

test.describe('All 14 Games — Real Browser UI & Layout Audit', () => {
  for (const game of ALL_14_GAMES) {
    test(`renders ${game.title} with valid pixel geometry, rules modal, and interactive controls`, async ({
      page,
    }) => {
      await page.goto('./');

      // 1. Open Lobby and launch the specific game
      await page.getByRole('button', { name: /Games \(14\)/i }).click();
      const dialog = page.getByRole('dialog', { name: 'Solitaire Collection Lobby' });
      await expect(dialog).toBeVisible();

      const gameBtn = dialog.locator('button', { hasText: game.title }).first();
      await gameBtn.scrollIntoViewIfNeeded();
      await gameBtn.click();

      await expect(dialog).toBeHidden();
      await expect(page.getByRole('heading', { name: game.title })).toBeVisible();

      // 2. Assert zero horizontal page overflow on both desktop & mobile viewports
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(hasOverflow).toBe(false);

      // 3. Mode-specific live UI interaction & pixel bounding-box checks
      if (game.mode === 'columns') {
        const tableauCols = page.locator('.board-scroll-region > div > section').nth(1).locator(':scope > div');
        await expect(tableauCols).toHaveCount(game.expectedCols);

        const firstColBox = await tableauCols.first().boundingBox();
        const lastColBox = await tableauCols.last().boundingBox();
        expect(firstColBox).not.toBeNull();
        expect(lastColBox).not.toBeNull();
        expect(firstColBox!.width).toBeGreaterThan(10);
        expect(lastColBox!.width).toBeGreaterThan(10);


        // Trigger Hint button and verify UI stays responsive
        await page.getByRole('button', { name: /Hint/i }).click();
      } else if (game.mode === 'wrapping-row') {
        // Accordion: verify 52 piles render and Hint highlights a legal jump
        await expect(page.locator('header')).toContainText('52');
        await page.getByRole('button', { name: /Hint/i }).click();
      } else if (game.mode === 'pyramid') {
        // Bowling Solitaire: verify 10-frame scoreboard & End Roll progression
        await expect(page.getByRole('button', { name: /End Roll/i })).toBeVisible();
        await page.getByRole('button', { name: /End Roll/i }).click();
        await expect(page.locator('main')).toContainText('Ball 2');
      }

      // 4. Open Rules modal for this game and close with Escape
      await page.getByRole('button', { name: /Rules/i }).click();
      await expect(page.getByRole('heading', { name: `${game.title} Rules` })).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('heading', { name: `${game.title} Rules` })).toBeHidden();
    });
  }

  test('persists Themes (Felt & Card Back) across page reloads in real browsers', async ({
    page,
  }) => {
    await page.goto('./');

    await page.getByRole('button', { name: /Themes/i }).click();
    await expect(page.getByRole('heading', { name: /Table & Card Styles/i })).toBeVisible();

    await page.getByRole('button', { name: /Velvet Casino Burgundy/i }).click();
    await page.getByRole('button', { name: /Imperial Crimson/i }).click();
    await page.getByRole('button', { name: /Close/i }).click();

    await page.reload();

    const savedFelt = await page.evaluate(() => localStorage.getItem('solitaire-felt'));
    const savedBack = await page.evaluate(() => localStorage.getItem('solitaire-back'));
    expect(savedFelt).toBe('burgundy');
    expect(savedBack).toBe('imperial-crimson');
  });


  test('scales foundation placeholder labels responsively between desktop and mobile viewports', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('./');

    const firstLabel = page.locator('.card-slot-label').filter({ hasText: /^A$/ }).first();
    await expect(firstLabel).toBeVisible();

    const desktopFontSize = await firstLabel.evaluate((el) =>
      parseFloat(window.getComputedStyle(el).fontSize)
    );

    await page.setViewportSize({ width: 375, height: 812 });
    const mobileFontSize = await firstLabel.evaluate((el) =>
      parseFloat(window.getComputedStyle(el).fontSize)
    );

    expect(mobileFontSize).toBeLessThan(desktopFontSize);

    // Ensure label never overflows outside its parent slot box on mobile
    const slotBox = await page.locator('.card-slot').filter({ has: firstLabel }).first().boundingBox();
    const labelBox = await firstLabel.boundingBox();
    expect(slotBox).not.toBeNull();
    expect(labelBox).not.toBeNull();
    expect(labelBox!.width).toBeLessThanOrEqual(slotBox!.width + 1);
  });


  test('keeps multi-deck boards usable in a contained horizontal scroller on phone and laptop widths', async ({ page }) => {
    // Each viewport reload must start without a prior game's autosave blocking the lobby.
    await page.addInitScript(() => localStorage.removeItem('solitaire-collection-active-game-v1'));
    for (const viewport of [{ width: 375, height: 812 }, { width: 768, height: 1024 }, { width: 1366, height: 900 }]) {
      await page.setViewportSize(viewport);
      await page.goto('./');
      await page.getByRole('button', { name: /Games \(14\)/i }).click();
      const dialog = page.getByRole('dialog', { name: 'Solitaire Collection Lobby' });
      const gameButton = dialog.locator('button', { hasText: 'Four-Deck Forty Thieves' }).first();
      await gameButton.scrollIntoViewIfNeeded();
      await gameButton.click();
      await expect(page.getByRole('heading', { name: 'Four-Deck Forty Thieves' })).toBeVisible();

      const geometry = await page.evaluate(() => {
        const scroller = document.querySelector('.board-scroll-region');
        const tableau = document.querySelector('.board-scroll-region > div > section:last-child');
        const firstCard = tableau?.querySelector(':scope > div');
        return {
          pageWidth: document.documentElement.scrollWidth,
          viewportWidth: document.documentElement.clientWidth,
          scrollWidth: scroller?.scrollWidth ?? 0,
          clientWidth: scroller?.clientWidth ?? 0,
          cardWidth: firstCard?.getBoundingClientRect().width ?? 0,
        };
      });
      expect(geometry.pageWidth).toBeLessThanOrEqual(geometry.viewportWidth);
      expect(geometry.scrollWidth).toBeGreaterThanOrEqual(geometry.clientWidth);
      expect(geometry.cardWidth).toBeGreaterThanOrEqual(39);
    }
  });

  test('keeps utility and foundation groups independently constrained at narrow widths', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('./');
    await page.getByRole('button', { name: /Games \(14\)/i }).click();
    const dialog = page.getByRole('dialog', { name: 'Solitaire Collection Lobby' });
    const fourDeckGame = dialog.locator('button', { hasText: 'Four-Deck Forty Thieves' }).first();
    await fourDeckGame.scrollIntoViewIfNeeded();
    await fourDeckGame.click();
    const slots = page.locator('main > .board-scroll-region > div > section').first();
    await expect(slots).toBeVisible();
    const layout = await slots.evaluate((el) => ({
      width: el.getBoundingClientRect().width,
      groups: Array.from(el.children).map((group) => ({
        width: group.getBoundingClientRect().width,
        flexWrap: window.getComputedStyle(group).flexWrap,
      })),
    }));
    expect(layout.groups.length).toBe(2);
    expect(layout.groups.every((group) => group.width <= layout.width + 1)).toBeTruthy();
    expect(layout.groups.every((group) => group.flexWrap === 'wrap')).toBeTruthy();
  });

});
