import { Container, Graphics, Rectangle } from 'pixi.js';
import type { FederatedPointerEvent } from 'pixi.js';
import { createLightFilter } from './light';
import { roofTiles, speckle } from './paint';
import { makeText } from './text';
import { mulberry32 } from '../util';
import type { BuildingDef, BuildingKind } from '../types';

export interface BuildingHandle {
  view: Container;
  /** Bounding box in world coordinates (used to place the speech bubble). */
  bounds: { left: number; top: number; right: number; bottom: number };
  setSelected(selected: boolean): void;
  update(dt: number, time: number): void;
}

const OUTLINE = 0x4a3220;

/** Monospace stack for the IT captions. JetBrains Mono is loaded by index.html; the rest are fallbacks. */
const CODE_FONT = "'JetBrains Mono', 'Cascadia Code', 'Fira Code', Consolas, 'Courier New', monospace";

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

function drawShop(): Drawn {
  const g = new Graphics();
  g.ellipse(14, -2, 104, 19).fill({ color: 0x000000, alpha: 0.24 });

  // Walls.
  g.rect(-80, -60, 160, 60).fill(0xf1e2c0).stroke({ width: 2.2, color: OUTLINE });
  speckle(g, -80, -60, 160, 60, 150, 6);
  for (const x of [-80, 80]) g.rect(x - 3, -60, 6, 60).fill(0x7a5230);

  // Door and shop window.
  g.roundRect(-16, -44, 32, 44, 7).fill(0x6b3f1f).stroke({ width: 2.5, color: OUTLINE });
  g.circle(8, -20, 2.2).fill(0xe8c15a);
  g.rect(36, -44, 34, 28).fill(0x9fd3e8).stroke({ width: 2.5, color: OUTLINE });
  g.rect(40, -24, 26, 8).fill(0x9a6a35);
  for (const x of [45, 53, 61]) g.circle(x, -28, 4).fill(0xc7432f);

  // Roof, teal.
  g.poly([-94, -52, 94, -52, 84, -96, -84, -96]).fill(0x3f8f8a).stroke({ width: 3, color: 0x1f4f4c });
  roofTiles(g, -52, -94, 94, -96, -84, 84, 8, 13, 0x1f5f5a, 0.5);
  g.moveTo(-84, -96).lineTo(84, -96).stroke({ width: 4, color: 0x1f5f5a });
  g.rect(-86, -52, 172, 6).fill({ color: 0x000000, alpha: 0.2 });

  // Striped awning over the window.
  for (let i = 0; i < 6; i++) {
    g.poly([26 + i * 8.5, -50, 34.5 + i * 8.5, -50, 36 + i * 8.5, -42, 24 + i * 8.5, -42]).fill(i % 2 ? 0xfdf6e3 : 0xc7432f);
  }

  // Hanging sign: a coin.
  g.moveTo(-60, -50).lineTo(-60, -40).stroke({ width: 2, color: OUTLINE });
  g.circle(-60, -30, 9).fill(0xe8c15a).stroke({ width: 2, color: 0x7a5a1f });
  g.circle(-60, -30, 4.5).stroke({ width: 1.4, color: 0x7a5a1f });

  // Crates by the door.
  g.rect(-66, -12, 22, 12).fill(0xb98a52).stroke({ width: 1.8, color: OUTLINE });
  g.rect(-50, -22, 18, 10).fill(0xc9995e).stroke({ width: 1.8, color: OUTLINE });

  return { body: g, hit: new Rectangle(-96, -98, 192, 102), width: 160 };
}

function drawPostOffice(): Drawn {
  const root = new Container();
  const g = new Graphics();
  g.ellipse(14, -2, 120, 21).fill({ color: 0x000000, alpha: 0.24 });

  // Walls with a row of pigeonholes under the eaves.
  g.rect(-95, -66, 190, 66).fill(0xe9d9a8).stroke({ width: 2.2, color: OUTLINE });
  speckle(g, -95, -66, 190, 66, 190, 7);
  g.roundRect(-20, -48, 40, 48, 8).fill(0x5e3a2a).stroke({ width: 2.5, color: OUTLINE });
  g.circle(11, -22, 2.2).fill(0xe8c15a);
  // Letterbox slot beside the door.
  g.roundRect(30, -38, 28, 12, 3).fill(0xc0392b).stroke({ width: 2, color: 0x5c1d12 });
  g.rect(36, -34, 16, 3).fill(0x2a1a14);
  // Pigeonholes.
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      const x = -84 + c * 20;
      const y = -58 + r * 20;
      g.rect(x, y, 16, 16).fill(0x7a5a3a).stroke({ width: 1.6, color: OUTLINE });
      if ((r + c) % 2 === 0) g.rect(x + 3, y + 5, 10, 7).fill(0xfdf6e3);
    }
  }

  // Roof, plum red.
  g.poly([-108, -60, 108, -60, 96, -110, -96, -110]).fill(0x9b3d52).stroke({ width: 3, color: 0x4a1a26 });
  roofTiles(g, -60, -108, 108, -110, -96, 96, 8, 13, 0x5c2030, 0.5);
  g.moveTo(-96, -110).lineTo(96, -110).stroke({ width: 4, color: 0x5c2030 });
  g.rect(-100, -60, 200, 7).fill({ color: 0x000000, alpha: 0.2 });

  // Bell tower on the ridge: open arch, bell, small spire.
  g.rect(-24, -166, 48, 56).fill(0xd8cfb9).stroke({ width: 2.5, color: OUTLINE });
  g.roundRect(-14, -158, 28, 48, 14).fill(0x3a2a22);
  g.poly([-32, -166, 32, -166, 0, -208]).fill(0x9b3d52).stroke({ width: 3, color: 0x4a1a26 });
  g.poly([0, -166, 32, -166, 0, -208]).fill({ color: 0x000000, alpha: 0.16 });
  g.moveTo(0, -208).lineTo(0, -222).stroke({ width: 2.5, color: OUTLINE });
  g.circle(0, -224, 3).fill(0xe8c15a);

  // The bell swings and rings now and then: a new event has arrived.
  const bell = new Container();
  bell.position.set(0, -156);
  const bg = new Graphics();
  bg.moveTo(0, 0).lineTo(0, 6).stroke({ width: 2, color: 0x5a4a2a });
  bg.poly([-4, 6, 4, 6, 10, 24, -10, 24]).fill(0xe8c15a).stroke({ width: 1.8, color: 0x7a5a1f });
  bg.circle(0, 27, 3).fill(0x7a5a1f);
  bell.addChild(bg);

  root.addChild(g, bell);
  return {
    body: root,
    hit: new Rectangle(-110, -226, 220, 230),
    width: 190,
    animate: (t) => {
      const ring = Math.max(0, Math.sin(t * 0.8));
      bell.rotation = Math.sin(t * 9) * 0.45 * ring * ring;
    },
  };
}

