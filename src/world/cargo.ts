import { Graphics } from 'pixi.js';
import type { Cargo } from '../types';

/** The small tag above a villager's head. */
export const CARGO_LABEL: Record<Cargo, string> = {
  request: 'request',
  data: 'response',
  cpu: 'CPU time',
  resources: 'resources',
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
    case 'cpu':
      // An hourglass: a slice of working time.
      g.poly([-6, -7, 6, -7, 0, 0]).fill(0xcfe8f5).stroke({ width: 1.2, color: 0x5a7d90 });
      g.poly([0, 0, 6, 7, -6, 7]).fill(0xcfe8f5).stroke({ width: 1.2, color: 0x5a7d90 });
      g.poly([-4, -7, 4, -7, 0, -3]).fill(0xe3c15a);
      g.poly([-4, 7, 4, 7, 0, 3]).fill(0xe3c15a);
      g.rect(-8, -10, 16, 3).fill(0x7a4a24).stroke({ width: 1, color: 0x3d2310 });
      g.rect(-8, 7, 16, 3).fill(0x7a4a24).stroke({ width: 1, color: 0x3d2310 });
      break;
    case 'resources':
      // A small stack of bricks: raw material.
      for (const [x, y] of [[-9, 3], [1, 3], [-4, -3]]) {
        g.rect(x, y, 9, 5).fill(0xb5533c).stroke({ width: 1.2, color: 0x6b2a1d });
      }
      break;
  }
  return g;
}
