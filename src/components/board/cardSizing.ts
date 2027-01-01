import type React from 'react';

export const CARD_WIDTH_CSS = 'clamp(52px, 7vw, 110px)';

export const getCardWidthStyle = (): React.CSSProperties => ({
  width: CARD_WIDTH_CSS,
  flex: '0 0 auto',
});
