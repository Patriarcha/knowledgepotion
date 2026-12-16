import type { Graphics } from 'pixi.js';
import { mulberry32 } from '../util';

/** Fine speckle on a wall, so large flat areas look like plaster or weathered wood. */
export function speckle(g: Graphics, x: number, y: number, w: number, h: number, count: number, seed: number): void {
  const rng = mulberry32(seed);
  for (let i = 0; i < count; i++) {
    const light = rng() > 0.5;
    g.rect(x + rng() * w, y + rng() * h, 1 + rng() * 1.8, 1 + rng() * 1.2).fill({
      color: light ? 0xffffff : 0x3a2a1a,
      alpha: 0.08 + rng() * 0.1,
    });
  }
}

/**
 * Roof tiles on a sloped face: horizontal rows with staggered joints.
 * The face runs from the row at `yA` (spanning xlA..xrA) to the row at `yB` (xlB..xrB).
 */
export function roofTiles(
  g: Graphics,
  yA: number,
  xlA: number,
  xrA: number,
  yB: number,
  xlB: number,
  xrB: number,
  rowH: number,
  step: number,
  color: number,
  alpha: number,
): void {
  const rows = Math.max(2, Math.round(Math.abs(yB - yA) / rowH));
  for (let r = 0; r < rows; r++) {
    const t0 = r / rows;
    const t1 = (r + 1) / rows;
    const y0 = yA + (yB - yA) * t0;
    const y1 = yA + (yB - yA) * t1;
    const xl0 = xlA + (xlB - xlA) * t0;
    const xr0 = xrA + (xrB - xrA) * t0;
    if (r > 0) g.moveTo(xl0, y0).lineTo(xr0, y0);
    const offset = (r % 2) * (step / 2);
    for (let x = xl0 + offset + step / 2; x < xr0 - 2; x += step) g.moveTo(x, y0).lineTo(x, y1);
  }
  g.stroke({ width: 1.1, color, alpha });
}
