export interface PipCoord {
  x: number;
  y: number;
  invert?: boolean;
}

export const PIP_LAYOUTS: Record<number, PipCoord[]> = {
  1: Array.of({ x: 50, y: 50 }),
  2: Array.of({ x: 50, y: 22 }, { x: 50, y: 78, invert: true }),
  3: Array.of({ x: 50, y: 20 }, { x: 50, y: 50 }, { x: 50, y: 80, invert: true }),
  4: Array.of(
    { x: 32, y: 22 },
    { x: 68, y: 22 },
    { x: 32, y: 78, invert: true },
    { x: 68, y: 78, invert: true }
  ),
  5: Array.of(
    { x: 32, y: 22 },
    { x: 68, y: 22 },
    { x: 50, y: 50 },
    { x: 32, y: 78, invert: true },
    { x: 68, y: 78, invert: true }
  ),
  6: Array.of(
    { x: 32, y: 22 },
    { x: 68, y: 22 },
    { x: 32, y: 50 },
    { x: 68, y: 50 },
    { x: 32, y: 78, invert: true },
    { x: 68, y: 78, invert: true }
  ),
  7: Array.of(
    { x: 32, y: 22 },
    { x: 68, y: 22 },
    { x: 50, y: 36 },
    { x: 32, y: 50 },
    { x: 68, y: 50 },
    { x: 32, y: 78, invert: true },
    { x: 68, y: 78, invert: true }
  ),
  8: Array.of(
    { x: 32, y: 22 },
    { x: 68, y: 22 },
    { x: 50, y: 36 },
    { x: 32, y: 50 },
    { x: 68, y: 50 },
    { x: 50, y: 64, invert: true },
    { x: 32, y: 78, invert: true },
    { x: 68, y: 78, invert: true }
  ),
  9: Array.of(
    { x: 32, y: 20 },
    { x: 68, y: 20 },
    { x: 32, y: 40 },
    { x: 68, y: 40 },
    { x: 50, y: 50 },
    { x: 32, y: 60, invert: true },
    { x: 68, y: 60, invert: true },
    { x: 32, y: 80, invert: true },
    { x: 68, y: 80, invert: true }
  ),
  10: Array.of(
    { x: 32, y: 20 },
    { x: 68, y: 20 },
    { x: 50, y: 30 },
    { x: 32, y: 40 },
    { x: 68, y: 40 },
    { x: 32, y: 60, invert: true },
    { x: 68, y: 60, invert: true },
    { x: 50, y: 70, invert: true },
    { x: 32, y: 80, invert: true },
    { x: 68, y: 80, invert: true }
  ),
};
