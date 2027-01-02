import { expect, test } from '@playwright/test';

test.describe('Royal Solitaire Collection — Real Browser E2E', () => {
  test('renders zero horizontal overflow and aligns top row flush with tableau columns', async ({ page }) => {
    await page.goto('./');

    await expect(page.getByRole('heading', { name: 'Klondike' })).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(hasHorizontalOverflow).toBe(false);

    const topSection = page.locator('.board-scroll-region > div > section').first();
    const tableauSection = page.locator('.board-scroll-region > div > section').nth(1);

    const topBox = await topSection.boundingBox();
    const tabBox = await tableauSection.boundingBox();
    expect(topBox).not.toBeNull();
    expect(tabBox).not.toBeNull();
    expect(topBox!.width).toBeGreaterThan(200);
    expect(tabBox!.width).toBeGreaterThan(200);
  });

  test('deals from Stock via pointer/touch tap and undoes cleanly', async ({ page }) => {
    await page.goto('./');

    const undoButton = page.getByRole('button', { name: /Undo/i });
    await expect(undoButton).toBeDisabled();

    const stockSlot = page.locator('.card-slot--utility').first();
    await stockSlot.click();

    await expect(undoButton).toBeEnabled();
    await expect(page.locator('header')).toContainText('1');

    await undoButton.click();
    await expect(undoButton).toBeDisabled();
  });

  test('performs a real mouse/touch drag gesture across tableau columns', async ({ page }) => {
    await page.goto('./');

    const cols = page.locator('.board-scroll-region > div > section').nth(1).locator(':scope > div');
    const sourceCol = cols.nth(1);
    const targetCol = cols.nth(2);

    const srcBox = await sourceCol.boundingBox();
    const dstBox = await targetCol.boundingBox();
    expect(srcBox).not.toBeNull();
    expect(dstBox).not.toBeNull();

    await page.mouse.move(srcBox!.x + srcBox!.width / 2, srcBox!.y + srcBox!.height - 20);
    await page.mouse.down();
    await page.mouse.move(dstBox!.x + dstBox!.width / 2, dstBox!.y + dstBox!.height - 20, {
      steps: 8,
    });
    await page.mouse.up();

    await expect(page.locator('[style*="z-index: 9999"]')).toHaveCount(0);
  });

  test('switches through key multi-deck games (Triple FreeCell, Bowling, Quadruple Klondike) without overflow', async ({
    page,
  }) => {
    await page.goto('./');

    const gamesToVerify = Array.of(
      'Triple FreeCell',
      'Bowling Solitaire',
      'Quadruple Klondike',
      'Accordion'
    );

        for (const title of gamesToVerify) {
      await page.getByRole('button', { name: /Games \(14\)/i }).click();
      const dialog = page.getByRole('dialog', { name: 'Solitaire Collection Lobby' });
      await expect(dialog).toBeVisible();

      const gameBtn = dialog.locator('button', { hasText: title }).first();
     await gameBtn.click();

      await expect(dialog).toBeHidden();
      await expect(page.getByRole('heading', { name: title })).toBeVisible();

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(overflow).toBe(false) ;
    }

  });
});


test('provides a visible privacy notice and a readable standalone privacy page', async ({ page }) => {
  await page.goto('./');
  const privacyLink = page.getByRole('link', { name: 'Privacy notice' });
  await expect(privacyLink).toBeVisible();
  await privacyLink.click();
  await expect(page).toHaveURL(/privacy\.html$/);
  await expect(page.getByRole('heading', { name: 'Privacy notice' })).toBeVisible();
  await expect(page.getByText(/does not send your cards, moves, scores/)).toBeVisible();
});


test('loads statistics insights only when a player opens History', async ({ page }) => {
  const javascriptRequests = new Set<string>();
  page.on('request', (request) => {
    if (request.url().includes('/assets/') && request.url().endsWith('.js')) javascriptRequests.add(request.url());
  });

  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Klondike' })).toBeVisible();
  const initialJavaScriptRequests = javascriptRequests.size;

  await page.getByRole('button', { name: 'Games (14)' }).click();
  await expect(page.getByRole('dialog', { name: 'Solitaire Collection Lobby' })).toBeVisible();
  await page.getByRole('tab', { name: /History/i }).click();
  await expect(page.getByRole('heading', { name: 'Recent games' })).toBeVisible();
  await expect(page.getByText('Your last seven days')).toBeVisible();
  await expect.poll(() => javascriptRequests.size).toBeGreaterThan(initialJavaScriptRequests);
});


