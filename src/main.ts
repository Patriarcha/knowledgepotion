import { Application, Graphics } from 'pixi.js';
import type { FederatedPointerEvent } from 'pixi.js';
import './style.css';
import { loadRealms } from './data/load';
import { Scene } from './scene';
import type { SceneHooks } from './scene';
import type { Bounds, Info, RealmData } from './types';
import { Bubble } from './ui/bubble';
import { Icons } from './ui/icons';
import { Inventory } from './ui/inventory';
import { hexToNumber } from './util';
import { setTextResolution, textResolutionFor } from './world/text';

const TRANSITION_MS = 1500;
const easeInOut = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

interface Transition {
  from: Scene;
  to: Scene;
  elapsed: number;
  origin: { x: number; y: number };
  maxRadius: number;
  accent: number;
}

async function start(): Promise<void> {
  // Loaded here (not at import time) so a mistake in a JSON file shows up in the
  // error box below instead of only in the console.
  const realms = loadRealms();

  // Canvas text is drawn once, so wait (but not for long) until the IT font is ready.
  try {
    await Promise.race([document.fonts.load('bold 14px "JetBrains Mono"'), new Promise((r) => setTimeout(r, 1500))]);
  } catch {
    /* the fallback monospace fonts are fine */
  }

  const app = new Application();
  await app.init({
    background: 0x0b0f14,
    resizeTo: window,
    antialias: true,
    resolution: window.devicePixelRatio || 1,
    autoDensity: true,
  });
  document.getElementById('app')!.appendChild(app.canvas);
  const pixelRatio = window.devicePixelRatio || 1;
  let textRes = textResolutionFor(1, pixelRatio);

  // --- Selection + bubble --------------------------------------------------
  let selected: { scene: Scene; id: string } | null = null;
  let selectedBox: Bounds = { left: 0, top: 0, right: 0, bottom: 0 };
  let transition: Transition | null = null;
  let active!: Scene;

  // World-space box -> browser pixels (the world is uniformly scaled).
  const toClient = (scene: Scene, b: Bounds): Bounds => {
    const a = scene.world.toGlobal({ x: b.left, y: b.top });
    const z = scene.world.toGlobal({ x: b.right, y: b.bottom });
    const r = app.canvas.getBoundingClientRect();
    return { left: r.left + a.x, top: r.top + a.y, right: r.left + z.x, bottom: r.top + z.y };
  };

  const deselect = (): void => {
    if (selected) selected.scene.selectables.get(selected.id)?.setSelected(false);
    selected = null;
    bubble.hide();
  };
  const bubble = new Bubble(document.getElementById('bubble')!, deselect);

  const hooks: SceneHooks = {
    onSelect(scene: Scene, id: string, info: Info, e: FederatedPointerEvent, box?: Bounds) {
      if (transition || scene !== active || scene.camera.dragged) return; // dragging the map, or changing realm
      if (selected) selected.scene.selectables.get(selected.id)?.setSelected(false);
      selected = { scene, id };
      scene.selectables.get(id)?.setSelected(true);
      const p = scene.world.toLocal(e.global);
      selectedBox = box ?? { left: p.x, top: p.y - 30, right: p.x, bottom: p.y };
      bubble.show(info, toClient(scene, selectedBox), scene.data.meta.labels);
    },
    onBackgroundTap(scene: Scene) {
      if (!transition && scene === active) deselect();
    },
  };

  // --- Realms (scenes are built the first time they are needed) -------------
  const scenes = new Map<string, Scene>();
  const sceneFor = (id: string): Scene => {
    let s = scenes.get(id);
    if (!s) {
      const data = realms.find((r) => r.meta.id === id)!;
      s = new Scene(data, app.canvas, () => app.screen, hooks);
      s.host.visible = false;
      app.stage.addChild(s.host);
      s.frameFirstTopic();
      scenes.set(id, s);
    }
    return s;
  };

  // --- Inventory: which topic is which economic branch ---------------------------
  const inventory = new Inventory(document.getElementById('inventory')!, new Icons(app.renderer), (bounds) => {
    if (!transition) active.camera.fitBounds(bounds);
  });
  const toggleInventory = (): void => {
    if (transition) return;
    if (inventory.open) inventory.close();
    else {
      deselect();
      inventory.show(active.data);
    }
  };
  document.getElementById('inventory-btn')!.addEventListener('click', toggleInventory);

  // --- Menu and heads-up card ------------------------------------------------
  const realmsNav = document.getElementById('realms')!;
  const topicsNav = document.getElementById('topics')!;
  const hud = document.querySelector<HTMLElement>('.hud')!;
  const tabs = new Map<string, HTMLButtonElement>();

  for (const r of realms) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.title = r.meta.tagline;
    btn.innerHTML = `<span class="icon"></span><span class="name"></span>`;
    btn.querySelector('.icon')!.textContent = r.meta.icon;
    btn.querySelector('.name')!.textContent = r.meta.title;
    btn.addEventListener('click', () => {
      if (inventory.open) inventory.close();
      const box = btn.getBoundingClientRect();
      switchTo(r.meta.id, { x: box.left + box.width / 2, y: box.top + box.height / 2 });
    });
    realmsNav.append(btn);
    tabs.set(r.meta.id, btn);
  }
  document.getElementById('realm-keys')!.textContent = realms.length > 1 ? `Keys 1-${realms.length} change the realm.` : '';

  const fillHud = (realm: RealmData): void => {
    document.getElementById('realm-title')!.textContent = `${realm.meta.icon} ${realm.meta.title}`;
    document.getElementById('realm-tagline')!.textContent = realm.meta.tagline;
    topicsNav.replaceChildren();
    for (const t of realm.topics) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const icon = realm.branches.find((b) => b.id === t.branch)?.icon;
      btn.textContent = icon ? `${icon} ${t.title}` : t.title;
      btn.addEventListener('click', () => {
        if (!transition) sceneFor(realm.meta.id).camera.fitBounds(t.bounds);
      });
      topicsNav.append(btn);
    }
  };

  const showRealmUi = (realm: RealmData, animate: boolean): void => {
    document.documentElement.style.setProperty('--accent', realm.meta.accent);
    for (const [id, btn] of tabs) {
      btn.classList.toggle('active', id === realm.meta.id);
      btn.setAttribute('aria-current', id === realm.meta.id ? 'true' : 'false');
    }
    if (!animate) {
      fillHud(realm);
      return;
    }
    hud.classList.add('swap'); // fade the card out, change it, fade it back in
    window.setTimeout(() => {
      fillHud(realm);
      hud.classList.remove('swap');
    }, 380);
  };

  // --- Realm transition: a circle of the new realm opens from the menu button ---
  const mask = new Graphics();
  const ring = new Graphics();
  mask.eventMode = 'none';
  ring.eventMode = 'none';

  function switchTo(id: string, origin?: { x: number; y: number }): void {
    if (transition || id === active.data.meta.id) return;
    const to = sceneFor(id);
    deselect();

    const w = app.screen.width;
    const h = app.screen.height;
    const o = origin ?? { x: w / 2, y: h / 2 };
    const maxRadius = Math.max(Math.hypot(o.x, o.y), Math.hypot(w - o.x, o.y), Math.hypot(o.x, h - o.y), Math.hypot(w - o.x, h - o.y)) + 40;

    active.camera.enabled = false;
    to.host.visible = true;
    to.host.alpha = 1;
    to.host.scale.set(0.86);
    app.stage.addChild(to.host, mask, ring); // the new realm, its mask and the glowing edge go on top
    to.host.mask = mask;
    mask.clear().circle(o.x, o.y, 0.01).fill(0xffffff);

    showRealmUi(to.data, true);
    transition = { from: active, to, elapsed: 0, origin: o, maxRadius, accent: hexToNumber(to.data.meta.accent) };
  }

  const stepTransition = (dtMs: number): void => {
    const t = transition!;
    t.elapsed += dtMs;
    const p = Math.min(1, t.elapsed / TRANSITION_MS);
    const e = easeInOut(p);
    const r = e * t.maxRadius;

    // The old realm is pushed back and dimmed, the new one grows into place.
    t.from.host.scale.set(1 + 0.16 * e);
    t.from.host.alpha = 1 - 0.6 * e;
    t.to.host.scale.set(0.86 + 0.14 * e);

    mask.clear().circle(t.origin.x, t.origin.y, r).fill(0xffffff);
    ring.clear();
    if (p < 1) {
      const fade = Math.sin(Math.PI * Math.min(1, p * 1.15)); // brightest in the middle of the move
      for (const [width, alpha] of [[26, 0.12], [14, 0.22], [6, 0.55], [2.5, 0.9]] as const) {
        ring.circle(t.origin.x, t.origin.y, r).stroke({ width, color: width < 3 ? 0xffffff : t.accent, alpha: alpha * fade });
      }
      return;
    }

    // Done.
    t.to.host.mask = null;
    t.to.host.scale.set(1);
    t.from.host.visible = false;
    t.from.host.alpha = 1;
    t.from.host.scale.set(1);
    mask.clear();
    active = t.to;
    active.camera.enabled = true;
    transition = null;
    textRes = -1; // force a re-sharpen for the new realm
  };

  // --- Controls --------------------------------------------------------------
  document.getElementById('zoom-in')!.addEventListener('click', () => !transition && active.camera.zoomBy(1.6));
  document.getElementById('zoom-out')!.addEventListener('click', () => !transition && active.camera.zoomBy(1 / 1.6));
  document.getElementById('zoom-fit')!.addEventListener('click', () => !transition && active.camera.fitWorld());

  const STEP = 140;
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || transition) return;
    if (e.key === 'i' || e.key === 'I') {
      toggleInventory();
      return;
    }
    if (inventory.open) {
      if (e.key === 'Escape') inventory.close();
      return;
    }
    const cam = active.camera;
    const digit = Number(e.key);
    if (Number.isInteger(digit) && digit >= 1 && digit <= realms.length) {
      switchTo(realms[digit - 1].meta.id);
      return;
    }
    switch (e.key) {
      case 'Escape': deselect(); break;
      case 'ArrowLeft': cam.moveBy(-STEP, 0); break;
      case 'ArrowRight': cam.moveBy(STEP, 0); break;
      case 'ArrowUp': cam.moveBy(0, -STEP); break;
      case 'ArrowDown': cam.moveBy(0, STEP); break;
      case '+': case '=': cam.zoomBy(1.4); break;
      case '-': case '_': cam.zoomBy(1 / 1.4); break;
      case '0': cam.fitWorld(); break;
      default: return;
    }
    e.preventDefault();
  });

  // --- Loop ----------------------------------------------------------------
  let time = 0;
  app.ticker.add((ticker) => {
    const dt = Math.min(ticker.deltaMS / 1000, 0.1);
    time += dt;

    const moved = active.update(dt, time);
    if (transition) {
      transition.to.update(dt, time);
      stepTransition(dt * 1000);
    }
    if (moved && selected) bubble.move(toClient(selected.scene, selectedBox)); // the bubble follows the map
    if (!moved && !transition) {
      // Re-sharpen text once the view has settled.
      const wanted = textResolutionFor(active.camera.zoom, pixelRatio);
      if (wanted !== textRes) {
        textRes = wanted;
        setTextResolution(wanted);
      }
    }
  });

  app.renderer.on('resize', () => {
    for (const s of scenes.values()) s.layout();
    if (selected) bubble.move(toClient(selected.scene, selectedBox));
  });

  // --- Start in the first realm ------------------------------------------------
  active = sceneFor(realms[0].meta.id);
  active.host.visible = true;
  active.camera.enabled = true;
  showRealmUi(active.data, false);
  textRes = textResolutionFor(active.camera.zoom, pixelRatio);
  setTextResolution(textRes);

  // Build the other realms in the background, so the first change is smooth.
  const queue = realms.slice(1);
  const buildNext = (): void => {
    if (queue.length === 0) return;
    if (!transition) sceneFor(queue.shift()!.meta.id);
    window.setTimeout(buildNext, 500);
  };
  window.setTimeout(buildNext, 900);
}

start().catch((err) => {
  console.error(err);
  // Show the reason on the page: most start-up failures are a typo in a JSON file.
  const box = document.createElement('pre');
  box.className = 'startup-error';
  box.textContent = `The app failed to start.\n\n${err instanceof Error ? err.message : String(err)}`;
  document.body.append(box);
});
