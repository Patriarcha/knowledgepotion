import type { Renderer } from 'pixi.js';
import type { Cargo, WorkerKind } from '../registry';
import { drawCargo } from '../world/cargo';
import { createPortrait } from '../world/workers';

/** Pictures for the inventory, drawn once with the same code as the map and cached as images. */
export class Icons {
  private cache = new Map<string, string>();

  constructor(private renderer: Renderer) {}

  worker(kind: WorkerKind): string | null {
    return this.make(`w:${kind}`, () => createPortrait(kind), 4);
  }

  cargo(kind: Cargo): string | null {
    return this.make(`c:${kind}`, () => drawCargo(kind), 4);
  }

  private make(key: string, build: () => import('pixi.js').Container, resolution: number): string | null {
    const hit = this.cache.get(key);
    if (hit) return hit;
    try {
      const node = build();
      const canvas = this.renderer.extract.canvas({ target: node, resolution, antialias: true }) as HTMLCanvasElement;
      const url = canvas.toDataURL('image/png');
      node.destroy({ children: true });
      this.cache.set(key, url);
      return url;
    } catch (err) {
      console.warn('icon failed', key, err);
      return null; // the card then falls back to the emoji
    }
  }
}
