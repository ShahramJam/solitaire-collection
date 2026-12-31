import type { LayoutMode } from '../types';

export function findPileAtPoint(
  pileElements: Record<string, HTMLDivElement | null>,
  layoutMode: LayoutMode,
  x: number,
  y: number,
  excludePileId?: string
): string | null {
  let bestPileId: string | null = null;
  let bestDistance = Infinity;

  for (const [pileId, el] of Object.entries(pileElements)) {
    if (!el || pileId === excludePileId) continue;
    const rect = el.getBoundingClientRect();
    let effectiveBottom = rect.bottom;

    if (layoutMode === 'columns') {
      const lastCardEl = el.lastElementChild as HTMLElement | null;
      if (lastCardEl) {
        effectiveBottom = Math.max(effectiveBottom, lastCardEl.getBoundingClientRect().bottom);
      }
    }

    if (
      x >= rect.left - 12 &&
      x <= rect.right + 12 &&
      y >= rect.top - 18 &&
      y <= effectiveBottom + 18
    ) {
      const dist = Math.hypot(
        x - (rect.left + rect.width / 2),
        y - Math.min(effectiveBottom, Math.max(rect.top, y))
      );
      if (dist < bestDistance) {
        bestDistance = dist;
        bestPileId = pileId;
      }
    }
  }

  return bestPileId;
}
