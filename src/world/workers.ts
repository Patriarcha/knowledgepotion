import { Container, Graphics } from 'pixi.js';
import type { WorkerKind } from '../registry';
import { mulberry32 } from '../util';

// Every profession has its own look: clothes, hat and tool. People of the same profession
// still differ a little: skin, hair, a beard or long hair, chosen from a seed.

const OUTLINE = 0x3b2a18;

type Hat =
  | 'brimmed' | 'flatcap' | 'helmet' | 'hardhat' | 'straw' | 'hood' | 'feather'
  | 'chef' | 'beanie' | 'huntercap' | 'beret' | 'headband';
type Tool =
  | 'chisel' | 'mallet' | 'pickaxe' | 'pitchfork' | 'rod' | 'bow' | 'axe'
  | 'quill' | 'satchel' | 'sledge' | 'book' | 'peel' | 'none';

interface Look {
  /** Shown in the inventory. */
  name: string;
  tunic: number;
  trousers: number;
  apron?: number;
  hat: Hat;
  hatColor: number;
  tool: Tool;
  /** Chance of a beard, 0..1. */
  beard: number;
  smudge?: boolean;
  /** Top of the hat, for the tag above the head. */
  top: number;
}

export const LOOKS: Record<WorkerKind, Look> = {
  citizen: { name: 'Villager', tunic: 0x3b6ea5, trousers: 0x4a3524, hat: 'brimmed', hatColor: 0x7a4a24, tool: 'none', beard: 0.2, top: -47 },
  mason: { name: 'Stonemason', tunic: 0x8c8f94, trousers: 0x5a5048, apron: 0xd8c8a0, hat: 'flatcap', hatColor: 0x6e6a66, tool: 'chisel', beard: 0.5, top: -46 },
  builder: { name: 'Builder', tunic: 0xd9822b, trousers: 0x3d4f6b, hat: 'hardhat', hatColor: 0xf2c230, tool: 'mallet', beard: 0.3, top: -46 },
  courier: { name: 'Courier', tunic: 0xb8352b, trousers: 0x3a3a3a, hat: 'feather', hatColor: 0x2c4a7a, tool: 'satchel', beard: 0, top: -54 },
  miner: { name: 'Miner', tunic: 0x4a4f5c, trousers: 0x2e2a28, hat: 'helmet', hatColor: 0xc9a227, tool: 'pickaxe', beard: 0.6, smudge: true, top: -46 },
  farmer: { name: 'Farmer', tunic: 0xe9dfc0, trousers: 0x4a7a9a, apron: 0x4a7a9a, hat: 'straw', hatColor: 0xe3c96a, tool: 'pitchfork', beard: 0.3, top: -49 },
  clerk: { name: 'Clerk', tunic: 0x6a4a8a, trousers: 0x3a2e4a, hat: 'hood', hatColor: 0x4a3468, tool: 'quill', beard: 0.1, top: -51 },
  baker: { name: 'Baker', tunic: 0xf2efe6, trousers: 0xb5b0a0, apron: 0xffffff, hat: 'chef', hatColor: 0xffffff, tool: 'peel', beard: 0.2, top: -55 },
  fisher: { name: 'Fisher', tunic: 0x2f8fb0, trousers: 0x3d5a40, hat: 'beanie', hatColor: 0x2a5a7a, tool: 'rod', beard: 0.5, top: -49 },
  hunter: { name: 'Hunter', tunic: 0x4f7a3a, trousers: 0x5a4630, hat: 'huntercap', hatColor: 0x365a2a, tool: 'bow', beard: 0.5, top: -54 },
  woodcutter: { name: 'Woodcutter', tunic: 0xa83a2a, trousers: 0x4a3a2a, hat: 'beanie', hatColor: 0x3a3a3a, tool: 'axe', beard: 0.8, top: -49 },
  smith: { name: 'Smith', tunic: 0xb06a3a, trousers: 0x3a3028, apron: 0x3a3028, hat: 'headband', hatColor: 0xc0392b, tool: 'sledge', beard: 0.8, smudge: true, top: -42 },
  librarian: { name: 'Librarian', tunic: 0x3f7a6a, trousers: 0x4a3a30, apron: 0xe9dfc0, hat: 'beret', hatColor: 0x7a2a4a, tool: 'book', beard: 0.2, top: -48 },
};

