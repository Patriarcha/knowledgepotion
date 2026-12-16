import { Container, Graphics, Rectangle } from 'pixi.js';
import { createGroundLayers } from './ground';
import { createThemedGround } from './themes';
import type { GroundTheme, Point, Pond } from '../types';
import { distToPolyline, mulberry32 } from '../util';

export interface Ellipse {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

export interface TerrainOptions {
  theme: GroundTheme;
  width: number;
  height: number;
  ponds: Pond[];
  roads: Point[][];
  /** Areas where no trees may grow (buildings, pond). */
  keepClear: Ellipse[];
}

function inEllipse(p: Point, e: Ellipse): boolean {
  const dx = (p.x - e.x) / e.rx;
  const dy = (p.y - e.y) / e.ry;
  return dx * dx + dy * dy < 1;
}

/** Small details on top of the painted ground: grass clumps, flowers and ponds. */
function drawDetails(width: number, height: number, ponds: Pond[], rng: () => number): Graphics {
  const area = width * height;
  const g = new Graphics();

  // Grass clumps: a small fan of blades, dark then light.
  for (let i = 0; i < Math.round(area / 5200); i++) {
    const x = rng() * width;
    const y = rng() * height;
    const blades = 3 + Math.floor(rng() * 3);
    for (const [color, shift] of [[0x2f6e27, 1], [0x6dbb3f, 0]] as const) {
      for (let k = 0; k < blades; k++) {
        const a = (k - (blades - 1) / 2) * 0.35 + (rng() - 0.5) * 0.15;
        const len = 7 + rng() * 6;
        g.moveTo(x + k * 2 + shift, y + shift)
          .quadraticCurveTo(x + k * 2 + a * len * 0.5, y - len * 0.6, x + k * 2 + a * len, y - len)
          .stroke({ width: 1.5, color, alpha: 0.85, cap: 'round' });
      }
    }
  }

  // Flowers with a little leaf.
  const flowerColors = [0xffffff, 0xffe14d, 0xff8fb1, 0xb69bff];
  for (let i = 0; i < Math.round(area / 9000); i++) {
    const x = rng() * width;
    const y = rng() * height;
    g.moveTo(x, y).lineTo(x, y + 4).stroke({ width: 1.2, color: 0x2f6e27 });
    g.ellipse(x + 2.5, y + 3, 2.5, 1.2).fill(0x3f8a30);
    const c = flowerColors[Math.floor(rng() * flowerColors.length)];
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      g.circle(x + Math.cos(a) * 2, y + Math.sin(a) * 2, 1.5).fill(c);
    }
    g.circle(x, y, 1.1).fill(0xf0a020);
  }

  // Ponds: sandy bank, shallow water, deeper centre, light and ripples.
  for (const pond of ponds) {
    const { x, y, rx, ry } = pond;
    g.ellipse(x + 4, y + 8, rx + 16, ry + 14).fill({ color: 0x000000, alpha: 0.18 });
    g.ellipse(x, y + 4, rx + 14, ry + 11).fill(0xcbb77f);
    g.ellipse(x, y + 3, rx + 9, ry + 7).fill(0xe3d19a);
    g.ellipse(x, y, rx + 2, ry + 1).fill(0x6fc3e6).stroke({ width: 2, color: 0x3f8fc0 });
    g.ellipse(x + 3, y + 2, rx * 0.84, ry * 0.8).fill(0x4aa3d8);
    g.ellipse(x + 6, y + 4, rx * 0.6, ry * 0.58).fill(0x3a87c4);
    g.ellipse(x + 8, y + 5, rx * 0.34, ry * 0.32).fill(0x2f72ac);
    g.ellipse(x - rx * 0.3, y - ry * 0.32, rx * 0.42, ry * 0.2).fill({ color: 0xffffff, alpha: 0.28 });
    for (let i = 0; i < 5; i++) {
      const rxp = x - rx * 0.55 + i * rx * 0.28;
      const ryp = y + ry * 0.05 + (i % 2) * ry * 0.3;
      g.ellipse(rxp, ryp, 13, 3.6).stroke({ width: 1.4, color: 0xd5eefb, alpha: 0.75 });
    }
    // Reeds at the bank.
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (0.05 + i * 0.13);
      const bx = x + Math.cos(a) * (rx + 6);
      const by = y + Math.sin(a) * (ry + 5);
      g.moveTo(bx, by).lineTo(bx - 1, by - 14).stroke({ width: 1.6, color: 0x4f8a2e });
      g.ellipse(bx - 1, by - 16, 1.8, 4).fill(0x7a5230);
    }
  }

  return g;
}

