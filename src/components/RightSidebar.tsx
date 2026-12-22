import {
  Ban,
  Bot,
  Check,
  Clock,
  Copy,
  CreditCard,
  Dices,
  Flame,
  Hand,
  Package,
  Pause,
  ScrollText,
  Shield,
  Sparkles,
  StepForward,
  Store,
  Volume2,
  VolumeX,
  Wifi,
} from 'lucide-react';
import { useState } from 'react';
import { ZODIAC_MAP } from '../data/zodiacs';
import { BOT_DIFFICULTY_META } from '../game/BotAI';
import { ValidCardDropTargets } from '../game/engine';
import { CardPlaySession, GameState } from '../types/game';
import { CardArtwork } from './CardArtwork';
import { ZodiacAvatar } from './ZodiacAvatar';

interface RightSidebarProps {
  game: GameState;
  activeDragTargets: ValidCardDropTargets | null;
  cardSession?: CardPlaySession | null;
  botStatusText?: string | null;
  hoveredDropId: string | null;
  soundEnabled: boolean;
  localPlayerUid?: string | null;
  roomCode?: string | null;
  turnSecondsLeft?: number;
  onToggleSound: () => void;
  onOpenPause: () => void;
  onOpenFullLogs: () => void;
  onDrawCard: () => void;
  onRollDice: () => void;
  onUseSkill: () => void;
  onFlipComet: () => void;
  onEndTurn: () => void;
  onClosePeek: () => void;
  onPlayerTargetClick?: (playerId: string) => void;
}

const PHASE_LABEL: Record<GameState['phase'], string> = {
  DRAW: 'Bước 1 · Rút bài',
  ROLL: 'Bước 2 · Gieo xúc xắc',
  MOVE: 'Bước 3 · Chọn ô di chuyển',
  RESOLVE_TILE: 'Bước 4 · Xử lý hiệu ứng ô',
  ACTION: 'Bước 5–6 · Dùng thẻ / Kết thúc',
  COMET_PHASE: 'Sự kiện Sao Chổi!',
  TIEBREAKER_INTRO: 'Phân thắng bại!',
  GAME_OVER: 'Trò chơi kết thúc',
};

function DiceDisplay({ value, rolling }: { value: number | null; rolling: boolean }) {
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
      className={`w-12 h-12 xl:w-14 xl:h-14 rounded-xl bg-[#fffaf0] border-[2.5px] border-[#0d1022] comic-shadow-sm flex items-center justify-center shrink-0 ${
        rolling ? 'animate-dice-tumble' : ''
      }`}
    >
      {value ? (
        <svg viewBox="0 0 100 100" className="w-9 h-9 xl:w-10 xl:h-10">
          {(pips[value] ?? pips[1]).map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r={10.5} fill={value === 6 ? '#dc2626' : '#1d2142'} />
          ))}
        </svg>
      ) : (
        <Dices className="w-5 h-5 xl:w-6 xl:h-6 text-slate-400" />
      )}
    </div>
  );
}

