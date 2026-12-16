import { Container, Graphics, Rectangle } from 'pixi.js';
import type { FederatedPointerEvent } from 'pixi.js';
import { makeText } from './text';
import { CARGO_KINDS } from '../registry';
import type { Cargo, Flow } from '../types';
import { CARGO_LABEL, drawCargo } from './cargo';
import { createWorkerFigure, hashString } from './workers';

export interface VillagerHandle {
  view: Container;
  setSelected(selected: boolean): void;
  update(dt: number): void;
}

/** `index` is this villager's number within its flow; later ones start later. */
export function createVillager(
  flow: Flow,
  index: number,
  onSelect: (e: FederatedPointerEvent) => void,
): VillagerHandle {
  const path = flow.path;

  // --- Path sampling -------------------------------------------------------
  const segs = path.slice(0, -1).map((a, i) => {
    const b = path[i + 1];
    return { a, b, len: Math.hypot(b.x - a.x, b.y - a.y) };
  });
  const pointAt = (d: number): { x: number; y: number; dx: number } => {
    let rest = d;
    for (const s of segs) {
      if (rest <= s.len) {
        const t = s.len === 0 ? 0 : rest / s.len;
        return { x: s.a.x + (s.b.x - s.a.x) * t, y: s.a.y + (s.b.y - s.a.y) * t, dx: s.b.x - s.a.x };
      }
      rest -= s.len;
    }
    const last = path[path.length - 1];
    return { x: last.x, y: last.y, dx: 0 };
  };

  // --- Drawing -------------------------------------------------------------
  const view = new Container();
  const shadow = new Graphics().ellipse(0, 0, 12, 4.5).fill({ color: 0x000000, alpha: 0.25 });
  const ring = new Graphics().ellipse(0, 0, 20, 8).stroke({ width: 3, color: 0xffe27a });
  ring.visible = false;

  const inner = new Container(); // flips left/right and bobs
  // Each profession looks different; each person of it a little different again.
  const fig = createWorkerFigure(flow.worker, hashString(`${flow.id}#${index}`));
  const { legL, legR, body: torso } = fig;

  const cargoSlot = new Container();
  cargoSlot.position.set(0, fig.cargoY ?? -18);
  // One drawing per cargo kind; only the carried one is visible.
  const cargoGfx = new Map<Cargo, Graphics>(CARGO_KINDS.map((k) => [k, drawCargo(k)]));
  for (const g of cargoGfx.values()) cargoSlot.addChild(g);

  inner.addChild(legL, legR, torso, cargoSlot);

  // Small tag above the head: what is being carried.
  const tag = new Container();
  const tagText = makeText({
    text: 'request',
    style: { fontFamily: 'Georgia, serif', fontSize: 11, fontWeight: 'bold', fill: 0x3b2a18 },
  });
  tagText.anchor.set(0.5);
  const tagBg = new Graphics();
  tag.addChild(tagBg, tagText);
  tag.position.set(0, fig.top - 14);

  view.addChild(ring, shadow, inner, tag);
  view.hitArea = new Rectangle(-18, fig.top - 4, 36, -fig.top + 10);
  view.eventMode = 'static';
  view.cursor = 'pointer';
  view.on('pointertap', onSelect);

  const setCargo = (c: Cargo): void => {
    for (const [kind, g] of cargoGfx) g.visible = kind === c;
    tagText.text = CARGO_LABEL[c];
    const w = tagText.width + 14;
    tagBg.clear().roundRect(-w / 2, -9, w, 18, 9).fill({ color: 0xfff6dc, alpha: 0.95 }).stroke({ width: 1.5, color: 0x6b4a2b });
  };

  // --- Movement ------------------------------------------------------------
  // The villager walks `path` to the last stop, then back to the first, and
  // rests at every stop on the way. `stopIdx` is the stop it is at or leaves from.
  const stopAt = flow.stopAt;
  const last = stopAt.length - 1;
  let d = 0;
  let dir: 1 | -1 = 1;
  let stopIdx = 0;
  let waiting = 0.6 + index * 2.4 + flow.startDelayMs / 1000;
  let phase = 0;
  let time = 0;
  let selected = false;
  setCargo(flow.cargoForward);

  const place = (): void => {
    const p = pointAt(d);
    view.position.set(p.x, p.y);
    view.zIndex = p.y + 0.5;
  };
  place();

  return {
    view,
    setSelected(s: boolean) {
      selected = s;
      ring.visible = s;
    },
    update(dt: number) {
      time += dt;
      if (selected) ring.alpha = 0.65 + 0.35 * Math.sin(time * 5);

      if (waiting > 0) {
        waiting -= dt;
        legL.y = legR.y = 0;
        inner.y = 0;
        if (fig.craft) {
          inner.y = Math.sin(time * 2.4 + index) * 2;
          legL.scale.x = 0.5;
        }
        return;
      }

      d += dir * flow.speed * dt;
      const target = stopAt[stopIdx + dir];
      const arrived = dir === 1 ? d >= target : d <= target;
      if (arrived) d = target;

      const p = pointAt(d);
      if (p.dx !== 0) inner.scale.x = p.dx * dir >= 0 ? 1 : -1;
      phase += dt * 13;
      if (fig.craft) {
        // Craft glide: a slow bob, and a flame that flickers.
        inner.y = Math.sin(time * 2.4 + index) * 2;
        legL.scale.x = 0.9 + 0.5 * Math.abs(Math.sin(phase * 1.3));
      } else {
        inner.y = -Math.abs(Math.sin(phase)) * 2.5;
        legL.y = Math.sin(phase) * 2.5;
        legR.y = -Math.sin(phase) * 2.5;
      }
      place();

      if (arrived) {
        stopIdx += dir;
        waiting = flow.pauseMs / 1000;
        // At either end of the route: turn around and swap what is carried.
        if (stopIdx === 0 || stopIdx === last) {
          dir = dir === 1 ? -1 : 1;
          setCargo(dir === 1 ? flow.cargoForward : flow.cargoBack);
        }
      }
    },
  };
}
