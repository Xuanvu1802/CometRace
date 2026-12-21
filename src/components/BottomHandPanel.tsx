import {
  Dices,
  Eye,
  EyeOff,
  Hand,
  Sparkles,
  StepForward,
} from 'lucide-react';
import { CARD_CATEGORY_META } from '../data/equipmentCards';
import { ZODIAC_MAP } from '../data/zodiacs';
import { getValidDropTargets } from '../game/engine';
import { EquipmentCardDef, GameState } from '../types/game';
import { CardArtwork } from './CardArtwork';
import { ZodiacAvatar } from './ZodiacAvatar';

interface BottomHandPanelProps {
  game: GameState;
  handRevealed: boolean;
  onToggleReveal: () => void;
  onDrawCard: () => void;
  onRollDice: () => void;
  onUseSkill: () => void;
  onEndTurn: () => void;
  onPlayCard: (card: EquipmentCardDef) => void;
}


export function BottomHandPanel({
  game,
  handRevealed,
  onToggleReveal,
  onDrawCard,
  onRollDice,
  onUseSkill,
  onEndTurn,
  onPlayCard,
}: BottomHandPanelProps) {
  const player = game.players[game.currentPlayerIndex];
  const zodiac = ZODIAC_MAP[player.zodiacId];
  const isBlocked = Boolean(
    game.pendingSelection || game.pendingReaction || game.activeCometReveal || game.phase === 'GAME_OVER'
  );

  const canDraw = game.phase === 'DRAW' && !player.hasDrawnThisTurn && !isBlocked;
  const canRoll = (game.phase === 'ROLL' || game.shopBoomRollPending) && !isBlocked && !game.isDiceRolling;
  const canUseSkill =
    !player.skillUsed &&
    player.hasDrawnThisTurn &&
    game.phase !== 'DRAW' &&
    game.phase !== 'GAME_OVER' &&
    (zodiac.skillTiming === 'ANYTIME' || game.phase !== 'COMET_PHASE') &&
    !isBlocked;
  const canEndTurn = game.phase === 'ACTION' && !game.shopBoomRollPending && !isBlocked;

  return (
    <section className="rounded-2xl bg-[#212649] border-[2.5px] border-[#12152c] comic-shadow p-3.5 md:p-4 flex flex-col gap-3">
      {/* Top Row: Active player summary + required quick action buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
        <div className="flex items-center gap-3 min-w-0">
          <ZodiacAvatar zodiacId={player.zodiacId} size="sm" ringColor={player.pawnColor} />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-display font-extrabold text-base md:text-lg text-white truncate">
                Tay bài: {player.name}
              </span>
              <span className="text-xs text-indigo-300 tabular-nums shrink-0">
                {player.hand.length}/6 thẻ
              </span>
            </div>
            <div className="text-xs text-indigo-200/85 truncate">
              Kỹ năng <strong className="text-amber-200">{zodiac.skillName}</strong>:{' '}
              {zodiac.skillDescription}
            </div>
          </div>
        </div>

        {/* 4 Required Quick Controls + Privacy Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onToggleReveal}
            className="comic-btn flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-indigo-100 text-xs font-bold border border-white/15 cursor-pointer whitespace-nowrap"
          >
            {handRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {handRevealed ? 'Che bài' : 'Mở bài'}
          </button>

          <button
            disabled={!canDraw}
            onClick={onDrawCard}
            className="comic-btn comic-shadow-sm flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-extrabold text-xs border-2 border-[#12152c] cursor-pointer whitespace-nowrap"
          >
            <Hand className="w-3.5 h-3.5" />
            RÚT BÀI
          </button>

          <button
            disabled={!canRoll}
            onClick={onRollDice}
            className="comic-btn comic-shadow-sm flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-extrabold text-xs border-2 border-[#12152c] cursor-pointer whitespace-nowrap"
          >
            <Dices className="w-3.5 h-3.5" />
            GIEO XÚC XẮC
          </button>

          <button
            disabled={!canUseSkill}
            onClick={onUseSkill}
            className="comic-btn comic-shadow-sm flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-400 hover:bg-purple-300 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-extrabold text-xs border-2 border-[#12152c] cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {player.skillUsed ? 'ĐÃ DÙNG KỸ NĂNG' : 'SỬ DỤNG KỸ NĂNG'}
          </button>

          <button
            disabled={!canEndTurn}
            onClick={onEndTurn}
            className="comic-btn comic-shadow-sm flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-400 hover:bg-indigo-300 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-extrabold text-xs border-2 border-[#12152c] cursor-pointer whitespace-nowrap"
          >
            <StepForward className="w-3.5 h-3.5" />
            KẾT THÚC LƯỢT
          </button>
        </div>
      </div>

      {/* Hand Area */}
      {!handRevealed ? (
        <div className="py-7 px-4 rounded-xl bg-[#181c3a] border-2 border-dashed border-white/20 flex flex-col items-center justify-center text-center gap-2.5">
          <div className="text-sm font-bold text-indigo-100">
            Bài của {player.name} đang được che để tránh người chơi khác nhìn trộm
          </div>
          <button
            onClick={onToggleReveal}
            className="comic-btn comic-shadow-sm flex items-center gap-2 px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm border-2 border-[#12152c] cursor-pointer"
          >
            <Eye className="w-4 h-4" />
            Tôi là {player.name} — Mở xem bài
          </button>
        </div>
      ) : player.hand.length === 0 ? (
        <div className="py-6 text-center text-sm text-indigo-200/75">
          Chưa có thẻ trang bị nào trên tay. Hãy rút bài ở đầu lượt!
        </div>
      ) : (
        <div className="flex gap-3 overflow-x-auto slim-scroll pb-1.5 pt-0.5">
          {player.hand.map((card) => {
            const cat = card.category ?? (card.type === 'RED' ? 'ATTACK' : 'DEFENSE');
            const catMeta = CARD_CATEGORY_META[cat];
            const playable = getValidDropTargets(game, card).playable;

            return (
              <button
                key={card.id}
                onClick={() => onPlayCard(card)}
                disabled={!playable}
                className={`group relative w-[186px] min-w-[186px] rounded-2xl overflow-hidden border-[2.5px] text-left flex flex-col transition-all text-slate-900 ${catMeta.bgClass} ${catMeta.borderClass} ${
                  playable
                    ? 'hover:-translate-y-1.5 comic-shadow-sm cursor-pointer'
                    : 'opacity-55 cursor-not-allowed'
                }`}
              >
                {/* Illustrated header strip */}
                <div className="relative h-24 w-full overflow-hidden border-b-2 border-[#1d2142]">
                  <CardArtwork artKey={card.artKey} category={cat} value={card.value} className="w-full h-full group-hover:scale-105 transition-transform duration-200" />
                  <div
                    className="absolute inset-x-0 bottom-0 h-7 pointer-events-none"
                    style={{
                      background: 'linear-gradient(180deg, rgba(15,23,42,0) 0%, rgba(15,23,42,0.82) 100%)',
                    }}
                  />
                  <div className="absolute bottom-1.5 inset-x-2.5 flex items-center justify-between gap-1">
                    <span className="text-[9.5px] font-extrabold tracking-wide text-white">
                      {catMeta.shortLabel} · {card.timing}
                    </span>
                  </div>
                </div>

                {/* Card Copy */}
                <div className="p-2.5 flex-1 flex flex-col justify-between gap-1.5">
                  <div>
                    <div className="font-display font-extrabold text-sm text-[#1d2142] leading-tight">
                      {card.name}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-700 leading-snug">
                      {card.description}
                    </p>
                    {card.note && (
                      <p className="mt-0.5 text-[10px] font-semibold text-indigo-700 leading-snug">
                        {card.note}
                      </p>
                    )}
                  </div>

                  <div className="pt-1.5 border-t border-slate-200 flex items-center justify-between text-[10px] font-bold">
                    <span className={catMeta.textClass}>
                      {playable ? 'Nhấn để sử dụng' : 'Chưa đủ điều kiện'}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
