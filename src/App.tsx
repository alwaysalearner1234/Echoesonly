import {useCallback, useEffect, useRef, useState} from 'react';
import {soundEngine} from './audio';
import {CaptionBar} from './components/CaptionBar';
import {ControlDock} from './components/ControlDock';
import {SonarGrid} from './components/SonarGrid';
import {StartModal} from './components/StartModal';
import {SummaryModal} from './components/SummaryModal';
import {TopHud} from './components/TopHud';
import {
  computeDecoyLanding,
  deltaToDirection,
  directionDelta,
  euclideanDistance,
  getCompassBearing,
  getNextStepBFS,
  getStereoPan,
  isWall,
} from './pathfinding';
import {computeStealthRating, parseSector, SECTORS} from './sectors';
import type {
  CaptionEntry,
  CaptionSeverity,
  DecoyFlight,
  Direction,
  GamePhase,
  ListenerEntity,
  MissionStats,
  NoiseLevel,
  Pos,
  RippleKind,
  SavedProgress,
  SoundRipple,
  StealthRating,
  TileLight,
} from './types';

const MAX_LIVES = 3;
const SONAR_RADIUS = 6;
const FOOTSTEP_RADIUS = 2;
const DECOY_RADIUS = 4.6;
const DECOY_RANGE = 4;
const SONAR_COOLDOWN_MS = 1500;
const INVULN_MS = 1500;
const STORAGE_KEY = 'echoes-only-progress-v1';

const RATING_RANK: Record<StealthRating, number> = {
  Ghost: 3,
  Shadow: 2,
  Exposed: 1,
};

function loadProgress(): SavedProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {bestRatingBySector: {}, highestUnlockedSector: 1};
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    return {
      bestRatingBySector: parsed.bestRatingBySector ?? {},
      highestUnlockedSector: Math.max(1, Math.min(SECTORS.length, parsed.highestUnlockedSector ?? 1)),
    };
  } catch {
    return {bestRatingBySector: {}, highestUnlockedSector: 1};
  }
}

function saveProgress(progress: SavedProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore storage quota errors
  }
}

function keyToDirection(key: string): Direction | null {
  switch (key.toLowerCase()) {
    case 'w':
    case 'arrowup':
      return 'up';
    case 's':
    case 'arrowdown':
      return 'down';
    case 'a':
    case 'arrowleft':
      return 'left';
    case 'd':
    case 'arrowright':
      return 'right';
    default:
      return null;
  }
}

