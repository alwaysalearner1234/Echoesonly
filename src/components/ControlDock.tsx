import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleDot,
  Footprints,
  Radar,
} from 'lucide-react';
import type {Direction} from '../types';

interface ControlDockProps {
  sneaking: boolean;
  sonarCooldownRatio: number; // 0 = ready, 1 = full cooldown
  decoyCharges: number;
  maxDecoyCharges: number;
  disabled?: boolean;
  onMove: (dir: Direction) => void;
  onToggleSneak: () => void;
  onSonar: () => void;
  onDecoy: () => void;
}

export function ControlDock({
  sneaking,
  sonarCooldownRatio,
  decoyCharges,
  maxDecoyCharges,
  disabled = false,
  onMove,
  onToggleSneak,
  onSonar,
  onDecoy,
}: ControlDockProps) {
  const sonarReady = sonarCooldownRatio <= 0.01;
  const decoyReady = decoyCharges > 0;

  return (
    <div className="flex shrink-0 items-center justify-center lg:flex-col gap-3 sm:gap-4 px-3 py-2 lg:py-4 lg:w-36 lg:border-l border-slate-800/75 bg-[#070A0F]/90">
      {/* Compact D-Pad */}
      <div
        className="grid grid-cols-3 grid-rows-3 gap-1 shrink-0"
        role="group"
        aria-label="Movement controls"
      >
        <div />
        <button
          type="button"
          disabled={disabled}
          onClick={() => onMove('up')}
          aria-label="Move North"
          className="flex h-10 w-10 items-center justify-center rounded-md border border-slate-800 bg-[#0D131D] text-slate-200 transition-all hover:border-[#38BDF8]/60 hover:text-[#38BDF8] active:scale-95 disabled:opacity-40"
        >
          <ChevronUp className="h-5 w-5" />
        </button>
        <div />

        <button
          type="button"
          disabled={disabled}
          onClick={() => onMove('left')}
          aria-label="Move West"
          className="flex h-10 w-10 items-center justify-center rounded-md border border-slate-800 bg-[#0D131D] text-slate-200 transition-all hover:border-[#38BDF8]/60 hover:text-[#38BDF8] active:scale-95 disabled:opacity-40"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <div className="flex h-10 w-10 items-center justify-center">
          <div
            className="h-2 w-2 rounded-full transition-colors"
            style={{backgroundColor: sneaking ? '#22C55E' : '#334155'}}
            aria-hidden="true"
          />
        </div>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onMove('right')}
          aria-label="Move East"
          className="flex h-10 w-10 items-center justify-center rounded-md border border-slate-800 bg-[#0D131D] text-slate-200 transition-all hover:border-[#38BDF8]/60 hover:text-[#38BDF8] active:scale-95 disabled:opacity-40"
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        <div />
        <button
          type="button"
          disabled={disabled}
          onClick={() => onMove('down')}
          aria-label="Move South"
          className="flex h-10 w-10 items-center justify-center rounded-md border border-slate-800 bg-[#0D131D] text-slate-200 transition-all hover:border-[#38BDF8]/60 hover:text-[#38BDF8] active:scale-95 disabled:opacity-40"
        >
          <ChevronDown className="h-5 w-5" />
        </button>
        <div />
      </div>

      {/* Action Buttons */}
      <div className="flex lg:flex-col gap-2 w-auto lg:w-full shrink-0">
        {/* Sneak Toggle */}
        <button
          type="button"
          disabled={disabled}
          onClick={onToggleSneak}
          aria-pressed={sneaking}
          className={`relative flex h-10 lg:h-11 lg:w-full items-center justify-center gap-2 rounded-md border px-3 text-xs font-medium transition-all active:scale-95 whitespace-nowrap disabled:opacity-40 ${
            sneaking
              ? 'border-[#22C55E]/75 bg-[#22C55E]/15 text-[#86EFAC]'
              : 'border-slate-800 bg-[#0D131D] text-slate-300 hover:border-slate-600'
          }`}
        >
          <Footprints className="h-3.5 w-3.5 shrink-0" />
          <span>{sneaking ? 'Sneaking' : 'Sneak'}</span>
        </button>

        {/* Sonar Pulse Button */}
        <button
          type="button"
          disabled={disabled || !sonarReady}
          onClick={onSonar}
          className={`relative flex h-10 lg:h-11 lg:w-full items-center justify-center gap-2 overflow-hidden rounded-md border px-3 text-xs font-semibold transition-all active:scale-95 whitespace-nowrap ${
            sonarReady && !disabled
              ? 'border-[#38BDF8]/80 bg-[#38BDF8]/15 text-[#E0F2FE] hover:bg-[#38BDF8]/25'
              : 'border-slate-800 bg-[#0B1018] text-slate-500 cursor-not-allowed'
          }`}
        >
          {!sonarReady && (
            <span
              className="pointer-events-none absolute inset-y-0 left-0 bg-[#38BDF8]/15 transition-all duration-75"
              style={{width: `${Math.round((1 - sonarCooldownRatio) * 100)}%`}}
              aria-hidden="true"
            />
          )}
          <Radar className="relative z-10 h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
          <span className="relative z-10">Sonar</span>
        </button>

        {/* Decoy Pebble Button */}
        <button
          type="button"
          disabled={disabled || !decoyReady}
          onClick={onDecoy}
          className={`relative flex h-10 lg:h-11 lg:w-full items-center justify-center gap-2 rounded-md border px-3 text-xs font-medium transition-all active:scale-95 whitespace-nowrap ${
            decoyReady && !disabled
              ? 'border-[#F59E0B]/70 bg-[#F59E0B]/12 text-[#FDE68A] hover:bg-[#F59E0B]/20'
              : 'border-slate-800 bg-[#0B1018] text-slate-600 cursor-not-allowed'
          }`}
        >
          <CircleDot className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
          <span>Decoy</span>
          <span className="font-mono text-[11px] tabular-nums opacity-85">
            {decoyCharges}/{maxDecoyCharges}
          </span>
        </button>
      </div>
    </div>
  );
}