function drawWorkshop(): Drawn {
  const g = new Graphics();
  g.ellipse(12, -2, 96, 18).fill({ color: 0x000000, alpha: 0.24 });

  // Plank walls.
  g.rect(-72, -54, 144, 54).fill(0xc99a62).stroke({ width: 2.2, color: OUTLINE });
  for (let x = -72 + 12; x < 72; x += 12) g.moveTo(x, -54).lineTo(x, 0);
  g.stroke({ width: 1.2, color: 0x8a6232, alpha: 0.6 });
  speckle(g, -72, -54, 144, 54, 90, 8);

  // Wide door.
  g.rect(-22, -42, 44, 42).fill(0x6b4a2a).stroke({ width: 2.5, color: OUTLINE });
  g.moveTo(0, -42).lineTo(0, 0).moveTo(-22, -21).lineTo(22, -21).stroke({ width: 1.5, color: 0x3d2310 });

  // Window and a gear sign: they work here.
  g.rect(-62, -42, 28, 24).fill(0x9fd3e8).stroke({ width: 2.5, color: OUTLINE });
  g.moveTo(-48, -42).lineTo(-48, -18).stroke({ width: 1.5, color: OUTLINE });
  const gx = 48;
  const gy = -28;
  g.circle(gx, gy, 12).fill(0x8795a3).stroke({ width: 2, color: 0x3b4650 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.rect(gx + Math.cos(a) * 12 - 3, gy + Math.sin(a) * 12 - 3, 6, 6).fill(0x8795a3).stroke({ width: 1.4, color: 0x3b4650 });
  }
  g.circle(gx, gy, 5).fill(0xc99a62).stroke({ width: 1.6, color: 0x3b4650 });

  // Slate roof.
  g.poly([-86, -48, 86, -48, 76, -90, -76, -90]).fill(0x62768a).stroke({ width: 3, color: 0x2e3b49 });
  roofTiles(g, -48, -86, 86, -90, -76, 76, 8, 13, 0x34455a, 0.55);
  g.moveTo(-76, -90).lineTo(76, -90).stroke({ width: 4, color: 0x34455a });
  g.rect(-78, -48, 156, 6).fill({ color: 0x000000, alpha: 0.2 });

  // Chimney.
  g.rect(44, -110, 16, 30).fill(0x9a8f86).stroke({ width: 2.2, color: OUTLINE });
  g.rect(41, -114, 22, 6).fill(0x6f665f).stroke({ width: 1.8, color: OUTLINE });

  g.scale.set(0.9);
  return { body: g, hit: new Rectangle(-80, -105, 160, 108), width: 135 };
}

function drawHall(): Drawn {
  const g = new Graphics();
  g.ellipse(14, -2, 108, 19).fill({ color: 0x000000, alpha: 0.24 });

  g.rect(-84, -60, 168, 60).fill(0xe2d6b6).stroke({ width: 2.2, color: OUTLINE });
  speckle(g, -84, -60, 168, 60, 160, 11);
  for (const x of [-84, 84]) g.rect(x - 3, -60, 6, 60).fill(0x7a5230);

  // Double door.
  g.roundRect(-18, -46, 36, 46, 6).fill(0x6b3f1f).stroke({ width: 2.5, color: OUTLINE });
  g.moveTo(0, -46).lineTo(0, 0).stroke({ width: 1.5, color: 0x3d2310 });

  // Notice board covered with pinned notes: transactions waiting.
  g.rect(-76, -52, 48, 40).fill(0x9a6a35).stroke({ width: 2.2, color: OUTLINE });
  const notes: [number, number, number][] = [[-72, -48, 0xfff4d6], [-58, -49, 0xdff0ff], [-44, -48, 0xfff4d6], [-72, -32, 0xffe3e3], [-58, -31, 0xfff4d6], [-44, -32, 0xe5f5dc]];
  for (const [x, y, c] of notes) {
    g.rect(x, y, 12, 14).fill(c).stroke({ width: 1, color: 0x6a5a3a });
    g.circle(x + 6, y + 2, 1.3).fill(0xc0392b);
  }
  g.rect(36, -46, 34, 28).fill(0x9fd3e8).stroke({ width: 2.5, color: OUTLINE });
  g.moveTo(53, -46).lineTo(53, -18).stroke({ width: 1.5, color: OUTLINE });

  // Moss-green roof.
  g.poly([-98, -54, 98, -54, 88, -100, -88, -100]).fill(0x7a9a5a).stroke({ width: 3, color: 0x3a4f2a });
  roofTiles(g, -54, -98, 98, -100, -88, 88, 8, 13, 0x4a6a3a, 0.5);
  g.moveTo(-88, -100).lineTo(88, -100).stroke({ width: 4, color: 0x4a6a3a });
  g.rect(-90, -54, 180, 6).fill({ color: 0x000000, alpha: 0.2 });

  // Hourglass sign: pending.
  g.circle(0, -76, 12).fill(0xfdf6e3).stroke({ width: 2, color: OUTLINE });
  g.poly([-5, -82, 5, -82, 0, -76]).fill(0xe8c15a);
  g.poly([0, -76, 5, -70, -5, -70]).fill(0xe8c15a);

  return { body: g, hit: new Rectangle(-100, -102, 200, 106), width: 168 };
}

function drawArchive(): Drawn {
  const root = new Container();
  const g = new Graphics();
  g.ellipse(14, -2, 104, 19).fill({ color: 0x000000, alpha: 0.24 });

  // Stone walls with pillars and shelves of books in the windows.
  g.rect(-78, -58, 156, 58).fill(0xc9bfa8).stroke({ width: 2.2, color: OUTLINE });
  speckle(g, -78, -58, 156, 58, 140, 12);
  for (const x of [-78, -26, 26, 78]) g.rect(x - 4, -58, 8, 58).fill(0xe9e2d0).stroke({ width: 1.6, color: OUTLINE });
  for (const x0 of [-62, 38]) {
    g.rect(x0, -50, 24, 24).fill(0x3b2f27).stroke({ width: 2, color: OUTLINE });
    const spines = [0x3aa59a, 0xc7432f, 0xe8c15a, 0x2f6fb5, 0x3aa59a];
    spines.forEach((c, i) => g.rect(x0 + 2 + i * 4.4, -48, 3.6, 20).fill(c));
  }
  g.roundRect(-15, -44, 30, 44, 15).fill(0x3a2a22).stroke({ width: 2.5, color: OUTLINE });

  // Pediment roof.
  g.poly([-94, -58, 94, -58, 0, -118]).fill(0xb8862f).stroke({ width: 3, color: 0x5c3d0f });
  g.poly([0, -118, 94, -58, 0, -58]).fill({ color: 0x000000, alpha: 0.14 });
  g.rect(-96, -58, 192, 6).fill({ color: 0x000000, alpha: 0.2 });

  // A short chain of blocks: each one holds the fingerprint of the one before.
  const chain = new Graphics();
  for (let i = 0; i < 3; i++) {
    const x = -46 + i * 34;
    chain.roundRect(x, -84, 24, 17, 3).fill(0x3aa59a).stroke({ width: 1.8, color: 0x1f5f58 });
    chain.circle(x + 12, -75.5, 3).fill(0xdff5f1);
    if (i < 2) chain.moveTo(x + 24, -75.5).lineTo(x + 34, -75.5).stroke({ width: 2.4, color: 0x6a7a80 });
  }
  const newest = new Graphics().roundRect(22, -84, 24, 17, 3).fill(0x6fd6c8).stroke({ width: 1.8, color: 0x1f5f58 });

  // The newest block glows: a page was just added.
  root.addChild(g, chain, newest);
  return {
    body: root,
    hit: new Rectangle(-96, -120, 192, 124),
    width: 160,
    animate: (t) => {
      newest.alpha = 0.55 + 0.45 * Math.sin(t * 2.2);
    },
  };
}

function drawEstate(): Drawn {
  const root = new Container();
  const g = new Graphics();
  g.ellipse(18, -2, 150, 24).fill({ color: 0x000000, alpha: 0.24 });

  // Two long wings with many lit windows, and a keep in the middle.
  for (const sx of [-1, 1]) {
    const x0 = sx < 0 ? -140 : 66;
    g.rect(x0, -64, 74, 64).fill(0xcfc6b0).stroke({ width: 2.2, color: OUTLINE });
    speckle(g, x0, -64, 74, 64, 80, 13 + (sx > 0 ? 1 : 0));
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        g.rect(x0 + 8 + c * 22, -54 + r * 26, 14, 18).fill(0xffe9a0).stroke({ width: 1.8, color: OUTLINE });
      }
    }
    g.poly(sx < 0 ? [-146, -62, -60, -62, -68, -96, -138, -96] : [60, -62, 146, -62, 138, -96, 68, -96]).fill(0x3f6aa5).stroke({ width: 3, color: 0x1f3550 });
    roofTiles(g, -62, sx < 0 ? -146 : 60, sx < 0 ? -60 : 146, -96, sx < 0 ? -138 : 68, sx < 0 ? -68 : 138, 8, 13, 0x1f3550, 0.5);
  }
  g.rect(-66, -108, 132, 108).fill(0xe0d8c3).stroke({ width: 2.2, color: OUTLINE });
  speckle(g, -66, -108, 132, 108, 160, 15);
  g.roundRect(-22, -62, 44, 62, 20).fill(0x4a3426).stroke({ width: 2.5, color: OUTLINE });
  for (const x of [-52, 36]) g.rect(x, -92, 16, 22).fill(0xffe9a0).stroke({ width: 1.8, color: OUTLINE });

  // Keep roof.
  g.poly([-78, -104, 78, -104, 58, -148, -58, -148]).fill(0x3f6aa5).stroke({ width: 3, color: 0x1f3550 });
  roofTiles(g, -104, -78, 78, -148, -58, 58, 8, 13, 0x1f3550, 0.5);
  g.rect(-80, -104, 160, 6).fill({ color: 0x000000, alpha: 0.2 });

  // The cloud emblem.
  g.circle(0, -80, 15).fill(0x2f6fb5).stroke({ width: 2, color: 0xe8c15a });
  for (const [x, y, r] of [[-5, -78, 5], [1, -83, 6], [6, -78, 5]]) g.circle(x, y, r).fill(0xffffff);
  g.rect(-10, -78, 20, 5).fill(0xffffff);

  // A flag that waves.
  g.moveTo(0, -148).lineTo(0, -196).stroke({ width: 3, color: 0x5a4a3a });
  const flag = new Graphics().poly([0, 0, 46, 8, 0, 22]).fill(0xe8c15a).stroke({ width: 1.8, color: 0x7a5a1f });
  flag.position.set(0, -196);

  root.addChild(g, flag);
  return {
    body: root,
    hit: new Rectangle(-148, -198, 296, 202),
    width: 250,
    animate: (t) => {
      flag.scale.x = 1 + Math.sin(t * 3) * 0.14;
      flag.skew.y = Math.sin(t * 3.4) * 0.12;
    },
  };
}

