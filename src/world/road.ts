import { Container, Graphics } from 'pixi.js';
import type { FederatedPointerEvent } from 'pixi.js';
import type { RoadDef } from '../types';
import { distToPolyline, mulberry32 } from '../util';

export interface RoadHandle {
  view: Container;
  setSelected(selected: boolean): void;
}

const HIT_RADIUS = 24;

export function createRoad(def: RoadDef, onSelect: (e: FederatedPointerEvent) => void): RoadHandle {
  const view = new Container();
  const pts = def.points;

  const stroke = (g: Graphics, width: number, color: number, alpha = 1): void => {
    g.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
    g.stroke({ width, color, alpha, join: 'round', cap: 'round' });
  };

  const body = new Graphics();
  stroke(body, 40, 0x7a5a36); // dark edge
  stroke(body, 32, 0xb48b57); // packed earth
  stroke(body, 16, 0xcfa870, 0.75); // worn middle

  // Pebbles along the edges.
  const rng = mulberry32(21);
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const nx = -(b.y - a.y) / len;
    const ny = (b.x - a.x) / len;
    for (let d = 8; d < len; d += 12 + rng() * 10) {
      const side = (rng() > 0.5 ? 1 : -1) * (10 + rng() * 9);
      const px = a.x + ((b.x - a.x) * d) / len + nx * side;
      const py = a.y + ((b.y - a.y) * d) / len + ny * side;
      body.ellipse(px, py, 1.5 + rng() * 2, 1.2 + rng() * 1.5).fill(rng() > 0.5 ? 0x8f7048 : 0xdbbd86);
    }
  }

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