export default function App() {
  const [savedProgress, setSavedProgress] = useState<SavedProgress>(() => loadProgress());
  const [sectorIndex, setSectorIndex] = useState(0);
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [audioFirstMode, setAudioFirstMode] = useState(false);

  const sector = SECTORS[sectorIndex];

  // Visual / HUD React state
  const [player, setPlayer] = useState<Pos>(() => parseSector(SECTORS[0]).playerStart);
  const [facing, setFacing] = useState<Direction>('right');
  const [sneakToggled, setSneakToggled] = useState(false);
  const [shiftHeld, setShiftHeld] = useState(false);
  const [coresRemaining, setCoresRemaining] = useState<Pos[]>(() => parseSector(SECTORS[0]).cores);
  const [exitPos, setExitPos] = useState<Pos>(() => parseSector(SECTORS[0]).exit);
  const [listeners, setListeners] = useState<ListenerEntity[]>(() => parseSector(SECTORS[0]).listeners);
  const [tileLights, setTileLights] = useState<Map<string, TileLight>>(() => new Map());
  const [ripples, setRipples] = useState<SoundRipple[]>([]);
  const [decoyFlights, setDecoyFlights] = useState<DecoyFlight[]>([]);
  const [decoyCharges, setDecoyCharges] = useState(SECTORS[0].decoyCharges);
  const [lives, setLives] = useState(MAX_LIVES);
  const [invulnerable, setInvulnerable] = useState(false);
  const [damageFlashToken, setDamageFlashToken] = useState(0);
  const [noiseLevel, setNoiseLevel] = useState<NoiseLevel>('SILENT');
  const [sonarCooldownRatio, setSonarCooldownRatio] = useState(0);
  const [captions, setCaptions] = useState<CaptionEntry[]>([]);
  const [activeAlertBearing, setActiveAlertBearing] = useState<{
    bearing: string;
    severity: 'alert' | 'danger' | 'decoy';
    token: number;
  } | null>(null);
  const [stats, setStats] = useState<MissionStats>({
    timeSurvivedMs: 0,
    sonarPulsesUsed: 0,
    decoysUsed: 0,
    timesAlerted: 0,
    coresCollected: 0,
    totalCores: parseSector(SECTORS[0]).cores.length,
    livesRemaining: MAX_LIVES,
  });

  const isSneaking = sneakToggled || shiftHeld;
  const totalCores = sector.grid.reduce(
    (sum, row) => sum + (row.match(/C/g)?.length ?? 0),
    0
  );
  const coresCollected = totalCores - coresRemaining.length;
  const exitUnlocked = coresRemaining.length === 0;

  // Refs for crisp interval / keyboard handlers without stale closures
  const tokenCounterRef = useRef(1);
  const heldDirsRef = useRef<Direction[]>([]);
  const lastMoveAtRef = useRef(0);
  const sonarReadyAtRef = useRef(0);
  const invulnUntilRef = useRef(0);
  const noiseResetTimerRef = useRef<number | null>(null);
  const runStartRef = useRef(0);
  const pausedElapsedRef = useRef(0);
  const subTickRef = useRef(0);
  const timeoutsRef = useRef<number[]>([]);

  const stateRef = useRef({
    phase,
    sectorIndex,
    sector,
    player,
    facing,
    isSneaking,
    coresRemaining,
    exitPos,
    listeners,
    decoyCharges,
    lives,
    audioFirstMode,
    stats,
  });

  stateRef.current = {
    phase,
    sectorIndex,
    sector,
    player,
    facing,
    isSneaking,
    coresRemaining,
    exitPos,
    listeners,
    decoyCharges,
    lives,
    audioFirstMode,
    stats,
  };

  const clearScheduledTimeouts = useCallback(() => {
    for (const t of timeoutsRef.current) window.clearTimeout(t);
    timeoutsRef.current = [];
  }, []);

  const scheduleTimeout = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timeoutsRef.current = timeoutsRef.current.filter((x) => x !== id);
      fn();
    }, ms);
    timeoutsRef.current.push(id);
    return id;
  }, []);

  const pushCaption = useCallback(
    (tag: string, message: string, severity: CaptionSeverity, direction?: string) => {
      const id = ++tokenCounterRef.current;
      setCaptions((prev) => [
        {id, tag, message, severity, direction, timestamp: Date.now()},
        ...prev.slice(0, 4),
      ]);
    },
    []
  );

  const flashNoise = useCallback(
    (level: NoiseLevel, durationMs: number) => {
      setNoiseLevel(level);
      if (noiseResetTimerRef.current !== null) {
        window.clearTimeout(noiseResetTimerRef.current);
      }
      noiseResetTimerRef.current = window.setTimeout(() => {
        setNoiseLevel('SILENT');
        noiseResetTimerRef.current = null;
      }, durationMs);
    },
    []
  );

  // Sync audio engine toggle
  useEffect(() => {
    soundEngine.setEnabled(audioEnabled);
  }, [audioEnabled]);

  // Illuminate tiles around a ripple and register expanding SVG ring
  const emitRippleVisual = useCallback(
    (x: number, y: number, radius: number, kind: RippleKind, customDuration?: number) => {
      const {sector: curSector, audioFirstMode: af} = stateRef.current;
      const baseFade = af ? 980 : 1800;
      const durationMs =
        customDuration ??
        (kind === 'sonar'
          ? baseFade
          : kind === 'decoy'
            ? Math.round(baseFade * 0.92)
            : kind === 'shriek'
              ? 1050
              : kind === 'bump'
                ? 520
                : Math.round(baseFade * 0.62));

      const ringDuration =
        kind === 'sonar' ? 880 : kind === 'decoy' ? 760 : kind === 'shriek' ? 580 : 420;

      const rippleId = ++tokenCounterRef.current;
      setRipples((prev) => [
        ...prev.slice(-8),
        {
          id: rippleId,
          x,
          y,
          radius,
          kind,
          durationMs: ringDuration,
          createdAt: Date.now(),
        },
      ]);

      scheduleTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== rippleId));
      }, ringDuration + 120);

      // Update per-tile illumination tokens (triggers GPU opacity decay with wave arrival delay)
      setTileLights((prev) => {
        const next = new Map(prev);
        const minX = Math.max(0, Math.floor(x - radius));
        const maxX = Math.min(curSector.width - 1, Math.ceil(x + radius));
        const minY = Math.max(0, Math.floor(y - radius));
        const maxY = Math.min(curSector.height - 1, Math.ceil(y + radius));

        for (let ty = minY; ty <= maxY; ty++) {
          for (let tx = minX; tx <= maxX; tx++) {
            const dist = euclideanDistance(x, y, tx, ty);
            if (dist > radius) continue;
            const norm = dist / Math.max(radius, 0.5);
            const peak =
              kind === 'sonar'
                ? Math.max(0.48, 1 - norm * 0.42)
                : kind === 'decoy'
                  ? Math.max(0.45, 0.95 - norm * 0.45)
                  : kind === 'shriek'
                    ? Math.max(0.5, 1 - norm * 0.42)
                    : kind === 'bump'
                      ? 0.55
                      : Math.max(0.32, 0.72 - norm * 0.42);
            const delayMs =
              kind === 'bump' ? 0 : Math.round((dist / Math.max(radius, 1)) * (ringDuration * 0.58));
            next.set(`${tx},${ty}`, {
              token: ++tokenCounterRef.current,
              peak,
              delayMs,
              durationMs,
              kind,
            });
          }
        }
        return next;
      });
    },
    [scheduleTimeout]
  );

  // Alert any Listeners within a sound radius
  const propagateSoundToListeners = useCallback(
    (source: Pos, radius: number, originKind: 'footstep' | 'sonar' | 'decoy') => {
      const {player: curPlayer, listeners: curListeners} = stateRef.current;
      let alertedCount = 0;
      let huntedCount = 0;
      let firstBearing = '';
      let alertDelta = 0;

      const updated = curListeners.map((l) => {
        const dist = euclideanDistance(l.x, l.y, source.x, source.y);
        if (dist > radius) return l;

        const now = Date.now();
        const bearing = getCompassBearing(curPlayer, {x: l.x, y: l.y});
        if (!firstBearing) firstBearing = bearing;
        const pan = getStereoPan(curPlayer, {x: l.x, y: l.y});

        if (l.state === 'PATROL') {
          alertedCount++;
          if (originKind !== 'decoy') alertDelta++;
          soundEngine.playListenerAlert(false, pan);
          emitRippleVisual(l.x, l.y, 2.1, 'shriek', 820);
          return {
            ...l,
            state: 'INVESTIGATE' as const,
            target: {...source},
            waitTicks: 0,
            lastHeardAt: now,
            shriekToken: ++tokenCounterRef.current,
          };
        }

        // Second sound within 3 tiles while already investigating escalates to HUNT
        const hearsCloseSecond =
          l.state === 'INVESTIGATE' && dist <= 3.05 && now - l.lastHeardAt > 250;

        if (hearsCloseSecond) {
          huntedCount++;
          if (originKind !== 'decoy') alertDelta++;
          soundEngine.playListenerAlert(true, pan);
          emitRippleVisual(l.x, l.y, 2.8, 'shriek', 980);
          return {
            ...l,
            state: 'HUNT' as const,
            target: {...source},
            waitTicks: 0,
            lastHeardAt: now,
            shriekToken: ++tokenCounterRef.current,
          };
        }

        // Redirect investigating/hunting Listener toward the newer sound source (e.g. Decoy lure!)
        if (l.state === 'HUNT') {
          soundEngine.playListenerAlert(true, pan);
        }
        return {
          ...l,
          target: {...source},
          waitTicks: 0,
          lastHeardAt: now,
          shriekToken: ++tokenCounterRef.current,
        };
      });

      if (alertedCount > 0 || huntedCount > 0 || originKind === 'decoy') {
        setListeners(updated);
        stateRef.current.listeners = updated;
      }

      if (alertDelta > 0) {
        setStats((prev) => ({
          ...prev,
          timesAlerted: prev.timesAlerted + alertDelta,
        }));
      }

      if (huntedCount > 0) {
        pushCaption(
          'DANGER',
          `Listener hunting ${firstBearing}! Break silence to evade`,
          'danger',
          firstBearing
        );
        setActiveAlertBearing({
          bearing: firstBearing,
          severity: 'danger',
          token: ++tokenCounterRef.current,
        });
      } else if (alertedCount > 0) {
        pushCaption(
          'ALERT',
          `Listener moving ${firstBearing} toward sound`,
          'alert',
          firstBearing
        );
        setActiveAlertBearing({
          bearing: firstBearing,
          severity: 'alert',
          token: ++tokenCounterRef.current,
        });
      }
    },
    [emitRippleVisual, pushCaption]
  );

  // Damage handling on player-listener collision
  const triggerPlayerHit = useCallback(
    (hitListenerId: string) => {
      const now = Date.now();
      if (now < invulnUntilRef.current) return;
      if (stateRef.current.phase !== 'PLAYING') return;

      const {player: curPlayer, lives: curLives, listeners: curListeners, sector: curSector} =
        stateRef.current;
      const nextLives = Math.max(0, curLives - 1);

      invulnUntilRef.current = now + INVULN_MS;
      setInvulnerable(true);
      setDamageFlashToken((t) => t + 1);
      setLives(nextLives);
      soundEngine.playDamageHit();

      scheduleTimeout(() => {
        setInvulnerable(false);
      }, INVULN_MS);

      // Reset nearby Listeners to Patrol and push overlapping Listener back to its spawn waypoint
      const resetListeners = curListeners.map((l) => {
        const dist = euclideanDistance(l.x, l.y, curPlayer.x, curPlayer.y);
        if (l.id === hitListenerId || dist <= 5) {
          const farWp = l.waypoints.reduce((best, wp) => {
            return euclideanDistance(wp.x, wp.y, curPlayer.x, curPlayer.y) >
              euclideanDistance(best.x, best.y, curPlayer.x, curPlayer.y)
              ? wp
              : best;
          }, l.waypoints[0]);
          const pushPos = l.id === hitListenerId ? farWp : {x: l.x, y: l.y};
          return {
            ...l,
            x: pushPos.x,
            y: pushPos.y,
            state: 'PATROL' as const,
            target: null,
            waitTicks: 0,
            waypointIndex: 0,
            shriekToken: ++tokenCounterRef.current,
          };
        }
        return l;
      });
      setListeners(resetListeners);
      stateRef.current.listeners = resetListeners;

      if (nextLives <= 0) {
        const elapsed = Date.now() - runStartRef.current;
        setStats((prev) => ({
          ...prev,
          timeSurvivedMs: elapsed,
          livesRemaining: 0,
          coresCollected:
            curSector.grid.reduce((s, r) => s + (r.match(/C/g)?.length ?? 0), 0) -
            stateRef.current.coresRemaining.length,
        }));
        setPhase('GAME_OVER');
        soundEngine.playGameOver();
        pushCaption('SIGNAL LOST', 'Integrity depleted. Try again', 'danger');
      } else {
        setStats((prev) => ({...prev, livesRemaining: nextLives}));
        pushCaption(
          'IMPACT',
          `Listener struck you · ${nextLives} ${nextLives === 1 ? 'shield' : 'shields'} remaining`,
          'danger'
        );
        emitRippleVisual(curPlayer.x, curPlayer.y, 3.2, 'shriek', 700);
      }
    },
    [emitRippleVisual, pushCaption, scheduleTimeout]
  );

  // Initialize / reset a sector cleanly
  const startSector = useCallback(
    (idx: number) => {
      clearScheduledTimeouts();
      if (noiseResetTimerRef.current !== null) {
        window.clearTimeout(noiseResetTimerRef.current);
        noiseResetTimerRef.current = null;
      }

      const target = SECTORS[idx];
      const parsed = parseSector(target);
      soundEngine.unlock();

      setSectorIndex(idx);
      setPlayer(parsed.playerStart);
      setFacing('right');
      setSneakToggled(false);
      setShiftHeld(false);
      setCoresRemaining(parsed.cores);
      setExitPos(parsed.exit);
      setListeners(parsed.listeners);
      setTileLights(new Map());
      setRipples([]);
      setDecoyFlights([]);
      setDecoyCharges(target.decoyCharges);
      setLives(MAX_LIVES);
      setInvulnerable(false);
      setNoiseLevel('SILENT');
      setSonarCooldownRatio(0);
      setActiveAlertBearing(null);
      setCaptions([
        {
          id: ++tokenCounterRef.current,
          tag: 'STANDBY',
          message: `Entered ${target.name} · Press Space for Sonar Pulse`,
          severity: 'info',
          timestamp: Date.now(),
        },
      ]);
      setStats({
        timeSurvivedMs: 0,
        sonarPulsesUsed: 0,
        decoysUsed: 0,
        timesAlerted: 0,
        coresCollected: 0,
        totalCores: parsed.cores.length,
        livesRemaining: MAX_LIVES,
      });

      sonarReadyAtRef.current = 0;
      invulnUntilRef.current = 0;
      lastMoveAtRef.current = 0;
      heldDirsRef.current = [];
      subTickRef.current = 0;
      runStartRef.current = Date.now();
      pausedElapsedRef.current = 0;

      // Sync stateRef immediately for the gentle opening footstep echo
      stateRef.current = {
        ...stateRef.current,
        phase: 'PLAYING',
        sectorIndex: idx,
        sector: target,
        player: parsed.playerStart,
        coresRemaining: parsed.cores,
        exitPos: parsed.exit,
        listeners: parsed.listeners,
        decoyCharges: target.decoyCharges,
        lives: MAX_LIVES,
      };

      setPhase('PLAYING');

      // Gentle welcome footstep ripple so player immediately sees nearby walls on arrival
      scheduleTimeout(() => {
        emitRippleVisual(parsed.playerStart.x, parsed.playerStart.y, 2.4, 'footstep', 1500);
      }, 60);
    },
    [clearScheduledTimeouts, emitRippleVisual, scheduleTimeout]
  );

  // Move player one tile
  const performMove = useCallback(
    (dir: Direction) => {
      const s = stateRef.current;
      if (s.phase !== 'PLAYING') return;

      const now = Date.now();
      const cooldown = s.isSneaking ? 250 : 140;
      if (now - lastMoveAtRef.current < cooldown) return;
      lastMoveAtRef.current = now;

      setFacing(dir);
      const {x: dx, y: dy} = directionDelta(dir);
      const nx = s.player.x + dx;
      const ny = s.player.y + dy;

      if (isWall(s.sector.grid, nx, ny)) {
        soundEngine.playWallBump(dx * 0.35);
        // Tiny subtle wall edge gleam on contact so blind sneaking feels tactile
        emitRippleVisual(nx, ny, 1.1, 'bump', 520);
        return;
      }

      const nextPos = {x: nx, y: ny};
      setPlayer(nextPos);
      stateRef.current.player = nextPos;

      // Check core pickup
      const hitCoreIdx = s.coresRemaining.findIndex((c) => c.x === nx && c.y === ny);
      let updatedCores = s.coresRemaining;
      if (hitCoreIdx !== -1) {
        updatedCores = s.coresRemaining.filter((_, i) => i !== hitCoreIdx);
        setCoresRemaining(updatedCores);
        stateRef.current.coresRemaining = updatedCores;
        soundEngine.playCorePickup();

        const collected = s.stats.totalCores - updatedCores.length;
        setStats((prev) => ({...prev, coresCollected: collected}));

        if (updatedCores.length === 0) {
          soundEngine.playExitUnlocked();
          const exitDir = getCompassBearing(nextPos, s.exitPos);
          pushCaption(
            'UNLOCKED',
            `All cores secured · Exit beacon active ${exitDir}`,
            'success',
            exitDir
          );
          emitRippleVisual(s.exitPos.x, s.exitPos.y, 2.2, 'sonar', 1400);
        } else {
          pushCaption(
            'CORE',
            `Data Core recovered (${collected}/${s.stats.totalCores})`,
            'success'
          );
        }
      }

      // Check unlocked exit clear
      if (nx === s.exitPos.x && ny === s.exitPos.y && updatedCores.length === 0) {
        const elapsed = Date.now() - runStartRef.current;
        const finalStats: MissionStats = {
          ...s.stats,
          timeSurvivedMs: elapsed,
          coresCollected: s.stats.totalCores,
          livesRemaining: s.lives,
        };
        setStats(finalStats);
        soundEngine.playSectorClear();

        // Save best rating and unlock next sector
        const rating = computeStealthRating(finalStats.timesAlerted);
        setSavedProgress((prev) => {
          const prevBest = prev.bestRatingBySector[s.sector.id];
          const shouldReplace = !prevBest || RATING_RANK[rating] > RATING_RANK[prevBest];
          const nextProgress: SavedProgress = {
            bestRatingBySector: shouldReplace
              ? {...prev.bestRatingBySector, [s.sector.id]: rating}
              : prev.bestRatingBySector,
            highestUnlockedSector: Math.min(
              SECTORS.length,
              Math.max(prev.highestUnlockedSector, s.sector.id + 1)
            ),
          };
          saveProgress(nextProgress);
          return nextProgress;
        });

        const isFinal = s.sectorIndex >= SECTORS.length - 1;
        setPhase(isFinal ? 'VICTORY' : 'SECTOR_CLEAR');
        pushCaption(
          isFinal ? 'ESCAPED' : 'CLEAR',
          isFinal ? 'All sectors cleared' : `${s.sector.name} cleared`,
          'success'
        );
        return;
      }

      // Emit footstep sound if NOT sneaking
      if (!s.isSneaking) {
        soundEngine.playFootstep(dx * 0.25);
        flashNoise('AUDIBLE', 850);
        emitRippleVisual(nx, ny, FOOTSTEP_RADIUS, 'footstep');
        propagateSoundToListeners(nextPos, FOOTSTEP_RADIUS, 'footstep');
      }

      // Check collision with Listener
      const collided = s.listeners.find((l) => l.x === nx && l.y === ny);
      if (collided) {
        triggerPlayerHit(collided.id);
      }
    },
    [
      emitRippleVisual,
      flashNoise,
      propagateSoundToListeners,
      pushCaption,
      triggerPlayerHit,
    ]
  );

  // Trigger wide Sonar Pulse (6-tile radius, LOUD, 1.5s cooldown)
  const performSonar = useCallback(() => {
    const s = stateRef.current;
    if (s.phase !== 'PLAYING') return;
    const now = Date.now();
    if (now < sonarReadyAtRef.current) return;

    sonarReadyAtRef.current = now + SONAR_COOLDOWN_MS;
    setSonarCooldownRatio(1);
    setStats((prev) => ({...prev, sonarPulsesUsed: prev.sonarPulsesUsed + 1}));

    soundEngine.playSonarPing();
    flashNoise('LOUD', 1250);
    emitRippleVisual(s.player.x, s.player.y, SONAR_RADIUS, 'sonar');

    // Scan what was caught inside the pulse
    const detectedCores = s.coresRemaining.filter(
      (c) => euclideanDistance(s.player.x, s.player.y, c.x, c.y) <= SONAR_RADIUS
    );
    const detectedListeners = s.listeners.filter(
      (l) => euclideanDistance(s.player.x, s.player.y, l.x, l.y) <= SONAR_RADIUS
    );
    const exitDetected =
      euclideanDistance(s.player.x, s.player.y, s.exitPos.x, s.exitPos.y) <= SONAR_RADIUS;

    const parts: string[] = [];
    if (detectedCores.length > 0) {
      parts.push(
        `${detectedCores.length} ${detectedCores.length === 1 ? 'Core' : 'Cores'} detected`
      );
    }
    if (exitDetected) {
      parts.push(
        s.coresRemaining.length === 0 ? 'Exit unlocked' : 'Exit locked'
      );
    }
    if (detectedListeners.length > 0) {
      parts.push(
        `${detectedListeners.length} ${detectedListeners.length === 1 ? 'Listener' : 'Listeners'} nearby`
      );
    }

    pushCaption(
      'PING',
      parts.length > 0 ? parts.join(' · ') : 'No targets in range',
      'ping'
    );

    propagateSoundToListeners(s.player, SONAR_RADIUS, 'sonar');
  }, [emitRippleVisual, flashNoise, propagateSoundToListeners, pushCaption]);

  // Throw Decoy Pebble up to 4 tiles toward target (or player facing direction)
  const performDecoy = useCallback(
    (targetTile?: Pos) => {
      const s = stateRef.current;
      if (s.phase !== 'PLAYING') return;
      if (s.decoyCharges <= 0) {
        pushCaption('DECOY', 'No decoy charges remaining', 'info');
        return;
      }

      const rawTarget: Pos =
        targetTile ??
        (() => {
          const d = directionDelta(s.facing);
          return {x: s.player.x + d.x * DECOY_RANGE, y: s.player.y + d.y * DECOY_RANGE};
        })();

      const landing = computeDecoyLanding(s.sector.grid, s.player, rawTarget, DECOY_RANGE);
      if (landing.x === s.player.x && landing.y === s.player.y) {
        pushCaption('DECOY', 'Wall blocks throw trajectory', 'info');
        return;
      }

      setFacing(deltaToDirection(landing.x - s.player.x, landing.y - s.player.y, s.facing));
      setDecoyCharges((c) => Math.max(0, c - 1));
      stateRef.current.decoyCharges = Math.max(0, s.decoyCharges - 1);
      setStats((prev) => ({...prev, decoysUsed: prev.decoysUsed + 1}));

      const flightId = ++tokenCounterRef.current;
      setDecoyFlights((prev) => [
        ...prev,
        {
          id: flightId,
          fromX: s.player.x,
          fromY: s.player.y,
          toX: landing.x,
          toY: landing.y,
          createdAt: Date.now(),
        },
      ]);

      const bearing = getCompassBearing(s.player, landing);
      const pan = getStereoPan(s.player, landing);

      scheduleTimeout(() => {
        setDecoyFlights((prev) => prev.filter((f) => f.id !== flightId));
        if (stateRef.current.phase !== 'PLAYING') return;

        soundEngine.playDecoyClink(pan);
        flashNoise('LOUD', 1100);
        emitRippleVisual(landing.x, landing.y, DECOY_RADIUS, 'decoy');
        pushCaption('DECOY', `Lure triggered ${bearing}`, 'decoy', bearing);
        setActiveAlertBearing({
          bearing,
          severity: 'decoy',
          token: ++tokenCounterRef.current,
        });
        propagateSoundToListeners(landing, DECOY_RADIUS, 'decoy');
      }, 170);
    },
    [emitRippleVisual, flashNoise, propagateSoundToListeners, pushCaption, scheduleTimeout]
  );

  // Pause / resume helper keeping elapsed time accurate
  const togglePause = useCallback(() => {
    setPhase((prev) => {
      if (prev === 'PLAYING') {
        pausedElapsedRef.current = Date.now() - runStartRef.current;
        setStats((s) => ({...s, timeSurvivedMs: pausedElapsedRef.current}));
        heldDirsRef.current = [];
        return 'PAUSED';
      }
      if (prev === 'PAUSED') {
        runStartRef.current = Date.now() - pausedElapsedRef.current;
        return 'PLAYING';
      }
      return prev;
    });
  }, []);

  // Sonar cooldown smooth meter updater
  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const id = window.setInterval(() => {
      const rem = sonarReadyAtRef.current - Date.now();
      const ratio = rem <= 0 ? 0 : Math.min(1, rem / SONAR_COOLDOWN_MS);
      setSonarCooldownRatio(ratio);
    }, 60);
    return () => window.clearInterval(id);
  }, [phase]);

  // Continuous movement loop when holding WASD / Arrow Keys
  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const id = window.setInterval(() => {
      const dirs = heldDirsRef.current;
      if (dirs.length > 0) {
        performMove(dirs[dirs.length - 1]);
      }
    }, 55);
    return () => window.clearInterval(id);
  }, [phase, performMove]);

  // Enemy Listener AI Tick Loop (sub-ticked at 175ms; Investigate = 350ms/step, Patrol = 700ms/step, Hunt = ~230ms/step)
  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const id = window.setInterval(() => {
      const s = stateRef.current;
      if (s.phase !== 'PLAYING') return;

      subTickRef.current += 1;
      const tick = subTickRef.current;
      let hitListenerId: string | null = null;
      let movedAny = false;

      const occupied = new Set<string>(s.listeners.map((l) => `${l.x},${l.y}`));

      const nextListeners = s.listeners.map((l) => {
        let shouldStep = false;
        if (l.state === 'HUNT') {
          shouldStep = tick % 3 !== 0; // ~260ms fast chase
        } else if (l.state === 'INVESTIGATE') {
          shouldStep = tick % 2 === 0; // 350ms exact prompt cadence
        } else {
          shouldStep = tick % 4 === 0; // 700ms slow patrol
        }

        if (!shouldStep) return l;

        let cur = {...l};

        // Determine current navigation goal
        let goal: Pos | null = null;
        if (cur.state === 'PATROL') {
          goal = cur.waypoints[cur.waypointIndex];
          if (cur.x === goal.x && cur.y === goal.y) {
            cur.waypointIndex = (cur.waypointIndex + 1) % cur.waypoints.length;
            goal = cur.waypoints[cur.waypointIndex];
          }
        } else {
          goal = cur.target;
          if (!goal || (cur.x === goal.x && cur.y === goal.y)) {
            cur.waitTicks += 1;
            const maxWait = cur.state === 'HUNT' ? 4 : 3;
            if (cur.waitTicks >= maxWait) {
              cur.state = cur.state === 'HUNT' ? 'INVESTIGATE' : 'PATROL';
              cur.waitTicks = 0;
              if (cur.state === 'PATROL') cur.target = null;
              movedAny = true;
            }
            return cur;
          }
        }

        if (!goal) return cur;

        occupied.delete(`${cur.x},${cur.y}`);
        const step = getNextStepBFS(s.sector.grid, {x: cur.x, y: cur.y}, goal, occupied);
        if (step && !occupied.has(`${step.x},${step.y}`)) {
          cur.facing = deltaToDirection(step.x - cur.x, step.y - cur.y, cur.facing);
          cur.x = step.x;
          cur.y = step.y;
          movedAny = true;
        }
        occupied.add(`${cur.x},${cur.y}`);

        // Emit faint crimson footstep pulse when hunting/investigating near the player
        if (
          cur.state !== 'PATROL' &&
          tick % 4 === 0 &&
          euclideanDistance(cur.x, cur.y, s.player.x, s.player.y) <= 6.5
        ) {
          emitRippleVisual(cur.x, cur.y, cur.state === 'HUNT' ? 1.8 : 1.3, 'shriek', 650);
        }

        if (cur.x === s.player.x && cur.y === s.player.y) {
          hitListenerId = cur.id;
        }

        return cur;
      });

      if (movedAny) {
        setListeners(nextListeners);
        stateRef.current.listeners = nextListeners;
      }

      if (hitListenerId) {
        triggerPlayerHit(hitListenerId);
      }
    }, 175);

    return () => window.clearInterval(id);
  }, [phase, emitRippleVisual, triggerPlayerHit]);

  // Global keyboard handler
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Shift') {
        setShiftHeld(true);
        return;
      }

      if (e.key.toLowerCase() === 'p' || e.key === 'Escape') {
        if (stateRef.current.phase === 'PLAYING' || stateRef.current.phase === 'PAUSED') {
          e.preventDefault();
          togglePause();
        }
        return;
      }

      if (stateRef.current.phase !== 'PLAYING') {
        if (e.key === 'Enter' && stateRef.current.phase === 'TITLE') {
          e.preventDefault();
          startSector(stateRef.current.sectorIndex);
        }
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) performSonar();
        return;
      }

      if (e.key.toLowerCase() === 'e') {
        e.preventDefault();
        if (!e.repeat) performDecoy();
        return;
      }

      const dir = keyToDirection(e.key);
      if (dir) {
        e.preventDefault();
        if (!heldDirsRef.current.includes(dir)) {
          heldDirsRef.current = [...heldDirsRef.current, dir];
        }
        if (!e.repeat) {
          performMove(dir);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Shift') {
        setShiftHeld(false);
        return;
      }
      const dir = keyToDirection(e.key);
      if (dir) {
        heldDirsRef.current = heldDirsRef.current.filter((d) => d !== dir);
      }
    };

    const onBlur = () => {
      heldDirsRef.current = [];
      setShiftHeld(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [performDecoy, performMove, performSonar, startSector, togglePause]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      clearScheduledTimeouts();
      if (noiseResetTimerRef.current !== null) {
        window.clearTimeout(noiseResetTimerRef.current);
      }
    };
  }, [clearScheduledTimeouts]);

  const handleTileClick = useCallback(
    (x: number, y: number) => {
      if (stateRef.current.phase !== 'PLAYING') return;
      if (x === stateRef.current.player.x && y === stateRef.current.player.y) {
        performSonar();
        return;
      }
      performDecoy({x, y});
    },
    [performDecoy, performSonar]
  );

  const handleToggleAudioFirst = useCallback(() => {
    setAudioFirstMode((prev) => {
      const next = !prev;
      pushCaption(
        'MODE',
        next
          ? 'Audio-First enabled · Darker fade and compass alerts'
          : 'Standard echo visibility restored',
        'info'
      );
      return next;
    });
  }, [pushCaption]);

  return (
    <div className="flex h-dvh w-screen flex-col overflow-hidden bg-[#05070A] text-slate-100">
      {/* Top HUD Bar */}
      <TopHud
        sector={sector}
        coresCollected={coresCollected}
        totalCores={totalCores}
        exitUnlocked={exitUnlocked}
        noiseLevel={noiseLevel}
        lives={lives}
        maxLives={MAX_LIVES}
        audioEnabled={audioEnabled}
        audioFirstMode={audioFirstMode}
        paused={phase === 'PAUSED'}
        onToggleAudio={() => {
          soundEngine.unlock();
          setAudioEnabled((a) => !a);
        }}
        onToggleAudioFirst={handleToggleAudioFirst}
        onTogglePause={togglePause}
        onRestart={() => startSector(sectorIndex)}
      />

      {/* Center Sonar Grid + On-Screen Control Dock */}
      <main className="relative flex flex-1 min-h-0 flex-col lg:flex-row overflow-hidden">
        <div className="relative flex flex-1 min-h-0 min-w-0 items-center justify-center overflow-hidden">
          <SonarGrid
            sector={sector}
            player={player}
            facing={facing}
            sneaking={isSneaking}
            invulnerable={invulnerable}
            coresRemaining={coresRemaining}
            exit={exitPos}
            exitUnlocked={exitUnlocked}
            listeners={listeners}
            tileLights={tileLights}
            ripples={ripples}
            decoyFlights={decoyFlights}
            decoyCharges={decoyCharges}
            audioFirstMode={audioFirstMode}
            damageFlashToken={damageFlashToken}
            activeAlertBearing={activeAlertBearing}
            onTileClick={handleTileClick}
            disabled={phase !== 'PLAYING'}
          />
        </div>

        <ControlDock
          sneaking={isSneaking}
          sonarCooldownRatio={sonarCooldownRatio}
          decoyCharges={decoyCharges}
          maxDecoyCharges={sector.decoyCharges}
          disabled={phase !== 'PLAYING'}
          onMove={performMove}
          onToggleSneak={() => setSneakToggled((t) => !t)}
          onSonar={performSonar}
          onDecoy={() => performDecoy()}
        />
      </main>

      {/* Bottom Directional Caption & Hint Bar */}
      <CaptionBar captions={captions} audioFirstMode={audioFirstMode} />

      {/* Start Overlay */}
      {phase === 'TITLE' && (
        <StartModal
          selectedSectorIndex={sectorIndex}
          onSelectSector={(idx) => {
            setSectorIndex(idx);
            const p = parseSector(SECTORS[idx]);
            setPlayer(p.playerStart);
            setCoresRemaining(p.cores);
            setExitPos(p.exit);
            setListeners(p.listeners);
          }}
          audioFirstMode={audioFirstMode}
          onToggleAudioFirst={() => setAudioFirstMode((v) => !v)}
          savedProgress={savedProgress}
          onStart={() => startSector(sectorIndex)}
        />
      )}

      {/* Pause / Sector Clear / Victory / Game Over Modal */}
      {(phase === 'PAUSED' ||
        phase === 'SECTOR_CLEAR' ||
        phase === 'VICTORY' ||
        phase === 'GAME_OVER') && (
        <SummaryModal
          phase={phase}
          sector={sector}
          stats={stats}
          hasNextSector={sectorIndex < SECTORS.length - 1}
          onResume={togglePause}
          onNextSector={() => startSector(Math.min(SECTORS.length - 1, sectorIndex + 1))}
          onRestart={() => startSector(sectorIndex)}
          onReturnTitle={() => {
            clearScheduledTimeouts();
            setPhase('TITLE');
          }}
        />
      )}
    </div>
  );
}
