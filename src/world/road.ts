import { Container, Graphics } from 'pixi.js';
import type { FederatedPointerEvent } from 'pixi.js';
import type { GroundTheme, Road } from '../types';
import { distToPolyline, mulberry32 } from '../util';

export interface RoadHandle {
  view: Container;
  setSelected(selected: boolean): void;
}

const HIT_RADIUS = 24;

type Pt = { x: number; y: number };
type Stroker = (g: Graphics, width: number, color: number, alpha?: number) => void;

/** Packed earth with a soft verge, a worn middle and dirt speckle. */
function drawDirt(body: Graphics, pts: Pt[], stroke: Stroker): void {
  stroke(body, 56, 0x2f5f22, 0.16); // shadowed grass at the edge
  stroke(body, 48, 0x5d4a2c, 0.32);
  stroke(body, 41, 0x7a5a36); // dark rim
  stroke(body, 35, 0xa77f4d);
  stroke(body, 28, 0xb78f5a);
  stroke(body, 17, 0xcaa46c, 0.85); // worn middle
  stroke(body, 7, 0xd9b782, 0.5);

  const rng = mulberry32(21);
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len === 0) continue;
    const nx = -(b.y - a.y) / len;
    const ny = (b.x - a.x) / len;
    const at = (d: number, side: number): [number, number] => [
      a.x + ((b.x - a.x) * d) / len + nx * side,
      a.y + ((b.y - a.y) * d) / len + ny * side,
    ];

    // Dirt speckle across the whole width.
    for (let d = 3; d < len; d += 4 + rng() * 5) {
      const [x, y] = at(d, (rng() - 0.5) * 28);
      const dark = rng() > 0.5;
      body.circle(x, y, 0.8 + rng() * 1.4).fill({ color: dark ? 0x7a5a36 : 0xe3c590, alpha: dark ? 0.4 : 0.5 });
    }
    // Pebbles toward the edges.
    for (let d = 8; d < len; d += 12 + rng() * 10) {
      const [x, y] = at(d, (rng() > 0.5 ? 1 : -1) * (9 + rng() * 9));
      body.ellipse(x, y, 1.6 + rng() * 2, 1.2 + rng() * 1.5).fill(rng() > 0.5 ? 0x8f7048 : 0xdbbd86);
      body.ellipse(x - 0.5, y - 0.6, 0.8, 0.5).fill({ color: 0xffffff, alpha: 0.35 });
    }
  }

}

/** A flight route: a faint band of starlight with a bright core and drifting dots. */
function drawLane(body: Graphics, pts: Pt[], stroke: Stroker): void {
  stroke(body, 46, 0x6a5acd, 0.07);
  stroke(body, 30, 0x7a8cff, 0.12);
  stroke(body, 14, 0x9fb4ff, 0.22);
  stroke(body, 3.4, 0xcfe0ff, 0.95);

  const rng = mulberry32(41);
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len === 0) continue;
    const ux = (b.x - a.x) / len;
    const uy = (b.y - a.y) / len;
    // Chevrons that show the direction of the route, and dust around it.
    for (let d = 14; d < len - 6; d += 34) {
      const x = a.x + ux * d;
      const y = a.y + uy * d;
      body.moveTo(x - ux * 5 - uy * 5, y - uy * 5 + ux * 5).lineTo(x, y).lineTo(x - ux * 5 + uy * 5, y - uy * 5 - ux * 5);
      body.stroke({ width: 1.6, color: 0xffffff, alpha: 0.7, cap: 'round', join: 'round' });
    }
    for (let d = 4; d < len; d += 5 + rng() * 8) {
      const side = (rng() - 0.5) * 38;
      const x = a.x + ux * d - uy * side;
      const y = a.y + uy * d + ux * side;
      body.circle(x, y, 0.6 + rng() * 1.2).fill({ color: rng() > 0.5 ? 0xbfd0ff : 0xffe9b0, alpha: 0.35 + rng() * 0.5 });
    }
  }
}

export function createRoad(def: Road, onSelect: (e: FederatedPointerEvent) => void, ground: GroundTheme = 'meadow'): RoadHandle {
  const view = new Container();
  const pts = def.points;

  const stroke = (g: Graphics, width: number, color: number, alpha = 1): void => {
    g.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
    g.stroke({ width, color, alpha, join: 'round', cap: 'round' });
  };

  const body = new Graphics();
  if (ground === 'space') drawLane(body, pts, stroke);
  else drawDirt(body, pts, stroke);
  const glow = new Graphics();
  stroke(glow, 36, 0xffe27a);
  glow.visible = false;

  view.addChild(body, glow);

  let selected = false;
  let hovered = false;
  const refresh = (): void => {
    glow.visible = selected || hovered;
    glow.alpha = selected ? 0.5 : 0.25;
  };

  // Hit test follows the road centre line, so the corners are clickable too.
  view.hitArea = { contains: (x: number, y: number) => distToPolyline({ x, y }, pts) < HIT_RADIUS };
  view.eventMode = 'static';
  view.cursor = 'pointer';
  view.on('pointerover', () => {
    hovered = true;
    refresh();
  });
  view.on('pointerout', () => {
    hovered = false;
    refresh();
  });
  view.on('pointertap', onSelect);

  return {
    view,
    setSelected(s: boolean) {
      selected = s;
      refresh();
    },
  };
}

/**
 * Grass tufts along the road edges, so the dirt melts into the meadow. Drawn above all
 * roads at once, and never on the surface of any road.
 */
export function createVerge(roads: Road[]): Container {
  const g = new Graphics();
  const rng = mulberry32(33);
  const all = roads.map((r) => r.points);
  const onRoad = (x: number, y: number): boolean => all.some((pts) => distToPolyline({ x, y }, pts) < 19);

  for (const road of roads) {
    const pts = road.points;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      if (len === 0) continue;
      const nx = -(b.y - a.y) / len;
      const ny = (b.x - a.x) / len;
      for (let d = 4; d < len; d += 9 + rng() * 12) {
        for (const sign of [-1, 1]) {
          if (rng() > 0.7) continue;
          const side = sign * (21 + rng() * 5);
          const x = a.x + ((b.x - a.x) * d) / len + nx * side;
          const y = a.y + ((b.y - a.y) * d) / len + ny * side;
          if (onRoad(x, y)) continue;
          const blades = 3 + Math.floor(rng() * 2);
          for (const [color, shift] of [[0x2f6e27, 1], [0x74c244, 0]] as const) {
            for (let k = 0; k < blades; k++) {
              const lean = (k - (blades - 1) / 2) * 0.4;
              const h = 6 + rng() * 5;
              g.moveTo(x + k * 2 + shift, y + shift)
                .quadraticCurveTo(x + k * 2 + lean * h * 0.4, y - h * 0.6, x + k * 2 + lean * h, y - h)
                .stroke({ width: 1.5, color, alpha: 0.9, cap: 'round' });
            }
          }
        }
      }
    }
  }
  const layer = new Container();
  layer.addChild(g);
  return layer;
}
