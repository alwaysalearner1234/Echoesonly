import {
  Ear,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {NoiseLevel, SectorConfig} from '../types';

interface TopHudProps {
  sector: SectorConfig;
  coresCollected: number;
  totalCores: number;
  exitUnlocked: boolean;
  noiseLevel: NoiseLevel;
  lives: number;
  maxLives: number;
  audioEnabled: boolean;
  audioFirstMode: boolean;
  paused: boolean;
  onToggleAudio: () => void;
  onToggleAudioFirst: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
}

const WAVE_HEIGHTS = [0.45, 0.9, 0.65, 1, 0.55];

export function TopHud({
  sector,
  coresCollected,
  totalCores,
  exitUnlocked,
  noiseLevel,
  lives,
  maxLives,
  audioEnabled,
  audioFirstMode,
  paused,
  onToggleAudio,
  onToggleAudioFirst,
  onTogglePause,
  onRestart,
}: TopHudProps) {
  const noiseColor =
    noiseLevel === 'LOUD'
      ? '#EF4444'
      : noiseLevel === 'AUDIBLE'
        ? '#38BDF8'
        : '#22C55E';

  const noiseFillWidth =
    noiseLevel === 'LOUD' ? '100%' : noiseLevel === 'AUDIBLE' ? '56%' : '18%';

  const noiseWaveAnim =
    noiseLevel === 'LOUD'
      ? 'wave-loud 0.35s ease-in-out infinite'
      : noiseLevel === 'AUDIBLE'
        ? 'wave-audible 0.6s ease-in-out infinite'
        : 'wave-silent 1.6s ease-in-out infinite';

  return (
    <header className="relative z-30 flex shrink-0 items-center justify-between gap-2 sm:gap-4 border-b border-slate-800/80 bg-[#080C12]/95 px-3 sm:px-5 h-14 backdrop-blur-sm">
      {/* Left: Sector Indicator & Cores */}
      <div className="flex items-center gap-3 sm:gap-5 min-w-0">
        <div className="flex items-center gap-2 shrink-0">
          <span className="font-mono text-xs sm:text-[13px] font-semibold tracking-wider text-slate-100 whitespace-nowrap tabular-nums">
            {sector.code}
          </span>
          <span className="hidden lg:inline text-slate-600" aria-hidden="true">
            ·
          </span>
          <span className="hidden lg:inline text-xs font-medium text-slate-400 whitespace-nowrap">
            {sector.name}
          </span>
        </div>

        <div className="h-4 w-px bg-slate-800 shrink-0" aria-hidden="true" />

        {/* Data Cores Counter */}
        <div
          className="flex items-center gap-2 shrink-0"
          aria-label={`Data Cores collected: ${coresCollected} of ${totalCores}`}
        >
          <span
            className="inline-block h-2.5 w-2.5 rotate-45 rounded-[1px] shrink-0 transition-colors duration-200"
            style={{
              backgroundColor: exitUnlocked ? '#10B981' : '#F59E0B',
              boxShadow: exitUnlocked
                ? '0 0 10px rgba(16,185,129,0.75)'
                : '0 0 8px rgba(245,158,11,0.65)',
            }}
          />
          <span className="font-mono text-xs font-medium text-slate-200 tabular-nums whitespace-nowrap">
            {coresCollected} / {totalCores}
          </span>
          <span
            className={`hidden sm:inline text-xs whitespace-nowrap transition-colors ${
              exitUnlocked ? 'text-[#10B981] font-medium' : 'text-slate-400'
            }`}
          >
            {exitUnlocked ? 'Exit Open' : 'Cores'}
          </span>
        </div>
      </div>

      {/* Center: Noise Meter + Mini Waveform */}
      <div
        className="hidden md:flex items-center gap-3 shrink-0"
        aria-label={`Noise level: ${noiseLevel}`}
      >
        <div className="flex items-end gap-[2.5px] h-4" aria-hidden="true">
          {WAVE_HEIGHTS.map((h, i) => (
            <span
              key={i}
              className="w-[3px] rounded-full origin-bottom transition-colors duration-200"
              style={{
                height: `${Math.round(h * 16)}px`,
                backgroundColor: noiseColor,
                opacity: noiseLevel === 'SILENT' ? 0.55 : 0.95,
                animation: noiseWaveAnim,
                animationDelay: `${i * 75}ms`,
              }}
            />
          ))}
        </div>

        <div className="flex flex-col gap-1 w-28">
          <div className="flex items-center justify-between text-[10px] font-mono leading-none tracking-wider">
            <span className="text-slate-500">Noise</span>
            <span
              className="font-semibold transition-colors duration-150"
              style={{color: noiseColor}}
            >
              {noiseLevel}
            </span>
          </div>
          <div className="h-[3px] w-full overflow-hidden rounded-full bg-slate-800/90">
            <div
              className="h-full rounded-full transition-all duration-200"
              style={{
                width: noiseFillWidth,
                backgroundColor: noiseColor,
                boxShadow: noiseLevel === 'SILENT' ? 'none' : `0 0 8px ${noiseColor}`,
              }}
            />
          </div>
        </div>
      </div>

      {/* Right: Lives & Utility Controls */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Mobile Noise Label */}
        <span
          className="md:hidden font-mono text-[10px] font-semibold tracking-wider whitespace-nowrap shrink-0"
          style={{color: noiseColor}}
        >
          {noiseLevel}
        </span>

        {/* 3 Shield Integrity Icons */}
        <div
          className="flex items-center gap-1 shrink-0"
          aria-label={`Lives remaining: ${lives} of ${maxLives}`}
        >
          {Array.from({length: maxLives}).map((_, i) => {
            const active = i < lives;
            return (
              <Shield
                key={i}
                className={`h-4 w-4 transition-all duration-200 ${
                  active
                    ? 'text-[#38BDF8] fill-[#38BDF8]/20'
                    : 'text-slate-700 fill-transparent opacity-45'
                }`}
              />
            );
          })}
        </div>

        <div className="h-4 w-px bg-slate-800 shrink-0" aria-hidden="true" />

        {/* Audio Toggle */}
        <button
          type="button"
          onClick={onToggleAudio}
          aria-pressed={audioEnabled}
          aria-label={audioEnabled ? 'Mute audio' : 'Enable audio'}
          title={audioEnabled ? 'Audio On' : 'Audio Off'}
          className={`flex h-8 w-8 items-center justify-center rounded-md border transition-colors shrink-0 ${
            audioEnabled
              ? 'border-slate-700 bg-slate-900/70 text-slate-200 hover:border-slate-600'
              : 'border-slate-800 bg-transparent text-slate-500 hover:text-slate-300'
          }`}
        >
          {audioEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>

        {/* Audio-First Mode Toggle */}
        <button
          type="button"
          onClick={onToggleAudioFirst}
          aria-pressed={audioFirstMode}
          aria-label="Toggle Audio-First Mode"
          title="Audio-First Mode: darker fade and stronger directional alerts"
          className={`flex h-8 items-center gap-1.5 rounded-md border px-2 sm:px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            audioFirstMode
              ? 'border-[#38BDF8]/70 bg-[#38BDF8]/15 text-[#7DD3FC]'
              : 'border-slate-800 bg-transparent text-slate-400 hover:border-slate-700 hover:text-slate-200'
          }`}
        >
          <Ear className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden sm:inline">Audio-First</span>
        </button>

        {/* Pause / Resume */}
        <button
          type="button"
          onClick={onTogglePause}
          aria-label={paused ? 'Resume mission' : 'Pause mission'}
          title={paused ? 'Resume (P)' : 'Pause (P)'}
          className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-800 text-slate-300 transition-colors hover:border-slate-600 hover:text-white shrink-0"
        >
          {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
        </button>

        {/* Restart */}
        <button
          type="button"
          onClick={onRestart}
          aria-label="Restart sector"
          title="Restart Sector"
          className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-800 text-slate-300 transition-colors hover:border-slate-600 hover:text-white shrink-0"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
