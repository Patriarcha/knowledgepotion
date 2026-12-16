import { Graphics } from 'pixi.js';
import type { Cargo } from '../types';

/** The small tag above a villager's head. */
export const CARGO_LABEL: Record<Cargo, string> = {
  request: 'request',
  data: 'response',
  cpu: 'CPU time',
  resources: 'resources',
  event: 'event',
  ack: 'received',
  tx: 'transaction',
  block: 'block',
  coin: 'payment',
  usage: 'usage',
  example: 'example',
  verdict: 'verdict',
  answer: 'answer',
  light: 'sunlight',
  payload: 'payload',
  sample: 'sample',
  signal: 'signal',
  gas: 'gas',
  element: 'elements',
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
      // A finished stone block: the response.
      g.poly([-10, -3, -6, -9, 10, -9, 10, 7, -10, 7]).fill(0xcfcabb).stroke({ width: 1.8, color: 0x5a5648 });
      g.poly([-10, -3, -6, -9, 10, -9, 6, -3]).fill(0xe9e6da).stroke({ width: 1.2, color: 0x5a5648 });
      g.moveTo(-3, 1).lineTo(5, 1).moveTo(-5, 4).lineTo(2, 4).stroke({ width: 1, color: 0x8a8678 });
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
    case 'event':
      // A sealed envelope with a blue-and-gold seal: "something happened".
      g.roundRect(-10, -7, 20, 14, 2).fill(0xfdf6e3).stroke({ width: 1.8, color: 0x6a5a3a });
      g.moveTo(-10, -7).lineTo(0, 1).lineTo(10, -7).stroke({ width: 1.4, color: 0x6a5a3a });
      g.circle(0, 1, 3.6).fill(0x2f6fb5).stroke({ width: 1, color: 0xe8c15a });
      break;
    case 'ack':
      // A small slip with a green tick: "received".
      g.roundRect(-8, -8, 16, 16, 2.5).fill(0xf4fbe9).stroke({ width: 1.8, color: 0x4a7a3a });
      g.moveTo(-4, 0).lineTo(-1, 3.5).lineTo(5, -4).stroke({ width: 2.4, color: 0x2f8f3a, cap: 'round', join: 'round' });
      break;
    case 'tx':
      // A signed note with a coin: "Alice pays Bob".
      g.roundRect(-10, -8, 20, 16, 2).fill(0xfff4d6).stroke({ width: 1.8, color: 0x7a5a30 });
      g.circle(-3, -1, 4).fill(0xe8c15a).stroke({ width: 1.2, color: 0x7a5a1f });
      g.moveTo(1, 4).quadraticCurveTo(4, 0, 6, 4).quadraticCurveTo(7, 6, 9, 3).stroke({ width: 1.3, color: 0x2f6fb5 });
      break;
    case 'block':
      // A sealed ledger page-book with a chain link: a block.
      g.roundRect(-10, -7, 20, 15, 2).fill(0x3aa59a).stroke({ width: 1.8, color: 0x1f5f58 });
      g.rect(-7, -4, 14, 3).fill(0xdff5f1);
      g.rect(-7, 1, 9, 3).fill(0xdff5f1);
      g.circle(6, 4, 3).fill(0xc0392b).stroke({ width: 1, color: 0x5c1d12 });
      g.roundRect(-5, -13, 10, 6, 3).stroke({ width: 1.8, color: 0x6a7a80 });
      break;
    case 'coin':
      // A gold coin: payment.
      g.circle(0, 0, 9).fill(0xe8c15a).stroke({ width: 1.8, color: 0x7a5a1f });
      g.circle(0, 0, 5.5).stroke({ width: 1.3, color: 0xb88a2a });
      g.moveTo(-2, 3).lineTo(0, -3).lineTo(2, 3).stroke({ width: 1.3, color: 0xb88a2a });
      break;
    case 'usage':
      // A tally board: how much was used.
      g.roundRect(-10, -9, 20, 18, 2).fill(0xd9b87a).stroke({ width: 1.8, color: 0x6b4a2a });
      for (const x of [-6, -2, 2, 6]) g.moveTo(x, -5).lineTo(x, 3).stroke({ width: 1.5, color: 0x3d2a18 });
      g.moveTo(-8, 4).lineTo(8, -4).stroke({ width: 1.3, color: 0x3d2a18 });
      break;
    case 'example':
      // A card with a picture and its name: one training example.
      g.roundRect(-9, -10, 18, 20, 2).fill(0xfff4d6).stroke({ width: 1.8, color: 0x7a5a30 });
      g.rect(-6, -7, 12, 9).fill(0x9ed0ee).stroke({ width: 1, color: 0x4a7a9a });
      g.circle(-2, -3.5, 1.8).fill(0xf0c84a);
      g.poly([-6, 2, -1, -3, 2, 0, 4, -1, 6, 2]).fill(0x5fae54);
      g.moveTo(-5, 6).lineTo(5, 6).stroke({ width: 1.3, color: 0x9a8a6a });
      break;
    case 'verdict':
      // A graded slip: a red cross and a green tick.
      g.roundRect(-10, -8, 20, 16, 2).fill(0xfff4d6).stroke({ width: 1.8, color: 0x7a5a30 });
      g.moveTo(-7, -2).lineTo(-3, -5).moveTo(-7, -5).lineTo(-3, -2).stroke({ width: 1.6, color: 0xc0392b });
      g.moveTo(1, 2).lineTo(3.5, 5).lineTo(8, -3).stroke({ width: 1.8, color: 0x3f8f4a });
      break;
    case 'answer':
      // A glowing scroll: the model's answer.
      g.roundRect(-9, -8, 18, 16, 3).fill(0xe8f4ff).stroke({ width: 1.8, color: 0x3b6ea5 });
      g.circle(0, 0, 4).fill(0x5aa7e8).stroke({ width: 1, color: 0x1f4f85 });
      g.circle(0, 0, 1.6).fill(0xffffff);
      g.moveTo(-6, -5).lineTo(6, -5).moveTo(-6, 5).lineTo(6, 5).stroke({ width: 1, color: 0x7aa7d0 });
      break;
    case 'light':
      // A bright ball of light with rays.
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        g.moveTo(Math.cos(a) * 6, Math.sin(a) * 6).lineTo(Math.cos(a) * 11, Math.sin(a) * 11);
      }
      g.stroke({ width: 1.6, color: 0xffd23a });
      g.circle(0, 0, 6).fill(0xfff0a0).stroke({ width: 1.6, color: 0xe8a820 });
      break;
    case 'payload':
      // A cargo crate with a small solar panel: the thing being launched.
      g.roundRect(-9, -7, 18, 15, 2).fill(0xc9ced4).stroke({ width: 1.8, color: 0x4a5058 });
      g.rect(-6, -4, 12, 4).fill(0x3b6ea5).stroke({ width: 1, color: 0x1f3f65 });
      g.moveTo(-9, 3).lineTo(9, 3).stroke({ width: 1, color: 0x4a5058 });
      g.rect(-2, -12, 4, 5).fill(0xe8c15a).stroke({ width: 1, color: 0x7a5a1f });
      break;
    case 'sample':
      // A rock in a sealed jar.
      g.roundRect(-8, -9, 16, 18, 4).fill({ color: 0xdff0f5, alpha: 0.7 }).stroke({ width: 1.8, color: 0x5a7a88 });
      g.rect(-6, -12, 12, 4).fill(0x9a6a3a).stroke({ width: 1.2, color: 0x4a3220 });
      g.poly([-5, 5, -4, -1, 1, -3, 6, 1, 4, 6]).fill(0xb5603a).stroke({ width: 1, color: 0x5a2a14 });
      break;
    case 'signal':
      // Radio waves from a small dish.
      g.moveTo(-9, 6).quadraticCurveTo(-9, -4, 1, -4).lineTo(1, 6).fill(0xdcdfe4).stroke({ width: 1.6, color: 0x4a5058 });
      for (const r of [6, 10, 14]) g.arc(1, 0, r, -0.9, 0.9).stroke({ width: 1.5, color: 0x5aa7e8 });
      break;
    case 'gas':
      // A swirl of glowing gas.
      g.circle(-3, 2, 6).fill({ color: 0xd45a9a, alpha: 0.85 });
      g.circle(4, -2, 6).fill({ color: 0x8a5ad0, alpha: 0.85 });
      g.circle(0, 5, 5).fill({ color: 0x5a8ae0, alpha: 0.8 });
      g.circle(-2, -4, 4).fill({ color: 0xffd0ea, alpha: 0.7 });
      g.moveTo(-8, 0).quadraticCurveTo(-2, -9, 8, -3).stroke({ width: 1.2, color: 0xffffff, alpha: 0.7 });
      break;
    case 'element':
      // A tiny atom: the heavy elements a star leaves behind.
      g.ellipse(0, 0, 11, 4.5).stroke({ width: 1.3, color: 0x5a7aa8 });
      g.ellipse(0, 0, 11, 4.5).stroke({ width: 1.3, color: 0x5a7aa8 });
      g.circle(0, 0, 4).fill(0xf0c84a).stroke({ width: 1.3, color: 0x8a6a10 });
      g.circle(10, 0, 2).fill(0x7ec8ff);
      g.circle(-6, 4, 2).fill(0x7ec8ff);
  }
  return g;
}
