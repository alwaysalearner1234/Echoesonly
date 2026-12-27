import {useMemo, useState, type CSSProperties} from 'react';
import {computeDecoyLanding, getCompassBearing, isWall} from '../pathfinding';
import type {
  DecoyFlight,
  Direction,
  ListenerEntity,
  Pos,
  SectorConfig,
  SoundRipple,
  TileLight,
} from '../types';

interface SonarGridProps {
  sector: SectorConfig;
  player: Pos;
  facing: Direction;
  sneaking: boolean;
  invulnerable: boolean;
  coresRemaining: Pos[];
  exit: Pos;
  exitUnlocked: boolean;
  listeners: ListenerEntity[];
  tileLights: Map<string, TileLight>;
  ripples: SoundRipple[];
  decoyFlights: DecoyFlight[];
  decoyCharges: number;
  audioFirstMode: boolean;
  damageFlashToken: number;
  activeAlertBearing: {bearing: string; severity: 'alert' | 'danger' | 'decoy'; token: number} | null;
  onTileClick: (x: number, y: number) => void;
  disabled?: boolean;
}

const DIRECTION_ROTATION: Record<Direction, number> = {
  up: -90,
  right: 0,
  down: 90,
  left: 180,
};

const BEARING_ANGLE: Record<string, number> = {
  East: 0,
  'South-East': 45,
  South: 90,
  'South-West': 135,
  West: 180,
  'North-West': -135,
  North: -90,
  'North-East': -45,
};

