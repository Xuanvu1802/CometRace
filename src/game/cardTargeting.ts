import { BOARD_NODE_MAP, BOARD_NODES } from '../data/boardMap';
import { ZODIAC_MAP } from '../data/zodiacs';
import {
  CardPlaySession,
  CardTargetCategory,
  CardTargetMode,
  EquipmentCardDef,
  GameState,
  PlayerState,
} from '../types/game';
import { getValidDropTargets, ValidCardDropTargets, ValidSkillTargets } from './engine';

export interface CardInitiationCheck {
  ok: boolean;
  reason?: string;
  targets: ValidCardDropTargets;
}

export function getCardTargetMode(category: CardTargetCategory): CardTargetMode {
  switch (category) {
    case 'OPPONENT':
      return 'PLAYER';
    case 'SHOP':
      return 'SHOP';
    case 'BUS_STOP':
      return 'NODE';
    default:
      return 'NONE';
  }
}

export function isTargetedCard(targets: ValidCardDropTargets): boolean {
  return getCardTargetMode(targets.category) !== 'NONE';
}

/**
 * Kiểm tra đầy đủ điều kiện trước khi cho phép mở hoặc kích hoạt thẻ bài.
 */
export function canInitiateCardPlay(
  state: GameState,
  card: EquipmentCardDef,
  allowBot = false
): CardInitiationCheck {
  const player = state.players[state.currentPlayerIndex];
  const targets = getValidDropTargets(state, card);

  if (!allowBot && player.isBot) {
    return { ok: false, reason: 'Đang là lượt của Bot!', targets };
  }
  if (state.phase === 'GAME_OVER') {
    return { ok: false, reason: 'Trận đấu đã kết thúc.', targets };
  }
  if (state.pendingSelection || state.pendingReaction || state.activeCometReveal) {
    return { ok: false, reason: 'Hãy hoàn thành sự kiện hiện tại trước.', targets };
  }
  if (!player.hand.some((c) => c.id === card.id)) {
    return { ok: false, reason: 'Thẻ bài không còn trên tay.', targets };
  }
  if (state.phase === 'DRAW' || !player.hasDrawnThisTurn) {
    return { ok: false, reason: 'Hãy rút bài đầu lượt trước khi thực hiện hành động!', targets };
  }
  if ((player.fullSkipTurns ?? 0) > 0) {
    return { ok: false, reason: 'Bạn đang bị tiêu chảy (Nhà Xí Vẫy Gọi), không thể dùng bài trong lượt này.', targets };
  }
  if ((player.cardsBannedTurns ?? 0) > 0) {
    return { ok: false, reason: 'Bạn đang bị cấm dùng bài trang bị trong lượt này (Trật tự!!!).', targets };
  }
  if (card.type === 'RED' && state.phase === 'COMET_PHASE') {
    return { ok: false, reason: 'Không thể dùng Thẻ Đỏ trong pha Sao Chổi.', targets };
  }
  if (!targets.playable) {
    return { ok: false, reason: getUnplayableReason(state, card), targets };
  }

  return { ok: true, targets };
}

function getUnplayableReason(state: GameState, card: EquipmentCardDef): string {
  const player = state.players[state.currentPlayerIndex];
  switch (card.effect) {
    case 'BUS_TICKET':
      return player.inSchool
        ? 'Không thể dùng Vé Xe Bus khi đang ở Trường Học.'
        : 'Chỉ dùng được trước khi di chuyển (lắc xúc xắc).';
    case 'REVEAL_TOP_DECK_CARD':
      return 'Chồng bài trang bị chưa sử dụng đã hết.';
    case 'TRIPWIRE_DESTROY_CARD':
    case 'STEAL_OPPONENT_CARD':
      return 'Không có người chơi khác đang giữ bài trên tay.';
    case 'SWAP_ANY_TWO_PLAYERS':
      return player.inSchool
        ? 'Không thể dùng khi đang ở Trường Học.'
        : 'Chỉ dùng được trước khi di chuyển (lắc xúc xắc).';
    case 'FOLLOW_PLAYER':
      return player.inSchool
        ? 'Không thể dùng Đeo Bám khi đang ở Trường Học.'
        : 'Chỉ dùng được trước khi di chuyển (lắc xúc xắc).';
    case 'PULL_FRIEND_TO_SCHOOL':
      return 'Bạn phải đang ở trong Trường Học mới dùng được thẻ này.';
    case 'SNATCH_CRATE':
      return 'Chưa có người chơi khác đang giữ thùng hàng.';
    case 'FLIGHT_TO_SHOP':
      return player.inSchool
        ? 'Không thể dùng Vé Máy Bay khi đang ở Trường Học.'
        : 'Chỉ dùng được trước khi di chuyển (lắc xúc xắc).';
    case 'ONLINE_BUY_CRATE':
      return 'Không còn shop nào có thùng hàng.';
    case 'PATIN_BOOST_2':
      return 'Không thể dùng Giày Trượt Patin khi đang ở Trường Học.';
    default:
      return 'Chưa đủ điều kiện để sử dụng thẻ này.';
  }
}

