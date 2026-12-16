// Small hand-written validators for the JSON files. Every error says which file
// and which field is wrong, so a typo in a topic is easy to find.

import { BUILDING_KINDS, CARGO_KINDS, GROUND_THEMES, WORKER_KINDS } from '../registry';
import type { BranchDef, BuildingDef, FlowDef, Info, Point, Pond, RealmMeta, RoadDef, TopicDef, WorldDef } from '../types';

type Obj = Record<string, unknown>;

function fail(where: string, message: string): never {
  throw new Error(`${where}: ${message}`);
}

function obj(v: unknown, where: string): Obj {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) fail(where, 'expected an object { ... }');
  return v as Obj;
}

function list(v: unknown, where: string): unknown[] {
  if (!Array.isArray(v)) fail(where, 'expected a list [ ... ]');
  return v;
}

function str(o: Obj, key: string, where: string): string {
  const v = o[key];
  if (typeof v !== 'string' || v.trim() === '') fail(`${where}.${key}`, 'expected a non-empty text');
  return v;
}

function num(o: Obj, key: string, where: string, min: number, max: number, fallback?: number): number {
  const v = o[key] ?? fallback;
  if (typeof v !== 'number' || !Number.isFinite(v)) fail(`${where}.${key}`, 'expected a number');
  if (v < min || v > max) fail(`${where}.${key}`, `must be between ${min} and ${max}, got ${v}`);
  return v;
}

function oneOf<T extends string>(o: Obj, key: string, where: string, allowed: readonly T[], fallback?: T): T {
  const v = o[key] ?? fallback;
  if (typeof v !== 'string' || !(allowed as readonly string[]).includes(v)) {
    fail(`${where}.${key}`, `must be one of: ${allowed.join(', ')}${v === undefined ? '' : ` (got "${String(v)}")`}`);
  }
  return v as T;
}

function point(v: unknown, where: string): Point {
  const o = obj(v, where);
  return { x: num(o, 'x', where, -10000, 10000), y: num(o, 'y', where, -10000, 10000) };
}

function info(v: unknown, where: string): Info {
  const o = obj(v, where);
  return {
    title: str(o, 'title', where),
    term: str(o, 'term', where),
    story: str(o, 'story', where),
    science: str(o, 'science', where),
  };
}

function color(o: Obj, key: string, where: string): string {
  const v = o[key];
  if (typeof v !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(v)) fail(`${where}.${key}`, 'expected a colour like "#2d5a27"');
  return v;
}

export function parseRealm(raw: unknown, file: string): RealmMeta {
  const o = obj(raw, file);
  const theme = obj(o.theme, `${file}.theme`);
  const labels = obj(o.labels, `${file}.labels`);
  return {
    id: str(o, 'id', file),
    title: str(o, 'title', file),
    order: num(o, 'order', file, 0, 1000, 100),
    icon: str(o, 'icon', file),
    accent: color(o, 'accent', file),
    tagline: str(o, 'tagline', file),
    theme: { ground: oneOf(theme, 'ground', `${file}.theme`, GROUND_THEMES, 'meadow'), background: color(theme, 'background', `${file}.theme`) },
    labels: { story: str(labels, 'story', `${file}.labels`), science: str(labels, 'science', `${file}.labels`) },
  };
}

export function parseBranches(raw: unknown, file: string): BranchDef[] {
  const root = obj(raw, file);
  const seen = new Set<string>();
  return list(root.branches, `${file}.branches`).map((b, i): BranchDef => {
    const where = `${file}.branches[${i}]`;
    const o = obj(b, where);
    const id = str(o, 'id', where);
    if (seen.has(id)) fail(where, `branch id "${id}" is used twice`);
    seen.add(id);
    return {
      id,
      title: str(o, 'title', where),
      icon: str(o, 'icon', where),
      worker: o.worker === undefined ? undefined : oneOf(o, 'worker', where, WORKER_KINDS),
      summary: str(o, 'summary', where),
      concept: str(o, 'concept', where),
      status: oneOf(o, 'status', where, ['built', 'planned'] as const),
      goods: list(o.goods ?? [], `${where}.goods`).map((g, j) => {
        if (typeof g !== 'string' || !(CARGO_KINDS as readonly string[]).includes(g)) fail(`${where}.goods[${j}]`, `must be one of: ${CARGO_KINDS.join(', ')}`);
        return g as (typeof CARGO_KINDS)[number];
      }),
    };
  });
}

export function parseWorld(raw: unknown, file: string): WorldDef {
  const o = obj(raw, file);
  const ponds = list(o.ponds ?? [], `${file}.ponds`).map((p, i): Pond => {
    const where = `${file}.ponds[${i}]`;
    const q = obj(p, where);
    return {
      x: num(q, 'x', where, 0, 10000),
      y: num(q, 'y', where, 0, 10000),
      rx: num(q, 'rx', where, 10, 1000),
      ry: num(q, 'ry', where, 10, 1000),
    };
  });
  return { width: num(o, 'width', file, 400, 8000), height: num(o, 'height', file, 300, 8000), ponds };
}

export function parseTopic(raw: unknown, file: string): TopicDef {
  const root = obj(raw, file);

  const buildings = list(root.buildings ?? [], `${file}.buildings`).map((b, i): BuildingDef => {
    const where = `${file}.buildings[${i}]`;
    const o = obj(b, where);
    return {
      id: str(o, 'id', where),
      kind: oneOf(o, 'kind', where, BUILDING_KINDS),
      label: str(o, 'label', where),
      caption: typeof o.caption === 'string' && o.caption.trim() !== '' ? o.caption : undefined,
      at: point(o.at, `${where}.at`),
      info: info(o.info, `${where}.info`),
    };
  });

  const roads = list(root.roads ?? [], `${file}.roads`).map((r, i): RoadDef => {
    const where = `${file}.roads[${i}]`;
    const o = obj(r, where);
    return {
      id: str(o, 'id', where),
      from: str(o, 'from', where),
      to: str(o, 'to', where),
      via: list(o.via ?? [], `${where}.via`).map((p, j) => point(p, `${where}.via[${j}]`)),
      info: info(o.info, `${where}.info`),
    };
  });

  const flows = list(root.flows ?? [], `${file}.flows`).map((f, i): FlowDef => {
    const where = `${file}.flows[${i}]`;
    const o = obj(f, where);
    const stops = list(o.stops, `${where}.stops`).map((s, j) => {
      if (typeof s !== 'string') fail(`${where}.stops[${j}]`, 'expected a building id (text)');
      return s;
    });
    if (stops.length < 2) fail(`${where}.stops`, 'needs at least 2 building ids');
    return {
      id: str(o, 'id', where),
      stops,
      cargoForward: oneOf(o, 'cargoForward', where, CARGO_KINDS, 'request'),
      cargoBack: oneOf(o, 'cargoBack', where, CARGO_KINDS, 'data'),
      pauseMs: num(o, 'pauseMs', where, 0, 20000, 1000),
      startDelayMs: num(o, 'startDelayMs', where, 0, 60000, 0),
      speed: num(o, 'speed', where, 10, 400, 100),
      workers: Math.round(num(o, 'workers', where, 1, 8, 1)),
      worker: o.worker === undefined ? undefined : oneOf(o, 'worker', where, WORKER_KINDS),
      info: info(o.info, `${where}.info`),
    };
  });

  return {
    id: str(root, 'id', file),
    title: str(root, 'title', file),
    order: num(root, 'order', file, 0, 1000, 100),
    branch: root.branch === undefined ? undefined : str(root, 'branch', file),
    buildings,
    roads,
    flows,
  };
}
