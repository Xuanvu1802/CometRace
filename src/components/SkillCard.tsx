import { Lock } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ZODIAC_MAP } from '../data/zodiacs';
import { PlayerState } from '../types/game';
import { SkillArtwork } from './SkillArtwork';

interface SkillCardProps {
  player: PlayerState;
  canActivate: boolean;
  justRestored: boolean;
  onActivateSkill: () => void;
}

export function SkillCard({
  player,
  canActivate,
  justRestored,
  onActivateSkill,
}: SkillCardProps) {
  const zodiac = ZODIAC_MAP[player.zodiacId];
  const isUsed = player.skillUsed;
  const isArmed = Boolean(
    player.shieldEquipmentCard || player.interceptCollectArmed || player.shareCratesArmed
  );
  const interactive = !isUsed && canActivate;

  const [hovered, setHovered] = useState(false);
  const [dragPos, setDragPos] = useState<{
    x: number;
    y: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);
  const dragRef = useRef<typeof dragPos>(null);
  dragRef.current = dragPos;

  useEffect(() => {
    if (!dragPos) return;

    const handleMove = (e: PointerEvent) => {
      const cur = dragRef.current;
      if (!cur) return;
      const dist = Math.hypot(e.clientX - cur.startX, e.clientY - cur.startY);
      setDragPos({
        ...cur,
        x: e.clientX,
        y: e.clientY,
        moved: cur.moved || dist > 10,
      });
    };

    const handleUp = (e: PointerEvent) => {
      const cur = dragRef.current;
      setDragPos(null);
      if (!cur) return;
      const dist = Math.hypot(e.clientX - cur.startX, e.clientY - cur.startY);
      // Nhấn nhanh hoặc kéo lên phía bàn cờ → kích hoạt kỹ năng
      if (dist <= 10 || e.clientY < cur.startY - 60) {
        onActivateSkill();
      }
    };

    const handleCancel = () => setDragPos(null);

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleCancel);
    window.addEventListener('blur', handleCancel);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleCancel);
      window.removeEventListener('blur', handleCancel);
    };
  }, [dragPos !== null, onActivateSkill]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (!interactive) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    setDragPos({
      x: e.clientX,
      y: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
    });
  };

  const timingShort = zodiac.skillTiming === 'ANYTIME' ? 'MỌI LÚC' : 'LƯỢT';
  const timingLong =
    zodiac.skillTiming === 'ANYTIME' ? 'Bất cứ lúc nào' : 'Trong lượt của bản thân';

  return (
    <>
      <div
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onPointerDown={handlePointerDown}
        style={{
          transform:
            hovered && interactive && !dragPos
              ? 'translateY(-10px) scale(1.06)'
              : 'translateY(0) scale(1)',
          transition:
            'transform 160ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 160ms ease, opacity 150ms ease',
          transformOrigin: 'bottom center',
          zIndex: hovered ? 60 : 22,
          opacity: isUsed ? 0.72 : interactive ? 1 : 0.62,
        }}
        className={`no-touch-action relative w-[86px] sm:w-[104px] xl:w-[116px] h-[94px] sm:h-[110px] xl:h-[124px] rounded-xl overflow-visible border-[2.5px] shrink-0 select-none flex flex-col text-slate-900 bg-[#faf5ff] ${
          isUsed
            ? 'border-slate-500 cursor-not-allowed'
            : justRestored
              ? 'border-emerald-500 animate-skill-restore-flash cursor-pointer'
              : interactive
                ? hovered
                  ? 'border-[#7c3aed] cursor-grab shadow-[0_10px_20px_rgba(124,58,237,0.55)] ring-2 ring-amber-300'
                  : 'border-[#7c3aed] cursor-grab comic-shadow-sm skill-ready-glow'
                : 'border-[#7c3aed]/75 cursor-not-allowed'
        }`}
        aria-disabled={!interactive}
        title={
          isUsed
            ? 'Kỹ năng đã sử dụng — vào ô Hồi KN để làm mới'
            : `${zodiac.skillName}: ${zodiac.skillDescription}`
        }
      >
        {/* Hover full description popover — portaled to body so transform never traps fixed positioning */}
        {hovered &&
          !dragPos &&
          typeof document !== 'undefined' &&
          createPortal(
            <div className="pointer-events-none fixed left-2.5 right-2.5 sm:left-auto sm:right-3 bottom-[162px] sm:bottom-[154px] xl:bottom-[166px] [@media(max-height:540px)]:bottom-[136px] [@media(max-height:540px)]:left-2.5 [@media(max-height:540px)]:right-auto [@media(max-height:540px)]:w-[min(320px,calc(100vw-20px))] z-[90] sm:w-[244px] max-h-[calc(100dvh-172px)] [@media(max-height:540px)]:max-h-[calc(100dvh-146px)] overflow-y-auto rounded-2xl p-2.5 sm:p-3 border-[2.5px] border-[#7c3aed] bg-[#faf5ff] shadow-2xl text-left text-slate-900">
              {/* Compact horizontal header on mobile / short landscape phones, vertical on desktop */}
              <div className="flex sm:block [@media(max-height:540px)]:flex items-start gap-2.5">
                <div className="w-[68px] h-[54px] shrink-0 sm:hidden [@media(max-height:540px)]:block rounded-xl overflow-hidden border-2 border-[#1d2142]">
                  <SkillArtwork zodiac={zodiac} size="sm" className="w-full h-full" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1 text-[9.5px] font-extrabold">
                    <span className="px-1.5 py-0.5 rounded bg-purple-600 text-white shrink-0">
                      KỸ NĂNG
                    </span>
                    <span className="text-slate-600 truncate">{timingLong}</span>
                  </div>
                  <div className="hidden sm:block [@media(max-height:540px)]:hidden mt-2 h-[96px] w-full rounded-xl overflow-hidden border-2 border-[#1d2142]">
                    <SkillArtwork zodiac={zodiac} size="lg" className="w-full h-full" />
                  </div>
                  <div className="flex items-center justify-between gap-1.5 mt-1.5 sm:mt-2 [@media(max-height:540px)]:mt-1">
                    <div className="font-display font-extrabold text-[13px] sm:text-sm text-[#1d2142] leading-tight truncate">
                      {zodiac.skillName}
                    </div>
                    <span
                      className="text-[9px] font-extrabold px-1.5 py-0.5 rounded text-white shrink-0"
                      style={{ backgroundColor: zodiac.color }}
                    >
                      {zodiac.name}
                    </span>
                  </div>
                </div>
              </div>
              <p className="text-[11.5px] sm:text-[11px] text-slate-800 leading-snug mt-2 sm:mt-1">
                {zodiac.skillDescription}
              </p>
              {zodiac.skillNote && (
                <div className="text-[10.5px] sm:text-[10px] font-semibold text-indigo-700 mt-1">
                  Ghi chú: {zodiac.skillNote}
                </div>
              )}
              <div
                className={`text-[10px] font-semibold mt-1.5 pt-1 border-t border-slate-200 ${
                  isUsed
                    ? 'text-slate-500'
                    : isArmed
                      ? 'text-sky-700'
                      : interactive
                        ? 'text-purple-700'
                        : 'text-rose-700'
                }`}
              >
                {isUsed
                  ? 'Đã khóa · Đi vào ô Khôi phục kỹ năng để mở lại.'
                  : isArmed
                    ? 'Đang kích hoạt hiệu ứng chờ.'
                    : interactive
                      ? 'Nhấn hoặc kéo lên bàn cờ để kích hoạt!'
                      : 'Chưa thể kích hoạt ở pha hiện tại.'}
              </div>
            </div>,
            document.body
          )}

        {/* Inner clipped face — exact same layout & proportions as Equipment Card */}
        <div
          className={`w-full h-full rounded-[9px] overflow-hidden flex flex-col ${
            isUsed ? 'grayscale-[82%] brightness-[0.48] contrast-[0.95]' : ''
          }`}
        >
          <div className="relative h-[44px] sm:h-[52px] xl:h-[60px] w-full overflow-hidden border-b-[1.5px] border-[#1d2142] shrink-0">
            <SkillArtwork zodiac={zodiac} size="sm" className="w-full h-full pointer-events-none" />
            <div
              className="absolute inset-x-0 bottom-0 h-5 pointer-events-none"
              style={{
                background:
                  'linear-gradient(180deg, rgba(15,23,42,0) 0%, rgba(15,23,42,0.78) 100%)',
              }}
            />
            <div className="absolute bottom-0.5 inset-x-1 flex items-center justify-between gap-1 text-[6.5px] sm:text-[7.5px] font-extrabold text-white tracking-wide whitespace-nowrap">
              <span>KN</span>
              <span>{timingShort}</span>
            </div>
          </div>

          <div className="p-1.5 flex-1 flex flex-col justify-between pointer-events-none">
            <div className="font-display font-extrabold text-[10px] sm:text-[10.5px] xl:text-[11px] text-[#1d2142] leading-tight line-clamp-2">
              {zodiac.skillName}
            </div>
            <div className="text-[8px] sm:text-[8.5px] font-bold truncate">
              <span
                className={
                  isArmed
                    ? 'text-sky-700'
                    : isUsed
                      ? 'text-slate-600'
                      : interactive
                        ? 'text-purple-700'
                        : 'text-slate-500'
                }
              >
                {isArmed
                  ? 'Đang chờ'
                  : isUsed
                    ? 'Đã sử dụng'
                    : interactive
                      ? 'Kéo / Dùng'
                      : 'Chưa dùng được'}
              </span>
            </div>
          </div>
        </div>

        {/* Crisp lock stamp overlay when used */}
        {isUsed && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="flex flex-col items-center gap-0.5 px-2 py-1 rounded-xl bg-slate-950/85 border border-slate-400/70 shadow-lg -rotate-6">
              <Lock className="w-3.5 h-3.5 text-slate-200" />
              <span className="text-[8px] font-extrabold text-slate-100 tracking-wide whitespace-nowrap">
                ĐÃ SỬ DỤNG
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Floating drag preview — matches Equipment Card drag badge */}
      {dragPos && dragPos.moved && (
        <div className="fixed inset-0 z-[100] pointer-events-none">
          <div
            className="absolute -translate-x-1/2 -translate-y-1/2 w-[156px] rounded-2xl border-[3px] border-[#7c3aed] bg-[#faf5ff] text-slate-900 p-2.5 shadow-2xl"
            style={{ left: dragPos.x, top: dragPos.y - 10 }}
          >
            <div className="font-display font-extrabold text-xs leading-tight text-[#1d2142]">
              {zodiac.skillName}
            </div>
            <div className="text-[10px] font-bold text-purple-700 mt-1">
              {dragPos.y < dragPos.startY - 60 ? 'Thả để kích hoạt!' : 'Kéo lên bàn cờ để dùng'}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