export function RightSidebar({
  game,
  activeDragTargets,
  cardSession,
  botStatusText,
  hoveredDropId,
  soundEnabled,
  localPlayerUid,
  roomCode,
  turnSecondsLeft = 60,
  onToggleSound,
  onOpenPause,
  onOpenFullLogs,
  onDrawCard,
  onRollDice,
  onUseSkill,
  onFlipComet,
  onEndTurn,
  onClosePeek,
  onPlayerTargetClick,
}: RightSidebarProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [dismissedRevealId, setDismissedRevealId] = useState<string | null>(null);
  const currentPlayer = game.players[game.currentPlayerIndex];
  const cometHolder = game.players[game.cometHolderIndex];
  const aliveShops = game.shops.filter((s) => !s.destroyed).length;
  const totalCratesLeft = game.shops
    .filter((s) => !s.destroyed)
    .reduce((sum, s) => sum + s.crates, 0);

  const isBotTurn = Boolean(currentPlayer.isBot);
  const isOnline = Boolean(localPlayerUid);
  const isMyTurn = isOnline ? currentPlayer.uid === localPlayerUid : !isBotTurn;
  const isSelectingCard = Boolean(
    cardSession && (cardSession.status === 'SELECTING_TARGET' || cardSession.status === 'CONFIRMING')
  );
  const isBlocked = Boolean(
    !isMyTurn ||
      isSelectingCard ||
      game.pendingSelection ||
      game.pendingReaction ||
      game.activeCometReveal ||
      game.phase === 'GAME_OVER'
  );
  const canDraw = game.phase === 'DRAW' && !currentPlayer.hasDrawnThisTurn && !isBlocked;
  const canRoll = (game.phase === 'ROLL' || game.shopBoomRollPending) && !isBlocked && !game.isDiceRolling;
  const canComet = game.phase === 'COMET_PHASE' && !isBlocked;
  const canEndTurn = game.phase === 'ACTION' && !game.shopBoomRollPending && !isBlocked;
  const currentZodiac = ZODIAC_MAP[currentPlayer.zodiacId];
  const canUseSkill =
    !currentPlayer.skillUsed &&
    currentPlayer.hasDrawnThisTurn &&
    game.phase !== 'DRAW' &&
    game.phase !== 'GAME_OVER' &&
    (currentZodiac.skillTiming === 'ANYTIME' || game.phase !== 'COMET_PHASE') &&
    !isBlocked;

  return (
    <aside className="h-full min-h-0 w-full bg-[#0d1644]/76 backdrop-blur-xl border-l-2 border-sky-200/20 shadow-[-10px_0_30px_rgba(5,10,38,0.45)] flex flex-col overflow-hidden">
      {/* A. THÔNG TIN TRẬN ĐẤU */}
      <div className="shrink-0 px-3 xl:px-4 py-2.5 xl:py-3 border-b border-sky-200/16 bg-[#162568]/58">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 xl:w-8 xl:h-8 rounded-lg bg-gradient-to-br from-amber-300 to-orange-500 border-2 border-[#12152c] shadow-[0_3px_10px_rgba(251,191,36,0.35)] flex items-center justify-center shrink-0">
              <Flame className="w-4 h-4 text-slate-950" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display font-extrabold text-sm xl:text-lg text-amber-300 leading-none truncate">
                Cuộc Đua Sao Chổi
              </h1>
              <div className="text-[10px] xl:text-[11px] text-indigo-200/85 tabular-nums mt-0.5 truncate">
                Vòng <strong className="text-white">{game.round}</strong> ·{' '}
                <strong className="text-white">{currentPlayer.name}</strong>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {game.phase !== 'GAME_OVER' && game.phase !== 'TIEBREAKER_INTRO' && (
              <div
                className={`flex items-center gap-1 px-2 py-1 rounded-lg border font-mono-num font-extrabold text-[11px] xl:text-xs tabular-nums ${
                  turnSecondsLeft <= 10
                    ? 'bg-rose-500/25 border-rose-400 text-rose-200 animate-pulse'
                    : turnSecondsLeft <= 15
                      ? 'bg-amber-400/20 border-amber-300/80 text-amber-200'
                      : 'bg-sky-500/15 border-sky-400/40 text-sky-100'
                }`}
                title="Thời gian còn lại của lượt"
              >
                <Clock className="w-3 h-3 shrink-0" />
                {turnSecondsLeft}s
              </div>
            )}
            <button
              onClick={onToggleSound}
              className="comic-btn p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-indigo-100 border border-white/10 cursor-pointer"
              title={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
              aria-label="Âm thanh"
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 xl:w-4 xl:h-4 text-emerald-300" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 xl:w-4 xl:h-4 text-slate-400" />
              )}
            </button>
            <button
              onClick={onOpenPause}
              className="comic-btn p-1.5 rounded-lg bg-amber-400/20 hover:bg-amber-400/35 text-amber-200 border border-amber-300/30 cursor-pointer"
              title="Tạm dừng"
              aria-label="Tạm dừng"
            >
              <Pause className="w-3.5 h-3.5 xl:w-4 xl:h-4" />
            </button>
          </div>
        </div>

        {/* Stat Strip: Shops, Crates, Comet */}
        <div className="mt-2 grid grid-cols-3 gap-1.5 text-center">
          <div className="rounded-xl cosmic-subsurface px-1.5 py-1">
            <div className="flex items-center justify-center gap-1 text-[9px] xl:text-[10px] text-emerald-300 font-semibold">
              <Store className="w-3 h-3" />
              Shop sống
            </div>
            <div className="font-mono-num font-bold text-xs xl:text-sm text-white leading-tight mt-0.5">
              {aliveShops}/20
            </div>
          </div>

          <div className="rounded-xl cosmic-subsurface px-1.5 py-1">
            <div className="flex items-center justify-center gap-1 text-[9px] xl:text-[10px] text-amber-300 font-semibold">
              <Package className="w-3 h-3" />
              Thùng còn
            </div>
            <div className="font-mono-num font-bold text-xs xl:text-sm text-white leading-tight mt-0.5">
              {totalCratesLeft}
            </div>
          </div>

          <div
            className="rounded-xl bg-[#311548]/65 px-1.5 py-1 border border-pink-400/35"
            title={`Người giữ bài Sao Chổi: ${cometHolder.name}`}
          >
            <div className="flex items-center justify-center gap-1 text-[9px] xl:text-[10px] text-orange-300 font-semibold">
              <Flame className="w-3 h-3" />
              Sao Chổi
            </div>
            <div className="font-mono-num font-bold text-xs xl:text-sm text-white leading-tight mt-0.5">
              {game.cometDeck.length} lá
            </div>
          </div>
        </div>

        {/* Online Room Code Chip */}
        {roomCode && (
          <div className="mt-2 rounded-lg bg-emerald-500/15 border border-emerald-400/40 px-2.5 py-1 flex items-center justify-between gap-2 text-[10.5px]">
            <span className="flex items-center gap-1.5 text-emerald-200 font-bold">
              <Wifi className="w-3 h-3 shrink-0" />
              Phòng: <strong className="font-mono-num text-amber-300 tracking-wider">{roomCode}</strong>
            </span>
            <button
              onClick={() => {
                navigator.clipboard
                  .writeText(roomCode)
                  .then(() => {
                    setCopiedCode(true);
                    window.setTimeout(() => setCopiedCode(false), 1500);
                  })
                  .catch(() => {});
              }}
              className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 text-white font-bold cursor-pointer"
            >
              {copiedCode ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3" />}
              {copiedCode ? 'Đã chép' : 'Chép'}
            </button>
          </div>
        )}

        {/* Bot Status Banner */}
        {botStatusText && (
          <div className="mt-2 rounded-lg bg-sky-500/20 border border-sky-400/50 px-2.5 py-1.5 flex items-center gap-1.5 text-[11px] font-bold text-sky-100">
            <Bot className="w-3.5 h-3.5 text-sky-300 shrink-0 animate-pulse" />
            <span className="truncate">{botStatusText}</span>
          </div>
        )}

        {/* Peeked Comet preview if active */}
        {game.peekedCometCards &&
          game.peekedCometCards.length > 0 &&
          !currentPlayer.isBot &&
          isMyTurn && (
          <div className="mt-2 rounded-lg bg-indigo-950/90 border border-sky-400/50 px-2.5 py-1.5">
            <div className="flex items-center justify-between text-[10px] font-bold text-sky-300">
              <span>Soi trước {game.peekedCometCards.length} lá Sao Chổi</span>
              <button onClick={onClosePeek} className="underline text-indigo-200 hover:text-white cursor-pointer">
                Ẩn
              </button>
            </div>
            <div className="text-[10px] text-amber-100 mt-0.5 truncate">
              {game.peekedCometCards.map((c, i) => `${i + 1}. ${c.shopName}`).join(' · ')}
            </div>
          </div>
        )}

        {/* Revealed top equipment card preview (Lật Tẩy) */}
        {game.revealedTopCard && game.revealedTopCard.id !== dismissedRevealId && (
          <div className="mt-2 rounded-lg bg-rose-950/90 border border-rose-400/60 p-2 flex items-center gap-2">
            <div className="w-12 h-9 rounded-md overflow-hidden border border-white/20 shrink-0">
              <CardArtwork
                artKey={game.revealedTopCard.artKey}
                category={game.revealedTopCard.category}
                value={game.revealedTopCard.value}
                className="w-full h-full"
              />
            </div>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="text-[9.5px] font-bold text-rose-300 flex items-center justify-between gap-1">
                <span>Lật Tẩy (lá trên cùng)</span>
                <button
                  onClick={() => setDismissedRevealId(game.revealedTopCard?.id ?? null)}
                  className="underline text-indigo-200 hover:text-white cursor-pointer"
                >
                  Ẩn
                </button>
              </div>
              <div className="text-[11px] font-extrabold text-white truncate">
                {game.revealedTopCard.name}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* B. DANH SÁCH NGƯỜI CHƠI (cũng là vùng thả thẻ trực tiếp!) */}
      <div className="shrink-0 px-3 xl:px-4 py-2 border-b border-white/10">
        <div className="flex items-center justify-between text-[10px] xl:text-[11px] font-bold text-indigo-200 mb-1.5">
          <span>Người chơi ({game.players.length})</span>
          <span className="text-[9.5px] text-orange-300 truncate max-w-[60%]">
            Giữ Sao Chổi: {cometHolder.name}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {game.players.map((p, idx) => {
            const z = ZODIAC_MAP[p.zodiacId];
            const isTurn = idx === game.currentPlayerIndex && game.phase !== 'GAME_OVER';
            const isSelf = p.id === currentPlayer.id;
            const isSessionTarget = Boolean(
              cardSession?.targetMode === 'PLAYER' && cardSession.validPlayerIds.includes(p.id)
            );
            const isSessionSelected = Boolean(
              cardSession?.targetMode === 'PLAYER' && cardSession.selectedTargetId === p.id
            );
            const isTargetable = Boolean(
              isSessionTarget ||
                (activeDragTargets &&
                  ((activeDragTargets.canDropSelf && isSelf) ||
                    activeDragTargets.playerIds.includes(p.id)))
            );
            const isSessionDimmed = Boolean(
              cardSession?.targetMode === 'PLAYER' && !isSessionTarget
            );
            const dropKey = isSelf && activeDragTargets?.canDropSelf ? 'self' : `player:${p.id}`;
            const isHoverTarget = hoveredDropId === dropKey || hoveredDropId === `player:${p.id}`;
            const hasShield = p.shieldComet || p.shieldPush || p.shieldLoseCrate;
            const diffMeta = p.isBot ? BOT_DIFFICULTY_META[p.botDifficulty ?? 'NORMAL'] : null;

            return (
              <div
                key={p.id}
                data-drop-player-id={p.id}
                data-drop-is-self={isSelf ? 'true' : 'false'}
                onClick={() => {
                  if (isSessionTarget && onPlayerTargetClick) {
                    onPlayerTargetClick(p.id);
                  }
                }}
                className={`rounded-xl px-2 py-1.5 border-2 transition-all min-w-0 ${
                  p.eliminatedInTiebreaker
                    ? 'bg-[#0b1236]/55 border-sky-200/10 opacity-40'
                    : isSessionSelected
                      ? 'bg-emerald-400 text-slate-950 border-white ring-2 ring-emerald-200 cursor-pointer scale-[1.03]'
                      : isTargetable
                        ? isHoverTarget
                          ? 'bg-amber-300 text-slate-950 border-white scale-[1.03] drop-zone-active cursor-pointer'
                          : 'bg-[#253a8a]/85 border-sky-300 drop-zone-active cursor-pointer hover:bg-[#314cb0]'
                        : isSessionDimmed
                          ? 'bg-[#0e1745]/55 border-sky-200/10 opacity-45 cursor-not-allowed'
                          : isTurn
                            ? 'bg-[#22347d]/82 border-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.22)]'
                            : 'bg-[#15225c]/68 border-sky-200/16'
                }`}
                title={`${p.name} (${z.name}) · Kỹ năng: ${z.skillName}`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <ZodiacAvatar zodiacId={p.zodiacId} size="xs" ringColor={p.pawnColor} />
                  <div className="min-w-0 flex-1 leading-tight">
                    <div
                      className={`text-[11px] font-bold truncate flex items-center gap-1 ${
                        isSessionSelected || (isTargetable && isHoverTarget)
                          ? 'text-slate-950'
                          : 'text-white'
                      }`}
                    >
                      <span
                        className="inline-block w-2 h-2 rounded-full border border-white/70 shrink-0"
                        style={{ backgroundColor: p.pawnColor }}
                      />
                      <span className="truncate">{p.name}</span>
                      {localPlayerUid && p.uid === localPlayerUid && (
                        <span className="text-[8px] font-extrabold px-1 rounded bg-amber-400/25 text-amber-200 shrink-0">
                          BẠN
                        </span>
                      )}
                      {diffMeta && (
                        <span
                          className={`text-[8.5px] font-extrabold px-1 rounded shrink-0 ${
                            isSessionSelected || (isTargetable && isHoverTarget)
                              ? 'bg-slate-900/20 text-slate-900'
                              : 'bg-sky-500/25 text-sky-200'
                          }`}
                        >
                          {diffMeta.shortLabel}
                        </span>
                      )}
                    </div>
                    <div
                      className={`text-[9.5px] tabular-nums flex items-center gap-1.5 mt-0.5 ${
                        isSessionSelected || (isTargetable && isHoverTarget)
                          ? 'text-slate-800'
                          : 'text-indigo-200/85'
                      }`}
                    >
                      <span
                        className={`font-bold flex items-center gap-0.5 ${
                          isSessionSelected || (isTargetable && isHoverTarget)
                            ? 'text-amber-900'
                            : 'text-amber-300'
                        }`}
                      >
                        <Package className="w-2.5 h-2.5" />
                        {p.crates}
                      </span>
                      <span className="flex items-center gap-0.5">
                        <CreditCard className="w-2.5 h-2.5" />
                        {p.hand.length}
                      </span>
                      <span
                        className={
                          p.skillUsed
                            ? 'text-slate-400'
                            : isSessionSelected || (isTargetable && isHoverTarget)
                              ? 'text-emerald-950 font-bold'
                              : 'text-emerald-300 font-semibold'
                        }
                      >
                        {p.skillUsed ? 'KN×' : 'KN✓'}
                      </span>
                    </div>
                  </div>
                </div>
                {(p.inSchool ||
                  p.skipNextTurn ||
                  hasShield ||
                  p.shieldEquipmentCard ||
                  p.interceptCollectArmed ||
                  p.shareCratesArmed ||
                  p.hitchhikeArmed ||
                  p.cancelNextCardArmed ||
                  p.reflectAttackArmed ||
                  (p.cardsBannedTurns ?? 0) > 0 ||
                  (p.sleepTurns ?? 0) > 0 ||
                  (p.tileImmuneTurns ?? 0) > 0 ||
                  (p.noCollectTurns ?? 0) > 0 ||
                  (p.fullSkipTurns ?? 0) > 0 ||
                  p.reverseDiceNext) && (
                  <div className="mt-1 flex items-center gap-1.5 text-[8.5px] font-bold leading-none flex-wrap">
                    {p.inSchool && (
                      <span className="text-emerald-300 flex items-center gap-0.5">
                        <Sparkles className="w-2.5 h-2.5" /> Trường học
                      </span>
                    )}
                    {p.skipNextTurn && (
                      <span className="text-rose-300 flex items-center gap-0.5">
                        <Ban className="w-2.5 h-2.5" /> Dừng lượt
                      </span>
                    )}
                    {hasShield && (
                      <span className="text-sky-300 flex items-center gap-0.5">
                        <Shield className="w-2.5 h-2.5" /> Khiên
                      </span>
                    )}
                    {p.shieldEquipmentCard && <span className="text-amber-200">Miễn thẻ</span>}
                    {p.cancelNextCardArmed && <span className="text-sky-200">Huỷ thẻ</span>}
                    {p.reflectAttackArmed && <span className="text-amber-300">Phản đòn</span>}
                    {p.interceptCollectArmed && <span className="text-orange-300">Chỉ đạo</span>}
                    {p.shareCratesArmed && <span className="text-indigo-300">Thơm lây</span>}
                    {p.hitchhikeArmed && <span className="text-orange-200">Quá giang</span>}
                    {(p.cardsBannedTurns ?? 0) > 0 && <span className="text-rose-300">Cấm bài</span>}
                    {(p.sleepTurns ?? 0) > 0 && <span className="text-purple-300">Đang ngủ</span>}
                    {(p.tileImmuneTurns ?? 0) > 0 && <span className="text-teal-300">Miễn ô</span>}
                    {(p.noCollectTurns ?? 0) > 0 && <span className="text-yellow-300">Cúp điện</span>}
                    {(p.fullSkipTurns ?? 0) > 0 && <span className="text-lime-300">Đau bụng</span>}
                    {p.reverseDiceNext && <span className="text-cyan-300">Đảo XX</span>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* C. KHU VỰC XÚC XẮC, HÀNH ĐỘNG & NHẬT KÝ SỰ KIỆN */}
      <div className="flex-1 min-h-0 px-3 xl:px-4 py-2 flex flex-col gap-2 overflow-hidden">
        {/* Dice Row */}
        <div className="shrink-0 flex items-center gap-2.5 p-2 rounded-2xl cosmic-subsurface">
          <DiceDisplay value={game.diceValue} rolling={game.isDiceRolling} />
          <div className="flex-1 min-w-0 leading-tight">
            <div className="text-[10px] font-bold text-amber-300 truncate">
              {PHASE_LABEL[game.phase]}
            </div>
            <div className="font-mono-num font-bold text-lg xl:text-xl text-white mt-0.5">
              {game.phase === 'MOVE'
                ? `${game.remainingSteps} bước còn`
                : game.diceValue !== null
                  ? `Điểm: ${game.diceValue}`
                  : 'Chưa gieo'}
            </div>
            {game.shopBoomRollPending && (
              <div className="text-[10px] text-rose-300 font-bold">
                Gieo quyết định số lá Sao Chổi!
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="shrink-0 grid grid-cols-2 gap-1.5">
          {canDraw && (
            <button
              onClick={onDrawCard}
              className="comic-btn comic-shadow-sm col-span-2 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-xs border-2 border-[#0d1022] cursor-pointer"
            >
              <Hand className="w-4 h-4" />
              Rút 1 thẻ trang bị
            </button>
          )}

          {canRoll && (
            <button
              onClick={onRollDice}
              className={`comic-btn comic-shadow-sm col-span-2 flex items-center justify-center gap-1.5 py-2 rounded-xl font-extrabold text-xs border-2 border-[#0d1022] cursor-pointer ${
                game.shopBoomRollPending
                  ? 'bg-rose-500 hover:bg-rose-400 text-white'
                  : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
              }`}
            >
              <Dices className="w-4 h-4" />
              {game.shopBoomRollPending
                ? 'Gieo xác định Nổ Shop'
                : currentPlayer.inSchool
                  ? 'Gieo ra 1 hoặc 6 để tốt nghiệp!'
                  : currentPlayer.skipNextTurn
                    ? 'Bỏ qua di chuyển (Dừng lượt)'
                    : 'Gieo xúc xắc'}
            </button>
          )}

          {canComet && (
            <button
              onClick={onFlipComet}
              className="comic-btn comic-shadow-sm col-span-2 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-extrabold text-xs border-2 border-[#0d1022] cursor-pointer"
            >
              <Flame className="w-4 h-4" />
              Lật lá Sao Chổi ({game.pendingCometFlips})
            </button>
          )}

          <button
            disabled={!canUseSkill}
            onClick={onUseSkill}
            className="comic-btn comic-shadow-sm flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl bg-purple-400 hover:bg-purple-300 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-extrabold text-[11px] border-2 border-[#0d1022] cursor-pointer truncate"
            title={`${ZODIAC_MAP[currentPlayer.zodiacId].skillName}: ${ZODIAC_MAP[currentPlayer.zodiacId].skillDescription}`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{currentPlayer.skillUsed ? 'Đã dùng KN' : 'Dùng kỹ năng'}</span>
          </button>

          <button
            disabled={!canEndTurn}
            onClick={onEndTurn}
            className="comic-btn comic-shadow-sm flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl bg-indigo-400 hover:bg-indigo-300 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-extrabold text-[11px] border-2 border-[#0d1022] cursor-pointer whitespace-nowrap"
          >
            <StepForward className="w-3.5 h-3.5 shrink-0" />
            Kết thúc lượt
          </button>
        </div>

        {/* Event Log */}
        <div className="flex-1 min-h-0 flex flex-col pt-1.5 border-t border-white/10">
          <div className="flex items-center justify-between text-[10px] xl:text-[11px] font-bold text-indigo-200 mb-1 shrink-0">
            <span className="flex items-center gap-1">
              <ScrollText className="w-3.5 h-3.5 text-amber-300" />
              Nhật ký sự kiện
            </span>
            <button
              onClick={onOpenFullLogs}
              className="text-[10px] text-sky-300 hover:text-white underline cursor-pointer"
            >
              Xem tất cả
            </button>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto slim-scroll space-y-1 pr-1">
            {game.logs.slice(0, 18).map((entry) => (
              <div
                key={entry.id}
                className={`text-[10.5px] xl:text-[11px] leading-snug py-1 px-2 rounded-lg border ${
                  entry.tone === 'COMET'
                    ? 'bg-rose-500/15 border-rose-400/30 text-rose-100'
                    : entry.tone === 'STEAL'
                      ? 'bg-orange-500/15 border-orange-400/30 text-orange-100'
                      : entry.tone === 'SKILL'
                        ? 'bg-purple-500/15 border-purple-400/30 text-purple-100'
                        : entry.tone === 'WIN'
                      ? 'bg-amber-400/20 border-amber-300/50 text-amber-100 font-semibold'
                      : 'bg-[#0a1338]/60 border-sky-200/12 text-indigo-100/95'
                }`}
              >
                <span className="text-[9.5px] text-indigo-300/80 mr-1 tabular-nums">
                  V{entry.round}
                </span>
                {entry.text}
              </div>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
}
