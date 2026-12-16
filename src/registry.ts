// The things the engine knows how to draw. A topic file may only use these names.
// To add a new building or cargo look: add its name here, then draw it in
// world/buildings.ts (buildings) or world/cargo.ts (cargo).

export const BUILDING_KINDS = ['bakery', 'granary', 'cottage', 'gate', 'manor', 'tower', 'guesthouse', 'shop', 'postoffice', 'workshop', 'hall', 'archive', 'estate', 'guildhall', 'signpost', 'masonry', 'quarry', 'mine', 'farm', 'library', 'oracle', 'star', 'planet', 'redplanet', 'gasgiant', 'station', 'blackhole', 'bluestar', 'homeworld', 'nebula', 'redgiant', 'whitedwarf', 'supernova'] as const;
export type BuildingKind = (typeof BUILDING_KINDS)[number];

export const CARGO_KINDS = ['request', 'data', 'cpu', 'resources', 'event', 'ack', 'tx', 'block', 'coin', 'usage', 'example', 'verdict', 'answer', 'light', 'payload', 'sample', 'signal', 'gas', 'element'] as const;
export type Cargo = (typeof CARGO_KINDS)[number];

export const GROUND_THEMES = ['meadow', 'lab', 'space', 'cell'] as const;
export type GroundTheme = (typeof GROUND_THEMES)[number];

/** People: each profession has its own clothes, hat and tool (see world/workers.ts). */
export const PERSON_KINDS = [
  'citizen', 'mason', 'builder', 'courier', 'miner', 'farmer', 'clerk',
  'baker', 'fisher', 'hunter', 'woodcutter', 'smith', 'librarian',
] as const;
export type PersonKind = (typeof PERSON_KINDS)[number];

/** Spacecraft: what travels the routes of the Cosmos realm instead of people. */
export const CRAFT_KINDS = ['rocket', 'probe', 'sail'] as const;
export type CraftKind = (typeof CRAFT_KINDS)[number];

export const WORKER_KINDS = [...PERSON_KINDS, ...CRAFT_KINDS] as const;
export type WorkerKind = (typeof WORKER_KINDS)[number];