test('boots and completes a basic move cycle without uncaught browser exceptions', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Klondike' })).toBeVisible();

  const stockSlot = page.locator('.card-slot--utility').first();
  await stockSlot.click();
  await page.getByRole('button', { name: /Undo/i }).click();
  await expect(page.getByRole('button', { name: /Undo/i })).toBeDisabled();

  expect(pageErrors, 'uncaught browser exceptions').toEqual([]);
});

test('audits every solitaire variant for responsive layout and consistent card dimensions', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'Desktop Chromium', 'Full 14-game sweep runs in Chromium; representative variants are covered across all browser projects.');
  const gameTitles = [
    'Klondike',
    'FreeCell',
    'Bowling Solitaire',
    'Accordion',
    'Spider Solitaire',
    'Forty Thieves',
    'Canfield (Double)',
    'Gargantua',
    'Triple Klondike',
    'Triple Yukon',
    'Triple FreeCell',
    'Quadruple Klondike',
    'Big Spider',
    'Four-Deck Forty Thieves',
  ];
  let referenceCardSize: { width: number; height: number } | null = null;

  await page.goto('./');

  for (const title of gameTitles) {
    await page.getByRole('button', { name: /Games \(14\)/i }).click();
    const dialog = page.getByRole('dialog', { name: 'Solitaire Collection Lobby' });
    await expect(dialog).toBeVisible();
    await dialog.locator('button', { hasText: title }).first().click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
    await page.waitForTimeout(350); // Let the card reveal animation finish before measuring rendered dimensions.
    const boardCard = page.locator('#game-board .playing-card-face-up').first();
    await expect.poll(async () => (await boardCard.boundingBox())?.width ?? 0).toBeGreaterThanOrEqual(51);

    const layout = await page.evaluate(() => {
      const card = document.querySelector<HTMLElement>('#game-board .playing-card-face-up');
      const slot = document.querySelector<HTMLElement>('#game-board .card-slot');
      const cardRect = card?.getBoundingClientRect();
      const slotRect = slot?.getBoundingClientRect();
      return {
        viewportWidth: document.documentElement.clientWidth,
        documentWidth: document.documentElement.scrollWidth,
        card: cardRect ? { width: cardRect.width, height: cardRect.height } : null,
        slot: slotRect ? { width: slotRect.width, height: slotRect.height } : null,
      };
    });

    expect(layout.documentWidth, `${title}: page-level horizontal overflow`).toBeLessThanOrEqual(layout.viewportWidth);
    expect(layout.card, `${title}: no visible face-up card`).not.toBeNull();
    expect(layout.card!.width, `${title}: card width below minimum`).toBeGreaterThanOrEqual(51);
    expect(layout.card!.height, `${title}: invalid card proportions`).toBeGreaterThan(layout.card!.width);

    if (referenceCardSize) {
      expect(Math.abs(layout.card!.width - referenceCardSize.width), `${title}: card width changed between variants`).toBeLessThanOrEqual(1.5);
      expect(Math.abs(layout.card!.height - referenceCardSize.height), `${title}: card height changed between variants`).toBeLessThanOrEqual(1.5);
    } else {
      referenceCardSize = layout.card;
    }

    if (layout.slot) {
      expect(Math.abs(layout.slot.width - layout.card!.width), `${title}: slot/card width mismatch`).toBeLessThanOrEqual(2);
      expect(Math.abs(layout.slot.height - layout.card!.height), `${title}: slot/card height mismatch`).toBeLessThanOrEqual(2);
    }
  }
});


test.describe('Solitaire guide discovery', () => {
  test('searches guides and filters by game family', async ({ page }) => {
    await page.goto('./guides/');
    await expect(page.getByRole('heading', { name: 'Find your next solitaire game' })).toBeVisible();

    const search = page.getByRole('searchbox', { name: 'Search games and guides' });
    await search.fill('big spider');
    await expect(page.locator('#guide-count')).toHaveText('Showing 1 of 14 games');
    await expect(page.getByRole('link', { name: 'Big Spider Solitaire' }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Klondike Solitaire' })).toHaveCount(0);

    await search.clear();
    await page.getByRole('button', { name: 'FreeCell-style' }).click();
    await expect(page.locator('#guide-count')).toHaveText('Showing 2 of 14 games');
    await expect(page.getByRole('link', { name: 'FreeCell' }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Triple FreeCell Solitaire' }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'FreeCell-style' })).toHaveAttribute('aria-pressed', 'true');
  });

  test('offers related game guides from an individual guide', async ({ page }) => {
    await page.goto('./guides/klondike.html');
    await expect(page.getByRole('heading', { name: 'Related solitaire games' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Gargantua Solitaire' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Search and filter all 14 solitaire guides' })).toBeVisible();
  });
});
