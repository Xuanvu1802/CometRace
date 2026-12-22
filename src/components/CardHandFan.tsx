import {
  Bot,
  ChevronDown,
  ChevronUp,
  Dices,
  Flame,
  Hand,
  Layers,
  StepForward,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CARD_CATEGORY_META } from '../data/equipmentCards';
import { ZODIAC_MAP } from '../data/zodiacs';
import { BOT_DIFFICULTY_META } from '../game/BotAI';
import { isTargetedCard } from '../game/cardTargeting';
import { getValidDropTargets } from '../game/engine';
import { CardPlaySession, EquipmentCardDef, GameState } from '../types/game';
import { CardArtwork } from './CardArtwork';
import { SkillCard } from './SkillCard';

interface CardHandFanProps {
  game: GameState;
  cardSession?: CardPlaySession | null;
  botStatusText?: string | null;
  skillRestoredPlayerId?: string | null;
  localPlayerUid?: string | null;
  onDrawCard: () => void;
  onRollDice: () => void;
  onUseSkill: () => void;
  onFlipComet: () => void;
  onEndTurn: () => void;
  onCardPlayWithTarget: (card: EquipmentCardDef, targetId?: string) => void;
  onStartCardSelection?: (card: EquipmentCardDef, initialTargetId?: string) => void;
  /** Render as a floating bottom overlay drawer (used on short landscape phones) */
  isOverlayDrawer?: boolean;
  onCloseDrawer?: () => void;
}

