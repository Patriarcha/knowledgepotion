import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import type { FederatedPointerEvent } from 'pixi.js';
import type { BuildingDef, BuildingKind } from '../types';

export interface BuildingHandle {
  view: Container;
  /** Bounding box in world coordinates (used to place the speech bubble). */
  bounds: { left: number; top: number; right: number; bottom: number };
  setSelected(selected: boolean): void;
  update(dt: number, time: number): void;
}

const OUTLINE = 0x4a3220;

// All drawing happens around the origin = bottom centre of the building (the door).

function drawBakery(): { body: Graphics; hit: Rectangle; width: number } {
  const g = new Graphics();
  g.ellipse(14, -2, 108, 20).fill({ color: 0x000000, alpha: 0.24 });

  // Walls with timber frame.
  g.rect(-85, -62, 170, 62).fill(0xf3e2b8).stroke({ width: 3, color: OUTLINE });
  for (const x of [-85, -28, 28, 85]) g.rect(x - 3, -62, 6, 62).fill(0x7a5230);
  g.rect(-85, -34, 170, 5).fill(0x7a5230);

  // Door.
  g.roundRect(-18, -48, 36, 48, 8).fill(0x6b3f1f).stroke({ width: 2.5, color: OUTLINE });
  g.moveTo(0, -46).lineTo(0, 0).stroke({ width: 1.5, color: 0x3d2310 });
  g.circle(10, -22, 2.2).fill(0xe8c15a);

  // Windows.
  for (const x of [-68, 42]) {
    g.rect(x, -52, 26, 24).fill(0x9fd3e8).stroke({ width: 2.5, color: OUTLINE });
    g.moveTo(x + 13, -52).lineTo(x + 13, -28).moveTo(x, -40).lineTo(x + 26, -40);
    g.stroke({ width: 1.5, color: OUTLINE });
  }

  // Roof: lighter front slope, darker back slope, ridge, tile lines.
  g.poly([-100, -54, 100, -54, 90, -102, -90, -102]).fill(0xc7432f).stroke({ width: 3, color: 0x5c1d12 });
  g.poly([-90, -102, 90, -102, 79, -134, -79, -134]).fill(0xa0301f).stroke({ width: 3, color: 0x5c1d12 });
  for (const y of [-66, -78, -90]) g.moveTo(-96 + (y + 54) * -0.2, y).lineTo(96 - (y + 54) * -0.2, y);
  g.stroke({ width: 1.5, color: 0x7d2417, alpha: 0.55 });
  g.moveTo(-90, -102).lineTo(90, -102).stroke({ width: 4, color: 0x7d2417 });
  // Eave shadow on the wall.
  g.rect(-92, -54, 184, 7).fill({ color: 0x000000, alpha: 0.2 });

  // Chimney.
  g.rect(40, -152, 20, 36).fill(0x9a8f86).stroke({ width: 2.5, color: OUTLINE });
  g.rect(36, -157, 28, 7).fill(0x6f665f).stroke({ width: 2, color: OUTLINE });

  // Basket of bread by the door.
  g.ellipse(58, -6, 17, 8).fill(0x9a6a35).stroke({ width: 2, color: OUTLINE });
  for (const [x, y] of [[50, -11], [58, -13], [66, -11]]) {
    g.ellipse(x, y, 6, 4).fill(0xdba24d).stroke({ width: 1.5, color: 0x8a5a1f });
  }

  return { body: g, hit: new Rectangle(-102, -136, 204, 140), width: 170 };
}

