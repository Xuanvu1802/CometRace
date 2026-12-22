import { Layers, MinusCircle, PlusCircle, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import { EquipmentCategory } from '../types/game';
import { CardArtwork } from './CardArtwork';

export type ShowcaseTone = 'BLUE' | 'RED' | 'PURPLE' | 'GREEN' | 'GOLD' | 'SLATE';

interface CardShowcasePopupProps {
  id: string;
  tone: ShowcaseTone;
  title: string;
  typeLabel: string;
  badgeText: string;
  description: string;
  artKey?: string;
  category?: EquipmentCategory;
  value?: number;
  zodiacSymbol?: string;
  zodiacColor?: string;
  fallbackIcon?: 'ADD' | 'DROP' | 'IMMUNE' | 'EMPTY' | 'ZAP' | 'SKILL';
  slot?: 'CENTER' | 'LEFT' | 'RIGHT';
}

const TONE_STYLES: Record<
  ShowcaseTone,
  {
    outerGrad: string;
    glow: string;
    innerTrim: string;
    ribbonBg: string;
    ribbonTab: string;
    ribbonText: string;
    badgeBg: string;
    badgeBorder: string;
    badgeText: string;
    pillBg: string;
    pillText: string;
    artBg: string;
    titleGlow: string;
  }
> = {
  BLUE: {
    outerGrad: 'from-[#a5f3fc] via-[#22d3ee] to-[#0284c7]',
    glow: '0 0 28px rgba(56,189,248,0.72), 0 18px 42px rgba(2,6,23,0.75)',
    innerTrim: 'border-[#bae6fd]/85',
    ribbonBg: 'from-[#475569] via-[#64748b] to-[#334155]',
    ribbonTab: 'bg-[#1e293b]',
    ribbonText: 'text-[#e0f2fe]',
    badgeBg: 'from-[#0ea5e9] to-[#0369a1]',
    badgeBorder: 'border-[#e0f2fe]',
    badgeText: 'text-white',
    pillBg: 'bg-[#334155] border-[#7dd3fc]',
    pillText: 'text-[#e0f2fe]',
    artBg: 'from-[#0c4a6e] via-[#0f172a] to-[#082f49]',
    titleGlow: 'drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]',
  },
  RED: {
    outerGrad: 'from-[#fecdd3] via-[#fb7185] to-[#be123c]',
    glow: '0 0 28px rgba(244,63,94,0.72), 0 18px 42px rgba(2,6,23,0.75)',
    innerTrim: 'border-[#fecdd3]/85',
    ribbonBg: 'from-[#5f222d] via-[#7f1d1d] to-[#3b151e]',
    ribbonTab: 'bg-[#2a0f15]',
    ribbonText: 'text-[#ffe4e6]',
    badgeBg: 'from-[#f43f5e] to-[#9f1239]',
    badgeBorder: 'border-[#ffe4e6]',
    badgeText: 'text-white',
    pillBg: 'bg-[#3f1d28] border-[#fda4af]',
    pillText: 'text-[#ffe4e6]',
    artBg: 'from-[#4c0519] via-[#0f172a] to-[#2e0b16]',
    titleGlow: 'drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]',
  },
  PURPLE: {
    outerGrad: 'from-[#f5d0fe] via-[#c084fc] to-[#7e22ce]',
    glow: '0 0 28px rgba(192,132,252,0.75), 0 18px 42px rgba(2,6,23,0.75)',
    innerTrim: 'border-[#e9d5ff]/85',
    ribbonBg: 'from-[#4c1d95] via-[#6b21a8] to-[#2e1065]',
    ribbonTab: 'bg-[#1e1b4b]',
    ribbonText: 'text-[#fef08a]',
    badgeBg: 'from-[#a855f7] to-[#6b21a8]',
    badgeBorder: 'border-[#fde047]',
    badgeText: 'text-[#fef08a]',
    pillBg: 'bg-[#2e1065] border-[#d8b4fe]',
    pillText: 'text-[#f3e8ff]',
    artBg: 'from-[#3b0764] via-[#0f172a] to-[#1e1b4b]',
    titleGlow: 'drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]',
  },
  GREEN: {
    outerGrad: 'from-[#a7f3d0] via-[#34d399] to-[#047857]',
    glow: '0 0 28px rgba(52,211,153,0.7), 0 18px 42px rgba(2,6,23,0.75)',
    innerTrim: 'border-[#a7f3d0]/85',
    ribbonBg: 'from-[#1e4d40] via-[#1f6b56] to-[#12332a]',
    ribbonTab: 'bg-[#0b221c]',
    ribbonText: 'text-[#d1fae5]',
    badgeBg: 'from-[#10b981] to-[#047857]',
    badgeBorder: 'border-[#d1fae5]',
    badgeText: 'text-white',
    pillBg: 'bg-[#064e3b] border-[#6ee7b7]',
    pillText: 'text-[#d1fae5]',
    artBg: 'from-[#064e3b] via-[#0f172a] to-[#022c22]',
    titleGlow: 'drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]',
  },
  GOLD: {
    outerGrad: 'from-[#fef08a] via-[#facc15] to-[#b45309]',
    glow: '0 0 28px rgba(250,204,21,0.7), 0 18px 42px rgba(2,6,23,0.75)',
    innerTrim: 'border-[#fef08a]/85',
    ribbonBg: 'from-[#57411c] via-[#78531b] to-[#3a2a11]',
    ribbonTab: 'bg-[#261a0a]',
    ribbonText: 'text-[#fef9c3]',
    badgeBg: 'from-[#f59e0b] to-[#b45309]',
    badgeBorder: 'border-[#fef08a]',
    badgeText: 'text-white',
    pillBg: 'bg-[#451a03] border-[#fde047]',
    pillText: 'text-[#fef08a]',
    artBg: 'from-[#451a03] via-[#0f172a] to-[#271705]',
    titleGlow: 'drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]',
  },
  SLATE: {
    outerGrad: 'from-[#cbd5e1] via-[#64748b] to-[#334155]',
    glow: '0 0 22px rgba(148,163,184,0.45), 0 18px 40px rgba(2,6,23,0.75)',
    innerTrim: 'border-[#cbd5e1]/75',
    ribbonBg: 'from-[#334155] via-[#475569] to-[#1e293b]',
    ribbonTab: 'bg-[#0f172a]',
    ribbonText: 'text-[#f1f5f9]',
    badgeBg: 'from-[#64748b] to-[#334155]',
    badgeBorder: 'border-[#cbd5e1]',
    badgeText: 'text-white',
    pillBg: 'bg-[#1e293b] border-[#94a3b8]',
    pillText: 'text-[#e2e8f0]',
    artBg: 'from-[#1e293b] via-[#0f172a] to-[#020617]',
    titleGlow: 'drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]',
  },
};

export function CardShowcasePopup({
  id,
  tone,
  title,
  typeLabel,
  badgeText,
  description,
  artKey,
  category,
  value,
  zodiacSymbol,
  zodiacColor,
  fallbackIcon = 'ZAP',
  slot = 'CENTER',
}: CardShowcasePopupProps) {
  const s = TONE_STYLES[tone];
  const animCls =
    slot === 'LEFT'
      ? 'animate-card-tile-popup-left'
      : slot === 'RIGHT'
        ? 'animate-card-tile-popup-right'
        : 'animate-card-tile-popup';

  return (
    <div
      key={id}
      className={`pointer-events-none absolute top-1/2 left-1/2 z-50 ${animCls} select-none`}
    >
      <div
        className={`relative w-[158px] sm:w-[196px] rounded-[16px] p-[4px] bg-gradient-to-br ${s.outerGrad} border-[2.5px] border-[#0f172a]`}
        style={{ boxShadow: s.glow }}
      >
        {/* Top-left circular cost/count emblem matching the Slay the Spire showcase frame */}
        <div
          className={`absolute -top-2.5 -left-2.5 z-20 min-w-[30px] h-[30px] sm:min-w-[36px] sm:h-[36px] px-1 rounded-full bg-gradient-to-br ${s.badgeBg} border-2 ${s.badgeBorder} shadow-[0_3px_10px_rgba(0,0,0,0.6)] flex items-center justify-center font-display font-black text-[11px] sm:text-[13px] leading-none ${s.badgeText}`}
        >
          {badgeText}
        </div>

        {/* Inner dark recessed slate card body */}
        <div
          className={`relative rounded-[12px] bg-gradient-to-b from-[#334155] via-[#26303d] to-[#1e2631] border ${s.innerTrim} px-2 pt-2.5 pb-2.5 sm:px-2.5 sm:pt-3 sm:pb-3 flex flex-col items-center`}
        >
          {/* Folded metallic header ribbon */}
          <div className="relative w-[108%] -mx-[4%] z-10 flex items-center justify-center mb-1.5">
            <div className={`w-2 h-4 sm:h-5 ${s.ribbonTab} rounded-l-sm -mr-1 translate-y-1 opacity-90 border-l border-t border-b border-white/25`} />
            <div
              className={`flex-1 min-w-0 py-1 sm:py-1.5 px-2 rounded-md bg-gradient-to-b ${s.ribbonBg} border border-white/40 shadow-[0_3px_8px_rgba(0,0,0,0.5)] text-center`}
            >
              <div
                className={`font-display font-extrabold text-[10.5px] sm:text-[12.5px] leading-tight truncate ${s.ribbonText} ${s.titleGlow}`}
              >
                {title}
              </div>
            </div>
            <div className={`w-2 h-4 sm:h-5 ${s.ribbonTab} rounded-r-sm -ml-1 translate-y-1 opacity-90 border-r border-t border-b border-white/25`} />
          </div>

          {/* Framed artwork window */}
          <div className="relative w-full">
            <div
              className={`w-full aspect-[120/76] rounded-md overflow-hidden border-[2px] border-[#0f172a] shadow-[inset_0_2px_10px_rgba(0,0,0,0.65)] bg-gradient-to-br ${s.artBg} flex items-center justify-center`}
            >
              {artKey ? (
                <CardArtwork
                  artKey={artKey}
                  category={category ?? (tone === 'RED' ? 'ATTACK' : tone === 'BLUE' ? 'DEFENSE' : 'SUPPORT')}
                  value={value}
                  className="w-full h-full"
                />
              ) : zodiacSymbol ? (
                <div className="relative w-full h-full flex items-center justify-center">
                  <div
                    className="absolute w-16 h-16 sm:w-20 sm:h-20 rounded-full opacity-35 blur-md"
                    style={{ backgroundColor: zodiacColor ?? '#c084fc' }}
                  />
                  <span
                    className="relative font-display text-4xl sm:text-5xl font-black drop-shadow-[0_4px_12px_rgba(0,0,0,0.85)]"
                    style={{ color: zodiacColor ?? '#fef08a' }}
                  >
                    {zodiacSymbol}
                  </span>
                </div>
              ) : fallbackIcon === 'ADD' ? (
                <div className="relative flex flex-col items-center justify-center gap-1">
                  <div className="absolute w-16 h-16 rounded-full bg-emerald-400/25 blur-md" />
                  <div className="relative w-11 h-14 sm:w-12 sm:h-16 rounded-lg bg-gradient-to-br from-emerald-400 via-teal-500 to-emerald-800 border-2 border-emerald-100 shadow-lg flex items-center justify-center">
                    <PlusCircle className="w-6 h-6 sm:w-7 sm:h-7 text-white drop-shadow" />
                  </div>
                </div>
              ) : fallbackIcon === 'DROP' ? (
                <div className="relative flex items-center justify-center">
                  <div className="absolute w-16 h-16 rounded-full bg-rose-500/30 blur-md" />
                  <div className="relative w-11 h-14 sm:w-12 sm:h-16 rounded-lg bg-gradient-to-br from-rose-400 via-rose-600 to-rose-900 border-2 border-rose-100 shadow-lg flex items-center justify-center">
                    <MinusCircle className="w-6 h-6 sm:w-7 sm:h-7 text-white drop-shadow" />
                  </div>
                </div>
              ) : fallbackIcon === 'IMMUNE' ? (
                <div className="relative flex items-center justify-center">
                  <div className="absolute w-16 h-16 rounded-full bg-sky-400/30 blur-md" />
                  <ShieldCheck className="relative w-12 h-12 sm:w-14 sm:h-14 text-sky-200 drop-shadow-[0_4px_10px_rgba(56,189,248,0.65)]" />
                </div>
              ) : fallbackIcon === 'EMPTY' ? (
                <Layers className="w-11 h-11 sm:w-12 sm:h-12 text-slate-300/90 drop-shadow" />
              ) : fallbackIcon === 'SKILL' ? (
                <Sparkles className="w-12 h-12 sm:w-14 sm:h-14 text-amber-200 drop-shadow-[0_4px_10px_rgba(250,204,21,0.6)]" />
              ) : (
                <Zap className="w-12 h-12 sm:w-14 sm:h-14 text-amber-200 drop-shadow-[0_4px_10px_rgba(250,204,21,0.6)]" />
              )}
            </div>

            {/* Small overlapping center type pill */}
            <div className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 z-10">
              <span
                className={`inline-block px-2 py-0.5 rounded-full border text-[8.5px] sm:text-[9.5px] font-extrabold tracking-wide whitespace-nowrap shadow-md ${s.pillBg} ${s.pillText}`}
              >
                {typeLabel}
              </span>
            </div>
          </div>

          {/* Dark recessed description panel */}
          <div className="w-full mt-4 pt-2 pb-1.5 px-2 sm:px-2.5 rounded-lg bg-[#111827]/78 border border-white/10 text-center min-h-[54px] sm:min-h-[66px] flex items-center justify-center">
            <p className="text-[9.5px] sm:text-[11px] font-semibold leading-snug text-slate-100 line-clamp-4">
              {description}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
