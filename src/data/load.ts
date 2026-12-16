// Loads every realm folder in src/data/realms/ (realm.json, world.json and
// topics/*.json), checks them, and turns each into a RealmData the engine can
// draw: roads and walking paths are resolved to coordinates here.

import type { BranchDef, Bounds, BuildingDef, Flow, Point, RealmData, RealmMeta, Road, TopicDef } from '../types';
import { parseBranches, parseRealm, parseTopic, parseWorld } from './validate';

const realmFiles = import.meta.glob('./realms/*/realm.json', { eager: true, import: 'default' }) as Record<string, unknown>;
const worldFiles = import.meta.glob('./realms/*/world.json', { eager: true, import: 'default' }) as Record<string, unknown>;
const branchFiles = import.meta.glob('./realms/*/branches.json', { eager: true, import: 'default' }) as Record<string, unknown>;
const topicFiles = import.meta.glob('./realms/*/topics/*.json', { eager: true, import: 'default' }) as Record<string, unknown>;

function polylineLength(pts: Point[]): number {
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) total += Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
  return total;
}

interface Edge {
  to: string;
  road: Road;
  reversed: boolean;
}

/** Cheapest chain of roads from building `a` to building `b` (Dijkstra). */
function findRoute(a: string, b: string, edges: Map<string, Edge[]>, where: string): Edge[] {
  const dist = new Map<string, number>([[a, 0]]);
  const prev = new Map<string, Edge & { from: string }>();
  const todo = new Set<string>([a]);

  while (todo.size > 0) {
    let current = '';
    let best = Infinity;
    for (const id of todo) {
      const d = dist.get(id) ?? Infinity;
      if (d < best) {
        best = d;
        current = id;
      }
    }
    todo.delete(current);
    if (current === b) break;
    for (const e of edges.get(current) ?? []) {
      const nd = best + polylineLength(e.road.points);
      if (nd < (dist.get(e.to) ?? Infinity)) {
        dist.set(e.to, nd);
        prev.set(e.to, { ...e, from: current });
        todo.add(e.to);
      }
    }
  }

  if (!prev.has(b)) fail(where, `no road connects "${a}" to "${b}"`);
  const route: Edge[] = [];
  for (let at = b; at !== a; ) {
    const p = prev.get(at)!;
    route.unshift(p);
    at = p.from;
  }
  return route;
}

function fail(where: string, message: string): never {
  throw new Error(`${where}: ${message}`);
}

/** All realms, in menu order. */
export function loadRealms(): RealmData[] {
  const dirOf = (path: string): string => path.split('/')[2];
  const realms: RealmData[] = [];
  const ids = new Set<string>();

  for (const path of Object.keys(realmFiles).sort()) {
    const dir = dirOf(path);
    const meta = parseRealm(realmFiles[path], `realms/${dir}/realm.json`);
    if (meta.id !== dir) fail(`realms/${dir}/realm.json`, `"id" is "${meta.id}" but the folder is called "${dir}"`);
    if (ids.has(meta.id)) fail(`realms/${dir}/realm.json`, `realm id "${meta.id}" is used twice`);
    ids.add(meta.id);

    const worldRaw = worldFiles[`./realms/${dir}/world.json`];
    if (worldRaw === undefined) fail(`realms/${dir}`, 'world.json is missing');
    const topicRaws = Object.keys(topicFiles)
      .filter((p) => dirOf(p) === dir)
      .sort()
      .map((p) => parseTopic(topicFiles[p], p.replace('./', '')));
    if (topicRaws.length === 0) fail(`realms/${dir}`, 'needs at least one file in topics/');

    const branchRaw = branchFiles[`./realms/${dir}/branches.json`];
    const branches = branchRaw === undefined ? [] : parseBranches(branchRaw, `realms/${dir}/branches.json`);

    realms.push(buildRealm(meta, parseWorld(worldRaw, `realms/${dir}/world.json`), topicRaws, branches));
  }

  if (realms.length === 0) fail('src/data/realms', 'no realm folders found');
  return realms.sort((a, b) => a.meta.order - b.meta.order);
}