function drawGranary(): { body: Graphics; hit: Rectangle; width: number } {
  const g = new Graphics();
  g.ellipse(14, -2, 116, 21).fill({ color: 0x000000, alpha: 0.24 });

  // Stone foundation + plank walls.
  g.rect(-92, -14, 184, 14).fill(0x8f8f88).stroke({ width: 3, color: OUTLINE });
  for (let x = -76; x < 92; x += 30) g.moveTo(x, -14).lineTo(x, 0);
  g.stroke({ width: 1.5, color: 0x5d5d57 });
  g.rect(-84, -62, 168, 48).fill(0xb98a56).stroke({ width: 3, color: OUTLINE });
  for (let x = -70; x < 84; x += 14) g.moveTo(x, -62).lineTo(x, -14);
  g.stroke({ width: 1.5, color: 0x8f6538, alpha: 0.7 });

  // Big double door with cross braces.
  g.rect(-32, -54, 64, 54).fill(0x7a4a24).stroke({ width: 3, color: OUTLINE });
  g.moveTo(0, -54).lineTo(0, 0);
  g.moveTo(-30, -52).lineTo(-2, -4).moveTo(-2, -52).lineTo(-30, -4);
  g.moveTo(2, -52).lineTo(30, -4).moveTo(30, -52).lineTo(2, -4);
  g.stroke({ width: 2, color: 0x4a2a12 });

  // Thatched roof.
  g.poly([-102, -56, 102, -56, 92, -108, -92, -108]).fill(0xdcb54f).stroke({ width: 3, color: 0x6b4e12 });
  g.poly([-92, -108, 92, -108, 80, -144, -80, -144]).fill(0xb8902f).stroke({ width: 3, color: 0x6b4e12 });
  for (let x = -90; x <= 90; x += 11) {
    const k = x / 102;
    g.moveTo(x, -58).lineTo(x * 0.9 + k * 0, -104);
  }
  g.stroke({ width: 1.4, color: 0x9a7420, alpha: 0.55 });
  g.roundRect(-94, -112, 188, 9, 4).fill(0xa07a25).stroke({ width: 2, color: 0x6b4e12 });
  g.rect(-102, -56, 204, 7).fill({ color: 0x000000, alpha: 0.18 });

  // Hay-loft hatch on the front slope.
  g.rect(-13, -92, 26, 22).fill(0x6b4a2b).stroke({ width: 2.5, color: OUTLINE });
  g.moveTo(-13, -81).lineTo(13, -81).stroke({ width: 1.5, color: 0x3d2310 });

  // Sacks and a barrel.
  for (const [x, y] of [[64, -6], [82, -8], [72, -19]]) {
    g.ellipse(x, y, 11, 10).fill(0xe8dcb4).stroke({ width: 2, color: 0x8a7a50 });
    g.rect(x - 3, y - 12, 6, 4).fill(0xb89a55);
  }
  g.rect(-82, -26, 20, 26).fill(0x8a5a2b).stroke({ width: 2, color: OUTLINE });
  g.ellipse(-72, -26, 10, 4).fill(0xa87638).stroke({ width: 1.5, color: OUTLINE });
  g.moveTo(-82, -17).lineTo(-62, -17).moveTo(-82, -8).lineTo(-62, -8).stroke({ width: 2, color: 0x3d2310 });

  return { body: g, hit: new Rectangle(-104, -146, 208, 150), width: 184 };
}

function drawCottage(): { body: Graphics; hit: Rectangle; width: number } {
  const g = new Graphics();
  g.ellipse(12, -2, 92, 17).fill({ color: 0x000000, alpha: 0.24 });

  // Whitewashed walls on a stone base.
  g.rect(-70, -50, 140, 50).fill(0xf1e9d6).stroke({ width: 3, color: OUTLINE });
  g.rect(-70, -9, 140, 9).fill(0xa59f94).stroke({ width: 2, color: OUTLINE });

  // Blue door.
  g.roundRect(-14, -38, 28, 38, 6).fill(0x4a6f9c).stroke({ width: 2.5, color: OUTLINE });
  g.circle(8, -18, 2).fill(0xe8c15a);

  // Windows with flower boxes.
  for (const x of [-58, 34]) {
    g.rect(x, -42, 24, 20).fill(0x9fd3e8).stroke({ width: 2.5, color: OUTLINE });
    g.moveTo(x + 12, -42).lineTo(x + 12, -22).moveTo(x, -32).lineTo(x + 24, -32);
    g.stroke({ width: 1.4, color: OUTLINE });
    g.rect(x - 2, -20, 28, 6).fill(0x7a4a24).stroke({ width: 1.5, color: OUTLINE });
    for (let i = 0; i < 4; i++) g.circle(x + 3 + i * 6.5, -22, 2.6).fill(i % 2 ? 0xffe14d : 0xff8fb1);
  }

  // Slate-blue roof.
  g.poly([-82, -46, 82, -46, 74, -86, -74, -86]).fill(0x587aa3).stroke({ width: 3, color: 0x2b4560 });
  g.poly([-74, -86, 74, -86, 64, -112, -64, -112]).fill(0x3f5f85).stroke({ width: 3, color: 0x2b4560 });
  for (const y of [-56, -66, -76]) g.moveTo(-78 + (y + 46) * -0.2, y).lineTo(78 - (y + 46) * -0.2, y);
  g.stroke({ width: 1.4, color: 0x2b4560, alpha: 0.5 });
  g.moveTo(-74, -86).lineTo(74, -86).stroke({ width: 4, color: 0x2b4560 });
  g.rect(-76, -46, 152, 6).fill({ color: 0x000000, alpha: 0.2 });

  // Chimney.
  g.rect(28, -130, 16, 28).fill(0x9a8f86).stroke({ width: 2.5, color: OUTLINE });
  g.rect(25, -134, 22, 6).fill(0x6f665f).stroke({ width: 2, color: OUTLINE });

  // Letterbox by the door: where the orders are written.
  g.rect(60, -24, 4, 24).fill(0x7a4a24);
  g.roundRect(52, -34, 20, 12, 3).fill(0xc0392b).stroke({ width: 2, color: 0x6b1d12 });
  g.rect(55, -31, 14, 2).fill(0xfff4d6);

  return { body: g, hit: new Rectangle(-84, -136, 168, 140), width: 140 };
}

