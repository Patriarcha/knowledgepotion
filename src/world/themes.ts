import { Container, Graphics, Rectangle, Sprite, TilingSprite } from 'pixi.js';
import type { GroundTheme } from '../types';
import { mulberry32 } from '../util';
import { makeCanvas, textureFrom, valueNoise } from './ground';

// Grounds for the realms that are not a meadow. Like the meadow, everything is
// painted in code at start-up. Each ground may animate a little (twinkling stars,
// drifting vesicles, rippling waves) through the `animate` function it returns.

export interface ThemedGround {
  ground: Container;
  animate: (time: number) => void;
}

type Rgb = [number, number, number];
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** A smooth, low-resolution colour field stretched over the whole world. */
function paint(width: number, height: number, step: number, f: (px: number, py: number, x: number, y: number) => Rgb): Sprite {
  const w = Math.ceil(width / step);
  const h = Math.ceil(height / step);
  const [canvas, ctx] = makeCanvas(w, h);
  const img = ctx.createImageData(w, h);
  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const [r, g, b] = f(px, py, px * step, py * step);
      const i = (py * w + px) * 4;
      img.data[i] = r;
      img.data[i + 1] = g;
      img.data[i + 2] = b;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const sprite = new Sprite(textureFrom(canvas));
  sprite.width = width;
  sprite.height = height;
  return sprite;
}

const fbm = (px: number, py: number, cell: number, seed: number): number =>
  valueNoise(px, py, cell, seed) * 0.6 + valueNoise(px, py, cell * 0.4, seed + 1) * 0.4;

// --- Cosmos: nebulae, stars and faint orbits ----------------------------------

function space(width: number, height: number): ThemedGround {
  const ground = new Container();
  ground.addChild(
    paint(width, height, 8, (px, py) => {
      let c: Rgb = [6, 9, 28];
      c = mix(c, [98, 52, 172], Math.min(0.75, Math.max(0, fbm(px, py, 40, 5) - 0.5) * 2.2));
      c = mix(c, [30, 124, 164], Math.min(0.6, Math.max(0, fbm(px, py, 50, 7) - 0.55) * 2.4));
      return c;
    }),
  );

  // Orbits around the middle of the garden.
  const orbits = new Graphics();
  for (let i = 1; i <= 6; i++) orbits.ellipse(width / 2, height / 2, i * 150, i * 95).stroke({ width: 1.5, color: 0xaab4ff, alpha: 0.1 });
  ground.addChild(orbits);

  // Stars in four groups that twinkle out of step.
  const rng = mulberry32(5);
  const groups = [0, 1, 2, 3].map(() => new Graphics());
  const colors = [0xffffff, 0xcfe0ff, 0xfff0c8, 0xffd6e0];
  for (let i = 0; i < Math.round((width * height) / 1500); i++) {
    const g = groups[i % 4];
    g.circle(rng() * width, rng() * height, 0.7 + rng() * 1.5).fill({ color: colors[Math.floor(rng() * 4)], alpha: 0.5 + rng() * 0.5 });
  }
  for (let i = 0; i < 40; i++) {
    const g = groups[i % 4];
    const x = rng() * width;
    const y = rng() * height;
    const r = 5 + rng() * 6;
    g.moveTo(x - r, y).lineTo(x + r, y).moveTo(x, y - r).lineTo(x, y + r).stroke({ width: 1, color: 0xffffff, alpha: 0.7 });
    g.circle(x, y, 1.8).fill(0xffffff);
  }
  ground.addChild(...groups);

  return {
    ground,
    animate: (t) => groups.forEach((g, i) => (g.alpha = 0.7 + 0.3 * Math.sin(t * (0.9 + i * 0.35) + i * 2))),
  };
}

// --- Physics: a blueprint with rippling waves ------------------------------------

