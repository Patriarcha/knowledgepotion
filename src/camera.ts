import type { Container } from 'pixi.js';
import type { Bounds } from './types';

const MAX_ZOOM = 3;
const OVERSCROLL_PX = 80; // how far past the map edge you may drag (screen pixels)
const DRAG_THRESHOLD_MOUSE = 5;
const DRAG_THRESHOLD_TOUCH = 10;

interface Anchor {
  sx: number; // screen point that must stay put while zooming...
  sy: number;
  wx: number; // ...and the world point under it
  wy: number;
}

/**
 * A map camera: drag to pan, wheel or pinch to zoom around the pointer,
 * smooth zooming, inertia after a drag, and fly-to for jumping to a district.
 * It moves and scales the `world` container; nothing else knows about it.
 */
export class Camera {
  // Current view: the world point at the middle of the screen, and the zoom.
  private cx: number;
  private cy: number;
  private z = 1;

  // Where the view is heading.
  private tcx: number;
  private tcy: number;
  private tz = 1;
  private anchor: Anchor | null = null;

  // Inertia after a drag, in screen pixels per second.
  private vx = 0;
  private vy = 0;

  private pointers = new Map<number, { x: number; y: number }>();
  private downAt = { x: 0, y: 0 };
  private lastMove = 0;
  private pinch: { dist: number; mx: number; my: number } | null = null;
  private dirty = true;

  /** True once the pointer has moved far enough to count as a drag, until the next press. Taps check this. */
  dragged = false;

  /** A realm that is not on screen must not react to the pointer. */
  enabled = true;

  constructor(
    private canvas: HTMLCanvasElement,
    private world: Container,
    private size: { width: number; height: number },
    private screen: () => { width: number; height: number },
  ) {
    this.cx = this.tcx = size.width / 2;
    this.cy = this.tcy = size.height / 2;
    this.attach();
  }

  get zoom(): number {
    return this.z;
  }

  /** Zoom at which the whole map just fits the window. */
  private get minZoom(): number {
    const s = this.screen();
    return Math.min(s.width / this.size.width, s.height / this.size.height);
  }

  // --- Public controls ------------------------------------------------------

  /** Frame a rectangle of the world. */
  fitBounds(b: Bounds, instant = false): void {
    const s = this.screen();
    const z = this.clampZoom(Math.min(s.width / (b.right - b.left), s.height / (b.bottom - b.top)));
    this.anchor = null;
    this.vx = this.vy = 0;
    this.tz = z;
    [this.tcx, this.tcy] = this.clampCenter((b.left + b.right) / 2, (b.top + b.bottom) / 2, z);
    if (instant) {
      this.z = this.tz;
      this.cx = this.tcx;
      this.cy = this.tcy;
      this.dirty = true;
    }
  }

  fitWorld(instant = false): void {
    this.fitBounds({ left: 0, top: 0, right: this.size.width, bottom: this.size.height }, instant);
  }

  /** Zoom around the middle of the window (buttons, keyboard). */
  zoomBy(factor: number): void {
    const s = this.screen();
    this.zoomAt(s.width / 2, s.height / 2, factor);
  }

  /** Slide the view by a number of screen pixels (keyboard). */
  moveBy(dx: number, dy: number): void {
    this.anchor = null;
    this.vx = this.vy = 0;
    [this.tcx, this.tcy] = this.clampCenter(this.tcx + dx / this.tz, this.tcy + dy / this.tz, this.tz);
  }

  onResize(): void {
    this.tz = this.clampZoom(this.tz);
    this.z = this.clampZoom(this.z);
    [this.tcx, this.tcy] = this.clampCenter(this.tcx, this.tcy, this.tz);
    [this.cx, this.cy] = this.clampCenter(this.cx, this.cy, this.z);
    this.dirty = true;
  }

  /** Advance the animation. Returns true if the view moved. */
  update(dt: number): boolean {
    const k = 1 - Math.exp(-dt * 12);

    // Inertia from a finished drag.
    if (this.vx !== 0 || this.vy !== 0) {
      const [nx, ny] = this.clampCenter(this.cx - (this.vx * dt) / this.z, this.cy - (this.vy * dt) / this.z, this.z);
      const stuck = nx === this.cx && ny === this.cy;
      this.cx = this.tcx = nx;
      this.cy = this.tcy = ny;
      const decay = Math.exp(-dt * 4.5);
      this.vx *= decay;
      this.vy *= decay;
      if (stuck || Math.hypot(this.vx, this.vy) < 8) this.vx = this.vy = 0;
      this.dirty = true;
    }

    // Zoom, eased in log space so in and out feel the same.
    const lz = Math.log(this.z);
    const lt = Math.log(this.tz);
    if (Math.abs(lt - lz) > 0.0008) {
      this.z = Math.exp(lz + (lt - lz) * k);
      this.dirty = true;
    } else if (this.z !== this.tz) {
      this.z = this.tz;
      this.dirty = true;
    }

    if (this.anchor) {
      const s = this.screen();
      [this.cx, this.cy] = this.clampCenter(
        this.anchor.wx - (this.anchor.sx - s.width / 2) / this.z,
        this.anchor.wy - (this.anchor.sy - s.height / 2) / this.z,
        this.z,
      );
      this.dirty = true;
      if (this.z === this.tz) {
        this.tcx = this.cx;
        this.tcy = this.cy;
        this.anchor = null;
      }
    } else if (Math.abs(this.tcx - this.cx) > 0.05 || Math.abs(this.tcy - this.cy) > 0.05) {
      this.cx += (this.tcx - this.cx) * k;
      this.cy += (this.tcy - this.cy) * k;
      this.dirty = true;
    } else if (this.cx !== this.tcx || this.cy !== this.tcy) {
      this.cx = this.tcx;
      this.cy = this.tcy;
      this.dirty = true;
    }

    if (!this.dirty) return false;
    this.dirty = false;
    const s = this.screen();
    this.world.scale.set(this.z);
    this.world.position.set(s.width / 2 - this.cx * this.z, s.height / 2 - this.cy * this.z);
    return true;
  }

