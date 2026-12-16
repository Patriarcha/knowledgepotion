import { Container, Graphics, Rectangle } from 'pixi.js';
import type { FederatedPointerEvent } from 'pixi.js';
import { createLightFilter } from './light';
import { roofTiles, speckle } from './paint';
import { makeText } from './text';
import type { BuildingDef, BuildingKind } from '../types';

export interface BuildingHandle {
  view: Container;
  /** Bounding box in world coordinates (used to place the speech bubble). */
  bounds: { left: number; top: number; right: number; bottom: number };
  setSelected(selected: boolean): void;
  update(dt: number, time: number): void;
}

const OUTLINE = 0x4a3220;

/** What a drawing function returns for one building kind. */
interface Drawn {
  body: Container;
  /** Clickable area, relative to the door. */
  hit: Rectangle;
  /** Width of the footprint (sizes the selection ring). */
  width: number;
  /** Optional per-frame animation (blinking lights, clock hands). */
  animate?: (time: number) => void;
}

// All drawing happens around the origin = bottom centre of the building (the door).

function drawBakery(): Drawn {
  const g = new Graphics();
  g.ellipse(14, -2, 108, 20).fill({ color: 0x000000, alpha: 0.24 });

  // Walls with timber frame.
  g.rect(-85, -62, 170, 62).fill(0xf3e2b8).stroke({ width: 2.2, color: OUTLINE });
  speckle(g, -85, -62, 170, 62, 170, 1);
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
  roofTiles(g, -54, -100, 100, -102, -90, 90, 8, 13, 0x7d2417, 0.5);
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

function drawGranary(): Drawn {
  const g = new Graphics();
  g.ellipse(14, -2, 116, 21).fill({ color: 0x000000, alpha: 0.24 });

  // Stone foundation + plank walls.
  g.rect(-92, -14, 184, 14).fill(0x8f8f88).stroke({ width: 2.2, color: OUTLINE });
  for (let x = -76; x < 92; x += 30) g.moveTo(x, -14).lineTo(x, 0);
  g.stroke({ width: 1.5, color: 0x5d5d57 });
  g.rect(-84, -62, 168, 48).fill(0xb98a56).stroke({ width: 2.2, color: OUTLINE });
  for (let x = -70; x < 84; x += 14) g.moveTo(x, -62).lineTo(x, -14);
  g.stroke({ width: 1.5, color: 0x8f6538, alpha: 0.7 });

  // Big double door with cross braces.
  g.rect(-32, -54, 64, 54).fill(0x7a4a24).stroke({ width: 2.2, color: OUTLINE });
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

function drawCottage(): Drawn {
  const g = new Graphics();
  g.ellipse(12, -2, 92, 17).fill({ color: 0x000000, alpha: 0.24 });

  // Whitewashed walls on a stone base.
  g.rect(-70, -50, 140, 50).fill(0xf1e9d6).stroke({ width: 2.2, color: OUTLINE });
  speckle(g, -70, -50, 140, 50, 130, 2);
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
  roofTiles(g, -46, -82, 82, -86, -74, 74, 8, 13, 0x2b4560, 0.5);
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

function drawGate(): Drawn {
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
    g.rect(x, -98, 40, 98).fill(0x9b988f).stroke({ width: 2.2, color: OUTLINE });
    for (let y = -84; y < 0; y += 16) g.moveTo(x, y).lineTo(x + 40, y);
    g.stroke({ width: 1.4, color: 0x6f6d66, alpha: 0.8 });
    g.rect(x + 6, -76, 8, 14).fill(0x2b1d12); // arrow slit
    // Conical wooden roof.
    g.poly([x - 6, -98, x + 46, -98, x + 20, -144]).fill(0x8a3a2b).stroke({ width: 3, color: 0x4a1d14 });
    g.moveTo(x + 20, -98).lineTo(x + 20, -144).stroke({ width: 1.4, color: 0x4a1d14, alpha: 0.7 });
  }

  // Arch between the towers with a half-raised portcullis.
  g.rect(-22, -74, 44, 74).fill(0x8d8a82).stroke({ width: 2.2, color: OUTLINE });
  g.moveTo(-18, 0).lineTo(-18, -50).arc(0, -50, 18, Math.PI, 0).lineTo(18, 0).closePath();
  g.fill(0x2b1d12);
  for (const x of [-12, -4, 4, 12]) g.moveTo(x, -62).lineTo(x, -30);
  g.stroke({ width: 2.2, color: 0x6b6b66 });

  // Banner on the left tower.
  g.moveTo(-42, -144).lineTo(-42, -170).stroke({ width: 2.5, color: OUTLINE });
  g.poly([-42, -170, -18, -164, -42, -156]).fill(0xc0392b).stroke({ width: 1.6, color: 0x6b1d12 });

  return { body: g, hit: new Rectangle(-114, -172, 228, 176), width: 150 };
}

function drawManor(): Drawn {
  const root = new Container();
  const g = new Graphics();
  g.ellipse(18, -2, 170, 24).fill({ color: 0x000000, alpha: 0.24 });

  // Limestone walls with corner pilasters and a cornice.
  g.rect(-130, -104, 260, 104).fill(0xd8cfb9).stroke({ width: 2.2, color: OUTLINE });
  speckle(g, -130, -104, 260, 104, 330, 3);
  for (const x of [-130, -62, 62, 130]) g.rect(x - 6, -104, 12, 104).fill(0xbfb59d).stroke({ width: 1.5, color: 0x7d745f });
  g.rect(-136, -110, 272, 8).fill(0xbfb59d).stroke({ width: 2, color: OUTLINE });

  // Windows: upper row and lower row.
  const windowAt = (x: number, y: number): void => {
    g.rect(x - 10, y, 20, 26).fill(0x9fd3e8).stroke({ width: 2.5, color: OUTLINE });
    g.moveTo(x, y).lineTo(x, y + 26).moveTo(x - 10, y + 13).lineTo(x + 10, y + 13).stroke({ width: 1.3, color: OUTLINE });
  };
  for (const x of [-96, -42, 42, 96]) {
    windowAt(x, -98);
    windowAt(x, -58);
  }

  // Grand door with a stone surround and steps.
  g.roundRect(-28, -72, 56, 72, 12).fill(0xbfb59d).stroke({ width: 2.5, color: OUTLINE });
  g.roundRect(-22, -66, 44, 66, 9).fill(0x4a2e1a).stroke({ width: 2, color: OUTLINE });
  g.moveTo(0, -64).lineTo(0, 0).stroke({ width: 1.5, color: 0x2a190d });
  g.circle(-8, -30, 2.2).fill(0xe8c15a).circle(8, -30, 2.2).fill(0xe8c15a);
  g.rect(-36, -6, 72, 6).fill(0xa9a08a).stroke({ width: 1.5, color: 0x7d745f });

  // Verdigris roof with dormers.
  g.poly([-146, -106, 146, -106, 122, -152, -122, -152]).fill(0x5f8f7a).stroke({ width: 3, color: 0x2d4a3e });
  g.poly([-122, -152, 122, -152, 98, -184, -98, -184]).fill(0x477260).stroke({ width: 3, color: 0x2d4a3e });
  roofTiles(g, -106, -146, 146, -152, -122, 122, 8, 13, 0x2d4a3e, 0.55);
  g.moveTo(-122, -152).lineTo(122, -152).stroke({ width: 4, color: 0x2d4a3e });
  for (const x of [-70, 70]) {
    g.poly([x - 14, -122, x + 14, -122, x + 14, -136, x, -148, x - 14, -136]).fill(0xd8cfb9).stroke({ width: 2, color: OUTLINE });
    g.rect(x - 6, -134, 12, 10).fill(0x9fd3e8).stroke({ width: 1.5, color: OUTLINE });
  }

  // Three chimneys.
  for (const x of [-70, 0, 70]) {
    g.rect(x - 8, -214, 16, 38).fill(0x9a8f86).stroke({ width: 2.5, color: OUTLINE });
    g.rect(x - 11, -219, 22, 6).fill(0x6f665f).stroke({ width: 2, color: OUTLINE });
  }

  // A panel of status lights above the door: the server blinking away.
  g.roundRect(-30, -100, 60, 18, 4).fill(0x1c1c1c).stroke({ width: 2, color: OUTLINE });
  const leds: Graphics[] = [];
  const ledLayer = new Container();
  for (let i = 0; i < 5; i++) {
    const led = new Graphics().circle(0, 0, 3).fill(0xffffff);
    led.position.set(-20 + i * 10, -91);
    leds.push(led);
    ledLayer.addChild(led);
  }

  root.addChild(g, ledLayer);
  return {
    body: root,
    hit: new Rectangle(-150, -222, 300, 226),
    width: 280,
    animate: (t) => {
      leds.forEach((led, i) => {
        const v = Math.sin(t * (2.6 + i * 0.7) + i * 1.9);
        led.tint = v > 0.55 ? 0xffb02e : v > -0.2 ? 0x4dff6b : 0x2c3a2e;
      });
    },
  };
}

function drawTower(): Drawn {
  const root = new Container();
  const g = new Graphics();
  g.ellipse(14, -2, 72, 15).fill({ color: 0x000000, alpha: 0.24 });

  // Tapered stone shaft.
  g.poly([-46, 0, 46, 0, 40, -152, -40, -152]).fill(0xb4ad9c).stroke({ width: 2.2, color: OUTLINE });
  speckle(g, -38, -150, 76, 150, 260, 5);
  for (let y = -18; y > -150; y -= 18) {
    const half = 46 - ((-y) / 152) * 6;
    g.moveTo(-half, y).lineTo(half, y);
  }
  g.stroke({ width: 1.3, color: 0x7d745f, alpha: 0.8 });
  for (const [x, y] of [[-30, -30], [10, -48], [-12, -66], [28, -84], [-24, -102], [14, -120], [-8, -138]]) {
    g.moveTo(x, y).lineTo(x, y - 18);
  }
  g.stroke({ width: 1.3, color: 0x7d745f, alpha: 0.6 });

  // Door and arrow slits.
  g.roundRect(-13, -38, 26, 38, 8).fill(0x4a2e1a).stroke({ width: 2.5, color: OUTLINE });
  for (const [x, y] of [[-24, -96], [16, -76], [-6, -120]]) g.rect(x, y, 8, 18).fill(0x2b1d12);

  // Balcony ring and upper chamber.
  g.rect(-54, -164, 108, 14).fill(0x9b988f).stroke({ width: 2.2, color: OUTLINE });
  g.rect(-40, -214, 80, 52).fill(0xc2bba8).stroke({ width: 2.2, color: OUTLINE });

  // Clock face.
  g.circle(0, -188, 23).fill(0xfff6dc).stroke({ width: 3.5, color: OUTLINE });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.moveTo(Math.sin(a) * 17, -188 - Math.cos(a) * 17).lineTo(Math.sin(a) * 21, -188 - Math.cos(a) * 21);
  }
  g.stroke({ width: 1.8, color: OUTLINE });

  // Blue conical roof and weather vane.
  g.poly([-52, -214, 52, -214, 0, -280]).fill(0x3f5f85).stroke({ width: 3, color: 0x1f3550 });
  g.poly([0, -214, 52, -214, 0, -280]).fill({ color: 0x000000, alpha: 0.16 });
  g.moveTo(0, -280).lineTo(0, -302).stroke({ width: 2.5, color: OUTLINE });
  g.poly([0, -302, 16, -297, 0, -292]).fill(0xe8c15a).stroke({ width: 1.4, color: OUTLINE });

  // Clock hands turn: the steward keeps time for everyone.
  const hour = new Graphics().moveTo(0, 0).lineTo(0, -12).stroke({ width: 3.2, color: OUTLINE, cap: 'round' });
  const minute = new Graphics().moveTo(0, 0).lineTo(0, -18).stroke({ width: 2.2, color: OUTLINE, cap: 'round' });
  const hands = new Container();
  hands.position.set(0, -188);
  hands.addChild(hour, minute, new Graphics().circle(0, 0, 2.6).fill(OUTLINE));

  root.addChild(g, hands);
  return {
    body: root,
    hit: new Rectangle(-56, -304, 112, 308),
    width: 100,
    animate: (t) => {
      minute.rotation = t * 0.9;
      hour.rotation = t * 0.075;
    },
  };
}

function drawGuesthouse(): Drawn {
  const g = new Graphics();
  g.ellipse(10, -2, 74, 13).fill({ color: 0x000000, alpha: 0.24 });

  // Walls.
  g.rect(-52, -44, 104, 44).fill(0xeadcb9).stroke({ width: 2.2, color: OUTLINE });
  speckle(g, -52, -44, 104, 44, 100, 4);
  g.rect(-52, -8, 104, 8).fill(0xa59f94).stroke({ width: 1.5, color: OUTLINE });

  // Windows with green shutters.
  for (const x of [-42, 24]) {
    g.rect(x, -36, 18, 18).fill(0xf6e7a1).stroke({ width: 2.2, color: OUTLINE });
    g.moveTo(x + 9, -36).lineTo(x + 9, -18).stroke({ width: 1.2, color: OUTLINE });
    g.rect(x - 5, -36, 5, 18).fill(0x4f8f4a).stroke({ width: 1.4, color: 0x2a4f27 });
    g.rect(x + 18, -36, 5, 18).fill(0x4f8f4a).stroke({ width: 1.4, color: 0x2a4f27 });
  }

  // Green door with a house lantern.
  g.roundRect(-11, -36, 22, 36, 5).fill(0x3f7a3a).stroke({ width: 2.5, color: 0x1f3d1c });
  g.circle(6, -16, 1.8).fill(0xe8c15a);
  g.moveTo(32, -42).lineTo(32, -36).stroke({ width: 1.5, color: OUTLINE });
  g.circle(32, -32, 3.5).fill(0xffe27a).stroke({ width: 1.2, color: OUTLINE });

  // Terracotta roof.
  g.poly([-62, -40, 62, -40, 54, -74, -54, -74]).fill(0xd9822b).stroke({ width: 3, color: 0x7a3d10 });
  g.poly([-54, -74, 54, -74, 46, -94, -46, -94]).fill(0xb8651d).stroke({ width: 3, color: 0x7a3d10 });
  roofTiles(g, -40, -62, 62, -74, -54, 54, 8, 12, 0x7a3d10, 0.5);
  g.moveTo(-54, -74).lineTo(54, -74).stroke({ width: 3.5, color: 0x7a3d10 });
  g.rect(-56, -40, 112, 5).fill({ color: 0x000000, alpha: 0.2 });

  // Chimney.
  g.rect(22, -110, 12, 26).fill(0x9a8f86).stroke({ width: 2.2, color: OUTLINE });
  g.rect(19, -114, 18, 5).fill(0x6f665f).stroke({ width: 1.8, color: OUTLINE });

  return { body: g, hit: new Rectangle(-64, -116, 128, 120), width: 110 };
}

/** One drawing function per building kind (see registry.ts). */
const DRAW: Record<BuildingKind, () => Drawn> = {
  bakery: drawBakery,
  granary: drawGranary,
  cottage: drawCottage,
  gate: drawGate,
  manor: drawManor,
  tower: drawTower,
  guesthouse: drawGuesthouse,
};

// One light for all buildings.
const lightFilter = createLightFilter();

export function createBuilding(def: BuildingDef, onSelect: (e: FederatedPointerEvent) => void): BuildingHandle {
  const view = new Container();
  const { body, hit, width, animate } = DRAW[def.kind]();
  body.filters = [lightFilter];

  // Selection ring on the ground, behind the building.
  const ring = new Graphics();
  ring.ellipse(0, -2, width * 0.66, 26).stroke({ width: 5, color: 0xffe27a });
  ring.visible = false;

  const label = makeText({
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
      animate?.(time);

      puffs.forEach((p, i) => {
        const life = (time * 0.32 + i / puffs.length) % 1;
        p.position.set(50 + Math.sin(life * 6 + i) * 7 + life * 16, -160 - life * 64);
        p.scale.set(0.5 + life * 1.3);
        p.alpha = (1 - life) * 0.75;
      });
    },
  };
}