function drawGuildHall(): Drawn {
  const g = new Graphics();
  g.ellipse(14, -2, 108, 19).fill({ color: 0x000000, alpha: 0.24 });

  g.rect(-86, -62, 172, 62).fill(0xefdcae).stroke({ width: 2.2, color: OUTLINE });
  speckle(g, -86, -62, 172, 62, 170, 16);
  for (const x of [-86, -30, 30, 86]) g.rect(x - 3, -62, 6, 62).fill(0x7a5230);

  // Arched door and a serving window with a counter.
  g.roundRect(-16, -46, 32, 46, 14).fill(0x6b3f1f).stroke({ width: 2.5, color: OUTLINE });
  g.circle(8, -22, 2.2).fill(0xe8c15a);
  g.rect(-74, -48, 36, 24).fill(0x9fd3e8).stroke({ width: 2.5, color: OUTLINE });
  g.rect(-78, -24, 44, 6).fill(0x9a6a35).stroke({ width: 1.8, color: OUTLINE });

  // Menu board: the catalogue.
  g.rect(40, -52, 38, 36).fill(0x3b2f27).stroke({ width: 2.2, color: OUTLINE });
  for (let i = 0; i < 4; i++) {
    g.moveTo(45, -45 + i * 8).lineTo(55 + (i % 2) * 8, -45 + i * 8).stroke({ width: 1.5, color: 0xf2ead3, alpha: 0.85 });
    g.circle(70, -45 + i * 8, 2).fill(0xe8c15a);
  }

  // Warm orange roof.
  g.poly([-100, -56, 100, -56, 90, -102, -90, -102]).fill(0xd1782e).stroke({ width: 3, color: 0x6b3510 });
  roofTiles(g, -56, -100, 100, -102, -90, 90, 8, 13, 0x8a4a14, 0.5);
  g.moveTo(-90, -102).lineTo(90, -102).stroke({ width: 4, color: 0x8a4a14 });
  g.rect(-92, -56, 184, 7).fill({ color: 0x000000, alpha: 0.2 });

  // Sign with a little cloud over the door.
  g.roundRect(-28, -86, 56, 20, 4).fill(0x2f6fb5).stroke({ width: 2, color: 0x1f3550 });
  for (const [x, y, r] of [[-7, -75, 5], [0, -79, 6], [7, -75, 5]]) g.circle(x, y, r).fill(0xffffff);
  g.rect(-11, -75, 22, 5).fill(0xffffff);

  return { body: g, hit: new Rectangle(-102, -104, 204, 108), width: 172 };
}

function drawSignpost(): Drawn {
  const root = new Container();
  const g = new Graphics();
  g.ellipse(8, -2, 46, 10).fill({ color: 0x000000, alpha: 0.28 });

  // A heap of stones and a tall post.
  g.ellipse(0, -3, 24, 9).fill(0x8f8b80).stroke({ width: 2, color: OUTLINE });
  g.ellipse(-6, -8, 12, 6).fill(0xb4afa2);
  g.rect(-5, -118, 10, 116).fill(0x8a6038).stroke({ width: 2, color: OUTLINE });
  g.rect(-1, -118, 6, 116).fill({ color: 0x000000, alpha: 0.18 });

  // Three boards pointing different ways, each with a few lines of "writing".
  const boards: [number, number, number, number][] = [[-100, 1, 74, 0xc79a5a], [-76, -1, 64, 0xb98a52], [-52, 1, 54, 0xd2a868]];
  for (const [y, dir, len, color] of boards) {
    const tip = dir * (len + 14);
    g.poly([-dir * 24, y - 10, dir * len, y - 10, tip, y, dir * len, y + 10, -dir * 24, y + 10])
      .fill(color)
      .stroke({ width: 2, color: OUTLINE });
    for (const k of [-3, 3]) g.moveTo(dir * (len * 0.7), y + k).lineTo(dir * (len * 0.1), y + k).stroke({ width: 1.6, color: 0x5a3d20, alpha: 0.7 });
    g.circle(0, y, 2.2).fill(0x4a3220);
  }

  // A lantern on top.
  g.moveTo(0, -118).lineTo(0, -128).stroke({ width: 2, color: OUTLINE });
  g.circle(0, -140, 18).fill({ color: 0xffd36a, alpha: 0.22 });
  g.roundRect(-7, -142, 14, 16, 3).fill(0xffe9a0).stroke({ width: 2, color: OUTLINE });
  g.poly([-9, -142, 9, -142, 0, -152]).fill(0x4a3220);

  root.addChild(g);
  return { body: root, hit: new Rectangle(-62, -156, 124, 160), width: 80 };
}

function drawMasonry(): Drawn {
  const root = new Container();
  const g = new Graphics();
  g.ellipse(14, -2, 118, 20).fill({ color: 0x000000, alpha: 0.24 });

  // Stone walls, laid in courses.
  g.rect(-84, -62, 168, 62).fill(0xbdb6a6).stroke({ width: 2.2, color: OUTLINE });
  for (let r = 0; r < 4; r++) {
    const y = -62 + r * 15.5;
    g.moveTo(-84, y).lineTo(84, y);
    for (let x = -84 + (r % 2) * 14; x < 84; x += 28) g.moveTo(x, y).lineTo(x, y + 15.5);
  }
  g.stroke({ width: 1.2, color: 0x7d7668, alpha: 0.7 });

  // Wide open front: the working yard.
  g.roundRect(-30, -48, 60, 48, 10).fill(0x2f2a26).stroke({ width: 2.5, color: OUTLINE });
  g.rect(-20, -16, 40, 16).fill(0xd2cdbf).stroke({ width: 1.6, color: OUTLINE }); // a block on the bench
  g.rect(-14, -23, 28, 7).fill(0xe2ded2).stroke({ width: 1.4, color: OUTLINE });

  // Slate roof.
  g.poly([-98, -56, 98, -56, 88, -100, -88, -100]).fill(0x7e8a96).stroke({ width: 3, color: 0x38424d });
  roofTiles(g, -56, -96, 96, -100, -86, 86, 8, 13, 0x4a5662, 0.55);
  g.moveTo(-88, -100).lineTo(88, -100).stroke({ width: 4, color: 0x4a5662 });
  g.rect(-90, -56, 180, 6).fill({ color: 0x000000, alpha: 0.2 });

  // A pile of cut blocks on the left.
  for (const [x, y, w] of [[-122, -8, 30], [-94, -8, 30], [-112, -22, 30], [-98, -36, 28]] as const) {
    g.rect(x, y, w, 14).fill(0xd8d3c6).stroke({ width: 1.6, color: OUTLINE });
    g.rect(x, y, w, 4).fill({ color: 0xffffff, alpha: 0.35 });
  }

  // A tripod crane on the right, lifting a block.
  g.moveTo(112, -2).lineTo(124, -86).moveTo(136, -2).lineTo(124, -86).moveTo(124, -86).lineTo(124, -92);
  g.stroke({ width: 4, color: 0x8a5a2a });
  g.moveTo(124, -86).lineTo(124, -52).stroke({ width: 1.5, color: 0x5a4a3a });
  g.rect(112, -52, 24, 16).fill(0xd8d3c6).stroke({ width: 1.6, color: OUTLINE });
  g.circle(124, -90, 3.5).fill(0x4a3a2a);

  root.addChild(g);
  return { body: root, hit: new Rectangle(-124, -104, 262, 108), width: 200 };
}