  // --- Internals --------------------------------------------------------------

  private clampZoom(z: number): number {
    return Math.max(this.minZoom, Math.min(MAX_ZOOM, z));
  }

  /** Keep the view over the map (with a little overscroll). A map smaller than the window is centred. */
  private clampCenter(cx: number, cy: number, z: number): [number, number] {
    const s = this.screen();
    const hw = s.width / (2 * z);
    const hh = s.height / (2 * z);
    const m = OVERSCROLL_PX / z;
    const x = this.size.width <= 2 * hw ? this.size.width / 2 : Math.max(hw - m, Math.min(this.size.width - hw + m, cx));
    const y = this.size.height <= 2 * hh ? this.size.height / 2 : Math.max(hh - m, Math.min(this.size.height - hh + m, cy));
    return [x, y];
  }

  /** Zoom by `factor`, keeping the world point under screen point (sx, sy) where it is. */
  private zoomAt(sx: number, sy: number, factor: number, instant = false): void {
    const s = this.screen();
    const z1 = this.clampZoom(this.tz * factor);
    if (!this.anchor || Math.hypot(this.anchor.sx - sx, this.anchor.sy - sy) > 2) {
      this.anchor = {
        sx,
        sy,
        wx: this.cx + (sx - s.width / 2) / this.z,
        wy: this.cy + (sy - s.height / 2) / this.z,
      };
    }
    this.vx = this.vy = 0;
    this.tz = z1;
    if (instant) {
      this.z = z1;
      this.dirty = true;
    }
  }

  /** Drag the map by a number of screen pixels, immediately. */
  private panBy(dx: number, dy: number): void {
    this.anchor = null;
    [this.cx, this.cy] = this.clampCenter(this.cx - dx / this.z, this.cy - dy / this.z, this.z);
    this.tcx = this.cx;
    this.tcy = this.cy;
    this.tz = this.z;
    this.dirty = true;
  }

  private local(e: { clientX: number; clientY: number }): { x: number; y: number } {
    const r = this.canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  private attach(): void {
    const c = this.canvas;
    c.style.touchAction = 'none';

    c.addEventListener('pointerdown', (e) => {
      if (!this.enabled) return;
      this.pointers.set(e.pointerId, this.local(e));
      this.vx = this.vy = 0;
      if (this.pointers.size === 1) {
        this.dragged = false;
        this.downAt = this.local(e);
        this.lastMove = performance.now();
      } else {
        this.dragged = true; // a second finger: this is a pinch, never a tap
        this.startPinch();
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.enabled) return;
      const prev = this.pointers.get(e.pointerId);
      if (!prev) return;
      const p = this.local(e);
      this.pointers.set(e.pointerId, p);

      if (this.pointers.size >= 2) {
        this.movePinch();
        return;
      }

      if (!this.dragged) {
        const limit = e.pointerType === 'mouse' ? DRAG_THRESHOLD_MOUSE : DRAG_THRESHOLD_TOUCH;
        if (Math.hypot(p.x - this.downAt.x, p.y - this.downAt.y) < limit) return;
        this.dragged = true;
        document.body.classList.add('dragging');
      }

      const now = performance.now();
      const dt = Math.max(1, now - this.lastMove) / 1000;
      this.lastMove = now;
      const dx = p.x - prev.x;
      const dy = p.y - prev.y;
      this.panBy(dx, dy);
      // Smoothed speed, for the glide after letting go.
      this.vx = this.vx * 0.6 + (dx / dt) * 0.4;
      this.vy = this.vy * 0.6 + (dy / dt) * 0.4;
    });

    const release = (e: PointerEvent): void => {
      if (!this.pointers.delete(e.pointerId)) return;
      this.pinch = null;
      if (this.pointers.size === 1) this.startPinch(); // lifted one of two fingers: keep panning with the other
      if (this.pointers.size === 0) {
        document.body.classList.remove('dragging');
        const idle = performance.now() - this.lastMove;
        if (!this.dragged || idle > 90 || Math.hypot(this.vx, this.vy) < 60) this.vx = this.vy = 0;
      }
    };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);

    c.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        if (!this.enabled) return;
        let dy = e.deltaY;
        if (e.deltaMode === 1) dy *= 16;
        else if (e.deltaMode === 2) dy *= 100;
        dy = Math.max(-400, Math.min(400, dy));
        const p = this.local(e);
        this.zoomAt(p.x, p.y, Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0016)));
      },
      { passive: false },
    );
  }

  private startPinch(): void {
    const pts = [...this.pointers.values()];
    if (pts.length < 2) {
      this.pinch = null;
      return;
    }
    this.pinch = {
      dist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y),
      mx: (pts[0].x + pts[1].x) / 2,
      my: (pts[0].y + pts[1].y) / 2,
    };
  }

  private movePinch(): void {
    const pts = [...this.pointers.values()];
    if (!this.pinch || pts.length < 2) return;
    const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    const mx = (pts[0].x + pts[1].x) / 2;
    const my = (pts[0].y + pts[1].y) / 2;

    // Zoom around the midpoint between the fingers, then follow the midpoint as it travels.
    if (this.pinch.dist > 0 && dist > 0) {
      this.anchor = null;
      this.zoomAt(mx, my, dist / this.pinch.dist, true);
      this.update(0);
    }
    this.panBy(mx - this.pinch.mx, my - this.pinch.my);
    this.pinch = { dist, mx, my };
  }
}
