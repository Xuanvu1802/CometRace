import {
  Flame,
  Package,
  Pause,
  ScrollText,
  Store,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ZODIAC_MAP } from '../data/zodiacs';
import { GameState } from '../types/game';
import { ValidCardDropTargets } from '../game/engine';
import { ZodiacAvatar } from './ZodiacAvatar';

interface TopInfoBarProps {
  game: GameState;
  activeDragTargets: ValidCardDropTargets | null;
  hoveredDropId: string | null;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onToggleLogs: () => void;
  onOpenPause: () => void;
}

export function TopInfoBar({
  game,
  activeDragTargets,
  hoveredDropId,
  soundEnabled,
  onToggleSound,
  onToggleLogs,
  onOpenPause,
}: TopInfoBarProps) {
  const currentPlayer = game.players[game.currentPlayerIndex];
  const aliveShops = game.shops.filter((s) => !s.destroyed).length;

  return (
    <header className="w-full shrink-0 px-3 sm:px-4 bg-[#141831]/95 border-b-2 border-[#0d1022] backdrop-blur-md z-30 h-auto min-h-[48px] lg:h-[8vh] lg:min-h-[50px] lg:max-h-[64px] flex items-center">
      <div className="w-full max-w-[1920px] mx-auto flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 sm:gap-3 py-1 lg:py-0">
        {/* Left: Compact Logo + Turn / Round / Shops */}
        <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0 shrink-0">
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-300 to-orange-500 border-2 border-[#0d1022] flex items-center justify-center shadow-sm">
              <Flame className="w-4 h-4 text-slate-950" />
            </div>
            <div className="leading-none hidden sm:block">
              <div className="font-display font-extrabold text-sm md:text-base text-amber-300 tracking-wide whitespace-nowrap">
                Cuộc Đua Sao Chổi
              </div>
              <div className="text-[10px] text-indigo-200/85 tabular-nums whitespace-nowrap mt-0.5">
                Vòng <strong className="text-white">{game.round}</strong> ·{' '}
                <Store className="w-3 h-3 inline -mt-0.5 text-emerald-300" />{' '}
                <strong className="text-emerald-300">{aliveShops}/20</strong> ·{' '}
                <strong className="text-orange-300">{game.cometDeck.length}</strong> Sao Chổi
              </div>
            </div>
          </div>

          <div className="h-7 w-px bg-white/15 hidden md:block" />

          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-[11px] text-indigo-300 hidden xl:inline whitespace-nowrap">Lượt:</span>
            <span className="font-display font-extrabold text-xs sm:text-sm text-white truncate max-w-[110px] sm:max-w-[150px]">
              {currentPlayer.name}
            </span>
          </div>
        </div>

        {/* Center: Inline Player Scoreboard (ALSO Drag-and-Drop targets!) */}
        <div className="flex items-center gap-1.5 overflow-x-auto slim-scroll py-0.5 px-1 order-3 lg:order-2 w-full lg:w-auto justify-start lg:justify-center">
          {game.players.map((p, idx) => {
            const z = ZODIAC_MAP[p.zodiacId];
            const isTurn = idx === game.currentPlayerIndex && game.phase !== 'GAME_OVER';
            const isSelf = p.id === currentPlayer.id;
            const isTargetablePlayer = Boolean(
              activeDragTargets &&
                ((activeDragTargets.canDropSelf && isSelf) ||
                  activeDragTargets.playerIds.includes(p.id))
            );
            const dropKey = isSelf && activeDragTargets?.canDropSelf ? 'self' : `player:${p.id}`;
            const isHoverTarget = hoveredDropId === dropKey || hoveredDropId === `player:${p.id}`;

            return (
              <div
                key={p.id}
                data-drop-player-id={p.id}
                data-drop-is-self={isSelf ? 'true' : 'false'}
                className={`relative flex items-center gap-1.5 px-2 py-1 rounded-xl border-2 transition-all shrink-0 ${
                  p.eliminatedInTiebreaker
                    ? 'bg-[#171b33] border-[#0d1022] opacity-40'
                    : isTargetablePlayer
                      ? isHoverTarget
                        ? 'bg-amber-300 text-slate-950 border-white scale-110 z-20 drop-zone-active'
                        : 'bg-[#2c366b] border-amber-300 scale-105 drop-zone-active'
                      : isTurn
                        ? 'bg-[#2a3366] border-amber-400'
                        : 'bg-[#1d2244] border-[#0d1022]'
                }`}
                title={`${p.name} (${z.name}) · ${p.crates} thùng · ${p.hand.length}/6 thẻ${p.skillUsed ? ' · Đã dùng KN' : ' · KN sẵn sàng'}`}
              >
                <ZodiacAvatar zodiacId={p.zodiacId} size="xs" ringColor={p.pawnColor} />
                <div className="leading-none hidden sm:block max-w-[78px]">
                  <div
                    className={`text-[11px] font-bold truncate ${
                      isTargetablePlayer && isHoverTarget ? 'text-slate-950' : 'text-white'
                    }`}
                  >
                    {p.name}
                  </div>
                  <div
                    className={`text-[9px] tabular-nums ${
                      isTargetablePlayer && isHoverTarget ? 'text-slate-800' : 'text-indigo-200/80'
                    }`}
                  >
                    {p.hand.length} thẻ{p.skipNextTurn ? ' · Dừng' : ''}
                  </div>
                </div>
                <div
                  className={`flex items-center gap-0.5 font-mono-num font-bold text-xs px-1.5 py-0.5 rounded-lg ${
                    isTargetablePlayer && isHoverTarget
                      ? 'bg-slate-950/15 text-slate-950'
                      : 'bg-[#121630] text-amber-300'
                  }`}
                >
                  <Package className="w-3 h-3" />
                  {p.crates}
                </div>
              </div>
            );
          })}
        </div>

        {/* Right: Comet Counter, Sound, Log Drawer, Pause */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 order-2 lg:order-3">
          <button
            onClick={onToggleLogs}
            className="comic-btn flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-indigo-100 text-xs font-bold border border-white/15 cursor-pointer whitespace-nowrap"
            title="Nhật ký trận đấu"
          >
            <ScrollText className="w-4 h-4 text-amber-300" />
            <span className="hidden xl:inline">Nhật ký</span>
          </button>

          <button
            onClick={onToggleSound}
            className="comic-btn p-2 rounded-xl bg-white/10 hover:bg-white/20 text-indigo-100 border border-white/15 cursor-pointer"
            title={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
            aria-label="Âm thanh"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-emerald-300" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-400" />
            )}
          </button>

          <button
            onClick={onOpenPause}
            className="comic-btn flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-400/20 hover:bg-amber-400/35 text-amber-200 text-xs font-bold border border-amber-300/40 cursor-pointer whitespace-nowrap"
            title="Tạm dừng"
          >
            <Pause className="w-4 h-4" />
            <span className="hidden sm:inline">Tạm dừng</span>
          </button>
        </div>
      </div>
    </header>
  );
}