/** A tree seen from above-front, lit from the upper left. `kind` picks oak or pine. */
function drawTree(scale: number, variant: number): Container {
  const c = new Container();
  const g = new Graphics();
  const pine = variant % 4 === 3;

  g.ellipse(9, 3, pine ? 22 : 28, 9).fill({ color: 0x08240e, alpha: 0.3 });
  g.poly([-5, 0, 5, 0, 4, -26, -4, -26]).fill(0x6b4a2b).stroke({ width: 1.5, color: 0x3d2914 });
  g.poly([1, 0, 5, 0, 4, -26, 1, -26]).fill({ color: 0x000000, alpha: 0.25 });

  if (pine) {
    // Three stacked tiers, each lit on the left and shaded on the right.
    const tiers: [number, number, number][] = [[-14, 30, 34], [-34, 25, 32], [-54, 19, 30]];
    for (const [y, half, h] of tiers) {
      g.poly([-half - 2.5, y + 2, half + 2.5, y + 2, 0, y - h - 2.5]).fill(0x14461f);
      g.poly([-half, y, half, y, 0, y - h]).fill(0x25692c);
      g.poly([0, y - h, half, y, 2, y]).fill({ color: 0x0b2d12, alpha: 0.35 });
      g.poly([-half, y, -half * 0.35, y, 0, y - h]).fill({ color: 0x59b44a, alpha: 0.55 });
    }
  } else {
    const greens = variant % 2 === 0 ? [0x2c7a2e, 0x3f9a3a, 0x66bd4c] : [0x2a7433, 0x3a9338, 0x5fb44a];
    const blobs: [number, number, number][] = [[-15, -36, 19], [15, -36, 19], [0, -49, 25], [-6, -57, 13]];
    for (const [x, y, r] of blobs) {
      g.circle(x, y, r + 2.5).fill(0x1c5220); // dark rim
      g.circle(x, y, r).fill(greens[0]); // body
      g.circle(x + r * 0.28, y + r * 0.32, r * 0.7).fill({ color: 0x0f3d17, alpha: 0.28 }); // shade, lower right
      g.circle(x - r * 0.14, y - r * 0.18, r * 0.8).fill(greens[1]); // lit
      g.circle(x - r * 0.36, y - r * 0.42, r * 0.42).fill({ color: greens[2], alpha: 0.85 }); // highlight
    }
    // A few leaf dabs catching the light.
    for (let i = 0; i < 9; i++) {
      const a = (i * 2.399 + variant) % (Math.PI * 2);
      const d = 8 + ((i * 7 + variant * 3) % 16);
      g.circle(-8 + Math.cos(a) * d * 0.9, -52 + Math.sin(a) * d * 0.7, 2.2).fill({ color: 0x9bdc6a, alpha: 0.7 });
    }
  }

  c.addChild(g);
  c.scale.set(scale);
  return c;
}

function drawBush(variant: number): Container {
  const c = new Container();
  const g = new Graphics();
  g.ellipse(6, 2, 18, 6).fill({ color: 0x08240e, alpha: 0.28 });
  const blobs: [number, number, number][] = [[-9, -7, 9], [8, -8, 10], [0, -13, 9]];
  for (const [x, y, r] of blobs) {
    g.circle(x, y, r + 1.8).fill(0x1c5220);
    g.circle(x, y, r).fill(0x2f7f31);
    g.circle(x - r * 0.15, y - r * 0.2, r * 0.78).fill(0x48a43f);
    g.circle(x - r * 0.35, y - r * 0.4, r * 0.38).fill({ color: 0x8ad25e, alpha: 0.8 });
  }
  if (variant % 2 === 0) {
    for (const [x, y] of [[-8, -10], [4, -6], [9, -13], [-1, -16]]) g.circle(x, y, 1.9).fill(0xd8403a).circle(x - 0.5, y - 0.5, 0.6).fill(0xffd0c8);
  }
  c.addChild(g);
  return c;
}