/**
 * Tạo mô tả nhãn & thông tin mục tiêu dễ đọc cho người chơi.
 */
export function describeCardTarget(
  state: GameState,
  targetMode: CardTargetMode,
  targetId: string
): { label: string; meta: string } | null {
  if (targetMode === 'PLAYER') {
    const p = state.players.find((pl) => pl.id === targetId);
    if (!p) return null;
    const z = ZODIAC_MAP[p.zodiacId];
    const node = BOARD_NODE_MAP[p.nodeId];
    return {
      label: p.isBot ? `${p.name} (Bot)` : p.name,
      meta: `${z.name} · ${p.crates} thùng đồ · ${node?.label ?? p.nodeId}`,
    };
  }
  if (targetMode === 'SHOP') {
    const shop = state.shops.find((s) => s.id === targetId);
    if (!shop) return null;
    return {
      label: shop.name,
      meta: `${shop.category} · Còn ${shop.crates} thùng${shop.protectedOnce ? ' · Đã có khiên' : ''}`,
    };
  }
  if (targetMode === 'NODE') {
    const node = BOARD_NODE_MAP[targetId];
    if (!node) return null;
    return {
      label: node.label,
      meta: node.description ?? 'Trạm xe buýt trên bản đồ',
    };
  }
  if (targetMode === 'DICE') {
    const val = Number(targetId);
    if (!Number.isFinite(val) || val < 1 || val > 6) return null;
    return {
      label: `Mặt ${val}`,
      meta: `Biến kết quả xí ngầu thành ${val}`,
    };
  }
  return null;
}

export function isTargetValidInSession(
  session: CardPlaySession,
  targetId: string | null | undefined
): boolean {
  if (!targetId) return false;
  if (session.targetMode === 'PLAYER') {
    return session.validPlayerIds.includes(targetId);
  }
  if (session.targetMode === 'SHOP') {
    return session.validShopIds.includes(targetId);
  }
  if (session.targetMode === 'NODE') {
    return session.validNodeIds.includes(targetId);
  }
  if (session.targetMode === 'DICE') {
    return Boolean(session.validDiceValues?.includes(Number(targetId)));
  }
  return false;
}

/**
 * Khởi tạo phiên chọn mục tiêu cho thẻ bài (chưa trừ thẻ khỏi tay).
 */
export function createCardPlaySession(
  state: GameState,
  card: EquipmentCardDef,
  targets: ValidCardDropTargets,
  initialTargetId?: string | null
): CardPlaySession {
  const targetMode = getCardTargetMode(targets.category);
  const base: CardPlaySession = {
    status: 'SELECTING_TARGET',
    cardId: card.id,
    cardName: card.name,
    cardType: card.type,
    description: card.description,
    condition: card.condition,
    targetMode,
    validPlayerIds: targets.playerIds,
    validShopIds: targets.shopIds,
    validNodeIds: targets.nodeIds,
    selectedTargetId: null,
    selectedTargetLabel: null,
    selectedTargetMeta: null,
  };

  if (initialTargetId && isTargetValidInSession(base, initialTargetId)) {
    const desc = describeCardTarget(state, targetMode, initialTargetId);
    if (desc) {
      return {
        ...base,
        status: 'CONFIRMING',
        selectedTargetId: initialTargetId,
        selectedTargetLabel: desc.label,
        selectedTargetMeta: desc.meta,
      };
    }
  }

  return base;
}