export function SonarGrid({
  sector,
  player,
  facing,
  sneaking,
  invulnerable,
  coresRemaining,
  exit,
  exitUnlocked,
  listeners,
  tileLights,
  ripples,
  decoyFlights,
  decoyCharges,
  audioFirstMode,
  damageFlashToken,
  activeAlertBearing,
  onTileClick,
  disabled = false,
}: SonarGridProps) {
  const [hoverTile, setHoverTile] = useState<Pos | null>(null);

  const coreSet = useMemo(() => {
    const s = new Set<string>();
    for (const c of coresRemaining) s.add(`${c.x},${c.y}`);
    return s;
  }, [coresRemaining]);

  const listenerByTile = useMemo(() => {
    const m = new Map<string, ListenerEntity>();
    for (const l of listeners) m.set(`${l.x},${l.y}`, l);
    return m;
  }, [listeners]);

  // Precompute wall exposed edge flags for crisp blueprint-like corridor silhouettes
  const cells = useMemo(() => {
    const list: {
      x: number;
      y: number;
      key: string;
      wall: boolean;
      edgeTop: boolean;
      edgeBottom: boolean;
      edgeLeft: boolean;
      edgeRight: boolean;
    }[] = [];

    for (let y = 0; y < sector.height; y++) {
      for (let x = 0; x < sector.width; x++) {
        const wall = isWall(sector.grid, x, y);
        list.push({
          x,
          y,
          key: `${x},${y}`,
          wall,
          edgeTop: wall && !isWall(sector.grid, x, y - 1),
          edgeBottom: wall && !isWall(sector.grid, x, y + 1),
          edgeLeft: wall && !isWall(sector.grid, x - 1, y),
          edgeRight: wall && !isWall(sector.grid, x + 1, y),
        });
      }
    }
    return list;
  }, [sector]);

  const decoyPreview = useMemo(() => {
    if (!hoverTile || disabled || decoyCharges <= 0) return null;
    if (hoverTile.x === player.x && hoverTile.y === player.y) return null;
    return computeDecoyLanding(sector.grid, player, hoverTile, 4);
  }, [hoverTile, disabled, decoyCharges, sector.grid, player]);

  const alertAngle =
    activeAlertBearing && activeAlertBearing.bearing in BEARING_ANGLE
      ? BEARING_ANGLE[activeAlertBearing.bearing]
      : null;

  return (
    <div className="relative flex items-center justify-center w-full h-full min-h-0 px-2 sm:px-4 py-2 overflow-hidden">
      {/* Subtle radial atmospheric vignette around the facility arena */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at center, rgba(15,23,42,0.18) 0%, rgba(5,7,10,0.92) 72%, #05070A 100%)',
        }}
      />

      {/* Arena container sized strictly to fit viewport without clipping or scroll */}
      <div
        className="relative w-full max-w-[1060px] rounded-lg border border-slate-800/75 bg-[#05070A] shadow-[0_0_60px_rgba(0,0,0,0.85)] overflow-hidden"
        style={{
          aspectRatio: `${sector.width} / ${sector.height}`,
          maxHeight: '100%',
          maxWidth: `min(100%, calc((100dvh - 208px) * ${sector.width / sector.height}))`,
        }}
        onMouseLeave={() => setHoverTile(null)}
      >
        {/* Damage red flash overlay */}
        {damageFlashToken > 0 && (
          <div
            key={damageFlashToken}
            className="damage-flash-overlay pointer-events-none absolute inset-0 z-40"
            style={{
              background:
                'radial-gradient(circle at center, rgba(239,68,68,0.16) 0%, rgba(239,68,68,0.52) 100%)',
            }}
          />
        )}

        {/* Base CSS Grid Tile Map */}
        <div
          className="relative z-10 grid w-full h-full"
          style={{
            gridTemplateColumns: `repeat(${sector.width}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${sector.height}, minmax(0, 1fr))`,
          }}
        >
          {cells.map((cell) => {
            const light = tileLights.get(cell.key);
            const isPlayer = player.x === cell.x && player.y === cell.y;
            const isCore = coreSet.has(cell.key);
            const isExit = exit.x === cell.x && exit.y === cell.y;
            const listener = listenerByTile.get(cell.key);
            const isDecoyTarget =
              decoyPreview && decoyPreview.x === cell.x && decoyPreview.y === cell.y;

            const wallBorderStyle: CSSProperties | undefined = cell.wall
              ? {
                  borderTopColor: cell.edgeTop ? '#64748B' : 'rgba(51,65,85,0.22)',
                  borderBottomColor: cell.edgeBottom ? '#64748B' : 'rgba(51,65,85,0.22)',
                  borderLeftColor: cell.edgeLeft ? '#64748B' : 'rgba(51,65,85,0.22)',
                  borderRightColor: cell.edgeRight ? '#64748B' : 'rgba(51,65,85,0.22)',
                }
              : undefined;

            const tintColor =
              light?.kind === 'shriek'
                ? 'rgba(239,68,68,0.16)'
                : light?.kind === 'decoy'
                  ? 'rgba(245,158,11,0.14)'
                  : light?.kind === 'bump'
                    ? 'rgba(148,163,184,0.12)'
                    : 'rgba(56,189,248,0.09)';

            const lightPeak = light
              ? audioFirstMode && light.kind !== 'shriek'
                ? Math.max(0.28, light.peak * 0.58)
                : light.peak
              : 0;

            return (
              <div
                key={cell.key}
                onMouseEnter={() => {
                  if (!disabled) setHoverTile({x: cell.x, y: cell.y});
                }}
                onClick={() => {
                  if (!disabled) onTileClick(cell.x, cell.y);
                }}
                role="gridcell"
                aria-label={
                  isPlayer
                    ? 'Player position'
                    : isExit
                      ? exitUnlocked
                        ? 'Unlocked Exit Beacon'
                        : 'Locked Exit Beacon'
                      : isCore
                        ? 'Data Core'
                        : cell.wall
                          ? 'Wall'
                          : `Tile ${cell.x}, ${cell.y}`
                }
                className={`relative flex items-center justify-center bg-[#05070A] ${
                  !disabled && decoyCharges > 0 ? 'cursor-crosshair' : 'cursor-default'
                }`}
              >
                {/* Illuminated Tile Layer (fades back to pitch black #05070A via GPU opacity) */}
                {light && (
                  <div
                    key={light.token}
                    className="sonar-fade-active pointer-events-none absolute inset-0"
                    style={
                      {
                        '--lit-peak': lightPeak,
                        animationDuration: `${light.durationMs}ms`,
                        animationDelay: `${light.delayMs}ms`,
                        opacity: 0,
                      } as CSSProperties
                    }
                  >
                    {cell.wall ? (
                      <div
                        className="absolute inset-0 border bg-[#111927]/85"
                        style={{
                          ...wallBorderStyle,
                          boxShadow:
                            light.kind === 'sonar'
                              ? 'inset 0 0 12px rgba(56,189,248,0.22)'
                              : light.kind === 'shriek'
                                ? 'inset 0 0 12px rgba(239,68,68,0.25)'
                                : light.kind === 'decoy'
                                  ? 'inset 0 0 10px rgba(245,158,11,0.22)'
                                  : 'inset 0 0 6px rgba(100,116,139,0.2)',
                        }}
                      >
                        {/* Architectural cross-hatch on solid pillars */}
                        <div
                          className="absolute inset-1 rounded-[1px] opacity-35"
                          style={{
                            backgroundImage:
                              'repeating-linear-gradient(45deg, rgba(100,116,139,0.35) 0, rgba(100,116,139,0.35) 1px, transparent 1px, transparent 5px)',
                          }}
                        />
                      </div>
                    ) : (
                      <div
                        className="absolute inset-0 border border-slate-700/20"
                        style={{backgroundColor: tintColor}}
                      >
                        {/* Tiny floor tick dot at center */}
                        <div className="absolute left-1/2 top-1/2 h-[2px] w-[2px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-slate-500/45" />
                      </div>
                    )}

                    {/* Core illuminated inside wave */}
                    {isCore && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div
                          className="core-diamond-pulse h-[40%] w-[40%] rotate-45 rounded-[2px] bg-[#F59E0B] shadow-[0_0_16px_rgba(245,158,11,0.95)]"
                          style={{border: '1px solid #FDE68A'}}
                        />
                      </div>
                    )}

                    {/* Exit illuminated inside wave */}
                    {isExit && !exitUnlocked && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="relative flex h-[62%] w-[62%] items-center justify-center rounded-sm border border-[#10B981]/70 bg-[#10B981]/15">
                          <div className="h-[34%] w-[34%] rounded-[1px] border border-[#10B981]/80" />
                        </div>
                      </div>
                    )}

                    {/* Listener illuminated inside wave */}
                    {listener && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div
                          className="relative flex h-[64%] w-[64%] items-center justify-center rounded-full"
                          style={{
                            border: `1.5px solid ${
                              listener.state === 'INVESTIGATE'
                                ? '#F59E0B'
                                : '#EF4444'
                            }`,
                            backgroundColor:
                              listener.state === 'INVESTIGATE'
                                ? 'rgba(245,158,11,0.24)'
                                : listener.state === 'HUNT'
                                  ? 'rgba(239,68,68,0.42)'
                                  : 'rgba(239,68,68,0.2)',
                            boxShadow:
                              listener.state === 'HUNT'
                                ? '0 0 20px rgba(239,68,68,0.95)'
                                : listener.state === 'INVESTIGATE'
                                  ? '0 0 16px rgba(245,158,11,0.85)'
                                  : '0 0 12px rgba(239,68,68,0.75)',
                          }}
                        >
                          <div
                            className="h-[40%] w-[40%] rotate-45"
                            style={{
                              backgroundColor:
                                listener.state === 'INVESTIGATE'
                                  ? '#F59E0B'
                                  : '#EF4444',
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Unlocked Exit Beacon pulses softly even after fade so objective is clear */}
                {isExit && exitUnlocked && (
                  <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
                    <div className="exit-unlocked-pulse relative flex h-[68%] w-[68%] items-center justify-center rounded-sm border border-[#10B981] bg-[#10B981]/22 shadow-[0_0_22px_rgba(16,185,129,0.8)]">
                      <div className="h-[36%] w-[36%] rounded-full bg-[#34D399] shadow-[0_0_10px_#10B981]" />
                    </div>
                  </div>
                )}

                {/* Brief shriek glow for alerted Listeners even when outside player sonar */}
                {listener && listener.state !== 'PATROL' && (
                  <div
                    key={`${listener.id}-${listener.shriekToken}`}
                    className="sonar-fade-active pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
                    style={
                      {
                        '--lit-peak': 1,
                        animationDuration: listener.state === 'HUNT' ? '1100ms' : '900ms',
                      } as CSSProperties
                    }
                  >
                    <div
                      className="flex h-[66%] w-[66%] items-center justify-center rounded-full"
                      style={{
                        border: `1.5px solid ${listener.state === 'HUNT' ? '#EF4444' : '#F59E0B'}`,
                        boxShadow:
                          listener.state === 'HUNT'
                            ? '0 0 18px rgba(239,68,68,0.9)'
                            : '0 0 14px rgba(245,158,11,0.8)',
                      }}
                    >
                      <div
                        className="h-[36%] w-[36%] rotate-45"
                        style={{
                          backgroundColor: listener.state === 'HUNT' ? '#EF4444' : '#F59E0B',
                        }}
                      />
                    </div>
                  </div>
                )}

                {/* Subtle hover decoy target reticle */}
                {isDecoyTarget && (
                  <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
                    <div className="h-[58%] w-[58%] rounded-full border border-dashed border-[#F59E0B]/70 bg-[#F59E0B]/10" />
                  </div>
                )}

                {/* Player Marker (always glowing cyan in the dark) */}
                {isPlayer && (
                  <div
                    className={`pointer-events-none absolute inset-0 z-30 flex items-center justify-center ${
                      invulnerable ? 'player-invuln' : ''
                    }`}
                  >
                    {/* Soft breathing halo */}
                    <div
                      className={`player-halo-ring absolute rounded-full ${
                        sneaking
                          ? 'h-[58%] w-[58%] border border-dashed border-[#38BDF8]/55'
                          : 'h-[78%] w-[78%] bg-[#38BDF8]/18 border border-[#38BDF8]/40'
                      }`}
                    />
                    {/* Directional core marker */}
                    <svg
                      viewBox="0 0 24 24"
                      className="relative h-[56%] w-[56%] transition-transform duration-150"
                      style={{
                        transform: `rotate(${DIRECTION_ROTATION[facing]}deg)`,
                        filter: 'drop-shadow(0 0 8px rgba(56,189,248,0.95))',
                      }}
                    >
                      <polygon
                        points="20,12 6,5 9.5,12 6,19"
                        fill="#38BDF8"
                        stroke="#E0F2FE"
                        strokeWidth="1.2"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* SVG Sound Ripple & Trajectory Overlay */}
        <svg
          className="pointer-events-none absolute inset-0 z-20 h-full w-full"
          viewBox={`0 0 ${sector.width} ${sector.height}`}
          preserveAspectRatio="none"
        >
          {/* Decoy hover throw arc preview */}
          {decoyPreview && (
            <line
              x1={player.x + 0.5}
              y1={player.y + 0.5}
              x2={decoyPreview.x + 0.5}
              y2={decoyPreview.y + 0.5}
              stroke="rgba(245,158,11,0.38)"
              strokeWidth="0.06"
              strokeDasharray="0.2 0.16"
            />
          )}

          {/* Active decoy pebble flight arcs */}
          {decoyFlights.map((flight) => {
            const mx = (flight.fromX + flight.toX) / 2 + 0.5;
            const my = (flight.fromY + flight.toY) / 2 + 0.5 - 0.55;
            return (
              <g key={flight.id}>
                <path
                  d={`M ${flight.fromX + 0.5} ${flight.fromY + 0.5} Q ${mx} ${my} ${flight.toX + 0.5} ${flight.toY + 0.5}`}
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth="0.08"
                  strokeDasharray="0.18 0.12"
                  opacity="0.85"
                />
                <circle
                  cx={flight.toX + 0.5}
                  cy={flight.toY + 0.5}
                  r="0.18"
                  fill="#FDE68A"
                  opacity="0.95"
                />
              </g>
            );
          })}

          {/* Expanding sound ripples */}
          {ripples.map((r) => {
            const cx = r.x + 0.5;
            const cy = r.y + 0.5;
            const strokeColor =
              r.kind === 'sonar'
                ? '#38BDF8'
                : r.kind === 'decoy'
                  ? '#F59E0B'
                  : r.kind === 'shriek'
                    ? '#EF4444'
                    : r.kind === 'bump'
                      ? '#94A3B8'
                      : '#7DD3FC';

            const secondaryColor =
              r.kind === 'sonar'
                ? '#E0F2FE'
                : r.kind === 'decoy'
                  ? '#FEF3C7'
                  : '#FCA5A5';

            return (
              <g key={r.id}>
                <circle
                  cx={cx}
                  cy={cy}
                  r={r.radius}
                  fill="none"
                  stroke={strokeColor}
                  vectorEffect="non-scaling-stroke"
                  strokeDasharray={r.kind === 'shriek' ? '6 4' : undefined}
                  className="ripple-expand"
                  style={{animationDuration: `${r.durationMs}ms`}}
                />
                {(r.kind === 'sonar' || r.kind === 'decoy' || r.kind === 'shriek') && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={r.radius * 0.88}
                    fill="none"
                    stroke={secondaryColor}
                    vectorEffect="non-scaling-stroke"
                    className="ripple-expand-secondary"
                    style={{
                      animationDuration: `${Math.round(r.durationMs * 0.88)}ms`,
                      strokeWidth: r.kind === 'sonar' ? 1.1 : 0.9,
                    }}
                  />
                )}
              </g>
            );
          })}
        </svg>

        {/* Audio-First Mode directional bearing arc around the player */}
        {audioFirstMode && activeAlertBearing && alertAngle !== null && (
          <div
            key={activeAlertBearing.token}
            className="sonar-fade-active pointer-events-none absolute z-30"
            style={
              {
                left: `${((player.x + 0.5) / sector.width) * 100}%`,
                top: `${((player.y + 0.5) / sector.height) * 100}%`,
                width: '128px',
                height: '128px',
                marginLeft: '-64px',
                marginTop: '-64px',
                '--lit-peak': 1,
                animationDuration: '1400ms',
              } as CSSProperties
            }
          >
            <svg viewBox="0 0 120 120" className="h-full w-full">
              <g transform={`rotate(${alertAngle} 60 60)`}>
                <path
                  d="M 96 36 A 44 44 0 0 1 96 84"
                  fill="none"
                  stroke={
                    activeAlertBearing.severity === 'danger'
                      ? '#EF4444'
                      : activeAlertBearing.severity === 'decoy'
                        ? '#F59E0B'
                        : '#FBBF24'
                  }
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
                <polygon
                  points="114,60 103,53 103,67"
                  fill={
                    activeAlertBearing.severity === 'danger'
                      ? '#EF4444'
                      : activeAlertBearing.severity === 'decoy'
                        ? '#F59E0B'
                        : '#FBBF24'
                  }
                />
              </g>
            </svg>
          </div>
        )}

        {/* Quiet corner sector coordinate watermark (subtle, real sector label) */}
        <div className="pointer-events-none absolute bottom-2 right-2.5 z-30 font-mono text-[10px] tracking-wider tabular-nums">
          {exitUnlocked ? (
            <span className="text-[#10B981]">
              Exit {getCompassBearing(player, exit)}
            </span>
          ) : (
            <span className="text-slate-500/75">{sector.name}</span>
          )}
        </div>
      </div>
    </div>
  );
}
