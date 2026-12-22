import { Package } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { PlayerState } from '../types/game';

interface MobilePlayerCratesProps {
  player: PlayerState;
}

function CrateIcon({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={Math.round(size * 0.86)}
      viewBox="0 0 32 28"
      aria-hidden="true"
      className="shrink-0 drop-shadow-[0_2px_3px_rgba(0,0,0,0.5)]"
    >
      <ellipse cx="16.5" cy="24.5" rx="12" ry="2.6" fill="rgba(0,0,0,0.42)" />
      <rect
        x="3.5"
        y="10.5"
        width="20"
        height="13.5"
        rx="2"
        fill="#f97316"
        stroke="#7c2d12"
        strokeWidth="1.7"
      />
      <path
        d="M 3.5 10.5 L 9.5 4.2 L 28.5 4.2 L 23.5 10.5 Z"
        fill="#fdba74"
        stroke="#7c2d12"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M 23.5 10.5 L 28.5 4.2 L 28.5 17.5 L 23.5 24 Z"
        fill="#ea580c"
        stroke="#7c2d12"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <rect x="11" y="10.5" width="5" height="6.8" fill="#fed7aa" opacity="0.9" />
      <line x1="11" y1="7.2" x2="22" y2="7.2" stroke="#fff7ed" strokeWidth="1.8" strokeLinecap="round" opacity="0.9" />
      <line x1="6.2" y1="20.8" x2="10.2" y2="17" stroke="#c2410c" strokeWidth="1.4" strokeLinecap="round" opacity="0.65" />
    </svg>
  );
}

export function MobilePlayerCrates({ player }: MobilePlayerCratesProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [maxSlots, setMaxSlots] = useState<3 | 6 | 9>(9);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const computeSlots = (height: number) => {
      if (height >= 104) setMaxSlots(9);
      else if (height >= 76) setMaxSlots(6);
      else setMaxSlots(3);
    };

    computeSlots(el.clientHeight);
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        computeSlots(entry.contentRect.height);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const count = Math.max(0, player.crates);
  const hasOverflow = count > maxSlots;
  const normalCount = hasOverflow ? maxSlots - 1 : count;
  const overflowCount = hasOverflow ? count - (maxSlots - 1) : 0;

  return (
    <div
      ref={containerRef}
      className="flex-1 min-h-0 w-full flex flex-col justify-center overflow-hidden py-0.5"
    >
      <div className="w-full rounded-xl bg-black/25 border border-amber-300/30 px-1.5 py-1.5 flex flex-col gap-1">
        <div className="flex items-center justify-between gap-1">
          <span className="inline-flex items-center gap-0.5 text-[8.5px] font-display font-extrabold text-amber-300 uppercase tracking-wide">
            <Package className="w-2.5 h-2.5 shrink-0" />
            Rương
          </span>
          <span className="font-mono-num font-extrabold text-[9.5px] text-amber-100 tabular-nums leading-none">
            {count}
          </span>
        </div>

        {count === 0 ? (
          <div className="flex items-center justify-center py-1">
            <div className="w-6 h-5 rounded border border-dashed border-slate-500/70 bg-slate-900/40" />
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-x-0.5 gap-y-1 place-items-center">
            {Array.from({ length: normalCount }).map((_, idx) => (
              <CrateIcon key={idx} size={23} />
            ))}
            {hasOverflow && (
              <div
                className="relative flex items-center justify-center w-[23px] h-[20px] rounded-md bg-gradient-to-br from-amber-400 to-orange-600 border-[1.5px] border-[#fef08a] shadow-[0_2px_6px_rgba(249,115,22,0.45)]"
                title={`+${overflowCount} thùng đồ`}
              >
                <span className="font-mono-num font-black text-[9.5px] text-[#0f172a] leading-none tabular-nums">
                  +{overflowCount}
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