function drawGate(): { body: Graphics; hit: Rectangle; width: number } {
  const g = new Graphics();
  g.ellipse(14, -2, 120, 19).fill({ color: 0x000000, alpha: 0.24 });

  // Wooden palisade wings: the village wall.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const x = side === -1 ? -112 + i * 8.5 : 62 + i * 8.5;
      g.poly([x, -46, x + 4, -54, x + 8, -46, x + 8, 0, x, 0]).fill(0xa8793f).stroke({ width: 1.6, color: OUTLINE });
    }
  }

  // Stone towers.
  for (const x of [-62, 22]) {
    g.rect(x, -98, 40, 98).fill(0x9b988f).stroke({ width: 3, color: OUTLINE });
    for (let y = -84; y < 0; y += 16) g.moveTo(x, y).lineTo(x + 40, y);
    g.stroke({ width: 1.4, color: 0x6f6d66, alpha: 0.8 });
    g.rect(x + 6, -76, 8, 14).fill(0x2b1d12); // arrow slit
    // Conical wooden roof.
    g.poly([x - 6, -98, x + 46, -98, x + 20, -144]).fill(0x8a3a2b).stroke({ width: 3, color: 0x4a1d14 });
    g.moveTo(x + 20, -98).lineTo(x + 20, -144).stroke({ width: 1.4, color: 0x4a1d14, alpha: 0.7 });
  }

  // Arch between the towers with a half-raised portcullis.
  g.rect(-22, -74, 44, 74).fill(0x8d8a82).stroke({ width: 3, color: OUTLINE });
  g.moveTo(-18, 0).lineTo(-18, -50).arc(0, -50, 18, Math.PI, 0).lineTo(18, 0).closePath();
  g.fill(0x2b1d12);
  for (const x of [-12, -4, 4, 12]) g.moveTo(x, -62).lineTo(x, -30);
  g.stroke({ width: 2.2, color: 0x6b6b66 });

  // Banner on the left tower.
  g.moveTo(-42, -144).lineTo(-42, -170).stroke({ width: 2.5, color: OUTLINE });
  g.poly([-42, -170, -18, -164, -42, -156]).fill(0xc0392b).stroke({ width: 1.6, color: 0x6b1d12 });

  return { body: g, hit: new Rectangle(-114, -172, 228, 176), width: 150 };
}

/** One drawing function per building kind (see registry.ts). */
const DRAW: Record<BuildingKind, () => { body: Graphics; hit: Rectangle; width: number }> = {
  bakery: drawBakery,
  granary: drawGranary,
  cottage: drawCottage,
  gate: drawGate,
};

export function createBuilding(def: BuildingDef, onSelect: (e: FederatedPointerEvent) => void): BuildingHandle {
  const view = new Container();
  const { body, hit, width } = DRAW[def.kind]();

  // Selection ring on the ground, behind the building.
  const ring = new Graphics();
  ring.ellipse(0, -2, width * 0.66, 26).stroke({ width: 5, color: 0xffe27a });
  ring.visible = false;

  const label = new Text({
    text: def.label,
    style: {
      fontFamily: 'Georgia, serif',
      fontSize: 17,
      fontWeight: 'bold',
      fill: 0xfff6dc,
      stroke: { color: 0x3b2a18, width: 4, join: 'round' },
    },
  });
  label.anchor.set(0.5, 0);
  label.position.set(0, 26);

  view.addChild(ring, body, label);

  // Smoke puffs from the bakery chimney.
  const puffs: Graphics[] = [];
  if (def.kind === 'bakery') {
    for (let i = 0; i < 6; i++) {
      const p = new Graphics().circle(0, 0, 8).fill(0xf1f1f1);
      puffs.push(p);
      view.addChild(p);
    }
  }

  view.position.set(def.at.x, def.at.y);
  view.zIndex = def.at.y;
  view.hitArea = hit;
  view.eventMode = 'static';
  view.cursor = 'pointer';

  let hovered = false;
  let selected = false;
  view.on('pointerover', () => (hovered = true));
  view.on('pointerout', () => (hovered = false));
  view.on('pointertap', onSelect);

  let scale = 1;
  return {
    view,
    bounds: {
      left: def.at.x + hit.x,
      top: def.at.y + hit.y,
      right: def.at.x + hit.x + hit.width,
      bottom: def.at.y + 44, // includes the name label
    },
    setSelected(s: boolean) {
      selected = s;
      ring.visible = s;
    },
    update(dt: number, time: number) {
      scale += ((hovered ? 1.035 : 1) - scale) * Math.min(1, dt * 14);
      view.scale.set(scale);
      if (selected) ring.alpha = 0.65 + 0.35 * Math.sin(time * 5);

      puffs.forEach((p, i) => {
        const life = (time * 0.32 + i / puffs.length) % 1;
        p.position.set(50 + Math.sin(life * 6 + i) * 7 + life * 16, -160 - life * 64);
        p.scale.set(0.5 + life * 1.3);
        p.alpha = (1 - life) * 0.75;
      });
    },
  };
}
