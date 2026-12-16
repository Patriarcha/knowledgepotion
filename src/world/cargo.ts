import { Graphics } from 'pixi.js';
import type { Cargo } from '../types';

/** The small tag above a villager's head. */
export const CARGO_LABEL: Record<Cargo, string> = {
  request: 'request',
  data: 'response',
};

/** What the villager holds. Drawn around (0, 0) = the middle of the item. */
export function drawCargo(kind: Cargo): Graphics {
  const g = new Graphics();
  switch (kind) {
    case 'request':
      // A rolled-up order with a red seal.
      g.roundRect(-9, -7, 18, 14, 3).fill(0xfff4d6).stroke({ width: 1.8, color: 0x7a5a30 });
      g.moveTo(-5, -3).lineTo(5, -3).moveTo(-5, 1).lineTo(2, 1).stroke({ width: 1, color: 0x9a8a6a });
      g.circle(5, 5, 3).fill(0xc0392b);
      break;
    case 'data':
      // A sack of grain.
      g.ellipse(0, 1, 10, 9).fill(0xe3c15a).stroke({ width: 1.8, color: 0x7a5a1f });
      g.rect(-3.5, -10, 7, 5).fill(0xb89a55).stroke({ width: 1.2, color: 0x7a5a1f });
      for (const [x, y] of [[-3, 0], [3, 3], [1, -2]]) g.circle(x, y, 1.1).fill(0xfff2b8);
      break;
  }
  return g;
}
