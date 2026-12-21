import {
  Ban,
  Bot,
  Check,
  Crosshair,
  Dices,
  MapPin,
  Package,
  RotateCcw,
  Shield,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import { BOARD_NODE_MAP } from '../data/boardMap';
import { CARD_CATEGORY_META } from '../data/equipmentCards';
import { ZODIAC_MAP } from '../data/zodiacs';
import { getTargetInstruction } from '../game/cardTargeting';
import { CardPlaySession, GameState } from '../types/game';
import { CardArtwork } from './CardArtwork';
import { SkillArtwork } from './SkillArtwork';
import { ZodiacAvatar } from './ZodiacAvatar';

interface CardTargetingBarProps {
  session: CardPlaySession;
  game: GameState;
  onSelectTarget: (targetId: string) => void;
  onConfirm: () => void;
  onClearTarget: () => void;
  onSkipCard: () => void;
}

const STATUS_BADGE: Record<CardPlaySession['status'], { label: string; className: string }> = {
  IDLE: { label: 'Sẵn sàng', className: 'bg-slate-600 text-white' },
  DRAGGING: { label: 'Đang kéo', className: 'bg-amber-400 text-slate-950' },
  SELECTING_TARGET: { label: 'Chọn mục tiêu', className: 'bg-sky-400 text-slate-950' },
  CONFIRMING: { label: 'Chờ xác nhận', className: 'bg-emerald-400 text-slate-950' },
  RESOLVING: { label: 'Đang thực hiện…', className: 'bg-purple-400 text-white' },
  CANCELLED: { label: 'Đã hủy', className: 'bg-rose-500 text-white' },
};

export function CardTargetingBar({
  session,
  game,
  onSelectTarget,
  onConfirm,
  onClearTarget,
  onSkipCard,
}: CardTargetingBarProps) {
  const isResolving = session.status === 'RESOLVING';
  const isSkill = Boolean(session.isSkill);
  const isNoTarget = session.targetMode === 'NONE';
  const isConfirming =
    session.status === 'CONFIRMING' && (isNoTarget || Boolean(session.selectedTargetId));
  const badge = STATUS_BADGE[session.status];
  const isRed = !isSkill && session.cardType === 'RED';

  const currentPlayer = game.players[game.currentPlayerIndex];
  const activeCard = isSkill
    ? null
    : currentPlayer?.hand.find((c) => c.id === session.cardId) ?? null;
  const skillZodiac = isSkill && session.zodiacId ? ZODIAC_MAP[session.zodiacId] : null;
  const cat = activeCard?.category ?? (isRed ? 'ATTACK' : 'DEFENSE');
  const catMeta = CARD_CATEGORY_META[cat];

  const playerOptions =
    session.targetMode === 'PLAYER'
      ? game.players.filter((p) => session.validPlayerIds.includes(p.id))
      : [];
  const shopOptions =
    session.targetMode === 'SHOP'
      ? game.shops.filter((s) => session.validShopIds.includes(s.id))
      : [];
  const nodeOptions =
    session.targetMode === 'NODE'
      ? session.validNodeIds
          .map((id) => BOARD_NODE_MAP[id])
          .filter((n): n is NonNullable<typeof n> => Boolean(n))
      : [];
  const diceOptions =
    session.targetMode === 'DICE' ? session.validDiceValues ?? [1, 2, 3, 4, 5, 6] : [];

  const totalOptions =
    playerOptions.length + shopOptions.length + nodeOptions.length + diceOptions.length;

  return (
    <aside
      className={`pointer-events-auto h-full w-full flex flex-col overflow-hidden text-white shadow-2xl border-l-[3px] backdrop-blur-xl animate-pop-in ${
        isSkill
          ? 'bg-[#211338]/74 border-purple-400/90'
          : isRed
            ? 'bg-[#241222]/74 border-rose-400/90'
            : 'bg-[#0f1f36]/74 border-sky-400/90'
      }`}
      aria-label={isSkill ? 'Khung sử dụng kỹ năng' : 'Khung sử dụng thẻ bài'}
    >
      {/* Header */}
      <div
        className={`shrink-0 px-3 py-2.5 border-b border-white/15 flex items-start justify-between gap-2 ${
          isSkill
            ? 'bg-purple-950/80'
            : isRed
              ? 'bg-rose-950/75'
              : 'bg-sky-950/75'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="p-1.5 rounded-lg bg-white/10 shrink-0">
            {isSkill ? (
              <Sparkles className="w-4 h-4 text-amber-300" />
            ) : (
              <Crosshair className="w-4 h-4 text-amber-300" />
            )}
          </span>
          <div className="min-w-0 leading-tight">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className={`text-[9.5px] font-extrabold px-1.5 py-0.5 rounded ${
                  isSkill ? 'bg-purple-600 text-white' : catMeta.badgeClass
                }`}
              >
                {isSkill ? 'KỸ NĂNG' : catMeta.shortLabel}
              </span>
              <span className={`text-[9.5px] font-extrabold px-2 py-0.5 rounded-full ${badge.className}`}>
                {isNoTarget && !isResolving ? 'Xác nhận dùng' : badge.label}
              </span>
            </div>
            <h2 className="font-display font-extrabold text-sm sm:text-base text-amber-300 mt-1 truncate">
              {session.cardName}
            </h2>
          </div>
        </div>
        <button
          type="button"
          disabled={isResolving}
          onClick={onSkipCard}
          className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40 text-white cursor-pointer shrink-0"
          title={isSkill ? 'Hủy kích hoạt kỹ năng' : 'Đóng và trả thẻ về tay'}
          aria-label={isSkill ? 'Đóng khung kỹ năng' : 'Đóng khung sử dụng thẻ'}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Card / Skill Artwork & Instruction */}
      <div className="shrink-0 px-3 py-2.5 border-b border-white/10 flex gap-2.5 items-start bg-black/15">
        {skillZodiac ? (
          <div className="w-[72px] h-[54px] rounded-xl overflow-hidden border-2 border-purple-300/70 shrink-0">
            <SkillArtwork zodiac={skillZodiac} size="sm" className="w-full h-full" />
          </div>
        ) : (
          activeCard && (
            <div className="w-[72px] h-[54px] rounded-xl overflow-hidden border-2 border-white/25 shrink-0">
              <CardArtwork
                artKey={activeCard.artKey}
                category={cat}
                value={activeCard.value}
                className="w-full h-full"
              />
            </div>
          )
        )}
        <div className="min-w-0 flex-1 leading-snug">
          <div className="text-[11px] font-bold text-amber-200">
            {getTargetInstruction(session)}
          </div>
          {(activeCard?.description || session.description) && (
            <p className="text-[10.5px] text-indigo-100/85 mt-1 line-clamp-3">
              {activeCard?.description ?? session.description}
            </p>
          )}
        </div>
      </div>

      {/* Selectable Options List */}
      <div className="flex-1 min-h-0 flex flex-col px-3 py-2 overflow-hidden">
        {!isNoTarget && (
          <div className="shrink-0 flex items-center justify-between text-[10.5px] font-extrabold text-indigo-200 mb-1.5">
            <span>
              {session.targetMode === 'PLAYER'
                ? 'Chọn người chơi'
                : session.targetMode === 'SHOP'
                  ? 'Chọn cửa hàng (Shop)'
                  : session.targetMode === 'DICE'
                    ? 'Chọn mặt xí ngầu'
                    : 'Chọn vị trí trên bàn cờ'}
            </span>
            <span className="tabular-nums text-amber-300">{totalOptions} lựa chọn</span>
          </div>
        )}

        <div className="flex-1 min-h-0 overflow-y-auto slim-scroll space-y-1.5 pr-0.5">
          {/* Player Options */}
          {playerOptions.map((p) => {
            const z = ZODIAC_MAP[p.zodiacId];
            const selected = session.selectedTargetId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                disabled={isResolving}
                onClick={() => onSelectTarget(p.id)}
                className={`w-full text-left rounded-xl p-2 border-2 flex items-center gap-2 transition-all cursor-pointer ${
                  selected
                    ? 'bg-emerald-400 text-slate-950 border-white shadow-lg'
                    : 'bg-white/8 hover:bg-white/15 text-white border-white/15'
                }`}
              >
                <ZodiacAvatar zodiacId={p.zodiacId} size="sm" ringColor={p.pawnColor} />
                <div className="min-w-0 flex-1 leading-tight">
                  <div className="font-bold text-xs flex items-center gap-1 min-w-0">
                    <span className="truncate">{p.name}</span>
                    {p.isBot && <Bot className="w-3 h-3 shrink-0 opacity-75" />}
                  </div>
                  <div
                    className={`text-[10px] mt-0.5 flex items-center gap-2 tabular-nums ${
                      selected ? 'text-slate-900 font-semibold' : 'text-indigo-200/85'
                    }`}
                  >
                    <span>{z.name}</span>
                    <span className="inline-flex items-center gap-0.5">
                      <Package className="w-2.5 h-2.5" />
                      {p.crates}
                    </span>
                    <span>{p.hand.length} bài</span>
                  </div>
                </div>
                {selected && <Check className="w-4 h-4 shrink-0 text-slate-950" />}
              </button>
            );
          })}

          {/* Shop Options */}
          {shopOptions.map((shop) => {
            const selected = session.selectedTargetId === shop.id;
            return (
              <button
                key={shop.id}
                type="button"
                disabled={isResolving}
                onClick={() => onSelectTarget(shop.id)}
                className={`w-full text-left rounded-xl p-2 border-2 flex items-center gap-2 transition-all cursor-pointer ${
                  selected
                    ? 'bg-emerald-400 text-slate-950 border-white shadow-lg'
                    : 'bg-white/8 hover:bg-white/15 text-white border-white/15'
                }`}
              >
                <div
                  className="w-8 h-8 rounded-lg border border-black/30 flex items-center justify-center shrink-0"
                  style={{ backgroundColor: shop.accentColor }}
                >
                  <Store className="w-4 h-4 text-slate-950" />
                </div>
                <div className="min-w-0 flex-1 leading-tight">
                  <div className="font-bold text-xs truncate">{shop.name}</div>
                  <div
                    className={`text-[10px] mt-0.5 flex items-center gap-1.5 tabular-nums ${
                      selected ? 'text-slate-900 font-semibold' : 'text-indigo-200/85'
                    }`}
                  >
                    <span>{shop.category}</span>
                    <span>·</span>
                    <span>{shop.crates > 0 ? `Còn ${shop.crates} thùng` : 'Hết hàng'}</span>
                    {shop.protectedOnce && <Shield className="w-3 h-3 text-sky-300" />}
                  </div>
                </div>
                {selected && <Check className="w-4 h-4 shrink-0 text-slate-950" />}
              </button>
            );
          })}

          {/* Node / Bus Stop Options */}
          {nodeOptions.map((node) => {
            const selected = session.selectedTargetId === node.id;
            return (
              <button
                key={node.id}
                type="button"
                disabled={isResolving}
                onClick={() => onSelectTarget(node.id)}
                className={`w-full text-left rounded-xl p-2 border-2 flex items-center gap-2 transition-all cursor-pointer ${
                  selected
                    ? 'bg-emerald-400 text-slate-950 border-white shadow-lg'
                    : 'bg-white/8 hover:bg-white/15 text-white border-white/15'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                    selected ? 'bg-slate-950/15' : 'bg-amber-400/20 border border-amber-300/40'
                  }`}
                >
                  <MapPin className={`w-4 h-4 ${selected ? 'text-slate-950' : 'text-amber-300'}`} />
                </div>
                <div className="min-w-0 flex-1 leading-tight">
                  <div className="font-bold text-xs truncate">{node.label}</div>
                  <div
                    className={`text-[10px] mt-0.5 truncate ${
                      selected ? 'text-slate-900/90' : 'text-indigo-200/80'
                    }`}
                  >
                    {node.description}
                  </div>
                </div>
                {selected && <Check className="w-4 h-4 shrink-0 text-slate-950" />}
              </button>
            );
          })}

          {/* Dice Options (e.g. Xí ngầu hoàn hảo) */}
          {diceOptions.length > 0 && (
            <div className="grid grid-cols-3 gap-2 pt-1">
              {diceOptions.map((val) => {
                const selected = session.selectedTargetId === String(val);
                return (
                  <button
                    key={val}
                    type="button"
                    disabled={isResolving}
                    onClick={() => onSelectTarget(String(val))}
                    className={`rounded-xl py-3 border-2 flex flex-col items-center justify-center gap-1 font-display font-extrabold transition-all cursor-pointer ${
                      selected
                        ? 'bg-emerald-400 text-slate-950 border-white shadow-lg scale-[1.03]'
                        : 'bg-white/10 hover:bg-white/20 text-white border-white/15'
                    }`}
                  >
                    <Dices className={`w-4 h-4 ${selected ? 'text-slate-950' : 'text-amber-300'}`} />
                    <span className="text-lg leading-none">{val}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Non-targeted skill/card confirmation details */}
          {isNoTarget && (
            <div className="rounded-xl bg-white/8 border border-white/15 p-3 space-y-2">
              <div className="text-xs font-extrabold text-amber-300">
                {skillZodiac ? skillZodiac.name : session.cardName}
              </div>
              <p className="text-xs text-indigo-100/95 leading-relaxed">
                {session.description}
              </p>
              {skillZodiac?.skillNote && (
                <div className="text-[11px] text-amber-200/90 bg-amber-400/10 border border-amber-300/25 rounded-lg px-2.5 py-1.5">
                  <strong>Ghi chú:</strong> {skillZodiac.skillNote}
                </div>
              )}
              <div className="text-[10.5px] text-purple-200/85">
                Thời điểm: <strong>{session.condition}</strong>
              </div>
            </div>
          )}

          {!isNoTarget && totalOptions === 0 && (
            <div className="py-4 text-center text-xs text-indigo-200/75 italic">
              Nhấn trực tiếp vào mục tiêu phát sáng trên bàn cờ.
            </div>
          )}
        </div>
      </div>

      {/* Footer: Selected Preview & Action Controls */}
      <div className="shrink-0 px-3 py-2.5 border-t border-white/15 bg-black/25 space-y-2">
        <div className="text-[11px] leading-tight min-h-[16px]">
          {isNoTarget ? (
            <span className="text-emerald-300 font-semibold">
              {isSkill ? 'Kỹ năng chỉ dùng được 1 lần trước khi hồi phục.' : 'Sẵn sàng sử dụng.'}
            </span>
          ) : session.selectedTargetLabel ? (
            <div className="truncate">
              <span className="text-emerald-300 font-bold">Đã chọn: </span>
              <span className="font-extrabold text-white">{session.selectedTargetLabel}</span>
            </div>
          ) : (
            <span className="text-indigo-200/70 italic">
              Chưa chọn mục tiêu · Chạm ô ở trên hoặc trên bản đồ.
            </span>
          )}
        </div>

        <button
          type="button"
          disabled={!isConfirming || isResolving}
          onClick={onConfirm}
          className="comic-btn w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-extrabold text-xs border-2 border-[#0d1022] cursor-pointer"
        >
          <Check className="w-4 h-4" />
          XÁC NHẬN SỬ DỤNG
        </button>

        {isNoTarget ? (
          <button
            type="button"
            disabled={isResolving}
            onClick={onSkipCard}
            className="comic-btn w-full flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl bg-rose-500/25 hover:bg-rose-500/45 disabled:opacity-35 disabled:cursor-not-allowed text-rose-100 font-bold text-[11px] border border-rose-300/50 cursor-pointer whitespace-nowrap"
          >
            <Ban className="w-3.5 h-3.5" />
            KHÔNG DÙNG
          </button>
        ) : (
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              disabled={!isConfirming || isResolving}
              onClick={onClearTarget}
              className="comic-btn flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl bg-sky-500/25 hover:bg-sky-500/40 disabled:opacity-35 disabled:cursor-not-allowed text-sky-100 font-bold text-[11px] border border-sky-300/50 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              HỦY CHỌN
            </button>

            <button
              type="button"
              disabled={isResolving}
              onClick={onSkipCard}
              className="comic-btn flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl bg-rose-500/25 hover:bg-rose-500/45 disabled:opacity-35 disabled:cursor-not-allowed text-rose-100 font-bold text-[11px] border border-rose-300/50 cursor-pointer whitespace-nowrap"
            >
              <Ban className="w-3.5 h-3.5" />
              KHÔNG DÙNG
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
