import {
  CheckCircle2,
  Dices,
  Flame,
  Hand,
  PackageCheck,
  ScrollText,
  StepForward,
} from 'lucide-react';
import { getActiveShopAtNode } from '../game/engine';
import { GameState } from '../types/game';

interface RightActionPanelProps {
  game: GameState;
  onDrawCard: () => void;
  onRollDice: () => void;
  onStopMoving: () => void;
  onCollectCrate: () => void;
  onFlipComet: () => void;
  onEndTurn: () => void;
  onClosePeek: () => void;
}

const PHASE_LABEL: Record<GameState['phase'], string> = {
  DRAW: 'Bước 1: Rút thẻ trang bị',
  ROLL: 'Bước 2: Gieo xúc xắc',
  MOVE: 'Bước 3: Chọn ô di chuyển',
  RESOLVE_TILE: 'Bước 4: Xử lý hiệu ứng ô',
  ACTION: 'Bước 5–6: Thu thập & dùng thẻ',
  COMET_PHASE: 'Sự kiện Sao Chổi!',
  TIEBREAKER_INTRO: 'Phân thắng bại!',
  GAME_OVER: 'Trò chơi kết thúc',
};

function DiceFace({ value, rolling }: { value: number | null; rolling: boolean }) {
  const pips: Record<number, number[][]> = {
    1: [[50, 50]],
    2: [[28, 28], [72, 72]],
    3: [[28, 28], [50, 50], [72, 72]],
    4: [[28, 28], [72, 28], [28, 72], [72, 72]],
    5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
    6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]],
  };

  return (
    <div
      className={`w-16 h-16 rounded-2xl bg-[#fffaf0] border-[3px] border-[#12152c] comic-shadow flex items-center justify-center shrink-0 ${
        rolling ? 'animate-dice-tumble' : ''
      }`}
    >
      {value ? (
        <svg viewBox="0 0 100 100" className="w-12 h-12">
          {(pips[value] ?? pips[1]).map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r={10} fill={value === 6 ? '#dc2626' : '#1d2142'} />
          ))}
        </svg>
      ) : (
        <Dices className="w-7 h-7 text-slate-400" />
      )}
    </div>
  );
}