function drawQuarry(): Drawn {
  const g = new Graphics();
  g.ellipse(14, -2, 128, 21).fill({ color: 0x000000, alpha: 0.26 });

  // The rock face, lit from the upper left.
  g.poly([-120, 0, -112, -52, -84, -92, -40, -112, 8, -100, 52, -118, 98, -84, 116, -36, 122, 0])
    .fill(0x9a968c)
    .stroke({ width: 2.6, color: OUTLINE });
  g.poly([-112, -52, -84, -92, -40, -112, -34, -70, -78, -44]).fill(0xbcb8ac);
  g.poly([8, -100, 52, -118, 60, -78, 20, -66]).fill(0xb2aea2);
  g.poly([52, -118, 98, -84, 116, -36, 70, -50, 60, -78]).fill({ color: 0x000000, alpha: 0.2 });
  g.poly([-34, -70, 20, -66, 28, -20, -30, -18]).fill({ color: 0x000000, alpha: 0.1 });
  g.moveTo(-60, -80).lineTo(-52, -52).lineTo(-64, -30).moveTo(36, -96).lineTo(30, -66).lineTo(42, -40);
  g.stroke({ width: 1.6, color: 0x6a665c, alpha: 0.8 });

  // Cut steps and the working entrance with timber props.
  g.rect(-36, 0, 72, 10).fill(0x8a867c).stroke({ width: 1.6, color: OUTLINE });
  g.roundRect(-24, -52, 48, 52, 6).fill(0x2b2420).stroke({ width: 2.5, color: OUTLINE });
  g.rect(-30, -54, 6, 54).fill(0x8a5a2a).stroke({ width: 1.6, color: OUTLINE });
  g.rect(24, -54, 6, 54).fill(0x8a5a2a).stroke({ width: 1.6, color: OUTLINE });
  g.rect(-34, -60, 68, 8).fill(0x9a6a35).stroke({ width: 1.8, color: OUTLINE });
  g.rect(-14, -20, 28, 20).fill(0xd2cdbf).stroke({ width: 1.4, color: OUTLINE }); // a block ready to go

  // Stacked blocks and a hand cart of rubble.
  for (const [x, y] of [[62, -12], [84, -12], [72, -26]] as const) {
    g.rect(x, y, 24, 14).fill(0xd8d3c6).stroke({ width: 1.6, color: OUTLINE });
    g.rect(x, y, 24, 4).fill({ color: 0xffffff, alpha: 0.35 });
  }
  g.rect(-102, -16, 30, 12).fill(0x8a5a2a).stroke({ width: 1.8, color: OUTLINE });
  for (const [x, y, r] of [[-96, -19, 5], [-86, -20, 6], [-77, -18, 4]] as const) g.circle(x, y, r).fill(0xa8a498).stroke({ width: 1.2, color: OUTLINE });
  g.circle(-94, -2, 5).fill(0x4a3220).stroke({ width: 1.2, color: OUTLINE });
  g.circle(-80, -2, 5).fill(0x4a3220).stroke({ width: 1.2, color: OUTLINE });

  return { body: g, hit: new Rectangle(-124, -120, 250, 124), width: 220 };
}

function drawMine(): Drawn {
  const root = new Container();
  const g = new Graphics();
  g.ellipse(14, -2, 112, 20).fill({ color: 0x000000, alpha: 0.26 });

  // A brown hill with gold flecks.
  g.poly([-104, 0, -96, -46, -62, -82, -16, -94, 36, -88, 78, -66, 102, -30, 108, 0])
    .fill(0x7b6a5e)
    .stroke({ width: 2.6, color: OUTLINE });
  g.poly([-96, -46, -62, -82, -16, -94, -12, -62, -58, -40]).fill(0x998576);
  g.poly([36, -88, 78, -66, 102, -30, 60, -40]).fill({ color: 0x000000, alpha: 0.22 });
  for (const [x, y] of [[-70, -60], [-40, -78], [-62, -36], [48, -66], [74, -44], [20, -80], [-20, -50], [60, -24]] as const) {
    g.circle(x, y, 2.6).fill(0xf0c84a);
    g.circle(x - 0.8, y - 0.8, 0.9).fill(0xfff3b0);
  }

  // The tunnel mouth in a timber frame.
  g.roundRect(-26, -54, 52, 54, 12).fill(0x1c1714).stroke({ width: 2.5, color: OUTLINE });
  g.rect(-32, -56, 7, 56).fill(0x8a5a2a).stroke({ width: 1.6, color: OUTLINE });
  g.rect(25, -56, 7, 56).fill(0x8a5a2a).stroke({ width: 1.6, color: OUTLINE });
  g.rect(-36, -64, 72, 9).fill(0x9a6a35).stroke({ width: 1.8, color: OUTLINE });

  // Rails running out of the tunnel, and an ore cart.
  g.moveTo(-10, -6).lineTo(-22, 16).moveTo(10, -6).lineTo(22, 16).stroke({ width: 2.2, color: 0x6a6f76 });
  for (const y of [-2, 4, 10]) g.moveTo(-9 - (y + 2) * 0.5, y).lineTo(9 + (y + 2) * 0.5, y).stroke({ width: 2.4, color: 0x7a4a24 });
  g.poly([-70, -4, -46, -4, -42, -22, -74, -22]).fill(0x6a6f76).stroke({ width: 1.8, color: OUTLINE });
  for (const [x, y, r] of [[-66, -24, 4], [-58, -27, 5], [-50, -24, 4]] as const) g.circle(x, y, r).fill(0xf0c84a).stroke({ width: 1.1, color: 0x8a6a10 });
  g.circle(-64, -2, 4.5).fill(0x3a3a3a);
  g.circle(-52, -2, 4.5).fill(0x3a3a3a);

  // A wooden head frame with a wheel on top of the hill.
  g.moveTo(64, -70).lineTo(76, -128).moveTo(92, -64).lineTo(76, -128).moveTo(66, -96).lineTo(90, -96);
  g.stroke({ width: 4, color: 0x8a5a2a });
  g.circle(76, -128, 8).fill(0x5a4a3a).stroke({ width: 2, color: OUTLINE });
  g.circle(76, -128, 2.6).fill(0xc9ced4);

  // A lantern by the entrance that flickers.
  const lamp = new Graphics();
  lamp.circle(0, 0, 14).fill({ color: 0xffd36a, alpha: 0.3 });
  lamp.roundRect(-4, -5, 8, 10, 2).fill(0xffe9a0).stroke({ width: 1.5, color: OUTLINE });
  lamp.position.set(42, -34);
  g.moveTo(42, -56).lineTo(42, -40).stroke({ width: 1.6, color: OUTLINE });

  root.addChild(g, lamp);
  return {
    body: root,
    hit: new Rectangle(-108, -138, 220, 144),
    width: 200,
    animate: (t) => {
      lamp.alpha = 0.78 + 0.22 * Math.sin(t * 7) * Math.sin(t * 2.3);
    },
  };
}


