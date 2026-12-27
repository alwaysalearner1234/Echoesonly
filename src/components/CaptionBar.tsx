import type {CaptionEntry, CaptionSeverity} from '../types';

interface CaptionBarProps {
  captions: CaptionEntry[];
  audioFirstMode: boolean;
}

const SEVERITY_COLOR: Record<CaptionSeverity, string> = {
  info: 'text-slate-300',
  ping: 'text-[#7DD3FC]',
  decoy: 'text-[#FCD34D]',
  alert: 'text-[#FBBF24]',
  danger: 'text-[#F87171]',
  success: 'text-[#34D399]',
};

const TAG_COLOR: Record<CaptionSeverity, string> = {
  info: 'text-slate-400',
  ping: 'text-[#38BDF8]',
  decoy: 'text-[#F59E0B]',
  alert: 'text-[#F59E0B]',
  danger: 'text-[#EF4444]',
  success: 'text-[#10B981]',
};

export function CaptionBar({captions, audioFirstMode}: CaptionBarProps) {
  const latest = captions[0] ?? null;
  const previous = audioFirstMode ? captions.slice(1, 2) : [];

  return (
    <footer
      className={`relative z-30 flex shrink-0 flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-t px-3 sm:px-5 transition-colors duration-200 ${
        audioFirstMode
          ? 'min-h-14 py-2 border-[#38BDF8]/35 bg-[#070D16]/95'
          : 'min-h-11 py-1.5 border-slate-800/80 bg-[#080C12]/95'
      }`}
    >
      {/* Live Directional Caption Feed */}
      <div
        className="flex flex-col gap-0.5 min-w-0 flex-1"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {latest ? (
          <div
            key={latest.id}
            className={`caption-enter flex items-baseline gap-2 font-mono min-w-0 ${
              audioFirstMode ? 'text-xs sm:text-[13px]' : 'text-xs'
            }`}
          >
            <span className={`font-semibold shrink-0 ${TAG_COLOR[latest.severity]}`}>
              [{latest.tag}:
            </span>
            <span className={`truncate ${SEVERITY_COLOR[latest.severity]}`}>
              {latest.message}]
            </span>
          </div>
        ) : (
          <span className="font-mono text-xs text-slate-500">
            [STANDBY: Emit a Sonar Pulse to scan the facility]
          </span>
        )}

        {previous.map((item) => (
          <div
            key={item.id}
            className="flex items-baseline gap-2 font-mono text-[11px] text-slate-500 min-w-0"
          >
            <span className="shrink-0">[{item.tag}:</span>
            <span className="truncate">{item.message}]</span>
          </div>
        ))}
      </div>

      {/* Compact Control Legend */}
      <div className="hidden md:flex items-center gap-2 font-mono text-[11px] text-slate-400 shrink-0 whitespace-nowrap">
        <span>
          <strong className="font-semibold text-slate-200">WASD</strong> Move
        </span>
        <span className="text-slate-700" aria-hidden="true">
          •
        </span>
        <span>
          <strong className="font-semibold text-slate-200">SHIFT</strong> Sneak
        </span>
        <span className="text-slate-700" aria-hidden="true">
          •
        </span>
        <span>
          <strong className="font-semibold text-slate-200">SPACE</strong> Sonar
        </span>
        <span className="text-slate-700" aria-hidden="true">
          •
        </span>
        <span>
          <strong className="font-semibold text-slate-200">E</strong> Decoy
        </span>
      </div>
    </footer>
  );
}