function lab(width: number, height: number): ThemedGround {
  const ground = new Container();

  // A seamless grid tile: fine lines every 32 units, strong lines every 128.
  const PX = 512;
  const [canvas, ctx] = makeCanvas(PX, PX);
  ctx.fillStyle = '#123f78';
  ctx.fillRect(0, 0, PX, PX);
  const line = (pos: number, strong: boolean): void => {
    ctx.fillStyle = strong ? 'rgba(170,215,255,0.36)' : 'rgba(150,200,255,0.14)';
    ctx.fillRect(pos, 0, strong ? 2.5 : 1.5, PX);
    ctx.fillRect(0, pos, PX, strong ? 2.5 : 1.5);
  };
  for (let p = 0; p < PX; p += 64) line(p, p % 256 === 0);
  const grid = new TilingSprite({ texture: textureFrom(canvas, { mipmaps: true, repeat: true }), width, height });
  grid.tileScale.set(0.5);
  ground.addChild(grid);

  // Dark edges (multiplied over the grid).
  const shade = paint(width, height, 10, (px, py, x, y) => {
    const edge = Math.min(x, y, width - x, height - y);
    const vignette = Math.pow(Math.max(0, 1 - edge / 260), 1.4);
    const n = Math.max(0, fbm(px, py, 24, 9) - 0.55) * 0.35;
    return mix(mix([255, 255, 255], [8, 24, 56], vignette * 0.75), [255, 255, 255], n);
  });
  shade.blendMode = 'multiply';
  ground.addChild(shade);

  // Faint sine waves across the sheet.
  const waves = new Graphics();
  for (const [y0, amp, wl] of [[300, 40, 260], [620, 60, 340], [940, 34, 220]] as const) {
    waves.moveTo(0, y0);
    for (let x = 0; x <= width; x += 12) waves.lineTo(x, y0 + Math.sin((x / wl) * Math.PI * 2) * amp);
    waves.stroke({ width: 2, color: 0xbfe0ff, alpha: 0.16 });
  }
  ground.addChild(waves);

  // Ripples spreading from three sources.
  const ripples = new Graphics();
  ground.addChild(ripples);
  const sources: [number, number][] = [[width * 0.2, height * 0.3], [width * 0.82, height * 0.25], [width * 0.5, height * 0.9]];

  return {
    ground,
    animate: (t) => {
      ripples.clear();
      for (const [x, y] of sources) {
        for (let k = 0; k < 5; k++) {
          const r = (t * 36 + k * 52) % 260;
          ripples.circle(x, y, r).stroke({ width: 2, color: 0xcfe8ff, alpha: 0.28 * (1 - r / 260) });
        }
      }
    },
  };
}

// --- Biology: the inside of a cell -----------------------------------------------

function cell(width: number, height: number): ThemedGround {
  const ground = new Container();
  ground.addChild(
    paint(width, height, 8, (px, py, x, y) => {
      const n = fbm(px, py, 36, 11);
      let c: Rgb = [112, 200, 184];
      c = mix(c, [66, 150, 152], Math.min(0.7, Math.max(0, 0.5 - n) * 2.4));
      c = mix(c, [206, 238, 214], Math.min(0.55, Math.max(0, n - 0.52) * 2));
      // The membrane: darker and bluer near the edge, with a pale rim just inside it.
      const edge = Math.min(x, y, width - x, height - y);
      c = mix(c, [28, 100, 116], Math.pow(Math.max(0, 1 - edge / 200), 1.6) * 0.85);
      c = mix(c, [235, 250, 235], Math.max(0, 1 - Math.abs(edge - 150) / 22) * 0.3);
      return c;
    }),
  );

  const rng = mulberry32(3);
  const fibres = new Graphics();
  for (let i = 0; i < 26; i++) {
    const x = rng() * width;
    const y = rng() * height;
    fibres
      .moveTo(x, y)
      .bezierCurveTo(x + (rng() - 0.5) * 300, y + (rng() - 0.5) * 300, x + (rng() - 0.5) * 400, y + (rng() - 0.5) * 400, x + (rng() - 0.5) * 500, y + (rng() - 0.5) * 500)
      .stroke({ width: 2 + rng() * 2, color: 0xe9fff3, alpha: 0.12 });
  }
  ground.addChild(fibres);

  const granules = new Graphics();
  for (let i = 0; i < Math.round((width * height) / 1800); i++) {
    granules.circle(rng() * width, rng() * height, 1 + rng() * 2.4).fill({ color: rng() > 0.5 ? 0xf4fff4 : 0x2f7f84, alpha: 0.35 });
  }
  ground.addChild(granules);

  // Vesicles that drift slowly.
  const vesicles = new Graphics();
  ground.addChild(vesicles);
  const drift = Array.from({ length: 34 }, () => ({ x: rng() * width, y: rng() * height, r: 8 + rng() * 18, p: rng() * 6.28, s: 0.1 + rng() * 0.25 }));

  return {
    ground,
    animate: (t) => {
      vesicles.clear();
      for (const v of drift) {
        const x = v.x + Math.sin(t * v.s + v.p) * 40;
        const y = v.y + Math.cos(t * v.s * 0.8 + v.p) * 30;
        vesicles.circle(x, y, v.r).fill({ color: 0xffffff, alpha: 0.1 }).stroke({ width: 1.5, color: 0xffffff, alpha: 0.35 });
        vesicles.circle(x - v.r * 0.3, y - v.r * 0.3, v.r * 0.25).fill({ color: 0xffffff, alpha: 0.5 });
      }
    },
  };
}

export function createThemedGround(theme: Exclude<GroundTheme, 'meadow'>, width: number, height: number): ThemedGround {
  const t = theme === 'space' ? space(width, height) : theme === 'lab' ? lab(width, height) : cell(width, height);
  t.ground.hitArea = new Rectangle(0, 0, width, height);
  return t;
}
