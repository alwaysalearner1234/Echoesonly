export type GamePhase =
  | 'TITLE'
  | 'PLAYING'
  | 'PAUSED'
  | 'SECTOR_CLEAR'
  | 'VICTORY'
  | 'GAME_OVER';

export type Direction = 'up' | 'down' | 'left' | 'right';

export type NoiseLevel = 'SILENT' | 'AUDIBLE' | 'LOUD';

export type ListenerState = 'PATROL' | 'INVESTIGATE' | 'HUNT';

export type StealthRating = 'Ghost' | 'Shadow' | 'Exposed';

export type RippleKind = 'footstep' | 'sonar' | 'decoy' | 'shriek' | 'bump';

export type CaptionSeverity = 'info' | 'ping' | 'decoy' | 'alert' | 'danger' | 'success';

export interface Pos {
  x: number;
  y: number;
}

export interface TileLight {
  token: number;
  peak: number; // 0..1 brightness
  delayMs: number; // wave arrival delay
  durationMs: number; // fade duration
  kind: RippleKind;
}

export interface SoundRipple {
  id: number;
  x: number; // grid tile coordinate (center = x + 0.5)
  y: number;
  radius: number; // in grid tiles
  kind: RippleKind;
  durationMs: number;
  createdAt: number;
}

export interface DecoyFlight {
  id: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  createdAt: number;
}

export interface ListenerEntity {
  id: string;
  label: string;
  x: number;
  y: number;
  spawnX: number;
  spawnY: number;
  waypoints: Pos[];
  waypointIndex: number;
  state: ListenerState;
  target: Pos | null;
  waitTicks: number;
  lastHeardAt: number;
  patrolTickAccum: number;
  moveTickAccum: number;
  shriekToken: number;
  facing: Direction;
}

export interface CaptionEntry {
  id: number;
  tag: string;
  message: string;
  severity: CaptionSeverity;
  direction?: string;
  timestamp: number;
}

export interface SectorConfig {
  id: number;
  code: string;
  name: string;
  subtitle: string;
  width: number;
  height: number;
  grid: string[]; // '#' wall, '.' floor, 'P' player, 'C' core, 'E' exit
  listeners: {
    id: string;
    label: string;
    waypoints: Pos[];
  }[];
  decoyCharges: number;
}

export interface MissionStats {
  timeSurvivedMs: number;
  sonarPulsesUsed: number;
  decoysUsed: number;
  timesAlerted: number;
  coresCollected: number;
  totalCores: number;
  livesRemaining: number;
}

export interface SavedProgress {
  bestRatingBySector: Record<number, StealthRating>;
  highestUnlockedSector: number;
}
