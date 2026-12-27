import {Ear, Lock} from 'lucide-react';
import {SECTORS} from '../sectors';
import type {SavedProgress} from '../types';

interface StartModalProps {
  selectedSectorIndex: number;
  onSelectSector: (idx: number) => void;
  audioFirstMode: boolean;
  onToggleAudioFirst: () => void;
  savedProgress: SavedProgress;
  onStart: () => void;
}

const RATING_COLOR: Record<string, string> = {
  Ghost: 'text-[#38BDF8]',
  Shadow: 'text-[#F59E0B]',
  Exposed: 'text-[#EF4444]',
};

export function StartModal({
  selectedSectorIndex,
  onSelectSector,
  audioFirstMode,
  onToggleAudioFirst,
  savedProgress,
  onStart,
}: StartModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#05070A]/94 px-4 py-6 overflow-y-auto">
      {/* Subtle decorative sonar background rings */}
      <svg
        className="pointer-events-none fixed inset-0 h-full w-full opacity-20"
        viewBox="0 0 1200 800"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <circle
          cx="600"
          cy="400"
          r="150"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="0.8"
          strokeOpacity="0.45"
        />
        <circle
          cx="600"
          cy="400"
          r="270"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="0.6"
          strokeOpacity="0.28"
        />
        <circle
          cx="600"
          cy="400"
          r="410"
          fill="none"
          stroke="#334155"
          strokeWidth="0.7"
          strokeOpacity="0.35"
        />
        <circle
          cx="600"
          cy="400"
          r="560"
          fill="none"
          stroke="#1E293B"
          strokeWidth="0.6"
          strokeOpacity="0.4"
        />
      </svg>

      <div className="modal-rise relative z-10 w-full max-w-lg rounded-xl border border-slate-800/90 bg-[#0A0F17]/95 p-6 sm:p-8 shadow-[0_24px_80px_rgba(0,0,0,0.85)]">
        {/* Title */}
        <div className="text-center">
          <h1
            className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-50"
            style={{textWrap: 'balance'}}
          >
            Echoes Only
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
            Navigate a pitch-black underground lab by sound alone. Every ping reveals the way—and draws the Listeners.
          </p>
        </div>

        {/* 3-Item Visual Legend */}
        <div className="mt-6 grid grid-cols-3 gap-3 border-y border-slate-800/80 py-4">
          <div className="flex flex-col items-center gap-2 text-center">
            <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
              <polygon
                points="20,12 6,5 9.5,12 6,19"
                fill="#38BDF8"
                stroke="#E0F2FE"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
            </svg>
            <div className="leading-tight">
              <div className="text-xs font-semibold text-slate-100">Cyan</div>
              <div className="text-[11px] text-slate-400">You</div>
            </div>
          </div>

          <div className="flex flex-col items-center gap-2 text-center">
            <span
              className="h-4 w-4 rotate-45 rounded-[2px] bg-[#F59E0B] border border-[#FDE68A]/80 shadow-[0_0_12px_rgba(245,158,11,0.55)]"
              aria-hidden="true"
            />
            <div className="leading-tight">
              <div className="text-xs font-semibold text-slate-100">Amber</div>
              <div className="text-[11px] text-slate-400">Data Cores</div>
            </div>
          </div>

          <div className="flex flex-col items-center gap-2 text-center">
            <span
              className="flex h-5 w-5 items-center justify-center rounded-full border border-[#EF4444] bg-[#EF4444]/20 shadow-[0_0_12px_rgba(239,68,68,0.55)]"
              aria-hidden="true"
            >
              <span className="h-2 w-2 rotate-45 bg-[#EF4444]" />
            </span>
            <div className="leading-tight">
              <div className="text-xs font-semibold text-slate-100">Crimson</div>
              <div className="text-[11px] text-slate-400">Listeners</div>
            </div>
          </div>
        </div>

        {/* Sector Selection */}
        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
            <span>Select Sector</span>
            <span className="font-mono text-[11px] text-slate-500">
              {SECTORS[selectedSectorIndex].width}×{SECTORS[selectedSectorIndex].height}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {SECTORS.map((sec, idx) => {
              const unlocked = sec.id <= savedProgress.highestUnlockedSector;
              const active = idx === selectedSectorIndex;
              const bestRating = savedProgress.bestRatingBySector[sec.id];
              return (
                <button
                  key={sec.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onSelectSector(idx)}
                  className={`flex flex-col items-start rounded-lg border px-3 py-2 text-left transition-colors ${
                    active
                      ? 'border-[#38BDF8]/80 bg-[#38BDF8]/12 text-slate-50'
                      : unlocked
                        ? 'border-slate-800 bg-[#0D131D]/70 text-slate-300 hover:border-slate-700'
                        : 'border-slate-800/60 bg-[#080C12]/60 text-slate-600 cursor-not-allowed'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <span className="font-mono text-[10px] tracking-wider opacity-80">
                      0{sec.id}
                    </span>
                    {!unlocked ? (
                      <Lock className="h-3 w-3 opacity-60" />
                    ) : bestRating ? (
                      <span
                        className={`font-mono text-[10px] font-medium ${RATING_COLOR[bestRating]}`}
                      >
                        {bestRating}
                      </span>
                    ) : null}
                  </div>
                  <span className="mt-0.5 text-xs font-medium truncate w-full">
                    {sec.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick Controls Strip */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-mono text-[11px] text-slate-400">
          <span>
            <strong className="font-semibold text-slate-200">WASD</strong> Move
          </span>
          <span className="text-slate-700" aria-hidden="true">·</span>
          <span>
            <strong className="font-semibold text-slate-200">Shift</strong> Sneak
          </span>
          <span className="text-slate-700" aria-hidden="true">·</span>
          <span>
            <strong className="font-semibold text-slate-200">Space</strong> Sonar
          </span>
          <span className="text-slate-700" aria-hidden="true">·</span>
          <span>
            <strong className="font-semibold text-slate-200">E</strong> Decoy
          </span>
        </div>

        {/* Audio-First Mode Toggle */}
        <button
          type="button"
          onClick={onToggleAudioFirst}
          role="switch"
          aria-checked={audioFirstMode}
          className={`mt-5 flex w-full items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left transition-colors ${
            audioFirstMode
              ? 'border-[#38BDF8]/70 bg-[#38BDF8]/12'
              : 'border-slate-800 bg-[#0D131D]/60 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <Ear
              className={`h-4 w-4 shrink-0 ${
                audioFirstMode ? 'text-[#38BDF8]' : 'text-slate-400'
              }`}
            />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-100">
                Audio-First Mode
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                Darker echo fade with stronger directional sound cues
              </div>
            </div>
          </div>
          <span
            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
              audioFirstMode ? 'bg-[#38BDF8]' : 'bg-slate-700'
            }`}
            aria-hidden="true"
          >
            <span
              className={`inline-block h-3.5 w-3.5 rounded-full bg-[#05070A] transition-transform ${
                audioFirstMode ? 'translate-x-[18px]' : 'translate-x-[3px]'
              }`}
            />
          </span>
        </button>

        {/* Primary CTA */}
        <button
          type="button"
          onClick={onStart}
          className="mt-5 flex h-11 w-full items-center justify-center rounded-lg bg-[#38BDF8] text-sm font-semibold text-[#05070A] transition-all hover:bg-[#7DD3FC] active:scale-[0.99] shadow-[0_0_24px_rgba(56,189,248,0.35)]"
        >
          Enter the Dark
        </button>
      </div>
    </div>
  );
}
