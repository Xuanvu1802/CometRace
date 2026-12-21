import { Ban, CreditCard, Package, Shield, Sparkles } from 'lucide-react';
import { ZODIAC_MAP } from '../data/zodiacs';
import { GameState } from '../types/game';
import { ZodiacAvatar } from './ZodiacAvatar';

interface LeftPlayersPanelProps {
  game: GameState;
}

export function LeftPlayersPanel({ game }: LeftPlayersPanelProps) {
  const maxCrates = Math.max(0, ...game.players.map((p) => p.crates));

  return (
    <aside className="rounded-2xl bg-[#212649] border-[2.5px] border-[#12152c] comic-shadow p-3.5 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
        <h2 className="font-display font-extrabold text-lg text-amber-300 leading-none">
          Người Chơi
        </h2>
        <span className="text-xs text-indigo-200 tabular-nums">
          Vòng {game.round}
        </span>
      </div>

      <div className="flex flex-col gap-2.5">
        {game.players.map((p, idx) => {
          const z = ZODIAC_MAP[p.zodiacId];
          const isTurn = idx === game.currentPlayerIndex && game.phase !== 'GAME_OVER';
          const isCometHolder = idx === game.cometHolderIndex;
          const isLeading = p.crates > 0 && p.crates === maxCrates;
          const hasShield = p.shieldComet || p.shieldPush || p.shieldLoseCrate;

          return (
            <div
              key={p.id}
              className={`rounded-xl p-2.5 border-2 transition-all ${
                p.eliminatedInTiebreaker
                  ? 'bg-[#171a33] border-[#12152c] opacity-45'
                  : isTurn
                    ? 'bg-[#2f386e] border-amber-400 comic-shadow-sm'
                    : 'bg-[#272e57] border-[#12152c]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <ZodiacAvatar zodiacId={p.zodiacId} size="sm" ringColor={p.pawnColor} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-sm text-white truncate">
                      {p.name}
                    </span>
                    <span
                      className="flex items-center gap-1 font-mono-num font-bold text-sm text-amber-300 shrink-0"
                      title="Số thùng đồ tiếp tế"
                    >
                      <Package className="w-3.5 h-3.5" />
                      {p.crates}
                    </span>
                  </div>
                  <div className="text-[11px] text-indigo-200/85 truncate flex items-center gap-1.5">
                    <span>{z.name}</span>
                    {isTurn && <span className="text-amber-300 font-bold">· Đang đi</span>}
                    {isLeading && !isTurn && <span className="text-emerald-300 font-semibold">· Dẫn đầu</span>}
                  </div>
                </div>
              </div>

              <div className="mt-2 pt-1.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px] text-indigo-100/90">
                <span className="flex items-center gap-1 tabular-nums" title="Số thẻ trang bị trên tay">
                  <CreditCard className="w-3.5 h-3.5 text-sky-300" />
                  {p.hand.length}/6 thẻ
                </span>

                <span
                  className={`flex items-center gap-1 font-semibold ${
                    p.skillUsed ? 'text-slate-400' : 'text-emerald-300'
                  }`}
                  title={z.skillDescription}
                >
                  <Sparkles className="w-3 h-3" />
                  {p.skillUsed ? 'Đã dùng KN' : 'Sẵn sàng KN'}
                </span>
              </div>

              {(isCometHolder || p.skipNextTurn || hasShield || p.bonusDiceNext > 0) && (
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-semibold">
                  {isCometHolder && (
                    <span className="text-orange-300">Giữ bài Sao Chổi</span>
                  )}
                  {p.skipNextTurn && (
                    <span className="text-rose-300 flex items-center gap-0.5">
                      <Ban className="w-3 h-3" /> Dừng lượt sau
                    </span>
                  )}
                  {hasShield && (
                    <span className="text-sky-300 flex items-center gap-0.5">
                      <Shield className="w-3 h-3" /> Đang có khiên
                    </span>
                  )}
                  {p.bonusDiceNext > 0 && (
                    <span className="text-amber-200 tabular-nums">+{p.bonusDiceNext} bước</span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Bộ đếm nhanh bàn cờ */}
      <div className="mt-auto pt-2.5 border-t border-white/10 grid grid-cols-2 gap-2 text-center">
        <div className="rounded-xl bg-[#191d3b] p-2">
          <div className="text-[10px] text-indigo-300">Shop còn sống</div>
          <div className="font-mono-num font-bold text-base text-emerald-300">
            {game.shops.filter((s) => !s.destroyed).length}/{game.shops.length}
          </div>
        </div>
        <div className="rounded-xl bg-[#191d3b] p-2">
          <div className="text-[10px] text-indigo-300">Sao Chổi còn</div>
          <div className="font-mono-num font-bold text-base text-orange-300">
            {game.cometDeck.length} lá
          </div>
        </div>
      </div>
    </aside>
  );
}