function buildRealm(meta: RealmMeta, world: RealmData['world'], parsed: TopicDef[], branchDefs: BranchDef[]): RealmData {
  const topics: TopicDef[] = [...parsed].sort((a, b) => a.order - b.order); // stable: equal orders keep their file-name order

  // Every topic's branch must exist; a built branch needs at least one topic.
  const branchIds = new Set(branchDefs.map((b) => b.id));
  for (const t of topics) {
    if (t.branch !== undefined && !branchIds.has(t.branch)) fail(`topic "${t.id}"`, `branch "${t.branch}" is not in branches.json`);
  }
  const branches = branchDefs.map((b) => ({ ...b, topics: topics.filter((t) => t.branch === b.id).map((t) => ({ id: t.id, title: t.title })) }));
  for (const b of branches) {
    if (b.status === 'built' && b.topics.length === 0) fail(`branch "${b.id}"`, 'is "built" but no topic uses it');
  }
  const workerOf = new Map(topics.map((t) => [t.id, branchDefs.find((b) => b.id === t.branch)?.worker]));

  // Merge all topics. Ids are shared by buildings, roads and flows (the click
  // selection uses them), so they must be unique across everything.
  const seen = new Map<string, string>();
  const claim = (id: string, owner: string): void => {
    const other = seen.get(id);
    if (other) fail(owner, `id "${id}" is already used by ${other}`);
    seen.set(id, owner);
  };

  const buildings: BuildingDef[] = [];
  const roadDefs: TopicDef['roads'] = [];
  const flowDefs: (TopicDef['flows'][number] & { topicId: string })[] = [];
  for (const t of topics) {
    for (const b of t.buildings) claim(b.id, `building in topic "${t.id}"`);
    for (const r of t.roads) claim(r.id, `road in topic "${t.id}"`);
    for (const f of t.flows) claim(f.id, `flow in topic "${t.id}"`);
    buildings.push(...t.buildings);
    roadDefs.push(...t.roads);
    flowDefs.push(...t.flows.map((f) => ({ ...f, topicId: t.id })));
  }

  const byId = new Map(buildings.map((b) => [b.id, b]));
  const inWorld = (p: Point, where: string): void => {
    if (p.x < 0 || p.y < 0 || p.x > world.width || p.y > world.height) {
      fail(where, `point (${p.x}, ${p.y}) is outside the world (${world.width} x ${world.height})`);
    }
  };
  for (const b of buildings) inWorld(b.at, `building "${b.id}"`);

  // Roads: door -> bends -> door.
  const roads: Road[] = roadDefs.map((r) => {
    const from = byId.get(r.from);
    const to = byId.get(r.to);
    if (!from) fail(`road "${r.id}"`, `"from" refers to unknown building "${r.from}"`);
    if (!to) fail(`road "${r.id}"`, `"to" refers to unknown building "${r.to}"`);
    if (from === to) fail(`road "${r.id}"`, 'must connect two different buildings');
    r.via.forEach((p, i) => inWorld(p, `road "${r.id}" via[${i}]`));
    return { ...r, points: [from.at, ...r.via, to.at] };
  });

  // Road graph: buildings are nodes, roads are two-way edges.
  const edges = new Map<string, Edge[]>();
  const link = (a: string, e: Edge): void => {
    edges.set(a, [...(edges.get(a) ?? []), e]);
  };
  for (const r of roads) {
    link(r.from, { to: r.to, road: r, reversed: false });
    link(r.to, { to: r.from, road: r, reversed: true });
  }

  // Flows: chain the routes between consecutive stops into one walking path.
  const flows: Flow[] = flowDefs.map((f) => {
    const where = `flow "${f.id}"`;
    f.stops.forEach((s) => {
      if (!byId.has(s)) fail(where, `stop "${s}" is not a building`);
    });

    const path: Point[] = [byId.get(f.stops[0])!.at];
    const stopAt = [0];
    for (let i = 0; i < f.stops.length - 1; i++) {
      const [a, b] = [f.stops[i], f.stops[i + 1]];
      if (a === b) fail(where, `stops ${i + 1} and ${i + 2} are the same building ("${a}")`);
      for (const e of findRoute(a, b, edges, where)) {
        const pts = e.reversed ? [...e.road.points].reverse() : e.road.points;
        path.push(...pts.slice(1));
      }
      stopAt.push(polylineLength(path));
    }
    return { ...f, worker: f.worker ?? workerOf.get(f.topicId) ?? 'citizen', path, stopAt };
  });

  // Frame of each topic: its buildings plus room for the sprites, which rise
  // well above their doors, and for the name labels below them.
  const frame = (t: TopicDef): Bounds => {
    const xs = t.buildings.map((b) => b.at.x);
    const ys = t.buildings.map((b) => b.at.y);
    if (xs.length === 0) return { left: 0, top: 0, right: world.width, bottom: world.height };
    return {
      left: Math.max(0, Math.min(...xs) - 150),
      right: Math.min(world.width, Math.max(...xs) + 150),
      top: Math.max(0, Math.min(...ys) - 270),
      bottom: Math.min(world.height, Math.max(...ys) + 110),
    };
  };

  return {
    meta,
    world,
    topics: topics.map((t) => ({ id: t.id, title: t.title, bounds: frame(t), branch: t.branch })),
    branches,
    buildings,
    roads,
    flows,
  };
}