const SKIN = [0xf7d9bd, 0xf2c9a0, 0xe3b088, 0xc68a5c, 0x8d5a3a, 0x6b4128];
const HAIR = [0x2a2a2a, 0x3a2a1a, 0x6b4a2a, 0xb5772a, 0xd9b86a, 0x8a8a8a];

function shade(color: number, f: number): number {
  const c = (v: number): number => Math.max(0, Math.min(255, Math.round(v * f)));
  return (c((color >> 16) & 255) << 16) | (c((color >> 8) & 255) << 8) | c(color & 255);
}

export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function drawHat(g: Graphics, look: Look): void {
  const c = look.hatColor;
  const stroke = { width: 1.5, color: OUTLINE };
  switch (look.hat) {
    case 'brimmed':
      g.ellipse(0, -39, 10, 4).fill(c).stroke(stroke);
      g.rect(-5, -47, 10, 8).fill(shade(c, 1.15)).stroke(stroke);
      break;
    case 'flatcap':
      g.ellipse(0, -39, 9.5, 4).fill(c).stroke(stroke);
      g.ellipse(0, -41, 7.5, 4.5).fill(shade(c, 1.15)).stroke({ width: 1.2, color: OUTLINE });
      g.ellipse(4.5, -37.5, 6, 2).fill(shade(c, 0.75));
      break;
    case 'helmet':
    case 'hardhat':
      g.ellipse(0, -39, 9.5, 7).fill(c).stroke(stroke);
      g.rect(-10.5, -38, 21, 3).fill(shade(c, 0.78)).stroke({ width: 1.2, color: OUTLINE });
      g.moveTo(0, -46).lineTo(0, -39).stroke({ width: 1.4, color: shade(c, 0.7) });
      if (look.hat === 'helmet') {
        g.circle(0, -43, 5.5).fill({ color: 0xfff3a0, alpha: 0.3 });
        g.circle(0, -43, 2.6).fill(0xfff3a0).stroke({ width: 1, color: OUTLINE });
      }
      break;
    case 'straw':
      g.ellipse(0, -39, 14, 4.5).fill(c).stroke(stroke);
      g.ellipse(0, -43, 7.5, 5.5).fill(shade(c, 1.1)).stroke({ width: 1.4, color: OUTLINE });
      g.rect(-7, -42, 14, 2.2).fill(0xb5472f);
      break;
    case 'hood':
      g.poly([-9, -33, -8, -44, 0, -51, 8, -44, 9, -33, 0, -39]).fill(c).stroke(stroke);
      break;
    case 'feather':
      g.ellipse(0, -40, 8.5, 4.5).fill(c).stroke(stroke);
      g.rect(-8.5, -41.5, 17, 3).fill(shade(c, 1.25));
      g.moveTo(5, -42).quadraticCurveTo(12, -52, 14, -47).stroke({ width: 2.4, color: 0xd33a2a, cap: 'round' });
      break;
    case 'chef':
      g.rect(-6, -43, 12, 5).fill(0xffffff).stroke({ width: 1.3, color: OUTLINE });
      for (const [x, y, r] of [[-4.5, -47, 5], [4.5, -47, 5], [0, -50, 5.5]] as const) g.circle(x, y, r).fill(0xffffff).stroke({ width: 1.3, color: 0x9a9a9a });
      break;
    case 'beanie':
      g.ellipse(0, -40, 8.5, 6).fill(c).stroke(stroke);
      g.rect(-8.5, -38.5, 17, 3.4).fill(shade(c, 1.4)).stroke({ width: 1.2, color: OUTLINE });
      g.circle(0, -46, 2.4).fill(shade(c, 1.6));
      break;
    case 'huntercap':
      g.poly([-10, -38, 10, -38, 6, -46, -2, -50, -6, -44]).fill(c).stroke(stroke);
      g.moveTo(4, -45).quadraticCurveTo(9, -52, 12, -53).stroke({ width: 2.2, color: 0xe8e0c8, cap: 'round' });
      break;
    case 'beret':
      g.ellipse(0, -40, 9.5, 4.6).fill(c).stroke(stroke);
      g.ellipse(2, -42.5, 8, 3.6).fill(shade(c, 1.12)).stroke(stroke);
      g.circle(-3, -45, 1.6).fill(shade(c, 0.7));
      break;
    case 'headband':
      g.rect(-8, -39.5, 16, 3.4).fill(c).stroke({ width: 1.2, color: OUTLINE });
      g.circle(8.5, -37.8, 2.2).fill(c).stroke({ width: 1, color: OUTLINE });
      break;
  }
}