export function CardHandFan({
  game,
  cardSession,
  botStatusText,
  skillRestoredPlayerId,
  localPlayerUid,
  onDrawCard,
  onRollDice,
  onUseSkill,
  onFlipComet,
  onEndTurn,
  onCardPlayWithTarget,
  onStartCardSelection,
  isOverlayDrawer = false,
  onCloseDrawer,
}: CardHandFanProps) {
  const activePlayer = game.players[game.currentPlayerIndex];
  const isOnline = Boolean(localPlayerUid);
  const player = isOnline
    ? game.players.find((p) => p.uid === localPlayerUid) ?? activePlayer
    : activePlayer;
  const isBotTurn = Boolean(activePlayer.isBot);
  const isMyTurn = isOnline ? activePlayer.uid === localPlayerUid : !isBotTurn;
  const isWaitingRemote = isOnline && !isMyTurn;
  const isSelectingCard = Boolean(
    cardSession &&
      (cardSession.status === 'SELECTING_TARGET' ||
        cardSession.status === 'CONFIRMING' ||
        cardSession.status === 'RESOLVING')
  );
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [touchPreviewId, setTouchPreviewId] = useState<string | null>(null);
  const [mobileCardsOpen, setMobileCardsOpen] = useState(true);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef<boolean>(false);
  const touchStartPosRef = useRef<{ x: number; y: number } | null>(null);

  const activePreviewId = touchPreviewId ?? hoveredId;

  const clearLongPressTimer = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearLongPressTimer();
  }, []);

  useEffect(() => {
    if (isSelectingCard || !player.hand.some((c) => c.id === touchPreviewId)) {
      setTouchPreviewId(null);
    }
  }, [isSelectingCard, player.hand, touchPreviewId]);

  const isBlocked = Boolean(
    !isMyTurn ||
      isSelectingCard ||
      game.pendingSelection ||
      game.pendingReaction ||
      game.activeCometReveal ||
      game.phase === 'GAME_OVER'
  );

  const canDraw = game.phase === 'DRAW' && !player.hasDrawnThisTurn && !isBlocked;
  const canRoll = (game.phase === 'ROLL' || game.shopBoomRollPending) && !isBlocked && !game.isDiceRolling;
  const canComet = game.phase === 'COMET_PHASE' && !isBlocked;
  const canEndTurn = game.phase === 'ACTION' && !game.shopBoomRollPending && !isBlocked;
  const currentZodiac = ZODIAC_MAP[player.zodiacId];
  const mustDrawFirst = game.phase === 'DRAW' || !player.hasDrawnThisTurn;
  const canUseSkill =
    !player.skillUsed &&
    !mustDrawFirst &&
    game.phase !== 'GAME_OVER' &&
    (currentZodiac.skillTiming === 'ANYTIME' || game.phase !== 'COMET_PHASE') &&
    !isBlocked;

  const handleCardClick = (card: EquipmentCardDef) => {
    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      return;
    }
    if (touchPreviewId) {
      setTouchPreviewId(null);
      return;
    }
    if (!isMyTurn || isSelectingCard) return;
    const targets = getValidDropTargets(game, card);
    if (!targets.playable) return;
    if (isTargetedCard(targets) && onStartCardSelection) {
      onStartCardSelection(card);
    } else {
      onCardPlayWithTarget(card);
    }
  };

  const handleCardTouchStart = (cardId: string, e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    if (!touch) return;
    touchStartPosRef.current = { x: touch.clientX, y: touch.clientY };
    longPressTriggeredRef.current = false;
    clearLongPressTimer();
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTimerRef.current = null;
      longPressTriggeredRef.current = true;
      setTouchPreviewId(cardId);
      setHoveredId(null);
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(18);
      }
    }, 380);
  };

  const handleCardTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartPosRef.current;
    const touch = e.touches[0];
    if (!start || !touch) return;
    if (Math.hypot(touch.clientX - start.x, touch.clientY - start.y) > 10) {
      clearLongPressTimer();
    }
  };

  const handleCardTouchEnd = () => {
    clearLongPressTimer();
    touchStartPosRef.current = null;
  };

  const count = player.hand.length;
  const maxArc = count <= 1 ? 0 : Math.min(14, (count - 1) * 3.2);

  return (
    <>
      <section
        className={
          isOverlayDrawer
            ? 'fixed inset-x-0 bottom-0 z-40 bg-[#0d1644]/82 backdrop-blur-xl border-t-2 border-amber-300/75 shadow-[0_-12px_32px_rgba(5,10,38,0.55)] h-[124px] px-2.5 pb-[max(0.25rem,env(safe-area-inset-bottom))] flex items-center overflow-visible animate-pop-in'
            : 'relative w-full shrink-0 bg-[#0d1644]/76 backdrop-blur-xl border-t-2 border-sky-200/22 shadow-[0_-10px_28px_rgba(5,10,38,0.45)] sm:h-[140px] xl:h-[154px] px-1.5 sm:px-5 pt-1 sm:pt-0 pb-[max(0.25rem,env(safe-area-inset-bottom))] sm:pb-0 flex items-center z-30 overflow-visible'
        }
      >
        {isOverlayDrawer && onCloseDrawer && (
          <button
            type="button"
            onClick={onCloseDrawer}
            className="absolute -top-8 right-2 flex items-center gap-1 px-2.5 py-1 rounded-t-xl bg-[#0d1644]/84 backdrop-blur-xl border-t-2 border-x-2 border-amber-300/75 text-amber-200 text-[10.5px] font-extrabold cursor-pointer"
            aria-label="Đóng khay bài"
          >
            <X className="w-3.5 h-3.5" />
            Thu gọn bài
          </button>
        )}
        <div className="w-full max-w-[1920px] mx-auto h-full flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-3">
          {/* MOBILE-ONLY TOP STRIP: Primary Action + Dice + Toggle Cards + Reveal */}
          {!isOverlayDrawer && (
          <div className="flex sm:hidden items-center justify-between gap-1 w-full">
            <div className="flex items-center gap-1 min-w-0 flex-1">
              {canDraw && (
                <button
                  onClick={onDrawCard}
                  className="comic-btn comic-shadow-sm flex items-center justify-center gap-1 py-1 px-2.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-[11px] border-2 border-[#0d1022] cursor-pointer whitespace-nowrap"
                >
                  <Hand className="w-3.5 h-3.5 shrink-0" />
                  RÚT BÀI
                </button>
              )}
              {canRoll && (
                <button
                  onClick={onRollDice}
                  className={`comic-btn comic-shadow-sm flex items-center justify-center gap-1 py-1 px-2.5 rounded-lg font-extrabold text-[11px] border-2 border-[#0d1022] cursor-pointer whitespace-nowrap ${
                    game.shopBoomRollPending
                      ? 'bg-rose-500 hover:bg-rose-400 text-white'
                      : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                  }`}
                >
                  <Dices className="w-3.5 h-3.5 shrink-0" />
                  {game.shopBoomRollPending
                    ? 'NỔ SHOP!'
                    : player.inSchool
                      ? 'GIEO 1/6'
                      : player.skipNextTurn
                        ? 'DỪNG 1 LƯỢT'
                        : 'GIEO XX'}
                </button>
              )}
              {canComet && (
                <button
                  onClick={onFlipComet}
                  className="comic-btn comic-shadow-sm flex items-center justify-center gap-1 py-1 px-2 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-extrabold text-[11px] border-2 border-[#0d1022] cursor-pointer whitespace-nowrap"
                >
                  <Flame className="w-3.5 h-3.5 shrink-0" />
                  SAO CHỔI ({game.pendingCometFlips})
                </button>
              )}
              {canEndTurn && (
                <button
                  onClick={onEndTurn}
                  className="comic-btn comic-shadow-sm flex items-center justify-center gap-1 py-1 px-2.5 rounded-lg bg-indigo-400 hover:bg-indigo-300 text-slate-950 font-extrabold text-[11px] border-2 border-[#0d1022] cursor-pointer whitespace-nowrap"
                >
                  <StepForward className="w-3.5 h-3.5 shrink-0" />
                  HẾT LƯỢT
                </button>
              )}
              {!canDraw && !canRoll && !canComet && !canEndTurn && (
                <div className="py-1 px-2 rounded-lg bg-white/5 text-[10px] font-semibold text-indigo-200/90 border border-white/10 truncate max-w-[140px]">
                  {isWaitingRemote
                    ? `Chờ ${activePlayer.name}…`
                    : isBotTurn
                      ? `Bot ${activePlayer.name}…`
                      : game.phase === 'MOVE'
                        ? `Còn ${game.remainingSteps} bước`
                        : 'Đang xử lý…'}
                </div>
              )}

              {(game.diceValue !== null || game.phase === 'MOVE') && (
                <span className="px-1.5 py-0.5 rounded-md bg-[#fffaf0] text-slate-950 font-mono-num font-extrabold text-[10.5px] border border-[#0d1022] shrink-0">
                  {game.phase === 'MOVE' ? `↺${game.remainingSteps}` : `⚄${game.diceValue}`}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setMobileCardsOpen((v) => !v)}
                className={`flex items-center gap-0.5 px-2 py-1 rounded-lg border text-[10px] font-extrabold cursor-pointer whitespace-nowrap ${
                  mobileCardsOpen
                    ? 'bg-amber-400/20 border-amber-300/45 text-amber-200'
                    : 'bg-purple-500/25 border-purple-300/50 text-purple-100'
                }`}
                aria-label={mobileCardsOpen ? 'Thu gọn bài' : 'Mở bài'}
              >
                Bài ({player.hand.length})
                {mobileCardsOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
              </button>
            </div>
          </div>
          )}

          {/* DESKTOP LEFT DOCK: Compact Primary Phase CTA (hidden inside mobile overlay drawer) */}
          {!isOverlayDrawer && (
          <div className="hidden sm:flex flex-col justify-center gap-1.5 shrink-0 w-[136px]">
            {canDraw && (
              <button
                onClick={onDrawCard}
                className="comic-btn comic-shadow-sm flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-xs border-2 border-[#0d1022] cursor-pointer whitespace-nowrap"
              >
                <Hand className="w-3.5 h-3.5 shrink-0" />
                RÚT BÀI
              </button>
            )}

            {canRoll && (
              <button
                onClick={onRollDice}
                className={`comic-btn comic-shadow-sm flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl font-extrabold text-xs border-2 border-[#0d1022] cursor-pointer whitespace-nowrap ${
                  game.shopBoomRollPending
                    ? 'bg-rose-500 hover:bg-rose-400 text-white'
                    : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                }`}
              >
                <Dices className="w-3.5 h-3.5 shrink-0" />
                {game.shopBoomRollPending
                  ? 'NỔ SHOP!'
                  : player.inSchool
                    ? 'GIEO 1/6 (TRƯỜNG)'
                    : player.skipNextTurn
                      ? 'DỪNG 1 LƯỢT'
                      : 'GIEO XÚC XẮC'}
              </button>
            )}

            {canComet && (
              <button
                onClick={onFlipComet}
                className="comic-btn comic-shadow-sm flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-extrabold text-xs border-2 border-[#0d1022] cursor-pointer whitespace-nowrap"
              >
                <Flame className="w-3.5 h-3.5 shrink-0" />
                SAO CHỔI ({game.pendingCometFlips})
              </button>
            )}

            {canEndTurn && (
              <button
                onClick={onEndTurn}
                className="comic-btn comic-shadow-sm flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-indigo-400 hover:bg-indigo-300 text-slate-950 font-extrabold text-xs border-2 border-[#0d1022] cursor-pointer whitespace-nowrap"
              >
                <StepForward className="w-3.5 h-3.5 shrink-0" />
                KẾT THÚC LƯỢT
              </button>
            )}

            {!canDraw && !canRoll && !canComet && !canEndTurn && (
              <div className="py-2 px-2 rounded-xl bg-white/5 text-center text-[11px] font-semibold text-indigo-200/85 border border-white/10 truncate">
                {isWaitingRemote
                  ? `Chờ ${activePlayer.name}…`
                  : isBotTurn
                    ? 'Lượt Bot…'
                    : game.phase === 'MOVE'
                      ? `Còn ${game.remainingSteps} bước`
                      : 'Đang xử lý…'}
              </div>
            )}
          </div>
          )}

          {/* SKILL CARD + SWIPEABLE EQUIPMENT CARDS ROW */}
          <div
            className={`${
              mobileCardsOpen || isOverlayDrawer ? 'flex' : 'hidden sm:flex'
            } items-end w-full sm:w-auto sm:flex-1 h-[100px] sm:h-full min-w-0 gap-1.5 sm:gap-2`}
          >
          {/* DEDICATED CHARACTER SKILL CARD (separated cleanly from equipment cards!) */}
          <div className="flex items-end shrink-0 pb-1 pr-1.5 sm:pr-3 border-r border-white/15">
            <SkillCard
              player={player}
              canActivate={canUseSkill}
              justRestored={skillRestoredPlayerId === player.id}
              onActivateSkill={onUseSkill}
            />
          </div>

          {/* CENTER: FANNED HAND STRICTLY INSIDE DOCK (never covers the map or clips left edge!) */}
          <div className="relative flex-1 h-full flex items-center min-w-0 overflow-x-auto overflow-y-hidden px-0.5 sm:px-1 slim-scroll">
            {isBotTurn && !isOnline ? (
              <div className="flex items-center justify-center gap-3 h-full px-4 mx-auto">
                <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-sky-500/15 border-2 border-sky-400/45 text-sky-100 shadow-lg">
                  <Bot className="w-5 h-5 text-sky-300 animate-pulse shrink-0" />
                  <div className="leading-tight">
                    <div className="font-display font-extrabold text-xs sm:text-sm text-white flex items-center gap-1.5">
                      <span>Lượt của {activePlayer.name}</span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-500/25 text-sky-200">
                        {BOT_DIFFICULTY_META[activePlayer.botDifficulty ?? 'NORMAL'].label}
                      </span>
                    </div>
                    <div className="text-[11px] text-sky-200/90 mt-0.5">
                      {botStatusText || `${activePlayer.name} đang suy nghĩ…`}
                    </div>
                  </div>
                </div>
              </div>
            ) : count === 0 ? (
              <div className="flex items-center justify-center h-full text-xs text-indigo-200/75 font-medium mx-auto">
                Không có thẻ trên tay · Nhấn RÚT BÀI ở đầu lượt
              </div>
            ) : (
              <div className="flex items-end w-max mx-auto px-1">
                <div className="relative flex items-end h-[100px] sm:h-[126px] xl:h-[140px] pb-1">
                  {player.hand.map((card, idx) => {
                    const cat = card.category ?? (card.type === 'RED' ? 'ATTACK' : 'DEFENSE');
                    const catMeta = CARD_CATEGORY_META[cat];
                    const ringHoverClass =
                      cat === 'DEFENSE'
                        ? 'shadow-[0_10px_20px_rgba(56,189,248,0.55)] ring-2 ring-amber-300'
                        : cat === 'ATTACK'
                          ? 'shadow-[0_10px_20px_rgba(239,68,68,0.55)] ring-2 ring-amber-300'
                          : 'shadow-[0_10px_20px_rgba(16,185,129,0.55)] ring-2 ring-amber-300';
                    const targets = isMyTurn
                      ? getValidDropTargets(game, card)
                      : { playable: false, category: 'SELF' as const, playerIds: [], shopIds: [], nodeIds: [], canDropSelf: false };
                    const isHovered = hoveredId === card.id && !isSelectingCard;
                    const isActiveSessionCard = cardSession?.cardId === card.id;
                    const norm = count === 1 ? 0 : (idx / (count - 1)) * 2 - 1;
                    const angle = isHovered || isActiveSessionCard ? 0 : norm * Math.min(5, maxArc * 0.4);
                    const arcY = isActiveSessionCard ? -6 : isHovered ? -10 : Math.abs(norm) * 3;
                    const scale = isHovered ? 1.06 : isActiveSessionCard ? 1.04 : 1;
                    const overlapMargin = idx === 0 ? 0 : 6;

                    return (
                      <div
                        key={card.id}
                        onMouseEnter={() => {
                          if (!touchPreviewId) setHoveredId(card.id);
                        }}
                        onMouseLeave={() => setHoveredId((prev) => (prev === card.id ? null : prev))}
                        onTouchStart={(e) => handleCardTouchStart(card.id, e)}
                        onTouchMove={handleCardTouchMove}
                        onTouchEnd={handleCardTouchEnd}
                        onTouchCancel={handleCardTouchEnd}
                        onContextMenu={(e) => {
                          if (e.nativeEvent instanceof PointerEvent && e.nativeEvent.pointerType === 'touch') {
                            e.preventDefault();
                          } else if ('ontouchstart' in window) {
                            e.preventDefault();
                          }
                        }}
                        onClick={() => handleCardClick(card)}
                        style={{
                          marginLeft: `${overlapMargin}px`,
                          zIndex: isHovered || touchPreviewId === card.id ? 60 : isActiveSessionCard ? 55 : 10 + idx,
                          transform: `translateY(${arcY}px) rotate(${angle}deg) scale(${scale})`,
                          transition:
                            'transform 160ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 160ms ease, opacity 150ms ease',
                          opacity: isActiveSessionCard
                            ? 1
                            : isSelectingCard
                              ? 0.38
                              : targets.playable
                                ? 1
                                : 0.62,
                          transformOrigin: 'bottom center',
                          WebkitTouchCallout: 'none',
                          touchAction: 'pan-x',
                        }}
                        className={`relative w-[86px] sm:w-[104px] xl:w-[116px] h-[94px] sm:h-[110px] xl:h-[124px] rounded-xl overflow-hidden border-[2.5px] shrink-0 flex flex-col select-none text-slate-900 ${catMeta.bgClass} ${catMeta.borderClass} ${
                          isActiveSessionCard
                            ? 'ring-3 ring-emerald-300 shadow-[0_8px_18px_rgba(52,211,153,0.5)] cursor-pointer'
                            : targets.playable && !isSelectingCard
                              ? isHovered
                                ? `cursor-pointer ${ringHoverClass}`
                                : 'cursor-pointer comic-shadow-sm'
                              : 'cursor-not-allowed'
                        }`}
                      >
                        {/* Inner clipped face */}
                        <div className="w-full h-full rounded-[9px] overflow-hidden flex flex-col">
                          <div className="relative h-[44px] sm:h-[52px] xl:h-[60px] w-full overflow-hidden border-b-[1.5px] border-[#1d2142] shrink-0">
                            <CardArtwork artKey={card.artKey} category={cat} value={card.value} className="w-full h-full pointer-events-none" />
                            <div
                              className="absolute inset-x-0 bottom-0 h-5 pointer-events-none"
                              style={{
                                background: 'linear-gradient(180deg, rgba(15,23,42,0) 0%, rgba(15,23,42,0.78) 100%)',
                              }}
                            />
                            <div className="absolute bottom-0.5 inset-x-1 flex items-center justify-between gap-1 text-[6.5px] sm:text-[7.5px] font-extrabold text-white tracking-wide whitespace-nowrap">
                              <span>{catMeta.shortLabel}</span>
                              <span>
                                {targets.category === 'OPPONENT'
                                  ? 'ĐỐI THỦ'
                                  : targets.category === 'SHOP'
                                    ? 'SHOP'
                                    : targets.category === 'BUS_STOP'
                                      ? 'BUS'
                                      : 'MÌNH'}
                              </span>
                            </div>
                          </div>

                          <div className="p-1.5 flex-1 flex flex-col justify-between pointer-events-none">
                            <div className="font-display font-extrabold text-[10px] sm:text-[10.5px] xl:text-[11px] text-[#1d2142] leading-tight line-clamp-2">
                              {card.name}
                            </div>
                            <div className="text-[8px] sm:text-[8.5px] font-bold truncate">
                              <span className={isActiveSessionCard ? 'text-emerald-700' : catMeta.textClass}>
                                {isActiveSessionCard
                                  ? 'Đang chọn…'
                                  : targets.playable
                                    ? isTargetedCard(targets)
                                      ? 'Nhấn để chọn'
                                      : 'Nhấn để dùng'
                                    : mustDrawFirst
                                      ? 'Rút bài trước'
                                      : 'Chưa dùng được'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
          </div>

          {/* CARD DETAIL PREVIEW (hover on desktop, long-press on mobile) */}
          {activePreviewId &&
            !isSelectingCard &&
            typeof document !== 'undefined' &&
            (() => {
              const hCard = player.hand.find((c) => c.id === activePreviewId);
              if (!hCard) return null;
              const cat = hCard.category ?? (hCard.type === 'RED' ? 'ATTACK' : 'DEFENSE');
              const catMeta = CARD_CATEGORY_META[cat];
              const isTouchOpen = touchPreviewId === hCard.id;
              const hTargets = isMyTurn
                ? getValidDropTargets(game, hCard)
                : { playable: false, category: 'SELF' as const, playerIds: [], shopIds: [], nodeIds: [], canDropSelf: false };
              return createPortal(
                <>
                  {isTouchOpen && (
                    <div
                      className="fixed inset-0 z-[89] bg-[#090c1c]/28"
                      onClick={() => setTouchPreviewId(null)}
                      aria-hidden="true"
                    />
                  )}
                  <div
                    className={`${
                      isTouchOpen ? 'pointer-events-auto' : 'pointer-events-none'
                    } fixed left-2.5 right-2.5 sm:left-auto sm:right-3 bottom-[162px] sm:bottom-[154px] xl:bottom-[166px] [@media(max-height:540px)]:bottom-[136px] [@media(max-height:540px)]:left-2.5 [@media(max-height:540px)]:right-auto [@media(max-height:540px)]:w-[min(320px,calc(100vw-20px))] z-[90] sm:w-[244px] max-h-[calc(100dvh-172px)] [@media(max-height:540px)]:max-h-[calc(100dvh-146px)] overflow-y-auto rounded-2xl p-2.5 sm:p-3 border-[2.5px] shadow-2xl backdrop-blur-md text-left text-slate-900 ${catMeta.bgClass} ${catMeta.borderClass}`}
                  >
                    {isTouchOpen && (
                      <button
                        type="button"
                        onClick={() => setTouchPreviewId(null)}
                        className="absolute top-2 right-2 p-1 rounded-lg bg-white/80 hover:bg-white border border-slate-300 text-slate-700 cursor-pointer"
                        aria-label="Đóng xem thẻ"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <div className="flex sm:block [@media(max-height:540px)]:flex items-start gap-2.5 pr-6 sm:pr-0">
                      <div className="w-[68px] h-[54px] shrink-0 sm:hidden [@media(max-height:540px)]:block rounded-xl overflow-hidden border-2 border-[#1d2142]">
                        <CardArtwork artKey={hCard.artKey} category={cat} value={hCard.value} className="w-full h-full" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1 text-[9.5px] font-extrabold">
                          <span className={`px-1.5 py-0.5 rounded shrink-0 ${catMeta.badgeClass}`}>
                            {catMeta.shortLabel}
                          </span>
                          <span className="text-slate-600 truncate">{hCard.timing}</span>
                        </div>
                        <div className="hidden sm:block [@media(max-height:540px)]:hidden mt-2 h-[96px] w-full rounded-xl overflow-hidden border-2 border-[#1d2142]">
                          <CardArtwork artKey={hCard.artKey} category={cat} value={hCard.value} className="w-full h-full" />
                        </div>
                        <div className="font-display font-extrabold text-[13px] sm:text-sm text-[#1d2142] mt-1.5 sm:mt-2 [@media(max-height:540px)]:mt-1 leading-tight">
                          {hCard.name}
                        </div>
                      </div>
                    </div>
                    <p className="text-[11.5px] sm:text-[11px] text-slate-800 leading-snug mt-2 sm:mt-1">
                      {hCard.description}
                    </p>
                    {hCard.note && (
                      <div className="text-[10.5px] sm:text-[10px] font-semibold text-indigo-700 mt-1">
                        Ghi chú: {hCard.note}
                      </div>
                    )}
                    {hCard.specialReq && (
                      <div className="text-[10px] font-semibold text-rose-700 mt-1 pt-1 border-t border-slate-200">
                        {hCard.specialReq}
                      </div>
                    )}
                    {isTouchOpen && (
                      <div className="mt-2.5 pt-2 border-t border-slate-300/70 flex items-center justify-between gap-2">
                        <span className="text-[10px] font-semibold text-slate-600">
                          {hTargets.playable ? 'Chạm ra ngoài để đóng' : mustDrawFirst ? 'Cần rút bài trước' : 'Chưa dùng được'}
                        </span>
                        {hTargets.playable && (
                          <button
                            type="button"
                            onClick={() => {
                              setTouchPreviewId(null);
                              if (isTargetedCard(hTargets) && onStartCardSelection) {
                                onStartCardSelection(hCard);
                              } else {
                                onCardPlayWithTarget(hCard);
                              }
                            }}
                            className="px-3 py-1 rounded-lg bg-[#1d2142] text-amber-300 text-[11px] font-extrabold cursor-pointer whitespace-nowrap"
                          >
                            {isTargetedCard(hTargets) ? 'Chọn mục tiêu' : 'Dùng thẻ'}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </>,
                document.body
              );
            })()}

          {/* DESKTOP RIGHT DOCK: Compact Deck Pile (hidden inside mobile overlay drawer; hide-hand button removed) */}
          {!isOverlayDrawer && (
            <div className="hidden sm:flex flex-col items-end justify-center gap-1.5 shrink-0 w-[108px] md:w-[124px]">
              <div className="w-full rounded-xl cosmic-subsurface px-2.5 py-1.5 text-right leading-tight">
                <div className="flex items-center justify-end gap-1 text-[9.5px] text-indigo-300">
                  <Layers className="w-3 h-3 text-sky-300" />
                  Bộ rút / bỏ
                </div>
                <div className="font-mono-num font-bold text-xs text-white mt-0.5">
                  {game.equipmentDeck.length} <span className="text-[10px] text-indigo-300">/ {game.equipmentDiscard.length}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
