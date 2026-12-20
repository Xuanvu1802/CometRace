import { Flame, RotateCcw, Shield, Trophy, X } from 'lucide-react';
import { BOARD_NODE_MAP } from '../data/boardMap';
import { ZODIAC_MAP } from '../data/zodiacs';
import { getRankedPlayers } from '../game/engine';
import { GameState } from '../types/game';
import { ZodiacAvatar } from './ZodiacAvatar';

interface ModalsOverlayProps {
  game: GameState;
  confirmExit: boolean;
  confirmRestart: boolean;
  localPlayerUid?: string | null;
  isRoomHost?: boolean;
  onSelectTarget: (value: string | null) => void;
  onResolveReaction: (cardId: string | null) => void;
  onDismissComet: () => void;
  onStartTiebreaker: () => void;
  onPlayAgain: () => void;
  onExitToMenu: () => void;
  onCancelConfirm: () => void;
}

const COMET_CARD_ART = '/src/assets/images/comet_meteor_card_1797656087124.jpg';

const CONFETTI_COLORS = ['#fbbf24', '#ef4444', '#38bdf8', '#2dd4bf', '#ec4899', '#a78bfa'];

export function ModalsOverlay({
  game,
  confirmExit,
  confirmRestart,
  localPlayerUid,
  isRoomHost,
  onSelectTarget,
  onResolveReaction,
  onDismissComet,
  onStartTiebreaker,
  onPlayAgain,
  onExitToMenu,
  onCancelConfirm,
}: ModalsOverlayProps) {
  const currentPlayer = game.players[game.currentPlayerIndex];
  const isOnline = Boolean(localPlayerUid);
  const canActAsCurrent = !isOnline || currentPlayer.uid === localPlayerUid;

  // 1. Reaction Defense Modal (Thẻ Xanh phản ứng)
  if (game.pendingReaction) {
    const r = game.pendingReaction;
    const defender = game.players.find((p) => p.id === r.defenderPlayerId);
    if (defender) {
      const canDefend = !isOnline || defender.uid === localPlayerUid;
      if (defender.isBot || !canDefend) {
        return (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 pointer-events-none">
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#1a2244]/95 border-2 border-sky-400 text-sky-100 text-xs font-bold shadow-2xl">
              <Shield className="w-4 h-4 text-sky-300 animate-pulse" />
              <span>{defender.name} đang cân nhắc dùng thẻ xanh phòng thủ…</span>
            </div>
          </div>
        );
      }
      const cards = defender.hand.filter((c) => r.matchingCardIds.includes(c.id));
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-md bg-[#212649] text-white rounded-3xl border-[3px] border-sky-400 comic-shadow p-6 animate-pop-in">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2.5 rounded-2xl bg-sky-400/20 text-sky-300 border border-sky-400/40">
                <Shield className="w-6 h-6" />
              </div>
              <div>
                <div className="text-xs font-bold text-sky-300">Phản ứng thẻ xanh</div>
                <h3 className="font-display font-extrabold text-xl leading-tight">{r.title}</h3>
              </div>
            </div>
            <p className="text-sm text-indigo-100/90 mb-4">{r.description}</p>

            <div className="space-y-2 mb-4">
              {cards.map((card) => (
                <button
                  key={card.id}
                  onClick={() => onResolveReaction(card.id)}
                  className="comic-btn comic-shadow-sm w-full p-3 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold text-sm border-2 border-[#12152c] text-left cursor-pointer"
                >
                  <div>Dùng thẻ: {card.name}</div>
                  <div className="text-xs font-medium text-slate-800 mt-0.5">{card.description}</div>
                </button>
              ))}
            </div>

            <button
              onClick={() => onResolveReaction(null)}
              className="comic-btn w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-indigo-100 font-bold text-sm border border-white/20 cursor-pointer"
            >
              Không dùng thẻ (chịu mất thùng)
            </button>
          </div>
        </div>
      );
    }
  }

  // 2. Comet Strike Dramatic Reveal
  if (game.activeCometReveal) {
    const rev = game.activeCometReveal;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
        <div className="w-full max-w-md bg-[#1f1b38] text-white rounded-3xl border-[3px] border-amber-400 comic-shadow overflow-hidden animate-pop-in">
          <div className="relative h-56 w-full overflow-hidden border-b-[3px] border-[#12152c]">
            <img
              src={COMET_CARD_ART}
              alt="Sao chổi lao xuống Shop"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div
              className="absolute inset-0"
              style={{
                background: 'linear-gradient(180deg, transparent 20%, rgba(31,27,56,0.96) 100%)',
              }}
            />
            <div className="absolute bottom-3 inset-x-5">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
                <Flame className="w-4 h-4" />
                SỰ KIỆN SAO CHỔI
              </div>
              <h3 className="font-display font-extrabold text-2xl text-white leading-tight">
                {rev.shopName}
              </h3>
            </div>
          </div>

          <div className="p-5 space-y-3">
            <p className="text-sm text-amber-100/90 italic">{rev.card.flavor}</p>

            {rev.wasProtectedByCard ? (
              <div className="p-3.5 rounded-xl bg-sky-500/20 border border-sky-400/50 text-sky-100 text-sm font-semibold">
                Mái vòm bảo vệ đã chặn đứng thiên thạch! {rev.shopName} vẫn an toàn.
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-rose-500/20 border border-rose-400/50 text-rose-100 text-sm space-y-1">
                <div className="font-bold">Shop đã bị phá hủy vĩnh viễn!</div>
                <div className="tabular-nums">
                  Số thùng đồ trong Shop bị loại bỏ: <strong>{rev.cratesDestroyed}</strong>
                </div>
                {rev.affectedPlayers.length > 0 && (
                  <div className="pt-1 border-t border-rose-300/20 text-xs space-y-0.5">
                    {rev.affectedPlayers.map((ap) => (
                      <div key={ap.playerId}>
                        • {ap.name}:{' '}
                        {ap.blocked
                          ? 'Được khiên/thẻ xanh bảo vệ!'
                          : ap.lostCrate
                            ? 'Mất 1 thùng đồ!'
                            : 'Không có thùng đồ để mất.'}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {canActAsCurrent || (currentPlayer.isBot && isRoomHost) ? (
              <button
                onClick={onDismissComet}
                className="comic-btn comic-shadow-sm w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm border-2 border-[#12152c] cursor-pointer"
              >
                {rev.remainingQueueCount > 0
                  ? `Tiếp tục (còn ${rev.remainingQueueCount} lá Sao Chổi)`
                  : 'Xác nhận tiếp tục'}
              </button>
            ) : (
              <div className="w-full py-2.5 rounded-xl bg-white/10 text-center text-xs font-bold text-indigo-100">
                Đang chờ {currentPlayer.name} xác nhận…
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 3. Pending Selection Modal (Bus Stop, Discard, Player/Shop target)
  if (game.pendingSelection) {
    if (currentPlayer.isBot) {
      return null;
    }
    if (!canActAsCurrent) {
      return (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 pointer-events-none">
          <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#1a2244]/95 border-2 border-amber-400 text-amber-100 text-xs font-bold shadow-2xl">
            <span>{currentPlayer.name} đang chọn mục tiêu…</span>
          </div>
        </div>
      );
    }
    const sel = game.pendingSelection;
    const isRequired = sel.kind === 'DISCARD_EXCESS' || sel.kind === 'DISCARD_ONE';
    const isDiscard = sel.kind === 'DISCARD_EXCESS' || sel.kind === 'DISCARD_ONE';

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/72 backdrop-blur-sm">
        <div className="w-full max-w-lg bg-[#fffaf0] text-slate-900 rounded-3xl border-[3px] border-[#1d2142] comic-shadow overflow-hidden animate-pop-in">
          <div className="px-5 py-4 bg-amber-300 border-b-[3px] border-[#1d2142] flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display font-extrabold text-xl text-[#1d2142] leading-tight">
                {sel.title}
              </h3>
              <p className="text-xs text-slate-800 mt-0.5">{sel.subtitle}</p>
            </div>
            {!isRequired && (
              <button
                onClick={() => onSelectTarget(null)}
                className="p-1.5 rounded-lg bg-white/80 hover:bg-white border-2 border-[#1d2142] cursor-pointer"
                aria-label="Bỏ qua"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="p-5 max-h-[60vh] overflow-y-auto slim-scroll space-y-2">
            {/* Dice Value Picker (Cự Giải Nam - Xí ngầu hoàn hảo) */}
            {sel.kind === 'CHOOSE_DICE_VALUE' && (
              <div className="grid grid-cols-3 gap-2.5 py-1">
                {(sel.validDiceValues ?? [1, 2, 3, 4, 5, 6]).map((val) => (
                  <button
                    key={val}
                    onClick={() => onSelectTarget(String(val))}
                    className="comic-btn comic-shadow-sm py-4 rounded-2xl bg-amber-100 hover:bg-amber-300 border-2 border-[#1d2142] font-display font-extrabold text-2xl text-[#1d2142] cursor-pointer"
                  >
                    {val}
                  </button>
                ))}
              </div>
            )}

            {/* Node / Bus Stop / Push Direction choices */}
            {sel.validNodeIds &&
              sel.validNodeIds.map((nid) => {
                const node = BOARD_NODE_MAP[nid];
                const btnLabel =
                  sel.kind === 'TARGET_DIRECTION_PUSH_2'
                    ? 'Đẩy tới ô này'
                    : sel.kind === 'BUS_STOP_FOR_PLAYER'
                      ? 'Đưa tới trạm này'
                      : 'Đi tới trạm này';
                return (
                  <button
                    key={nid}
                    onClick={() => onSelectTarget(nid)}
                    className="comic-btn w-full flex items-center justify-between p-3 rounded-xl bg-sky-50 hover:bg-sky-100 border-2 border-sky-400 text-left cursor-pointer"
                  >
                    <span className="font-bold text-slate-900">{node?.label ?? nid}</span>
                    <span className="text-xs font-bold text-sky-700">{btnLabel}</span>
                  </button>
                );
              })}

            {/* Discard choices */}
            {isDiscard &&
              currentPlayer.hand.map((card) => (
                <button
                  key={card.id}
                  onClick={() => onSelectTarget(card.id)}
                  className={`comic-btn w-full p-3 rounded-xl border-2 text-left cursor-pointer ${
                    card.type === 'RED'
                      ? 'bg-rose-50 hover:bg-rose-100 border-rose-400'
                      : 'bg-sky-50 hover:bg-sky-100 border-sky-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-slate-900">{card.name}</span>
                    <span className="text-[11px] font-bold text-slate-600">
                      {card.type === 'RED' ? 'Thẻ Đỏ' : 'Thẻ Xanh'} · Bỏ
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">{card.description}</div>
                </button>
              ))}

            {/* Player targets */}
            {sel.validPlayerIds &&
              sel.validPlayerIds.map((pid) => {
                const target = game.players.find((p) => p.id === pid);
                if (!target) return null;
                const z = ZODIAC_MAP[target.zodiacId];
                return (
                  <button
                    key={pid}
                    onClick={() => onSelectTarget(pid)}
                    className="comic-btn w-full flex items-center gap-3 p-3 rounded-xl bg-amber-50 hover:bg-amber-100 border-2 border-amber-400 text-left cursor-pointer"
                  >
                    <ZodiacAvatar zodiacId={target.zodiacId} size="sm" ringColor={target.pawnColor} />
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-slate-900">{target.name}</div>
                      <div className="text-xs text-slate-600">
                        {z.name} · {target.crates} thùng đồ · {BOARD_NODE_MAP[target.nodeId]?.label}
                      </div>
                    </div>
                    <span className="text-xs font-extrabold text-amber-700">Chọn</span>
                  </button>
                );
              })}

            {/* Shop targets */}
            {sel.validShopIds &&
              sel.validShopIds.map((sid) => {
                const shop = game.shops.find((s) => s.id === sid);
                if (!shop) return null;
                return (
                  <button
                    key={sid}
                    onClick={() => onSelectTarget(sid)}
                    className="comic-btn w-full flex items-center justify-between p-3 rounded-xl bg-orange-50 hover:bg-orange-100 border-2 border-orange-400 text-left cursor-pointer"
                  >
                    <div>
                      <div className="font-bold text-slate-900">{shop.name}</div>
                      <div className="text-xs text-slate-600 tabular-nums">
                        {shop.category} · Hiện còn {shop.crates} thùng
                        {shop.protectedOnce ? ' · Đã có khiên' : ''}
                      </div>
                    </div>
                    <span className="text-xs font-extrabold text-orange-700">Chọn Shop</span>
                  </button>
                );
              })}

            {!isRequired && (
              <button
                onClick={() => onSelectTarget(null)}
                className="w-full py-2.5 mt-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-sm cursor-pointer"
              >
                Bỏ qua
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 4. Tiebreaker Intro Modal
  if (game.phase === 'TIEBREAKER_INTRO') {
    const contenders = game.players.filter((p) => !p.eliminatedInTiebreaker);
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
        <div className="w-full max-w-md bg-[#212649] text-white rounded-3xl border-[3px] border-amber-400 comic-shadow p-6 text-center animate-pop-in space-y-4">
          <Trophy className="w-12 h-12 text-amber-300 mx-auto" />
          <h3 className="font-display font-extrabold text-3xl text-amber-300">
            Hòa Điểm — Phân Thắng Bại!
          </h3>
          <p className="text-sm text-indigo-100">
            Các tay đua đồng hạng nhất ({contenders[0]?.crates ?? 0} thùng) sẽ bước vào hiệp quyết định.
            Bộ bài Sao Chổi đã được xáo lại. Hãy chọn 1 Shop hợp lệ để đặt{' '}
            <strong>1 thùng đồ vàng duy nhất</strong> — ai lấy được trước sẽ vô địch!
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {contenders.map((c) => (
              <div
                key={c.id}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/10 text-sm font-bold"
              >
                <ZodiacAvatar zodiacId={c.zodiacId} size="xs" ringColor={c.pawnColor} />
                {c.name}
              </div>
            ))}
          </div>
          {!isOnline || isRoomHost ? (
            <button
              onClick={onStartTiebreaker}
              className="comic-btn comic-shadow-sm w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-base border-2 border-[#12152c] cursor-pointer"
            >
              Chọn Shop đặt thùng vàng
            </button>
          ) : (
            <div className="py-2.5 rounded-xl bg-white/10 text-xs font-bold text-indigo-100">
              Đang chờ chủ phòng bắt đầu hiệp phân thắng bại…
            </div>
          )}
        </div>
      </div>
    );
  }

  // 5. Victory / Game Over Modal
  if (game.phase === 'GAME_OVER') {
    const ranked = getRankedPlayers(game);
    const champion = ranked[0];
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-hidden">
        {/* Confetti */}
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          {Array.from({ length: 28 }).map((_, i) => (
            <div
              key={i}
              className="animate-confetti absolute -top-4 w-3 h-3 rounded-sm"
              style={{
                left: `${(i * 3.7) % 100}%`,
                backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                animationDuration: `${2.8 + (i % 5) * 0.45}s`,
                animationDelay: `${(i % 7) * 0.18}s`,
              }}
            />
          ))}
        </div>

        <div className="relative z-10 w-full max-w-xl bg-[#212649] text-white rounded-3xl border-[3px] border-amber-400 comic-shadow overflow-hidden animate-pop-in">
          <div className="p-6 text-center bg-gradient-to-b from-amber-400/25 to-transparent border-b border-white/10">
            <Trophy className="w-12 h-12 text-amber-300 mx-auto mb-2" />
            <div className="text-xs font-bold text-amber-200 tracking-wide">
              Kết quả cuối cùng · {game.round} vòng đấu
            </div>
            <h2 className="font-display font-extrabold text-3xl md:text-4xl text-white mt-1">
              {champion?.name} Chiến Thắng!
            </h2>
            <div className="text-sm text-indigo-100 mt-1 tabular-nums">
              Tổng thùng đồ bị phá hủy bởi Sao Chổi & ô sự kiện: {game.destroyedCratesTotal}
            </div>
          </div>

          <div className="p-5 max-h-[45vh] overflow-y-auto slim-scroll space-y-2.5">
            {ranked.map((p, idx) => {
              const z = ZODIAC_MAP[p.zodiacId];
              return (
                <div
                  key={p.id}
                  className={`flex items-center gap-3 p-3 rounded-2xl border-2 ${
                    idx === 0
                      ? 'bg-amber-400/20 border-amber-400'
                      : 'bg-[#191d3b] border-white/10'
                  }`}
                >
                  <div className="w-8 font-display font-extrabold text-xl text-amber-300 text-center tabular-nums">
                    #{idx + 1}
                  </div>
                  <ZodiacAvatar zodiacId={p.zodiacId} size="sm" ringColor={p.pawnColor} />
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-sm text-white truncate">
                      {p.name} ({z.name})
                    </div>
                    <div className="text-[11px] text-indigo-200/80 tabular-nums">
                      Nhặt: {p.stats.cratesCollected} · Cướp: {p.stats.cratesStolen} · Đẩy: {p.stats.pushesPerformed} · Thẻ: {p.stats.cardsPlayed}
                    </div>
                  </div>
                  <div className="font-mono-num font-bold text-xl text-amber-300 shrink-0">
                    {p.crates}
                    <span className="text-xs font-medium text-indigo-200 ml-1">thùng</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-5 pt-2 flex flex-wrap gap-3">
            <button
              onClick={onPlayAgain}
              className="comic-btn comic-shadow-sm flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm border-2 border-[#12152c] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              {isOnline ? 'Về phòng chơi online' : 'Chơi lại'}
            </button>
            <button
              onClick={onExitToMenu}
              className="comic-btn flex-1 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-sm border border-white/20 cursor-pointer"
            >
              Về màn hình chính
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 6. Confirm Exit / Restart Dialog
  if (confirmExit || confirmRestart) {
    const isRestart = confirmRestart;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
        <div className="w-full max-w-sm bg-[#212649] text-white rounded-3xl border-[3px] border-[#12152c] comic-shadow p-6 text-center space-y-4 animate-pop-in">
          <h3 className="font-display font-extrabold text-2xl text-amber-300">
            {isRestart ? 'Bắt đầu ván mới?' : 'Thoát về màn hình chính?'}
          </h3>
          <p className="text-sm text-indigo-100/90">
            {isRestart
              ? 'Tiến trình ván hiện tại sẽ bị xóa để thiết lập trận đấu mới.'
              : 'Ván chơi hiện tại vẫn được tự động lưu. Bạn có thể bấm Tiếp tục trò chơi bất cứ lúc nào.'}
          </p>
          <div className="flex gap-3">
            <button
              onClick={onCancelConfirm}
              className="comic-btn flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-sm border border-white/20 cursor-pointer"
            >
              Hủy
            </button>
            <button
              onClick={isRestart ? onPlayAgain : onExitToMenu}
              className={`comic-btn comic-shadow-sm flex-1 py-2.5 rounded-xl font-extrabold text-sm border-2 border-[#12152c] cursor-pointer ${
                isRestart
                  ? 'bg-rose-500 hover:bg-rose-400 text-white'
                  : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
              }`}
            >
              Xác nhận
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