function drawTool(g: Graphics, tool: Tool): void {
  const handle = (x2: number, y2: number, color = 0x8a5a2a): void => {
    g.moveTo(-10, -20).lineTo(x2, y2).stroke({ width: 4.4, color: OUTLINE, cap: 'round' });
    g.moveTo(-10, -20).lineTo(x2, y2).stroke({ width: 2.4, color, cap: 'round' });
  };
  switch (tool) {
    case 'chisel': // a hammer and a chisel
      handle(-14, -39);
      g.rect(-20, -43, 10, 6).fill(0x8a8f96).stroke({ width: 1.3, color: OUTLINE });
      g.poly([-21, -33, -18, -33, -19.5, -24]).fill(0xc9ced4).stroke({ width: 1, color: OUTLINE });
      break;
    case 'mallet':
      handle(-14, -40);
      g.rect(-21, -46, 12, 7).fill(0xa97a45).stroke({ width: 1.4, color: OUTLINE });
      break;
    case 'pickaxe':
      handle(-13, -46);
      g.moveTo(-24, -43).quadraticCurveTo(-13, -54, -2, -43).stroke({ width: 5, color: OUTLINE, cap: 'round' });
      g.moveTo(-24, -43).quadraticCurveTo(-13, -54, -2, -43).stroke({ width: 3, color: 0x9aa0a8, cap: 'round' });
      break;
    case 'pitchfork':
      handle(-12, -52, 0x9a6a35);
      g.moveTo(-17, -50).lineTo(-7, -50).stroke({ width: 2, color: 0x7a8088 });
      for (const x of [-17, -12, -7]) g.moveTo(x, -50).lineTo(x, -58).stroke({ width: 1.8, color: 0x7a8088 });
      break;
    case 'rod':
      g.moveTo(-10, -21).lineTo(-27, -54).stroke({ width: 2.4, color: 0x7a4a24, cap: 'round' });
      g.moveTo(-27, -54).lineTo(-28, -36).stroke({ width: 1, color: 0xeeeeee });
      g.circle(-28, -35, 1.8).fill(0xd33a2a);
      break;
    case 'bow':
      g.moveTo(-11, -45).quadraticCurveTo(-24, -30, -11, -15).stroke({ width: 3, color: 0x7a4a24, cap: 'round' });
      g.moveTo(-11, -45).lineTo(-11, -15).stroke({ width: 1, color: 0xeeeeee });
      break;
    case 'axe':
      handle(-14, -44);
      g.poly([-14, -45, -23, -49, -24, -37, -14, -38]).fill(0xb4bac2).stroke({ width: 1.4, color: OUTLINE });
      break;
    case 'quill':
      g.moveTo(-10, -20).lineTo(-15, -37).stroke({ width: 1.8, color: 0x6a5a3a });
      g.poly([-15, -37, -21, -46, -14, -43]).fill(0xfdf6e3).stroke({ width: 1.2, color: OUTLINE });
      break;
    case 'satchel':
      g.moveTo(-6, -28).lineTo(9, -15).stroke({ width: 1.8, color: 0x5a3a1c });
      g.roundRect(8, -22, 10, 11, 2).fill(0x8a5a2a).stroke({ width: 1.5, color: OUTLINE });
      g.rect(9, -22, 8, 3).fill(0x6a4020);
      break;
    case 'sledge':
      handle(-14, -41);
      g.rect(-22, -48, 14, 8).fill(0x5a5f66).stroke({ width: 1.5, color: OUTLINE });
      break;
    case 'book':
      g.roundRect(-17, -32, 11, 14, 1.5).fill(0x8a3a30).stroke({ width: 1.4, color: OUTLINE });
      g.rect(-15.5, -30.5, 8, 11).fill(0xf6ecd0);
      g.moveTo(-14, -27).lineTo(-9, -27).moveTo(-14, -24).lineTo(-9, -24).stroke({ width: 0.8, color: 0x8a7a5a });
      break;
    case 'peel':
      handle(-14, -48, 0xb98a52);
      g.ellipse(-14, -51, 5.5, 3.6).fill(0xc9a064).stroke({ width: 1.3, color: OUTLINE });
      break;
    case 'none':
      break;
  }
}

