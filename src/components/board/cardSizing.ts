import type React from 'react';

export const CARD_WIDTH_CSS = 'clamp(52px, calc((min(94vw, 1710px) - 96px) / 13), 110px)';

export const getCardWidthStyle = (): React.CSSProperties => ({
  width: CARD_WIDTH_CSS,
  flex: '0 0 auto',
});