function drawLibrary(): Drawn {
  const root = new Container();
  const g = new Graphics();
  g.ellipse(14, -2, 132, 22).fill({ color: 0x000000, alpha: 0.26 });

  // A wide stone hall with a triangular front and columns.
  g.rect(-118, -88, 236, 88).fill(0xd8cfb8).stroke({ width: 2.4, color: OUTLINE });
  speckle(g, -118, -88, 236, 88, 40, 21);
  g.poly([-128, -88, 0, -140, 128, -88]).fill(0x8a5a3a).stroke({ width: 2.4, color: OUTLINE });
  g.poly([-110, -90, 0, -132, 110, -90]).fill(0xe9e2d0).stroke({ width: 1.6, color: OUTLINE });
  g.circle(0, -105, 9).fill(0x3b6ea5).stroke({ width: 1.8, color: OUTLINE });
  g.circle(0, -105, 3.5).fill(0xffffff);

  // Windows full of books: every one is an example.
  const cols = [0xc0392b, 0x3b6ea5, 0xe3b04a, 0x3f8f4a, 0x8a4fb0, 0x3aa59a];
  for (const x of [-96, -52, 28, 72]) {
    g.roundRect(x, -72, 34, 50, 8).fill(0x3b2f27).stroke({ width: 2, color: OUTLINE });
    for (let r = 0; r < 3; r++) {
      for (let i = 0; i < 5; i++) {
        g.rect(x + 4 + i * 5.4, -66 + r * 15, 4.2, 12).fill(cols[(i + r * 2 + Math.abs(x)) % cols.length]);
      }
    }
  }
  // Columns and a big door with steps.
  for (const x of [-118, -62, 62, 118]) g.rect(x - 5, -88, 10, 88).fill(0xece5d2).stroke({ width: 1.6, color: OUTLINE });
  g.roundRect(-22, -58, 44, 58, 20).fill(0x5a3a20).stroke({ width: 2.2, color: OUTLINE });
  g.moveTo(0, -56).lineTo(0, 0).stroke({ width: 1.4, color: OUTLINE });
  g.rect(-34, -4, 68, 4).fill(0xbfb8a4).stroke({ width: 1.4, color: OUTLINE });

  // A cart of books waiting to be read.
  g.rect(78, -12, 36, 8).fill(0x8a5a2a).stroke({ width: 1.4, color: OUTLINE });
  for (const [x, y, c] of [[82, -20, 0xc0392b], [94, -22, 0x3b6ea5], [105, -19, 0x3f8f4a]] as const) {
    g.rect(x, y, 10, 10).fill(c).stroke({ width: 1, color: OUTLINE });
  }
  g.circle(86, -4, 4).fill(0x3a3a3a);
  g.circle(106, -4, 4).fill(0x3a3a3a);

  root.addChild(g);
  return { body: root, hit: new Rectangle(-130, -142, 262, 146), width: 240 };
}

function drawOracle(): Drawn {
  const root = new Container();
  const g = new Graphics();
  g.ellipse(14, -2, 112, 20).fill({ color: 0x000000, alpha: 0.26 });

  // A round marble temple with a dome and steps.
  g.rect(-84, -78, 168, 78).fill(0xe6e0d4).stroke({ width: 2.4, color: OUTLINE });
  g.poly([-96, -78, -88, -96, 88, -96, 96, -78]).fill(0xcfc8b8).stroke({ width: 2, color: OUTLINE });
  g.moveTo(-84, -96).quadraticCurveTo(0, -190, 84, -96).fill(0x3b6ea5).stroke({ width: 2.4, color: OUTLINE });
  g.moveTo(-70, -100).quadraticCurveTo(-20, -168, 0, -170).quadraticCurveTo(-30, -130, -40, -100).fill({ color: 0xffffff, alpha: 0.18 });
  g.rect(-96, -6, 192, 6).fill(0xbfb8a4).stroke({ width: 1.4, color: OUTLINE });
  g.rect(-90, -12, 180, 6).fill(0xcfc8b8).stroke({ width: 1.4, color: OUTLINE });
  for (const x of [-72, -36, 36, 72]) g.rect(x - 5, -78, 10, 66).fill(0xf4efe3).stroke({ width: 1.6, color: OUTLINE });

  // A glowing network on the back wall: layers of nodes joined by lines.
  g.roundRect(-26, -72, 52, 56, 6).fill(0x1f2f4a).stroke({ width: 2, color: OUTLINE });
  const layers = [[-14, 0, 14], [-20, -7, 7, 20], [-10, 10]] as const;
  const pos: [number, number][][] = layers.map((ys, li) => ys.map((y) => [-16 + li * 16, -44 + y] as [number, number]));
  for (let li = 0; li < pos.length - 1; li++)
    for (const a of pos[li]) for (const b of pos[li + 1]) g.moveTo(a[0], a[1]).lineTo(b[0], b[1]).stroke({ width: 0.9, color: 0x5aa7e8, alpha: 0.7 });
  for (const layer of pos) for (const [x, y] of layer) g.circle(x, y, 3.2).fill(0xbfe3ff).stroke({ width: 1, color: 0x2a6aa8 });

  // A crystal on top that pulses when the oracle thinks.
  const glow = new Graphics();
  glow.circle(0, 0, 22).fill({ color: 0x7ec8ff, alpha: 0.28 });
  glow.poly([0, -11, 7, 0, 0, 11, -7, 0]).fill(0xbfe3ff).stroke({ width: 1.8, color: 0x2a6aa8 });
  glow.position.set(0, -182);
  g.moveTo(0, -176).lineTo(0, -170).stroke({ width: 2, color: OUTLINE });

  root.addChild(g, glow);
  return {
    body: root,
    hit: new Rectangle(-98, -196, 196, 200),
    width: 200,
    animate: (t) => {
      glow.alpha = 0.7 + 0.3 * Math.sin(t * 2.6);
      glow.scale.set(1 + 0.08 * Math.sin(t * 2.6));
    },
  };
}

/** The docking pad that every floating world rests on, with a faint beam up to the world. */
function dockingPad(g: Graphics, topY: number): void {
  g.ellipse(14, -2, 74, 14).fill({ color: 0x000000, alpha: 0.28 });
  g.poly([-16, -6, 16, -6, 30, topY, -30, topY]).fill({ color: 0x8fd0ff, alpha: 0.1 });
  g.ellipse(0, -5, 46, 10).fill(0x2a3350).stroke({ width: 2.2, color: 0x6a7cc0 });
  g.ellipse(0, -7, 34, 6.5).fill(0x3b4672);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.circle(Math.cos(a) * 40, -5 + Math.sin(a) * 8, 1.8).fill(i % 2 ? 0x7ee0ff : 0xffe27a);
  }
}

/** A sphere with detail painted inside it, shaded from the upper left. */
function sphere(r: number, paint: (g: Graphics) => void): Container {
  const c = new Container();
  const inside = new Graphics();
  paint(inside);
  inside.circle(r * 0.42, r * 0.38, r * 1.12).fill({ color: 0x050816, alpha: 0.38 }); // night side
  inside.ellipse(-r * 0.38, -r * 0.42, r * 0.34, r * 0.2).fill({ color: 0xffffff, alpha: 0.16 });
  const clip = new Graphics().circle(0, 0, r).fill(0xffffff);
  c.addChild(inside, clip);
  inside.mask = clip;
  const rim = new Graphics().circle(0, 0, r).stroke({ width: 2.2, color: 0x0c1430, alpha: 0.9 });
  c.addChild(rim);
  return c;
}

function floatingWorld(r: number, rise: number, make: () => Container, halo: number, extra?: (root: Container, hover: Container) => (t: number) => void): Drawn {
  const root = new Container();
  const g = new Graphics();
  dockingPad(g, -(rise - r + 4));
  const hover = new Container();
  hover.position.set(0, -rise);
  const atmos = new Graphics().circle(0, 0, r + 14).fill({ color: halo, alpha: 0.14 }).circle(0, 0, r + 6).fill({ color: halo, alpha: 0.2 });
  hover.addChild(atmos, make());
  root.addChild(g, hover);
  const more = extra?.(root, hover);
  return {
    body: root,
    hit: new Rectangle(-r - 12, -(rise + r + 14), 2 * r + 24, rise + r + 18),
    width: 150,
    animate: (t) => {
      hover.y = -rise + Math.sin(t * 0.9 + r) * 2.4;
      atmos.alpha = 0.8 + 0.2 * Math.sin(t * 1.7);
      more?.(t);
    },
  };
}

interface StarPalette {
  rays: number;
  rim: number;
  body: number;
  mid: number;
  glint: number;
  spots: number;
  halo: number;
  /** Surface mottling for giants. */
  grains?: number;
}

