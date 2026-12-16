import type { VillageDef } from '../types';

// Slice 0: one road, two buildings, one villager.
// Every building's `position` is its door; the road starts and ends there.
const BAKERY = { x: 280, y: 320 };
const GRANARY = { x: 920, y: 500 };

export const village: VillageDef = {
  world: { width: 1200, height: 700 },

  buildings: [
    {
      id: 'bakery',
      kind: 'bakery',
      label: 'Bakery',
      position: BAKERY,
      info: {
        title: 'The Bakery',
        itTerm: 'Application server',
        village:
          "People order bread here. The baker doesn't grow the grain: they take an order, fetch the ingredients, bake, and hand over a finished loaf.",
        it: 'An application server runs the program’s logic. It receives a request (the order), asks other systems for what it needs (the data), does the work, and returns a ready response: the web page, the JSON, the answer.',
      },
    },
    {
      id: 'granary',
      kind: 'granary',
      label: 'Granary',
      position: GRANARY,
      info: {
        title: 'The Granary',
        itTerm: 'Database',
        village:
          "The granary stores the village's grain safely and in order. It doesn't bake and it doesn't decide anything. When someone brings a written order, it hands out exactly what was asked for.",
        it: 'A database keeps data durable and organised, and answers queries. Applications don’t keep important data in their own memory; they ask the database. If the granary burns down the village starves, which is why backups and replicas exist.',
      },
    },
  ],

  roads: [
    {
      id: 'road-main',
      points: [
        { x: BAKERY.x, y: BAKERY.y },
        { x: BAKERY.x, y: 410 },
        { x: 580, y: 410 },
        { x: 580, y: 560 },
        { x: GRANARY.x, y: 560 },
        { x: GRANARY.x, y: GRANARY.y },
      ],
      info: {
        title: 'The Road',
        itTerm: 'Network',
        village:
          'Everything that moves in the village moves along the road. A long road means a slow trip; a crowded road means queues.',
        it: 'The network carries requests and responses between systems. Its length shows up as latency, its width as bandwidth. A broken road splits the village in two: a network partition.',
      },
    },
  ],

  flows: [
    {
      id: 'flow-order',
      roadId: 'road-main',
      cargoForward: 'request',
      cargoBack: 'data',
      pauseMs: 1100,
      speed: 105,
      info: {
        title: 'The Villager',
        itTerm: 'Request and response',
        village:
          'This villager walks from the bakery to the granary with a scroll: an order for flour. At the granary they pick up a sack and carry it back.',
        it: 'When an application needs data it sends a request over the network, and the database sends back a response. Each trip takes time (latency), and only so many villagers fit on a road at once (bandwidth).',
      },
    },
  ],
};