export function RightActionPanel({
  game,
  onDrawCard,
  onRollDice,
  onStopMoving,
  onCollectCrate,
  onFlipComet,
  onEndTurn,
  onClosePeek,
}: RightActionPanelProps) {
  const player = game.players[game.currentPlayerIndex];
  const cometHolder = game.players[game.cometHolderIndex];
  const currentShop = getActiveShopAtNode(game, player.nodeId);
  const canCollect =
    Boolean(currentShop && !currentShop.destroyed && currentShop.crates > 0) &&
    (game.canCollectCurrentShop || player.extraCollectAvailable || game.phase === 'MOVE');

  const isBlockedByModal = Boolean(game.pendingSelection || game.pendingReaction || game.activeCometReveal);

  return (
    <aside className="rounded-2xl bg-[#212649] border-[2.5px] border-[#12152c] comic-shadow p-3.5 flex flex-col gap-3.5">
      {/* Turn Info */}
      <div className="pb-2.5 border-b border-white/10">
        <div className="text-[11px] font-bold text-amber-300">
          {game.phase === 'COMET_PHASE'
            ? `Người giữ bài: ${cometHolder.name}`
            : `Lượt của ${player.name}`}
        </div>
        <div className="font-display font-extrabold text-lg text-white leading-tight mt-0.5">
          {PHASE_LABEL[game.phase]}
        </div>
      </div>

      {/* Dice & Steps */}
      <div className="flex items-center gap-3 p-3 rounded-xl bg-[#191d3b] border border-white/10">
        <DiceFace value={game.diceValue} rolling={game.isDiceRolling} />
        <div className="flex-1 min-w-0">
          <div className="text-xs text-indigo-300">Xúc xắc / Bước còn lại</div>
          <div className="font-mono-num font-bold text-2xl text-white leading-tight">
            {game.diceValue ?? '—'}
            {game.phase === 'MOVE' && (
              <span className="text-sm text-amber-300 ml-2">({game.remainingSteps} bước)</span>
            )}
          </div>
          {game.shopBoomRollPending && (
            <div className="text-[11px] text-rose-300 font-semibold mt-0.5">
              Cần gieo xác định số lá Sao Chổi!
            </div>
          )}
        </div>
      </div>

      {/* Contextual Action Buttons */}
      <div className="flex flex-col gap-2">
        {game.phase === 'DRAW' && (
          <button
            disabled={isBlockedByModal}
            onClick={onDrawCard}
            className="comic-btn comic-shadow-sm w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 text-slate-950 font-extrabold text-sm border-2 border-[#12152c] cursor-pointer"
          >
            <Hand className="w-4 h-4" />
            Rút 1 thẻ trang bị
          </button>
        )}

        {(game.phase === 'ROLL' || game.shopBoomRollPending) && (
          <button
            disabled={isBlockedByModal || game.isDiceRolling}
            onClick={onRollDice}
            className={`comic-btn comic-shadow-sm w-full flex items-center justify-center gap-2 py-3 rounded-xl disabled:opacity-50 font-extrabold text-sm border-2 border-[#12152c] cursor-pointer ${
              game.shopBoomRollPending
                ? 'bg-rose-500 hover:bg-rose-400 text-white'
                : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
            }`}
          >
            <Dices className="w-4 h-4" />
            {game.shopBoomRollPending
              ? 'Gieo xác định Nổ Shop'
              : player.skipNextTurn
                ? 'Bỏ qua di chuyển (Dừng lượt)'
                : 'Gieo xúc xắc'}
          </button>
        )}

        {game.phase === 'MOVE' && (
          <>
            <div className="text-xs text-amber-200 text-center bg-amber-400/10 rounded-lg px-2.5 py-2 border border-amber-300/30">
              Nhấn trực tiếp vào các ô phát sáng trên bàn cờ để di chuyển!
            </div>
            <button
              disabled={isBlockedByModal}
              onClick={onStopMoving}
              className="comic-btn comic-shadow-sm w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 disabled:opacity-50 text-slate-950 font-bold text-sm border-2 border-[#12152c] cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              Dừng tại ô hiện tại
            </button>
          </>
        )}

        {canCollect && currentShop && !game.shopBoomRollPending && (
          <button
            disabled={isBlockedByModal}
            onClick={onCollectCrate}
            className="comic-btn comic-shadow-sm w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-orange-400 hover:bg-orange-300 disabled:opacity-50 text-slate-950 font-extrabold text-sm border-2 border-[#12152c] cursor-pointer"
          >
            <PackageCheck className="w-4 h-4" />
            Nhặt 1 thùng tại {currentShop.name}
          </button>
        )}

        {game.phase === 'COMET_PHASE' && (
          <button
            disabled={isBlockedByModal}
            onClick={onFlipComet}
            className="comic-btn comic-shadow-sm w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-rose-500 hover:bg-rose-400 disabled:opacity-50 text-white font-extrabold text-sm border-2 border-[#12152c] cursor-pointer"
          >
            <Flame className="w-4 h-4" />
            Lật lá Sao Chổi ({game.pendingCometFlips} còn lại)
          </button>
        )}

        {game.phase === 'ACTION' && !game.shopBoomRollPending && (
          <button
            disabled={isBlockedByModal}
            onClick={onEndTurn}
            className="comic-btn comic-shadow-sm w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-indigo-400 hover:bg-indigo-300 disabled:opacity-50 text-slate-950 font-extrabold text-sm border-2 border-[#12152c] cursor-pointer"
          >
            <StepForward className="w-4 h-4" />
            Xác nhận kết thúc lượt
          </button>
        )}
      </div>

      {/* Peeked Comet Cards Preview (Kính viễn vọng / Bảo Bình) */}
      {game.peekedCometCards && game.peekedCometCards.length > 0 && (
        <div className="rounded-xl bg-indigo-950/90 border border-sky-400/50 p-3">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-xs font-bold text-sky-300">
              Soi trước {game.peekedCometCards.length} lá Sao Chổi
            </span>
            <button
              onClick={onClosePeek}
              className="text-[11px] text-indigo-200 hover:text-white underline cursor-pointer"
            >
              Ẩn
            </button>
          </div>
          <ol className="list-decimal pl-4 space-y-1 text-xs text-amber-100">
            {game.peekedCometCards.map((c) => (
              <li key={c.id}>{c.shopName}</li>
            ))}
          </ol>
        </div>
      )}

      {/* Event Log */}
      <div className="flex-1 min-h-[160px] flex flex-col pt-2 border-t border-white/10">
        <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-200 mb-2">
          <ScrollText className="w-3.5 h-3.5 text-amber-300" />
          Nhật ký sự kiện
        </div>
        <div className="flex-1 max-h-[240px] lg:max-h-[300px] overflow-y-auto slim-scroll space-y-1.5 pr-1">
          {game.logs.map((entry) => (
            <div
              key={entry.id}
              className={`text-xs leading-snug py-1.5 px-2.5 rounded-lg border ${
                entry.tone === 'COMET'
                  ? 'bg-rose-500/15 border-rose-400/30 text-rose-100'
                  : entry.tone === 'STEAL'
                    ? 'bg-orange-500/15 border-orange-400/30 text-orange-100'
                    : entry.tone === 'SKILL'
                      ? 'bg-purple-500/15 border-purple-400/30 text-purple-100'
                      : entry.tone === 'WIN'
                        ? 'bg-amber-400/20 border-amber-300/50 text-amber-100 font-semibold'
                        : 'bg-[#191d3b] border-white/5 text-indigo-100/90'
              }`}
            >
              <span className="text-[10px] text-indigo-300/80 mr-1.5 tabular-nums">
                V{entry.round}
              </span>
              {entry.text}
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
