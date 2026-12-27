import type {Direction, Pos} from './types';

export function isWall(grid: string[], x: number, y: number): boolean {
  if (y < 0 || y >= grid.length) return true;
  if (x < 0 || x >= grid[y].length) return true;
  return grid[y][x] === '#';
}

export function euclideanDistance(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(bx - ax, by - ay);
}

export function directionDelta(dir: Direction): Pos {
  switch (dir) {
    case 'up':
      return {x: 0, y: -1};
    case 'down':
      return {x: 0, y: 1};
    case 'left':
      return {x: -1, y: 0};
    case 'right':
      return {x: 1, y: 0};
  }
}

export function deltaToDirection(dx: number, dy: number, fallback: Direction = 'right'): Direction {
  if (dx === 0 && dy === 0) return fallback;
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx > 0 ? 'right' : 'left';
  }
  return dy > 0 ? 'down' : 'up';
}

/**
 * Returns human-readable compass bearing from `from` to `to`
 */
export function getCompassBearing(from: Pos, to: Pos): string {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (dx === 0 && dy === 0) return 'at your position';
  const angle = Math.atan2(dy, dx) * (180 / Math.PI); // 0=East, 90=South, -90=North
  if (angle >= -22.5 && angle < 22.5) return 'East';
  if (angle >= 22.5 && angle < 67.5) return 'South-East';
  if (angle >= 67.5 && angle < 112.5) return 'South';
  if (angle >= 112.5 && angle < 157.5) return 'South-West';
  if (angle >= 157.5 || angle < -157.5) return 'West';
  if (angle >= -157.5 && angle < -112.5) return 'North-West';
  if (angle >= -112.5 && angle < -67.5) return 'North';
  return 'North-East';
}

/**
 * Compute horizontal stereo pan value (-0.85..0.85) relative to the player
 */
export function getStereoPan(player: Pos, source: Pos, maxRange = 10): number {
  const raw = (source.x - player.x) / maxRange;
  return Math.max(-0.85, Math.min(0.85, raw));
}

/**
 * Finds the next tile step from `start` toward `goal` using BFS.
 * Returns null if already at goal or unreachable.
 */
export function getNextStepBFS(
  grid: string[],
  start: Pos,
  goal: Pos,
  blocked?: Set<string>
): Pos | null {
  if (start.x === goal.x && start.y === goal.y) return null;
  if (isWall(grid, goal.x, goal.y)) return null;

  const h = grid.length;
  const w = grid[0].length;
  const key = (x: number, y: number) => `${x},${y}`;
  const visited = new Uint8Array(w * h);
  const parent = new Int32Array(w * h).fill(-1);

  const startIdx = start.y * w + start.x;
  const goalIdx = goal.y * w + goal.x;
  const queue: number[] = [startIdx];
  visited[startIdx] = 1;

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  let found = false;
  let head = 0;

  while (head < queue.length) {
    const cur = queue[head++];
    if (cur === goalIdx) {
      found = true;
      break;
    }
    const cx = cur % w;
    const cy = Math.floor(cur / w);

    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (isWall(grid, nx, ny)) continue;
      const nIdx = ny * w + nx;
      if (visited[nIdx]) continue;
      if (blocked && nIdx !== goalIdx && blocked.has(key(nx, ny))) continue;
      visited[nIdx] = 1;
      parent[nIdx] = cur;
      queue.push(nIdx);
    }
  }

  if (!found) {
    // Fallback without dynamic entity blocking so enemies don't freeze permanently
    if (blocked && blocked.size > 0) {
      return getNextStepBFS(grid, start, goal);
    }
    return null;
  }

  let step = goalIdx;
  while (parent[step] !== -1 && parent[step] !== startIdx) {
    step = parent[step];
  }
  return {x: step % w, y: Math.floor(step / w)};
}

/**
 * Ray-marches decoy throw from player toward target tile (clamped to maxRange tiles),
 * stopping at the last walkable floor tile before hitting a wall.
 */
export function computeDecoyLanding(
  grid: string[],
  origin: Pos,
  target: Pos,
  maxRange = 4
): Pos {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.1) return {...origin};

  const clampedDist = Math.min(dist, maxRange);
  const steps = Math.max(1, Math.ceil(clampedDist * 4));
  let best: Pos = {...origin};

  for (let i = 1; i <= steps; i++) {
    const t = (i / steps) * clampedDist;
    const fx = origin.x + (dx / dist) * t;
    const fy = origin.y + (dy / dist) * t;
    const tx = Math.round(fx);
    const ty = Math.round(fy);
    if (isWall(grid, tx, ty)) {
      break;
    }
    best = {x: tx, y: ty};
  }

  return best;
}
