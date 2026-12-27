import type {ListenerEntity, Pos, SectorConfig, StealthRating} from './types';

export const SECTORS: SectorConfig[] = [
  {
    id: 1,
    code: 'SECTOR 1 / 3',
    name: 'Intake Wing',
    subtitle: 'Open corridors · Learn Pulse and Sneak',
    width: 14,
    height: 10,
    decoyCharges: 3,
    grid: [
      '##############',
      '#P...#.....C.#',
      '#....#..##...#',
      '#..#....##...#',
      '#..#.........#',
      '#..####..###.#',
      '#..C.........#',
      '#......#.....#',
      '#......#....E#',
      '##############',
    ],
    listeners: [
      {
        id: 'l1-alpha',
        label: 'Listener A',
        waypoints: [
          {x: 6, y: 4},
          {x: 12, y: 4},
          {x: 12, y: 6},
          {x: 8, y: 6},
          {x: 8, y: 4},
        ],
      },
    ],
  },
  {
    id: 2,
    code: 'SECTOR 2 / 3',
    name: 'Research Vault',
    subtitle: 'Pillar cover · Use Decoys to clear paths',
    width: 16,
    height: 12,
    decoyCharges: 3,
    grid: [
      '################',
      '#P..#...C...#..#',
      '#...#..#.#..#..#',
      '#......#.#.....#',
      '#.#.#.......#.##',
      '#.#.#..#.#..#..#',
      '#..C#..#.#..#C.#',
      '#...#..#.#..#..#',
      '#.#.........#..#',
      '#.#.##..#...#..#',
      '#...#.........E#',
      '################',
    ],
    listeners: [
      {
        id: 'l2-alpha',
        label: 'Listener A',
        waypoints: [
          {x: 5, y: 4},
          {x: 11, y: 4},
          {x: 11, y: 8},
          {x: 5, y: 8},
        ],
      },
      {
        id: 'l2-beta',
        label: 'Listener B',
        waypoints: [
          {x: 13, y: 5},
          {x: 13, y: 10},
          {x: 9, y: 10},
          {x: 9, y: 8},
          {x: 11, y: 8},
          {x: 11, y: 10},
          {x: 13, y: 10},
        ],
      },
    ],
  },
  {
    id: 3,
    code: 'SECTOR 3 / 3',
    name: 'Blackout Core',
    subtitle: 'Overlapping patrols · Silent precision required',
    width: 18,
    height: 12,
    decoyCharges: 3,
    grid: [
      '##################',
      '#P...#.....#....C#',
      '#.##.#.#.#.#.##..#',
      '#....#.#.#.#.....#',
      '#.##...#.#...###.#',
      '#....#..C..#.....#',
      '#.####.#.#.#.#.#.#',
      '#......#.#...#.#.#',
      '#..###...#####...#',
      '#..C.#.#.#...#.#.#',
      '#......#.......#E#',
      '##################',
    ],
    listeners: [
      {
        id: 'l3-alpha',
        label: 'Listener A',
        waypoints: [
          {x: 6, y: 1},
          {x: 10, y: 1},
          {x: 10, y: 5},
          {x: 6, y: 5},
          {x: 6, y: 4},
        ],
      },
      {
        id: 'l3-beta',
        label: 'Listener B',
        waypoints: [
          {x: 12, y: 3},
          {x: 16, y: 3},
          {x: 16, y: 1},
          {x: 12, y: 1},
        ],
      },
      {
        id: 'l3-gamma',
        label: 'Listener C',
        waypoints: [
          {x: 1, y: 7},
          {x: 6, y: 7},
          {x: 6, y: 10},
          {x: 1, y: 10},
        ],
      },
    ],
  },
];

export interface ParsedSector {
  playerStart: Pos;
  cores: Pos[];
  exit: Pos;
  listeners: ListenerEntity[];
}

export function parseSector(config: SectorConfig): ParsedSector {
  let playerStart: Pos = {x: 1, y: 1};
  const cores: Pos[] = [];
  let exit: Pos = {x: config.width - 2, y: config.height - 2};

  for (let y = 0; y < config.height; y++) {
    const row = config.grid[y];
    for (let x = 0; x < config.width; x++) {
      const ch = row[x];
      if (ch === 'P') playerStart = {x, y};
      else if (ch === 'C') cores.push({x, y});
      else if (ch === 'E') exit = {x, y};
    }
  }

  const listeners: ListenerEntity[] = config.listeners.map((l) => ({
    id: l.id,
    label: l.label,
    x: l.waypoints[0].x,
    y: l.waypoints[0].y,
    spawnX: l.waypoints[0].x,
    spawnY: l.waypoints[0].y,
    waypoints: l.waypoints,
    waypointIndex: l.waypoints.length > 1 ? 1 : 0,
    state: 'PATROL',
    target: null,
    waitTicks: 0,
    lastHeardAt: 0,
    patrolTickAccum: 0,
    moveTickAccum: 0,
    shriekToken: 0,
    facing: 'left',
  }));

  return {playerStart, cores, exit, listeners};
}

export function computeStealthRating(timesAlerted: number): StealthRating {
  if (timesAlerted <= 1) return 'Ghost';
  if (timesAlerted <= 4) return 'Shadow';
  return 'Exposed';
}
