import {computeStealthRating} from '../sectors';
import type {GamePhase, MissionStats, SectorConfig, StealthRating} from '../types';

interface SummaryModalProps {
  phase: Extract<GamePhase, 'PAUSED' | 'SECTOR_CLEAR' | 'VICTORY' | 'GAME_OVER'>;
  sector: SectorConfig;
  stats: MissionStats;
  hasNextSector: boolean;
  onResume: () => void;
  onNextSector: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
}

function formatDuration(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

const RATING_META: Record<StealthRating, {color: string; desc: string}> = {
  Ghost: {
    color: '#38BDF8',
    desc: 'Unheard phantom. Listeners barely registered your presence.',
  },
  Shadow: {
    color: '#F59E0B',
    desc: 'Disciplined evasion under periodic sonar exposure.',
  },
  Exposed: {
    color: '#EF4444',
    desc: 'Heavy acoustic signature. Lean on Sneak and Decoys next run.',
  },
};

export function SummaryModal({
  phase,
  sector,
  stats,
  hasNextSector,
  onResume,
  onNextSector,
  onRestart,
  onReturnTitle,
}: SummaryModalProps) {
  const rating = computeStealthRating(stats.timesAlerted);
  const ratingMeta = RATING_META[rating];

  const isClear = phase === 'SECTOR_CLEAR';
  const isVictory = phase === 'VICTORY';
  const isOver = phase === 'GAME_OVER';
  const isPaused = phase === 'PAUSED';

  const title = isPaused
    ? 'Paused'
    : isVictory
      ? 'Facility Escaped'
      : isClear
        ? 'Sector Cleared'
        : 'Signal Lost';

  const accentColor = isVictory || isClear ? '#10B981' : isOver ? '#EF4444' : '#38BDF8';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#05070A]/82 px-4 py-6 backdrop-blur-[2px]">
      <div className="modal-rise w-full max-w-md rounded-xl border border-slate-800/90 bg-[#0A0F17]/97 p-6 sm:p-7 shadow-[0_24px_80px_rgba(0,0,0,0.9)]">
        <div className="text-center">
          <div
            className="font-mono text-[11px] font-medium tracking-wider"
            style={{color: accentColor}}
          >
            {sector.code} · {sector.name}
          </div>
          <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-slate-50">
            {title}
          </h2>
          {!isPaused && (
            <p className="mt-1.5 text-xs text-slate-400">{ratingMeta.desc}</p>
          )}
        </div>

        {/* Stealth Rating & Stats */}
        <div className="mt-5 border-y border-slate-800/80 py-4">
          {!isPaused && (
            <div className="mb-4 flex items-baseline justify-between">
              <span className="text-xs text-slate-400">Stealth Rating</span>
              <span
                className="font-mono text-xl font-bold tracking-tight"
                style={{color: ratingMeta.color}}
              >
                {rating}
              </span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-xs">
            <div className="flex items-baseline justify-between">
              <span className="text-slate-400">Time Survived</span>
              <span className="font-mono font-semibold text-slate-100 tabular-nums">
                {formatDuration(stats.timeSurvivedMs)}
              </span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-slate-400">Sonar Pulses</span>
              <span className="font-mono font-semibold text-slate-100 tabular-nums">
                {stats.sonarPulsesUsed}
              </span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-slate-400">Decoys Used</span>
              <span className="font-mono font-semibold text-slate-100 tabular-nums">
                {stats.decoysUsed}
              </span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-slate-400">Times Alerted</span>
              <span
                className="font-mono font-semibold tabular-nums"
                style={{color: stats.timesAlerted >= 5 ? '#EF4444' : stats.timesAlerted >= 2 ? '#F59E0B' : '#38BDF8'}}
              >
                {stats.timesAlerted}
              </span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-5 flex flex-col gap-2.5">
          {isPaused && (
            <button
              type="button"
              onClick={onResume}
              className="flex h-10 w-full items-center justify-center rounded-lg bg-[#38BDF8] text-sm font-semibold text-[#05070A] transition-colors hover:bg-[#7DD3FC]"
            >
              Resume Mission
            </button>
          )}

          {isClear && hasNextSector && (
            <button
              type="button"
              onClick={onNextSector}
              className="flex h-10 w-full items-center justify-center rounded-lg bg-[#10B981] text-sm font-semibold text-[#05070A] transition-colors hover:bg-[#34D399]"
            >
              Next Sector
            </button>
          )}

          <button
            type="button"
            onClick={onRestart}
            className={`flex h-10 w-full items-center justify-center rounded-lg text-sm font-semibold transition-colors ${
              isOver || isVictory
                ? 'bg-[#38BDF8] text-[#05070A] hover:bg-[#7DD3FC]'
                : 'border border-slate-700 bg-[#0D131D] text-slate-200 hover:border-slate-500'
            }`}
          >
            {isPaused ? 'Restart Sector' : 'Play Again'}
          </button>

          <button
            type="button"
            onClick={onReturnTitle}
            className="flex h-9 w-full items-center justify-center rounded-lg text-xs font-medium text-slate-400 transition-colors hover:text-slate-200"
          >
            Back to Title
          </button>
        </div>
      </div>
    </div>
  );
}