/** A star: a bright ball with a ring of rotating rays. The palette sets its colour. */
function makeStar(r: number, rise: number, pal: StarPalette, spin = 0.12): Drawn {
  return floatingWorld(
    r,
    rise,
    () => {
      const c = new Container();
      const rays = new Graphics();
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const len = i % 2 ? r + 18 : r + 30;
        rays.poly([Math.cos(a - 0.12) * r, Math.sin(a - 0.12) * r, Math.cos(a) * len, Math.sin(a) * len, Math.cos(a + 0.12) * r, Math.sin(a + 0.12) * r]).fill({ color: pal.rays, alpha: 0.8 });
      }
      const body = new Graphics();
      body.circle(0, 0, r).fill(pal.body).stroke({ width: 2.4, color: pal.rim });
      body.circle(-r * 0.08, -r * 0.08, r * 0.78).fill(pal.mid);
      body.circle(-r * 0.2, -r * 0.23, r * 0.4).fill({ color: pal.glint, alpha: 0.6 });
      const k = r / 70;
      for (const [x, y, rr] of [[18, 10, 6], [-22, 18, 4.5], [30, -18, 4], [4, -30, 3.5]] as const) body.ellipse(x * k, y * k, rr * k, rr * k * 0.7).fill({ color: pal.spots, alpha: 0.55 });
      if (pal.grains !== undefined) {
        const rng = mulberry32(99);
        for (let i = 0; i < 26; i++) {
          const a = rng() * Math.PI * 2;
          const d = Math.sqrt(rng()) * r * 0.86;
          body.circle(Math.cos(a) * d, Math.sin(a) * d, 3 + rng() * 5).fill({ color: pal.grains, alpha: 0.35 });
        }
      }
      c.addChild(rays, body);
      (c as Container & { rays?: Graphics }).rays = rays;
      return c;
    },
    pal.halo,
    (_root, hover) => {
      const rays = (hover.children[1] as Container & { rays?: Graphics }).rays!;
      return (t) => {
        rays.rotation = t * spin;
        rays.alpha = 0.8 + 0.2 * Math.sin(t * 2.1);
      };
    },
  );
}

/** Our Sun: yellow. */
function drawStar(): Drawn {
  return makeStar(70, 98, { rays: 0xffb83a, rim: 0xb86a14, body: 0xffc93c, mid: 0xffdf6a, glint: 0xfff6c0, spots: 0xc07a1a, halo: 0xffd36a });
}

/** A hot blue star, so that it is easy to tell from our Sun. */
function drawBlueStar(): Drawn {
  return makeStar(62, 92, { rays: 0x6aa8ff, rim: 0x1f4a9a, body: 0x7ab8ff, mid: 0xb4d8ff, glint: 0xf0f8ff, spots: 0x3a6ac0, halo: 0x8fc8ff }, 0.2);
}

/** A swollen, cool red giant: huge, dim-looking and mottled. */
function drawRedGiant(): Drawn {
  return makeStar(88, 112, { rays: 0xd8482a, rim: 0x7a1e10, body: 0xe5532e, mid: 0xf27a48, glint: 0xffc8a0, spots: 0x8a2010, halo: 0xff6a4a, grains: 0xffb070 }, 0.05);
}

function drawEarth(): Drawn {
  const r = 58;
  return floatingWorld(r, 82, () => {
    const s = sphere(r, (g) => {
      g.circle(0, 0, r).fill(0x2f6fb5);
      g.circle(-6, -8, r * 0.8).fill(0x3a82cc);
      g.poly([-34, -22, -20, -36, -4, -30, -10, -14, -22, -4, -34, -8]).fill(0x4f9f48).stroke({ width: 1, color: 0x2f6a2a });
      g.poly([10, -10, 28, -22, 40, -6, 30, 12, 20, 30, 10, 18]).fill(0x5faa52).stroke({ width: 1, color: 0x2f6a2a });
      g.poly([-20, 22, -6, 20, -4, 40, -18, 44]).fill(0x4f9f48);
      g.ellipse(0, -r + 5, 22, 8).fill(0xf4f8ff);
      g.ellipse(0, r - 5, 18, 6).fill(0xf4f8ff);
      for (const [x, y, w] of [[-22, -10, 20], [18, 2, 18], [-4, 26, 16], [24, -34, 14]] as const) g.ellipse(x, y, w, 4).fill({ color: 0xffffff, alpha: 0.75 });
    });
    return s;
  }, 0x7ec8ff);
}

function drawMars(): Drawn {
  const r = 46;
  return floatingWorld(r, 70, () => {
    return sphere(r, (g) => {
      g.circle(0, 0, r).fill(0xc1502e);
      g.circle(-5, -6, r * 0.8).fill(0xd2663a);
      g.poly([-30, 4, -14, -4, 4, 6, -6, 20, -26, 22]).fill({ color: 0x8f3a1e, alpha: 0.55 });
      g.ellipse(0, -r + 4, 14, 5).fill(0xf4f0ea);
      for (const [x, y, w] of [[16, 10, 7], [-14, -14, 5], [22, -10, 4], [-2, 28, 5]] as const) {
        g.ellipse(x, y, w, w * 0.7).fill({ color: 0x7a2a14, alpha: 0.6 }).stroke({ width: 1, color: 0xe08a5a, alpha: 0.6 });
      }
    });
  }, 0xff9a6a);
}

function drawJupiter(): Drawn {
  const r = 74;
  return floatingWorld(r, 100, () => {
    return sphere(r, (g) => {
      g.circle(0, 0, r).fill(0xe3c9a0);
      const bands: [number, number, number][] = [[-70, 16, 0xc79a6a], [-46, 12, 0xf2e2c4], [-28, 16, 0xb97a4a], [-8, 14, 0xefd9b0], [10, 18, 0xc48a56], [34, 12, 0xf0dcb8], [50, 18, 0xb98a5a]];
      for (const [y, h, c] of bands) g.rect(-r, y, 2 * r, h).fill(c);
      g.ellipse(24, 22, 15, 9).fill(0xc0502e).stroke({ width: 1.4, color: 0x8a3216 });
      g.ellipse(24, 22, 7, 4).fill(0xe0784a);
    });
  }, 0xffd9a0);
}

function drawStation(): Drawn {
  const r = 70;
  return floatingWorld(r, 80, () => {
    const c = new Container();
    const g = new Graphics();
    // A long truss with big solar wings, a few modules and a dish.
    g.rect(-70, -3, 140, 6).fill(0x9aa3ad).stroke({ width: 1.6, color: 0x2a3240 });
    for (const x of [-66, -42, 42, 66]) {
      g.rect(x - 11, -34, 22, 26).fill(0x2f5fa8).stroke({ width: 1.4, color: 0x1a2f55 });
      g.rect(x - 11, 8, 22, 26).fill(0x2f5fa8).stroke({ width: 1.4, color: 0x1a2f55 });
      g.moveTo(x, -34).lineTo(x, -8).moveTo(x, 8).lineTo(x, 34).moveTo(x - 11, -21).lineTo(x + 11, -21).moveTo(x - 11, 21).lineTo(x + 11, 21).stroke({ width: 0.9, color: 0x7aa7e8 });
    }
    g.roundRect(-26, -12, 52, 24, 8).fill(0xe6e8ec).stroke({ width: 2, color: 0x2a3240 });
    g.roundRect(-14, -22, 28, 11, 5).fill(0xf4f5f7).stroke({ width: 1.6, color: 0x2a3240 });
    g.roundRect(-14, 11, 28, 11, 5).fill(0xcfd3d9).stroke({ width: 1.6, color: 0x2a3240 });
    for (const x of [-16, -4, 8, 18]) g.circle(x, 0, 2.6).fill(0x7ec8f3).stroke({ width: 1, color: 0x2a3240 });
    g.moveTo(0, -22).lineTo(0, -36).stroke({ width: 1.6, color: 0x4a5058 });
    g.moveTo(-9, -46).quadraticCurveTo(0, -30, 9, -46).fill(0xdcdfe4).stroke({ width: 1.4, color: 0x4a5058 });
    c.addChild(g);
    return c;
  }, 0x7ec8ff, (_root, hover) => (t) => {
    hover.rotation = Math.sin(t * 0.5) * 0.06;
  });
}

