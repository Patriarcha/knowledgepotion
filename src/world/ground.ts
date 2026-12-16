import { CanvasSource, Sprite, Texture, TilingSprite } from 'pixi.js';
import { mulberry32 } from '../util';

// The ground is painted once, at start-up, onto small canvases:
//  1. a seamless grass tile (blades, speckles, soft blotches) that repeats over the map,
//  2. a low-resolution "patches" layer (lighter and drier meadows, damp dark spots and a
//     darker forest edge) that is stretched smoothly over the whole map to hide the repeat.

const TILE_PX = 512; // pixels in the grass canvas...
const TILE_WORLD = 256; // ...covering this many world units (2x detail)

export function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

export function textureFrom(canvas: HTMLCanvasElement, options: { mipmaps?: boolean; repeat?: boolean } = {}): Texture {
  const source = new CanvasSource({
    resource: canvas,
    scaleMode: 'linear',
    autoGenerateMipmaps: options.mipmaps ?? false,
    addressMode: options.repeat ? 'repeat' : 'clamp-to-edge',
  });
  return new Texture({ source });
}

export function rgba(hex: number, a: number): string {
  return `rgba(${(hex >> 16) & 255},${(hex >> 8) & 255},${hex & 255},${a})`;
}

function grassTile(): Texture {
  const rng = mulberry32(11);
  const [canvas, ctx] = makeCanvas(TILE_PX, TILE_PX);
  ctx.fillStyle = '#5da33a';
  ctx.fillRect(0, 0, TILE_PX, TILE_PX);

  // Draw a shape at its position and at the wrapped positions, so the tile repeats without seams.
  const wrapped = (x: number, y: number, reach: number, draw: (x: number, y: number) => void): void => {
    for (const dx of [-TILE_PX, 0, TILE_PX]) {
      for (const dy of [-TILE_PX, 0, TILE_PX]) {
        const px = x + dx;
        const py = y + dy;
        if (px + reach < 0 || px - reach > TILE_PX || py + reach < 0 || py - reach > TILE_PX) continue;
        draw(px, py);
      }
    }
  };

  // Soft light and dark blotches.
  const blobs: [number, number][] = [
    [0x8ccb55, 0.2],
    [0x3b8531, 0.22],
  ];
  for (const [color, alpha] of blobs) {
    for (let i = 0; i < 46; i++) {
      const x = rng() * TILE_PX;
      const y = rng() * TILE_PX;
      const r = 40 + rng() * 80;
      wrapped(x, y, r, (px, py) => {
        const g = ctx.createRadialGradient(px, py, 0, px, py, r);
        g.addColorStop(0, rgba(color, alpha));
        g.addColorStop(1, rgba(color, 0));
        ctx.fillStyle = g;
        ctx.fillRect(px - r, py - r, r * 2, r * 2);
      });
    }
  }

  // Grass blades, leaning slightly: darker ones first, lighter ones on top.
  const palette = [0x3d7d2b, 0x4c9633, 0x5fae3b, 0x7cc447, 0x93d658];
  ctx.lineCap = 'round';
  for (let i = 0; i < 3400; i++) {
    const x = rng() * TILE_PX;
    const y = rng() * TILE_PX;
    const len = 7 + rng() * 11;
    const lean = (rng() - 0.5) * 1.1;
    const color = palette[Math.floor(rng() * palette.length)];
    const width = 1.3 + rng() * 1.5;
    const alpha = 0.5 + rng() * 0.45;
    wrapped(x, y, len, (px, py) => {
      ctx.strokeStyle = rgba(color, alpha);
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.quadraticCurveTo(px + lean * len * 0.3, py - len * 0.6, px + lean * len, py - len);
      ctx.stroke();
    });
  }

  // Fine speckle.
  for (let i = 0; i < 1800; i++) {
    const x = rng() * TILE_PX;
    const y = rng() * TILE_PX;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,170,0.22)' : 'rgba(20,70,30,0.22)';
    ctx.fillRect(x, y, 1.5 + rng() * 1.5, 1.5 + rng() * 1.5);
  }

  return textureFrom(canvas, { mipmaps: true, repeat: true });
}

// Smooth value noise on an integer lattice.
function hash(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export function valueNoise(x: number, y: number, cell: number, seed: number): number {
  const gx = x / cell;
  const gy = y / cell;
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const fx = gx - x0;
  const fy = gy - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = hash(x0, y0, seed);
  const b = hash(x0 + 1, y0, seed);
  const c = hash(x0, y0 + 1, seed);
  const d = hash(x0 + 1, y0 + 1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

function patches(width: number, height: number): Texture {
  const S = 8; // each canvas pixel covers 8x8 world units; stretched smoothly
  const w = Math.ceil(width / S);
  const h = Math.ceil(height / S);
  const [canvas, ctx] = makeCanvas(w, h);
  const img = ctx.createImageData(w, h);

  // "over" blend of a colour onto the pixel accumulated so far (straight alpha).
  const over = (acc: number[], r: number, g: number, b: number, a: number): void => {
    if (a <= 0) return;
    const outA = a + acc[3] * (1 - a);
    for (let i = 0; i < 3; i++) {
      const src = i === 0 ? r : i === 1 ? g : b;
      acc[i] = (src * a + acc[i] * acc[3] * (1 - a)) / outA;
    }
    acc[3] = outA;
  };

  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const x = px * S;
      const y = py * S;
      const n = valueNoise(px, py, 22, 1) * 0.55 + valueNoise(px, py, 9, 2) * 0.3 + valueNoise(px, py, 4, 3) * 0.15;
      const dry = valueNoise(px, py, 30, 4);
      const acc = [0, 0, 0, 0];

      if (n > 0.55) over(acc, 160, 214, 80, Math.min(0.5, (n - 0.55) * 1.7)); // sunny, lighter meadow
      if (n < 0.45) over(acc, 22, 86, 60, Math.min(0.55, (0.45 - n) * 1.9)); // damp, darker ground
      if (dry > 0.66) over(acc, 200, 196, 80, Math.min(0.3, (dry - 0.66) * 1.2)); // drier, yellower grass

      // Darker, denser green toward the forest edge.
      const edge = Math.min(x, y, width - x, height - y);
      const vignette = Math.pow(Math.max(0, 1 - edge / 240), 1.5);
      over(acc, 16, 58, 26, vignette * 0.6);

      const i = (py * w + px) * 4;
      img.data[i] = acc[0];
      img.data[i + 1] = acc[1];
      img.data[i + 2] = acc[2];
      img.data[i + 3] = acc[3] * 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return textureFrom(canvas);
}

/** The painted ground for a world of the given size. */
export function createGroundLayers(width: number, height: number): (TilingSprite | Sprite)[] {
  const grass = new TilingSprite({ texture: grassTile(), width, height });
  grass.tileScale.set(TILE_WORLD / TILE_PX);

  const overlay = new Sprite(patches(width, height));
  overlay.width = width;
  overlay.height = height;
  return [grass, overlay];
}
