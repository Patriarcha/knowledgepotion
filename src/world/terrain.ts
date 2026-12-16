import { Container, Graphics } from 'pixi.js';
import type { Point } from '../types';
import { distToPolyline, mulberry32 } from '../util';

export interface Ellipse {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

export interface TerrainOptions {
  width: number;
  height: number;
  roads: Point[][];
  /** Areas where no trees may grow (buildings, pond). */
  keepClear: Ellipse[];
}

const GRASS = [0x5ea03a, 0x67aa40, 0x589837, 0x70b446, 0x62a53c];
const TILE = 32;

function inEllipse(p: Point, e: Ellipse): boolean {
  const dx = (p.x - e.x) / e.rx;
  const dy = (p.y - e.y) / e.ry;
  return dx * dx + dy * dy < 1;
}

export const POND: Ellipse = { x: 1010, y: 175, rx: 120, ry: 62 };

function drawGround(width: number, height: number, rng: () => number): Graphics {
  const g = new Graphics();

  // Grass tiles with soft large-scale variation plus per-tile noise.
  for (let ty = 0; ty < Math.ceil(height / TILE); ty++) {
    for (let tx = 0; tx < Math.ceil(width / TILE); tx++) {
      const wave = Math.sin(tx * 0.35) + Math.cos(ty * 0.45) + Math.sin((tx + ty) * 0.2);
      const idx = Math.floor((((wave + 3) / 6) * 0.6 + rng() * 0.4) * GRASS.length);
      g.rect(tx * TILE, ty * TILE, TILE + 1, TILE + 1).fill(GRASS[Math.min(idx, GRASS.length - 1)]);
    }
  }

  // Grass tufts.
  for (let i = 0; i < 260; i++) {
    const x = rng() * width;
    const y = rng() * height;
    g.moveTo(x - 3, y)
      .lineTo(x, y - 6)
      .lineTo(x + 3, y)
      .stroke({ width: 1.5, color: 0x3f7f2c, alpha: 0.7, join: 'round', cap: 'round' });
  }

  // Flowers.
  const flowerColors = [0xffffff, 0xffe14d, 0xff8fb1, 0xb69bff];
  for (let i = 0; i < 70; i++) {
    const x = rng() * width;
    const y = rng() * height;
    g.circle(x, y, 2.4).fill(flowerColors[Math.floor(rng() * flowerColors.length)]);
    g.circle(x, y, 0.9).fill(0xf0a020);
  }

  // Pond: sand rim, water, highlight, ripples.
  g.ellipse(POND.x, POND.y + 4, POND.rx + 12, POND.ry + 10).fill(0xd9c48b);
  g.ellipse(POND.x, POND.y, POND.rx, POND.ry).fill(0x3a86c8).stroke({ width: 3, color: 0x2a679e });
  g.ellipse(POND.x - 16, POND.y - 12, POND.rx * 0.62, POND.ry * 0.5).fill({ color: 0x74b8ea, alpha: 0.55 });
  for (let i = 0; i < 4; i++) {
    const rx = POND.x - 60 + i * 38;
    const ry = POND.y + 8 + (i % 2) * 16;
    g.ellipse(rx, ry, 14, 4).stroke({ width: 1.5, color: 0xbfe3fa, alpha: 0.8 });
  }

  return g;
}

function drawTree(scale: number, variant: number): Container {
  const c = new Container();
  const g = new Graphics();
  const dark = 0x1f5a22;
  const greens = variant % 2 === 0 ? [0x2f7a2f, 0x37862f, 0x4aa13a] : [0x2b7430, 0x33812f, 0x45993a];

  g.ellipse(7, 2, 24, 8).fill({ color: 0x000000, alpha: 0.22 });
  g.rect(-4, -24, 8, 24).fill(0x6b4a2b).stroke({ width: 1.5, color: 0x3d2914 });

  const blobs: [number, number, number, number][] = [
    [-15, -36, 19, 0],
    [15, -36, 19, 0],
    [0, -48, 25, 1],
    [-6, -56, 13, 2],
  ];
  for (const [x, y, r] of blobs) g.circle(x, y, r + 2.5).fill(dark);
  for (const [x, y, r, shade] of blobs) g.circle(x, y, r).fill(greens[shade]);

  c.addChild(g);
  c.scale.set(scale);
  return c;
}

export function createTerrain(opts: TerrainOptions): { ground: Container; props: Container[] } {
  const rng = mulberry32(7);
  const ground = new Container();
  ground.addChild(drawGround(opts.width, opts.height, rng));

  const clear = [...opts.keepClear, { ...POND, rx: POND.rx + 40, ry: POND.ry + 45 }];
  const props: Container[] = [];
  const placed: Point[] = [];

  const tryPlace = (x: number, y: number, minDist = 52): void => {
    const p = { x, y };
    if (opts.roads.some((r) => distToPolyline(p, r) < 80)) return;
    if (clear.some((e) => inEllipse(p, e))) return;
    if (placed.some((q) => Math.hypot(q.x - x, q.y - y) < minDist)) return;
    placed.push(p);
    const t = drawTree(0.8 + rng() * 0.45, placed.length);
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
  for (let i = 0; i < 60; i++) {
    tryPlace(110 + rng() * (opts.width - 220), 120 + rng() * (opts.height - 240), 110);
  }

  return { ground, props };
}