/**
 * A black hole: a dark sphere ringed by a hot accretion disk. Gas drifts in from the rim,
 * speeds up as it falls (inner gas orbits faster, as Kepler's laws say), glows hotter and
 * vanishes at the horizon. The disk is tilted, so its far half passes behind the hole and
 * its near half in front.
 */
function drawBlackHole(): Drawn {
  const rise = 108;
  const R = 40; // the event horizon
  const RIM = 120; // outer edge of the disk
  const TILT = 0.27;

  const root = new Container();
  const pad = new Graphics();
  dockingPad(pad, -(rise - R + 4));

  const hover = new Container();
  hover.position.set(0, -rise);

  const halo = new Graphics();
  for (const [r, a] of [[RIM, 0.05], [RIM * 0.8, 0.06], [R + 34, 0.1], [R + 18, 0.14]] as const) halo.circle(0, 0, r).fill({ color: 0xff8a3a, alpha: a });

  // Faint bands of the disk. The upper arc goes behind the hole, the lower arc in front of it.
  const arc = (g: Graphics, rx: number, from: number, to: number, width: number, color: number, alpha: number): void => {
    for (let i = 0; i <= 28; i++) {
      const a = from + ((to - from) * i) / 28;
      const x = Math.cos(a) * rx;
      const y = Math.sin(a) * rx * TILT;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke({ width, color, alpha, cap: 'round' });
  };
  const bandsBack = new Graphics();
  const bandsFront = new Graphics();
  for (const [rx, w, c, a] of [[112, 12, 0xd2552a, 0.22], [86, 12, 0xff8a3a, 0.3], [62, 9, 0xffc060, 0.4]] as const) {
    arc(bandsBack, rx, Math.PI, Math.PI * 2, w, c, a);
    arc(bandsFront, rx, 0, Math.PI, w, c, a);
  }

  // The horizon and the light that the hole bends around itself.
  const hole = new Graphics();
  hole.circle(0, 0, R).fill(0x020206);
  hole.circle(0, 0, R).stroke({ width: 3.2, color: 0xffe0a8, alpha: 0.95 });
  arc(hole, R + 11, Math.PI * 1.04, Math.PI * 1.96, 5, 0xffb050, 0.75); // lensed far side of the disk, over the top
  arc(hole, R + 9, Math.PI * 0.2, Math.PI * 0.8, 3, 0xff8a3a, 0.45);

  // Gas falling in.
  const back = new Graphics();
  const front = new Graphics();
  const rng = mulberry32(77);
  const gas = Array.from({ length: 84 }, () => ({ a: rng() * Math.PI * 2, s: rng(), k: 0.85 + rng() * 0.3 }));
  const heat = (u: number): number => {
    const r = Math.round(255);
    const g = Math.round(110 + 130 * u);
    const b = Math.round(40 + 170 * u * u);
    return (r << 16) | (g << 8) | b;
  };

  root.addChild(pad, hover);
  hover.addChild(halo, bandsBack, back, hole, front, bandsFront);

  return {
    body: root,
    hit: new Rectangle(-RIM - 8, -(rise + R + 56), 2 * RIM + 16, rise + R + 60),
    width: 170,
    animate: (t) => {
      hover.y = -rise + Math.sin(t * 0.7) * 2;
      halo.alpha = 0.8 + 0.2 * Math.sin(t * 1.3);
      back.clear();
      front.clear();
      for (const p of gas) {
        const u = (t * 0.07 * p.k + p.s) % 1; // 0 at the rim, 1 at the horizon
        const r = RIM - u * (RIM - (R + 4));
        const ang = p.a + t * 0.9 * Math.pow(RIM / r, 1.5) * 0.4;
        const sin = Math.sin(ang);
        const fade = Math.min(1, u * 12) * Math.min(1, (1 - u) * 10);
        const g = sin > 0 ? front : back;
        g.circle(Math.cos(ang) * r, sin * r * TILT, 1.3 + u * 1.9).fill({ color: heat(u), alpha: (0.3 + 0.65 * u) * fade });
      }
    },
  };
}

/** An alien home world: teal seas, amber land and pale pink clouds, so it does not look like Earth. */
function drawHomeWorld(): Drawn {
  const r = 58;
  return floatingWorld(r, 82, () => {
    return sphere(r, (g) => {
      g.circle(0, 0, r).fill(0x1d8f8a);
      g.circle(-6, -8, r * 0.8).fill(0x2aa8a0);
      g.poly([-34, -22, -20, -36, -4, -30, -10, -14, -22, -4, -34, -8]).fill(0xd9893a).stroke({ width: 1, color: 0x8a4a14 });
      g.poly([10, -10, 28, -22, 40, -6, 30, 12, 20, 30, 10, 18]).fill(0xe0a050).stroke({ width: 1, color: 0x8a4a14 });
      g.poly([-20, 22, -6, 20, -4, 40, -18, 44]).fill(0xc9772e);
      g.ellipse(0, -r + 5, 22, 8).fill(0xd8fff6);
      g.ellipse(0, r - 5, 18, 6).fill(0xd8fff6);
      for (const [x, y, w] of [[-22, -10, 20], [18, 2, 18], [-4, 26, 16], [24, -34, 14]] as const) g.ellipse(x, y, w, 4).fill({ color: 0xffd6ea, alpha: 0.7 });
    });
  }, 0x7ef0d8);
}

/** A stellar nursery: a glowing cloud of gas and dust with young stars lighting up inside it. */
function drawNebula(): Drawn {
  const r = 78;
  return floatingWorld(
    r,
    96,
    () => {
      const c = new Container();
      const cloud = new Graphics();
      const rng = mulberry32(5);
      const tints = [0xd45a9a, 0x8a5ad0, 0x5a8ae0, 0xe87ab8];
      for (let i = 0; i < 20; i++) {
        const a = rng() * Math.PI * 2;
        const d = Math.sqrt(rng()) * r * 0.62;
        cloud.circle(Math.cos(a) * d, Math.sin(a) * d * 0.8, 20 + rng() * 22).fill({ color: tints[i % tints.length], alpha: 0.22 });
      }
      cloud.ellipse(-8, 6, 44, 11).fill({ color: 0x1a1230, alpha: 0.45 }); // dark dust lane
      cloud.ellipse(18, -14, 30, 7).fill({ color: 0x1a1230, alpha: 0.35 });
      const stars = new Graphics();
      c.addChild(cloud, stars);
      const pts = Array.from({ length: 14 }, () => ({ a: rng() * Math.PI * 2, d: Math.sqrt(rng()) * r * 0.78, p: rng() * 6 }));
      (c as Container & { redraw?: (t: number) => void }).redraw = (t) => {
        stars.clear();
        for (const q of pts) {
          const tw = 0.5 + 0.5 * Math.sin(t * 2 + q.p);
          const x = Math.cos(q.a) * q.d;
          const y = Math.sin(q.a) * q.d * 0.8;
          stars.circle(x, y, 1.2 + tw * 1.6).fill({ color: 0xffffff, alpha: 0.4 + 0.6 * tw });
          stars.moveTo(x - 4 - tw * 3, y).lineTo(x + 4 + tw * 3, y).moveTo(x, y - 4 - tw * 3).lineTo(x, y + 4 + tw * 3).stroke({ width: 0.8, color: 0xffffff, alpha: 0.35 * tw });
        }
        cloud.rotation = Math.sin(t * 0.15) * 0.08;
      };
      return c;
    },
    0xe87ab8,
    (_root, hover) => {
      const nb = hover.children[1] as Container & { redraw?: (t: number) => void };
      return (t) => nb.redraw?.(t);
    },
  );
}

/** A white dwarf: a tiny, very bright core inside a faint shell of the gas it shed. */
function drawWhiteDwarf(): Drawn {
  const r = 26;
  return floatingWorld(
    r,
    76,
    () => {
      const c = new Container();
      const shell = new Graphics();
      const core = new Graphics();
      core.circle(0, 0, r).fill(0xeaf6ff).stroke({ width: 2, color: 0x4a7ab0 });
      core.circle(-4, -4, r * 0.55).fill({ color: 0xffffff, alpha: 0.9 });
      c.addChild(shell, core);
      (c as Container & { redraw?: (t: number) => void }).redraw = (t) => {
        shell.clear();
        for (const [k, a] of [[0, 0.22], [0.5, 0.16]] as const) {
          const u = (t * 0.12 + k) % 1; // expanding, fading rings
          const rr = r + 14 + u * 44;
          shell.circle(0, 0, rr).stroke({ width: 7 - u * 4, color: 0x7ef0d8, alpha: a * (1 - u) * 2 });
        }
        shell.circle(0, 0, r + 12).fill({ color: 0x7ef0d8, alpha: 0.12 });
      };
      return c;
    },
    0xbfe6ff,
    (_root, hover) => {
      const wd = hover.children[1] as Container & { redraw?: (t: number) => void };
      return (t) => wd.redraw?.(t);
    },
  );
}

/** A supernova: a flash that blows out a ring of glowing debris, again and again. */
function drawSupernova(): Drawn {
  const r = 54;
  return floatingWorld(
    r,
    96,
    () => {
      const c = new Container();
      const blast = new Graphics();
      c.addChild(blast);
      const rng = mulberry32(11);
      const bits = Array.from({ length: 28 }, () => ({ a: rng() * Math.PI * 2, v: 0.7 + rng() * 0.5, s: 1.2 + rng() * 2 }));
      (c as Container & { redraw?: (t: number) => void }).redraw = (t) => {
        blast.clear();
        const u = (t / 5) % 1; // one explosion every 5 seconds
        const grow = 1 - Math.pow(1 - u, 2.2);
        const rr = 10 + grow * 70;
        const fade = Math.max(0, 1 - u * 1.15);
        // Shock shells.
        blast.circle(0, 0, rr).stroke({ width: 10 * (1 - u) + 2, color: 0xff7a3a, alpha: 0.55 * fade });
        blast.circle(0, 0, rr * 0.72).stroke({ width: 6 * (1 - u) + 1, color: 0xffc060, alpha: 0.6 * fade });
        blast.circle(0, 0, rr * 0.45).fill({ color: 0xff9a4a, alpha: 0.25 * fade });
        // Flying debris.
        for (const b of bits) {
          const d = grow * 82 * b.v;
          blast.circle(Math.cos(b.a) * d, Math.sin(b.a) * d, b.s * (1 - u * 0.6)).fill({ color: 0xffe0a0, alpha: 0.9 * fade });
        }
        // The flash and the dying core.
        const flash = Math.max(0, 1 - u * 5);
        blast.circle(0, 0, 14 + flash * 34).fill({ color: 0xffffff, alpha: 0.35 + 0.65 * flash });
        blast.circle(0, 0, 9).fill(0xffffff);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + 0.4;
          const len = (14 + flash * 70) * (i % 2 ? 0.7 : 1);
          blast.moveTo(0, 0).lineTo(Math.cos(a) * len, Math.sin(a) * len).stroke({ width: 3 * flash + 1, color: 0xffffff, alpha: 0.4 + 0.6 * flash });
        }
      };
      return c;
    },
    0xff9a4a,
    (_root, hover) => {
      const sn = hover.children[1] as Container & { redraw?: (t: number) => void };
      return (t) => sn.redraw?.(t);
    },
  );
}

