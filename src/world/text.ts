import { Text } from 'pixi.js';
import type { TextOptions } from 'pixi.js';

// All text in the world goes through here, so its sharpness can follow the zoom:
// sharp when zoomed in, light when zoomed out.
const all = new Set<Text>();
let current = 1;

export function makeText(options: TextOptions): Text {
  const t = new Text({ ...options, resolution: current });
  all.add(t);
  return t;
}

/** Text resolution wanted at a zoom level (screen pixels per world pixel), in steps of 0.5. */
export function textResolutionFor(zoom: number, pixelRatio: number): number {
  return Math.min(4, Math.max(1, Math.ceil(zoom * pixelRatio * 2) / 2));
}

export function setTextResolution(resolution: number): void {
  if (resolution === current) return;
  current = resolution;
  for (const t of all) t.resolution = resolution;
}