function drawRock(variant: number): Container {
  const c = new Container();
  const g = new Graphics();
  const s = 0.8 + (variant % 3) * 0.25;
  g.ellipse(8 * s, 2, 22 * s, 6).fill({ color: 0x08240e, alpha: 0.3 });
  g.poly([-16 * s, 0, -12 * s, -12 * s, -2 * s, -18 * s, 10 * s, -14 * s, 17 * s, -4 * s, 14 * s, 0]).fill(0x908f88).stroke({ width: 1.5, color: 0x4a4944 });
  g.poly([-12 * s, -12 * s, -2 * s, -18 * s, 3 * s, -9 * s, -8 * s, -4 * s]).fill(0xb9b8ae);
  g.poly([3 * s, -9 * s, 10 * s, -14 * s, 17 * s, -4 * s, 14 * s, 0, 4 * s, 0]).fill({ color: 0x2c2b28, alpha: 0.3 });
  g.moveTo(-6 * s, -4 * s).lineTo(-3 * s, -9 * s).stroke({ width: 1, color: 0x5d5c56, alpha: 0.7 });
  c.addChild(g);
  return c;
}

export function createTerrain(opts: TerrainOptions): { ground: Container; props: Container[]; animate?: (time: number) => void } {
  if (opts.theme !== 'meadow') {
    const t = createThemedGround(opts.theme, opts.width, opts.height);
    return { ground: t.ground, props: [], animate: t.animate };
  }
  const rng = mulberry32(7);
  const ground = new Container();
  ground.addChild(...createGroundLayers(opts.width, opts.height));
  ground.addChild(drawDetails(opts.width, opts.height, opts.ponds, rng));
  ground.hitArea = new Rectangle(0, 0, opts.width, opts.height);

  const clear = [...opts.keepClear, ...opts.ponds.map((p) => ({ ...p, rx: p.rx + 40, ry: p.ry + 45 }))];
  const props: Container[] = [];
  const trees: Point[] = [];

  const free = (p: Point, roadGap: number): boolean =>
    !opts.roads.some((r) => distToPolyline(p, r) < roadGap) && !clear.some((e) => inEllipse(p, e));

  const tryPlace = (x: number, y: number, minDist = 52): void => {
    const p = { x, y };
    if (!free(p, 80)) return;
    if (trees.some((q) => Math.hypot(q.x - x, q.y - y) < minDist)) return;
    trees.push(p);
    const t = drawTree(0.8 + rng() * 0.45, trees.length);
    t.position.set(x, y);
    t.zIndex = y;
    props.push(t);
  };

  // Forest edge all around the world.
  for (let x = 10; x < opts.width; x += 64) {
    tryPlace(x + rng() * 24, 24 + rng() * 26);
    tryPlace(x + rng() * 24, opts.height - 8 - rng() * 22);
  }
  for (let y = 90; y < opts.height - 40; y += 76) {
    tryPlace(14 + rng() * 26, y + rng() * 20);
    tryPlace(opts.width - 14 - rng() * 26, y + rng() * 20);
  }
  // A few loose trees inside the clearing.
  const attempts = Math.round((opts.width * opts.height) / 14000);
  for (let i = 0; i < attempts; i++) {
    tryPlace(110 + rng() * (opts.width - 220), 120 + rng() * (opts.height - 240), 110);
  }

  // Bushes and rocks: smaller, so they may sit closer to roads and trees.
  const smalls: Point[] = [];
  const scatter = (count: number, make: (n: number) => Container): void => {
    for (let i = 0; i < count; i++) {
      const p = { x: 40 + rng() * (opts.width - 80), y: 60 + rng() * (opts.height - 100) };
      if (!free(p, 46)) continue;
      if (trees.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 34)) continue;
      if (smalls.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 40)) continue;
      smalls.push(p);
      const o = make(smalls.length);
      o.position.set(p.x, p.y);
      o.zIndex = p.y;
      props.push(o);
    }
  };
  scatter(Math.round((opts.width * opts.height) / 15000), (n) => drawBush(n));
  scatter(Math.round((opts.width * opts.height) / 26000), (n) => drawRock(n));

  return { ground, props };
}