function drawFarm(): Drawn {
  const g = new Graphics();
  g.ellipse(14, -2, 122, 20).fill({ color: 0x000000, alpha: 0.24 });

  // Crop rows on the left.
  g.poly([-128, 0, -62, 0, -58, -22, -118, -22]).fill(0x6b4a2b).stroke({ width: 1.6, color: OUTLINE });
  for (let i = 0; i < 4; i++) {
    const y = -4 - i * 5;
    for (let x = -120 + i * 2; x < -64; x += 9) g.moveTo(x, y).lineTo(x - 1, y - 6).moveTo(x, y).lineTo(x + 3, y - 5).stroke({ width: 2, color: 0x6aa84f });
  }

  // The red barn.
  g.rect(-50, -66, 124, 66).fill(0xb5432f).stroke({ width: 2.2, color: OUTLINE });
  for (let x = -50 + 12; x < 74; x += 12) g.moveTo(x, -66).lineTo(x, 0);
  g.stroke({ width: 1.2, color: 0x7a2a1c, alpha: 0.55 });
  g.rect(-50, -66, 124, 3).fill(0xfdf6e3);
  g.rect(-22, -50, 52, 50).fill(0x8a2f1f).stroke({ width: 2.4, color: OUTLINE });
  g.moveTo(-22, -50).lineTo(30, 0).moveTo(30, -50).lineTo(-22, 0).moveTo(4, -50).lineTo(4, 0);
  g.stroke({ width: 2.4, color: 0xfdf6e3 });
  g.rect(-22, -50, 52, 50).stroke({ width: 3, color: 0xfdf6e3 });

  // Gambrel roof and a hay loft hatch.
  g.poly([-58, -62, 82, -62, 64, -90, 48, -108, -32, -108, -48, -90]).fill(0x5d4a40).stroke({ width: 3, color: 0x2a1f1a });
  roofTiles(g, -62, -58, 82, -90, -48, 64, 8, 13, 0x2e2420, 0.6);
  g.rect(-8, -102, 24, 18).fill(0x3a2a22).stroke({ width: 2, color: OUTLINE });
  g.moveTo(-8, -84).lineTo(16, -102).stroke({ width: 1.6, color: 0xfdf6e3 });
  g.rect(-52, -62, 130, 6).fill({ color: 0x000000, alpha: 0.2 });

  // A haystack, and a fence.
  g.ellipse(96, -12, 22, 16).fill(0xe3c96a).stroke({ width: 2, color: OUTLINE });
  g.ellipse(92, -20, 12, 8).fill(0xf0dc88);
  for (const x of [-132, -104, -76]) g.rect(x, -30, 4, 30).fill(0x9a6a35);
  g.moveTo(-132, -24).lineTo(-60, -24).moveTo(-132, -14).lineTo(-60, -14).stroke({ width: 2.2, color: 0x9a6a35 });

  return { body: g, hit: new Rectangle(-134, -110, 262, 114), width: 210 };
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
  shop: drawShop,
  postoffice: drawPostOffice,
  workshop: drawWorkshop,
  hall: drawHall,
  archive: drawArchive,
  estate: drawEstate,
  guildhall: drawGuildHall,
  signpost: drawSignpost,
  masonry: drawMasonry,
  quarry: drawQuarry,
  mine: drawMine,
  farm: drawFarm,
  library: drawLibrary,
  oracle: drawOracle,
  star: drawStar,
  planet: drawEarth,
  redplanet: drawMars,
  gasgiant: drawJupiter,
  station: drawStation,
  blackhole: drawBlackHole,
  bluestar: drawBlueStar,
  homeworld: drawHomeWorld,
  nebula: drawNebula,
  redgiant: drawRedGiant,
  whitedwarf: drawWhiteDwarf,
  supernova: drawSupernova,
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

  // With a caption (IT realm): the story name stands above the building and what it stands for
  // sits below it, as a small terminal-style chip. Without one: the name below, as before.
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
  const captionBox = new Container();
  if (def.caption) {
    label.anchor.set(0.5, 1);
    label.position.set(0, hit.y - 4);

    const text = makeText({
      text: def.caption,
      style: { fontFamily: CODE_FONT, fontSize: 14, fontWeight: 'bold', fill: 0x7ff0d4 },
    });
    text.anchor.set(0.5);
    const w = text.width + 30;
    text.x = 5;
    const chip = new Graphics()
      .roundRect(-w / 2, -12, w, 24, 6)
      .fill({ color: 0x0d1b26, alpha: 0.92 })
      .stroke({ width: 1.8, color: 0x3fb8a0 });
    // A small "terminal" light at the left edge.
    chip.circle(-w / 2 + 10, 0, 2.4).fill(0xff6a6a);
    captionBox.addChild(chip, text);
    captionBox.position.set(0, 40);
  } else {
    label.anchor.set(0.5, 0);
    label.position.set(0, 26);
  }

  view.addChild(ring, body, label, captionBox);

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
      top: def.at.y + hit.y - (def.caption ? 26 : 0),
      right: def.at.x + hit.x + hit.width,
      bottom: def.at.y + (def.caption ? 58 : 44), // includes the name label or caption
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