/**
 * Khởi tạo phiên chọn/xác nhận/hủy cho kỹ năng nhân vật (chưa tiêu hao kỹ năng trước khi xác nhận).
 */
export function createSkillPlaySession(
  player: PlayerState,
  targets: ValidSkillTargets
): CardPlaySession {
  const z = ZODIAC_MAP[player.zodiacId];
  const needsTarget = targets.targetMode !== 'NONE';
  return {
    status: needsTarget ? 'SELECTING_TARGET' : 'CONFIRMING',
    cardId: `skill:${player.id}:${z.id}`,
    cardName: z.skillName,
    cardType: 'BLUE',
    description: z.skillDescription,
    condition: z.skillTiming === 'ANYTIME' ? 'Bất cứ lúc nào' : 'Trong lượt của bản thân',
    targetMode: targets.targetMode,
    validPlayerIds: targets.playerIds,
    validShopIds: targets.shopIds,
    validNodeIds: targets.nodeIds,
    validDiceValues: targets.diceValues,
    selectedTargetId: null,
    selectedTargetLabel: null,
    selectedTargetMeta: null,
    isSkill: true,
    zodiacId: z.id,
  };
}

/**
 * Chọn 1 mục tiêu hợp lệ trong phiên chọn thẻ → chuyển sang CONFIRMING.
 */
export function selectSessionTarget(
  state: GameState,
  session: CardPlaySession,
  targetId: string
): CardPlaySession | null {
  if (session.status === 'RESOLVING' || session.status === 'CANCELLED') return null;
  if (!isTargetValidInSession(session, targetId)) return null;
  const desc = describeCardTarget(state, session.targetMode, targetId);
  if (!desc) return null;

  return {
    ...session,
    status: 'CONFIRMING',
    selectedTargetId: targetId,
    selectedTargetLabel: desc.label,
    selectedTargetMeta: desc.meta,
  };
}

/**
 * Hủy mục tiêu đã chọn để người chơi chọn lại (không đóng thẻ, không trừ tài nguyên).
 */
export function clearSessionTarget(session: CardPlaySession): CardPlaySession {
  if (session.status === 'RESOLVING') return session;
  return {
    ...session,
    status: 'SELECTING_TARGET',
    selectedTargetId: null,
    selectedTargetLabel: null,
    selectedTargetMeta: null,
  };
}

/**
 * Lấy danh sách nodeId hợp lệ trên bản đồ để highlight trực quan cho phiên chọn thẻ.
 */
export function getSessionHighlightNodeIds(
  state: GameState,
  session: CardPlaySession | null
): Set<string> {
  const result = new Set<string>();
  if (!session || (session.status !== 'SELECTING_TARGET' && session.status !== 'CONFIRMING')) {
    return result;
  }
  if (session.targetMode === 'NODE') {
    session.validNodeIds.forEach((id) => result.add(id));
  } else if (session.targetMode === 'SHOP') {
    session.validShopIds.forEach((sid) => {
      const shop = state.shops.find((s) => s.id === sid);
      if (shop) {
        result.add(shop.nodeId);
        // Hỗ trợ Shop có 2 ô lấy rương
        for (const n of BOARD_NODES) {
          if (n.shopId === shop.id) result.add(n.id);
        }
      }
    });
  }
  return result;
}

export function getTargetInstruction(session: CardPlaySession): string {
  const noun = session.isSkill ? 'kỹ năng' : 'thẻ';
  if (session.status === 'RESOLVING') return `Đang thực hiện hiệu ứng ${noun}...`;
  if (session.status === 'CONFIRMING' && session.selectedTargetLabel) {
    return `Đã chọn: ${session.selectedTargetLabel}. Nhấn Xác nhận để dùng ${noun}.`;
  }
  if (session.targetMode === 'PLAYER') {
    return 'Hãy chọn một người chơi (ở danh sách hoặc trên bàn cờ)';
  }
  if (session.targetMode === 'SHOP' || session.targetMode === 'NODE') {
    return 'Hãy chọn một ô trên bản đồ hoặc trong danh sách';
  }
  if (session.targetMode === 'DICE') {
    return 'Hãy chọn mặt xí ngầu (1–6) bên dưới';
  }
  return `Nhấn Xác nhận để kích hoạt ${noun} hoặc Không dùng để hủy.`;
}