export interface WorkerFigure {
  legL: Graphics;
  legR: Graphics;
  /** Torso, head, hat and tool. */
  body: Graphics;
  /** Top of the figure (negative), for the tag above it. */
  top: number;
}

/** A person of the given profession. `seed` picks skin, hair and beard, so neighbours differ. */
export function createWorkerFigure(kind: WorkerKind, seed: number): WorkerFigure {
  const look = LOOKS[kind];
  const rng = mulberry32(seed);
  const skin = SKIN[Math.floor(rng() * SKIN.length)];
  const hair = HAIR[Math.floor(rng() * HAIR.length)];
  const beard = rng() < look.beard;
  const longHair = !beard && rng() < 0.3 && look.hat !== 'hood';
  const skinEdge = shade(skin, 0.6);

  const legL = new Graphics().rect(-5.5, -11, 4.5, 11).fill(look.trousers).stroke({ width: 1.2, color: OUTLINE });
  const legR = new Graphics().rect(1, -11, 4.5, 11).fill(look.trousers).stroke({ width: 1.2, color: OUTLINE });

  const g = new Graphics();
  if (longHair) g.roundRect(-8.5, -38, 17, 17, 6).fill(hair).stroke({ width: 1, color: OUTLINE });

  // Torso, belt and apron.
  g.roundRect(-9, -28, 18, 19, 5).fill(look.tunic).stroke({ width: 2, color: shade(look.tunic, 0.55) });
  if (look.apron !== undefined) g.roundRect(-7, -26, 14, 17, 3).fill(look.apron).stroke({ width: 1.2, color: shade(look.apron, 0.6) });
  g.rect(-9, -16, 18, 3.5).fill(0x5a3a1c);
  g.rect(-1.5, -16.5, 3, 4.5).fill(0xe8c15a);
  g.circle(-10, -20, 3).fill(skin).stroke({ width: 1, color: skinEdge });
  g.circle(10, -20, 3).fill(skin).stroke({ width: 1, color: skinEdge });

  // Head.
  g.circle(0, -34, 7.5).fill(skin).stroke({ width: 1.5, color: skinEdge });
  if (look.smudge) g.ellipse(-2.5, -31.5, 3.2, 1.7).fill({ color: 0x000000, alpha: 0.25 });
  if (beard) g.poly([-5.5, -32, 5.5, -32, 3, -24, 0, -22, -3, -24]).fill(hair).stroke({ width: 1, color: OUTLINE });
  g.circle(2.5, -34, 1).fill(0x222222);
  g.circle(-2.5, -34, 1).fill(0x222222);
  g.ellipse(0, -38.5, 7.6, 4.5).fill(hair);

  drawHat(g, look);
  drawTool(g, look.tool);
  return { legL, legR, body: g, top: look.top };
}

/** A standing figure with a shadow, for the inventory pictures. */
export function createPortrait(kind: WorkerKind, seed = 7): Container {
  const c = new Container();
  c.addChild(new Graphics().ellipse(0, 0, 14, 5).fill({ color: 0x000000, alpha: 0.25 }));
  const f = createWorkerFigure(kind, seed);
  c.addChild(f.legL, f.legR, f.body);
  return c;
}
