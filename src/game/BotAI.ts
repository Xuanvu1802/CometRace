import { BOARD_NODE_MAP, BOARD_NODES } from '../data/boardMap';
import { ZODIAC_MAP } from '../data/zodiacs';
import {
  BotDifficulty,
  EquipmentCardDef,
  GameState,
  PlayerState,
  ShopState,
} from '../types/game';
import {
  computeDistances,
  DirectionalMoveChoice,
  getActivePlayers,
  getActiveShopAtNode,
  getDirectionalMoveChoices,
  getPreviousMoveNodeId,
  getReachableNodes,
  getValidDropTargets,
} from './engine';

export const BOT_DEFAULT_NAMES = [
  'Bot Minh Châu',
  'Bot Hải Đăng',
  'Bot Phương Linh',
  'Bot Tuấn Kiệt',
  'Bot Hà My',
];

export const BOT_DIFFICULTY_META: Record<
  BotDifficulty,
  { label: string; shortLabel: string; description: string; badgeClass: string }
> = {
  EASY: {
    label: 'Dễ',
    shortLabel: 'Dễ',
    description: 'Quyết định đơn giản, đôi khi chọn chưa tối ưu.',
    badgeClass: 'bg-emerald-500/25 text-emerald-200 border-emerald-400/40',
  },
  NORMAL: {
    label: 'Bình thường',
    shortLabel: 'TB',
    description: 'Biết ưu tiên thùng đồ, dùng thẻ và chọn mục tiêu hợp lý.',
    badgeClass: 'bg-sky-500/25 text-sky-200 border-sky-400/40',
  },
  HARD: {
    label: 'Khó',
    shortLabel: 'Khó',
    description: 'Phối hợp thẻ, kỹ năng, khắc chế người dẫn đầu và tính toán chiến thuật.',
    badgeClass: 'bg-rose-500/25 text-rose-200 border-rose-400/40',
  },
};

export type BotDecision =
  | { type: 'RESOLVE_REACTION'; cardId: string | null; reason: string }
  | { type: 'DISMISS_COMET'; reason: string }
  | { type: 'START_TIEBREAKER'; reason: string }
  | { type: 'RESOLVE_SELECTION'; value: string | null; reason: string }
  | { type: 'FLIP_COMET'; reason: string }
  | { type: 'DRAW_CARD'; reason: string }
  | { type: 'USE_SKILL'; reason: string }
  | { type: 'PLAY_CARD'; cardId: string; cardName: string; targetId?: string; reason: string }
  | { type: 'ROLL_DICE'; reason: string }
  | { type: 'MOVE_TO_NODE'; nodeId: string; reason: string }
  | { type: 'STOP_MOVING'; reason: string }
  | { type: 'END_TURN'; reason: string };

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Danh sách ShopID mà Bot thực sự ĐÃ SOI ĐƯỢC bằng thẻ/kỹ năng (không gian lận!).
 */
function getKnownDoomedShopIds(state: GameState): Set<string> {
  const set = new Set<string>();
  if (state.peekedCometCards) {
    state.peekedCometCards.forEach((c) => set.add(c.shopId));
  }
  return set;
}

function getStockedShops(state: GameState): ShopState[] {
  return state.shops.filter((s) => !s.destroyed && s.crates > 0);
}

function getMinDistToStockedShop(
  state: GameState,
  fromNodeId: string,
  knownDoomed: Set<string>,
  avoidDoomed: boolean
): number {
  const dist = computeDistances(fromNodeId);
  let best = 999;
  for (const shop of getStockedShops(state)) {
    if (state.isTiebreaker && state.tiebreakerShopId && shop.id !== state.tiebreakerShopId) {
      continue;
    }
    if (avoidDoomed && knownDoomed.has(shop.id) && !shop.protectedOnce) continue;
    for (const n of BOARD_NODES) {
      if (n.shopId === shop.id) {
        const d = dist[n.id] ?? 999;
        if (d < best) best = d;
      }
    }
  }
  return best;
}

/**
 * Xếp hạng đối thủ theo độ nguy hiểm (số thùng + vị trí gần Shop).
 */
function rankOpponentsByThreat(state: GameState, bot: PlayerState, candidateIds: string[]): PlayerState[] {
  const knownDoomed = getKnownDoomedShopIds(state);
  return state.players
    .filter((p) => p.id !== bot.id && candidateIds.includes(p.id) && !p.eliminatedInTiebreaker)
    .sort((a, b) => {
      if (b.crates !== a.crates) return b.crates - a.crates;
      const da = getMinDistToStockedShop(state, a.nodeId, knownDoomed, false);
      const db = getMinDistToStockedShop(state, b.nodeId, knownDoomed, false);
      return da - db;
    });
}

function evaluateMoveNode(
  state: GameState,
  bot: PlayerState,
  nodeId: string,
  difficulty: BotDifficulty
): number {
  const node = BOARD_NODE_MAP[nodeId];
  if (!node) return -999;
  const shop = getActiveShopAtNode(state, nodeId);
  const knownDoomed = getKnownDoomedShopIds(state);
  let score = 0;

  // Tiebreaker: chạy ngay tới Shop có thùng vàng
  if (state.isTiebreaker && state.tiebreakerShopId) {
    if (shop?.id === state.tiebreakerShopId && shop.crates > 0) return 5000;
    const tbShop = state.shops.find((s) => s.id === state.tiebreakerShopId);
    if (tbShop) {
      const dist = computeDistances(nodeId);
      score += 200 - (dist[tbShop.nodeId] ?? 50) * 18;
    }
    return score;
  }

  // Shop còn thùng đồ luôn là ưu tiên số 1
  if (shop && !shop.destroyed && shop.crates > 0) {
    score += 110 + (shop.crates >= 2 ? 12 : 0);
    // Nếu Bot ĐÃ soi thấy Shop này sắp trúng Sao Chổi:
    // Khó: lấy thùng sớm nếu kịp, nhưng tránh đứng lại nếu không có khiên (đặc biệt khi hết thùng sau đó)
    if (difficulty === 'HARD' && knownDoomed.has(shop.id) && !shop.protectedOnce) {
      score += shop.crates === 1 ? 8 : -18;
    }
  } else if (shop && shop.destroyed) {
    score -= 22;
  } else if (shop && shop.crates === 0) {
    score -= 8;
  }

  // Xử lý loại ô đặc biệt
  switch (node.type) {
    case 'CARD_ADD':
      score += bot.hand.length < 5 ? 28 : 4;
      break;
    case 'BUS_STOP':
      score += 14;
      break;
    case 'SKIP_TURN':
      score -= difficulty === 'EASY' ? 15 : 58;
      break;
    case 'LOSE_CRATE':
      if (bot.crates > 0 && !bot.shieldLoseCrate) {
        score -= difficulty === 'EASY' ? 12 : 52;
      }
      break;
    case 'SHOP_BOOM':
      score -= difficulty === 'EASY' ? 10 : 60;
      break;
    case 'CARD_DROP':
      if (bot.hand.length >= 2) score -= difficulty === 'EASY' ? 8 : 26;
      break;
    case 'SKILL_RESTORE':
      if (bot.skillUsed) {
        score += difficulty === 'HARD' ? 54 : difficulty === 'NORMAL' ? 38 : 18;
      }
      break;
    case 'MOVE_FORWARD_3':
      score += difficulty === 'HARD' ? 32 : difficulty === 'NORMAL' ? 24 : 14;
      break;
    case 'GRADUATION':
      score += 10;
      break;
    case 'SCHOOL':
      score -= 10;
      break;
    default:
      break;
  }

  // Tương tác đẩy quân & cướp thùng
  const occupants = getActivePlayers(state).filter((p) => p.id !== bot.id && p.nodeId === nodeId);
  if (occupants.length > 0) {
    const richCount = occupants.filter((o) => o.crates > 0 && !o.shieldPush).length;
    if (richCount > 0) {
      score += difficulty === 'HARD' ? 58 : 42;
      const leaderCrates = Math.max(...state.players.map((p) => p.crates));
      if (difficulty === 'HARD' && occupants.some((o) => o.crates === leaderCrates && o.crates > 0)) {
        score += 22;
      }
    } else {
      score += difficulty === 'HARD' ? 16 : 8;
    }
  }

  // Tiến gần đến Shop còn thùng đồ gần nhất
  const nextDist = getMinDistToStockedShop(state, nodeId, knownDoomed, difficulty === 'HARD');
  if (nextDist < 999) {
    score += 36 / (nextDist + 1);
  }

  // Mức Dễ có nhiễu ngẫu nhiên nhỏ để đôi khi chọn chưa tối ưu
  if (difficulty === 'EASY') {
    score += (Math.random() - 0.5) * 90;
  } else if (difficulty === 'NORMAL') {
    score += (Math.random() - 0.5) * 14;
  }

  return score;
}

function chooseCardDiscard(state: GameState, bot: PlayerState, difficulty: BotDifficulty): string {
  if (difficulty === 'EASY') return pickRandom(bot.hand).id;

  const scored = bot.hand.map((card) => {
    let keepScore = 50;
    switch (card.effect) {
      case 'A_PLUS_GRADUATE':
        keepScore = bot.inSchool ? 96 : 25;
        break;
      case 'ONLINE_BUY_CRATE':
      case 'SNATCH_CRATE':
      case 'HITCHHIKE_SHARE_CRATE':
        keepScore = 92;
        break;
      case 'PERFECT_DICE_CARD':
      case 'STOMACH_SKIP_TURN':
      case 'STOP_MOVE_TURN':
      case 'CANCEL_LAST_CARD':
      case 'REFLECT_ATTACK_CARD':
        keepScore = 82;
        break;
      case 'SET_DICE_VALUE':
        keepScore = (card.value ?? 1) >= 4 ? 76 : 58;
        break;
      case 'DRAW_1_CARD':
      case 'STEAL_OPPONENT_CARD':
      case 'TRIPWIRE_DESTROY_CARD':
      case 'FLIGHT_TO_SHOP':
      case 'BUS_TICKET':
      case 'PATIN_BOOST_2':
        keepScore = 70;
        break;
      case 'TEA_TILE_IMMUNITY':
      case 'BLACKOUT_NO_COLLECT':
      case 'ROADBLOCK_FORCE_DIR':
      case 'LIBRA_PERFUME_SUMMON':
      case 'FOLLOW_PLAYER':
      case 'SWAP_ANY_TWO_PLAYERS':
        keepScore = 58;
        break;
      case 'ALL_TO_SCHOOL':
        keepScore = bot.inSchool ? 65 : 22;
        break;
      case 'PULL_FRIEND_TO_SCHOOL':
        keepScore = bot.inSchool ? 68 : 15;
        break;
      case 'ALL_DRAW_1_CARD':
      case 'REVEAL_TOP_DECK_CARD':
      default:
        keepScore = 40;
    }
    return { id: card.id, keepScore };
  });

  scored.sort((a, b) => a.keepScore - b.keepScore);
  return scored[0].id;
}

function chooseBestCardAction(
  state: GameState,
  bot: PlayerState,
  difficulty: BotDifficulty
): { card: EquipmentCardDef; targetId?: string; reason: string } | null {
  const knownDoomed = getKnownDoomedShopIds(state);
  const playableCards = bot.hand
    .map((card) => ({ card, targets: getValidDropTargets(state, card) }))
    .filter((entry) => entry.targets.playable);

  if (playableCards.length === 0) return null;

  // Mức Dễ: chỉ thi thoảng dùng 1 lá đơn giản (tránh quá giỏi)
  if (difficulty === 'EASY') {
    if (Math.random() > 0.34) return null;
    const simplePool = playableCards.filter((e) =>
      ['DRAW_1_CARD', 'PATIN_BOOST_2', 'ONLINE_BUY_CRATE', 'TEA_TILE_IMMUNITY', 'CANCEL_LAST_CARD'].includes(e.card.effect)
    );
    const chosen = simplePool.length > 0 ? pickRandom(simplePool) : pickRandom(playableCards);
    if (chosen.targets.category === 'OPPONENT' && chosen.targets.playerIds.length > 0) {
      return {
        card: chosen.card,
        targetId: pickRandom(chosen.targets.playerIds),
        reason: `${bot.name} sử dụng thẻ ${chosen.card.name}!`,
      };
    }
    if (chosen.targets.category === 'SHOP' && chosen.targets.shopIds.length > 0) {
      return {
        card: chosen.card,
        targetId: pickRandom(chosen.targets.shopIds),
        reason: `${bot.name} sử dụng thẻ ${chosen.card.name}!`,
      };
    }
    if (chosen.targets.category === 'BUS_STOP' && chosen.targets.nodeIds.length > 0) {
      return {
        card: chosen.card,
        targetId: pickRandom(chosen.targets.nodeIds),
        reason: `${bot.name} sử dụng thẻ ${chosen.card.name}!`,
      };
    }
    return { card: chosen.card, reason: `${bot.name} sử dụng thẻ ${chosen.card.name}!` };
  }

  // Đánh giá theo chiến thuật (NORMAL & HARD)
  const candidates: { card: EquipmentCardDef; targetId?: string; score: number; reason: string }[] = [];

  for (const { card, targets } of playableCards) {
    switch (card.effect) {
      case 'A_PLUS_GRADUATE':
        if (bot.inSchool) {
          candidates.push({
            card,
            targetId: bot.id,
            score: 120,
            reason: `${bot.name} dùng ${card.name} ra khỏi trường về ô Tốt Nghiệp!`,
          });
        }
        break;

      case 'ONLINE_BUY_CRATE': {
        const shops = state.shops.filter((s) => targets.shopIds.includes(s.id));
        if (shops.length > 0) {
          shops.sort((a, b) => {
            const aDoom = difficulty === 'HARD' && knownDoomed.has(a.id) && !a.protectedOnce ? 1 : 0;
            const bDoom = difficulty === 'HARD' && knownDoomed.has(b.id) && !b.protectedOnce ? 1 : 0;
            if (bDoom !== aDoom) return bDoom - aDoom;
            return b.crates - a.crates;
          });
          candidates.push({
            card,
            targetId: shops[0].id,
            score: 112,
            reason: `${bot.name} dùng ${card.name} lấy 1 thùng từ ${shops[0].name}!`,
          });
        }
        break;
      }

      case 'SNATCH_CRATE': {
        const ranked = rankOpponentsByThreat(state, bot, targets.playerIds).filter((p) => p.crates > 0);
        if (ranked.length > 0) {
          const target = ranked[0];
          candidates.push({
            card,
            targetId: target.id,
            score: 108 + target.crates * 3,
            reason: `${bot.name} dùng ${card.name} lấy thùng hàng của ${target.name}!`,
          });
        }
        break;
      }

      case 'DRAW_1_CARD':
        if (bot.hand.length <= 5 && state.phase !== 'DRAW') {
          candidates.push({
            card,
            score: bot.hand.length <= 2 ? 84 : 62,
            reason: `${bot.name} dùng ${card.name} để rút thêm 1 lá bài!`,
          });
        }
        break;

      case 'ALL_DRAW_1_CARD':
        if (bot.hand.length <= 2 && state.phase === 'ACTION') {
          candidates.push({
            card,
            score: 52,
            reason: `${bot.name} dùng ${card.name} chia bài cho cả nhóm!`,
          });
        }
        break;

      case 'PATIN_BOOST_2': {
        if (state.phase === 'MOVE') {
          const curReach = getReachableNodes(bot.nodeId, state.remainingSteps);
          const boostedReach = getReachableNodes(bot.nodeId, state.remainingSteps + 2);
          const canAlreadyHitShop = Object.keys(curReach).some((nid) => {
            const s = getActiveShopAtNode(state, nid);
            return s && !s.destroyed && s.crates > 0;
          });
          const boostUnlocksShop = Object.keys(boostedReach).some((nid) => {
            const s = getActiveShopAtNode(state, nid);
            return s && !s.destroyed && s.crates > 0;
          });
          if (!canAlreadyHitShop && boostUnlocksShop) {
            candidates.push({
              card,
              score: 98,
              reason: `${bot.name} đeo ${card.name} để với tới Shop còn hàng!`,
            });
          }
        } else if (state.phase === 'ROLL' && bot.bonusDiceNext === 0) {
          candidates.push({
            card,
            score: difficulty === 'HARD' ? 42 : 52,
            reason: `${bot.name} đeo ${card.name} (+2 bước di chuyển)!`,
          });
        }
        break;
      }

      case 'STOMACH_SKIP_TURN': {
        const ranked = rankOpponentsByThreat(state, bot, targets.playerIds).filter(
          (p) => (p.fullSkipTurns ?? 0) === 0
        );
        if (ranked.length > 0 && state.phase !== 'DRAW') {
          candidates.push({
            card,
            targetId: ranked[0].id,
            score: 88 + ranked[0].crates * 4,
            reason: `${bot.name} dùng ${card.name} khiến ${ranked[0].name} mất lượt!`,
          });
        }
        break;
      }

      case 'STOP_MOVE_TURN': {
        const ranked = rankOpponentsByThreat(state, bot, targets.playerIds).filter(
          (p) => (p.sleepTurns ?? 0) === 0
        );
        if (ranked.length > 0 && state.phase === 'ACTION') {
          candidates.push({
            card,
            targetId: ranked[0].id,
            score: 76 + ranked[0].crates * 3,
            reason: `${bot.name} dùng ${card.name} cấm ${ranked[0].name} di chuyển!`,
          });
        }
        break;
      }

      case 'BLACKOUT_NO_COLLECT': {
        const ranked = rankOpponentsByThreat(state, bot, targets.playerIds).filter(
          (p) => (p.noCollectTurns ?? 0) === 0
        );
        if (ranked.length > 0 && state.phase === 'ACTION') {
          candidates.push({
            card,
            targetId: ranked[0].id,
            score: 68 + ranked[0].crates * 3,
            reason: `${bot.name} dùng ${card.name} cấm ${ranked[0].name} lấy hàng!`,
          });
        }
        break;
      }

      case 'STEAL_OPPONENT_CARD':
      case 'TRIPWIRE_DESTROY_CARD': {
        const ranked = rankOpponentsByThreat(state, bot, targets.playerIds).filter(
          (p) => p.hand.length > 0
        );
        if (ranked.length > 0 && state.phase === 'ACTION') {
          candidates.push({
            card,
            targetId: ranked[0].id,
            score: card.effect === 'STEAL_OPPONENT_CARD' ? 84 : 74,
            reason: `${bot.name} dùng ${card.name} nhắm vào ${ranked[0].name}!`,
          });
        }
        break;
      }

      case 'FLIGHT_TO_SHOP': {
        const stocked = state.shops.filter((s) => targets.shopIds.includes(s.id) && s.crates > 0);
        if (stocked.length > 0 && state.phase === 'ROLL') {
          stocked.sort((a, b) => b.crates - a.crates);
          candidates.push({
            card,
            targetId: stocked[0].id,
            score: 105,
            reason: `${bot.name} dùng ${card.name} bay thẳng tới ${stocked[0].name}!`,
          });
        }
        break;
      }

      case 'BUS_TICKET': {
        const myDist = getMinDistToStockedShop(state, bot.nodeId, knownDoomed, difficulty === 'HARD');
        const bestStop = targets.nodeIds
          .map((nid) => ({ nid, d: getMinDistToStockedShop(state, nid, knownDoomed, difficulty === 'HARD') }))
          .sort((a, b) => a.d - b.d)[0];
        if (bestStop && bestStop.d + 2 <= myDist) {
          candidates.push({
            card,
            targetId: bestStop.nid,
            score: 76,
            reason: `${bot.name} dùng ${card.name} tới gần Shop hơn!`,
          });
        }
        break;
      }

      case 'PULL_FRIEND_TO_SCHOOL': {
        if (bot.inSchool && targets.playerIds.length > 0) {
          const ranked = rankOpponentsByThreat(state, bot, targets.playerIds);
          if (ranked.length > 0) {
            candidates.push({
              card,
              targetId: ranked[0].id,
              score: 80,
              reason: `${bot.name} dùng ${card.name} kéo ${ranked[0].name} vào trường chung!`,
            });
          }
        }
        break;
      }

      case 'HITCHHIKE_SHARE_CRATE':
        if (!bot.hitchhikeArmed && state.phase === 'ACTION') {
          candidates.push({
            card,
            score: 74,
            reason: `${bot.name} bật ${card.name} chờ lấy ké thùng hàng!`,
          });
        }
        break;

      case 'CANCEL_LAST_CARD':
        if (bot.crates > 0 && !bot.cancelNextCardArmed && state.phase === 'ACTION') {
          candidates.push({
            card,
            score: 64,
            reason: `${bot.name} kích hoạt ${card.name} phòng thủ!`,
          });
        }
        break;

      case 'REFLECT_ATTACK_CARD':
        if (bot.crates > 0 && !bot.reflectAttackArmed && state.phase === 'ACTION') {
          candidates.push({
            card,
            score: 68,
            reason: `${bot.name} kích hoạt ${card.name} sẵn sàng phản đòn!`,
          });
        }
        break;

      case 'TEA_TILE_IMMUNITY':
        if ((bot.tileImmuneTurns ?? 0) === 0 && bot.crates > 0 && state.phase === 'ROLL') {
          candidates.push({
            card,
            score: 48,
            reason: `${bot.name} uống ${card.name} tránh ô sự kiện xấu!`,
          });
        }
        break;

      case 'REVEAL_TOP_DECK_CARD':
        if (difficulty === 'HARD' && !state.revealedTopCard && state.equipmentDeck.length > 0 && state.phase === 'ACTION') {
          candidates.push({
            card,
            score: 44,
            reason: `${bot.name} dùng ${card.name} xem lá trên cùng!`,
          });
        }
        break;

      case 'SET_DICE_VALUE': {
        if (state.phase === 'ROLL' && bot.inSchool && (card.value === 1 || card.value === 6)) {
          candidates.push({
            card,
            score: 118,
            reason: `${bot.name} dùng ${card.name} để tốt nghiệp rời trường!`,
          });
        } else if (state.phase === 'ROLL' && card.value) {
          const reach = getReachableNodes(bot.nodeId, card.value + bot.bonusDiceNext);
          const hitsShop = Object.keys(reach).some((nid) => {
            const s = getActiveShopAtNode(state, nid);
            return s && !s.destroyed && s.crates > 0;
          });
          if (hitsShop) {
            candidates.push({
              card,
              score: 102,
              reason: `${bot.name} dùng ${card.name} đi đúng vào Shop còn hàng!`,
            });
          }
        }
        break;
      }

      default:
        break;
    }
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.score - a.score);
  const top = candidates[0];
  if (difficulty === 'NORMAL' && top.score < 50) return null;
  if (difficulty === 'HARD' && top.score < 42) return null;
  return { card: top.card, targetId: top.targetId, reason: top.reason };
}

function shouldBotUseSkill(state: GameState, bot: PlayerState, difficulty: BotDifficulty): boolean {
  const z = ZODIAC_MAP[bot.zodiacId];
  if (
    bot.skillUsed ||
    state.phase === 'GAME_OVER' ||
    (z.skillTiming === 'OWN_TURN' && state.phase === 'COMET_PHASE')
  ) {
    return false;
  }
  if (difficulty === 'EASY') return Math.random() < 0.35;

  const knownDoomed = getKnownDoomedShopIds(state);
  const others = getActivePlayers(state).filter((p) => p.id !== bot.id);

  switch (z.skillEffect) {
    case 'RAM_DISCARD_PUSH_2':
      return state.phase === 'ACTION' && others.some((p) => p.hand.length > 0);
    case 'PULL_TO_BUS':
      return state.phase === 'ACTION' && getMinDistToStockedShop(state, bot.nodeId, knownDoomed, false) >= 3;
    case 'RECOVER_2_DISCARD':
      return state.equipmentDiscard.length >= 2 && bot.hand.length <= 4;
    case 'TRADE_1_FOR_2':
      return bot.hand.length >= 1 && others.some((p) => p.hand.length >= 2);
    case 'HELP_REROLL_MOVE':
      return state.phase === 'ACTION' && bot.hasRolledThisTurn;
    case 'COPY_LAST_USED_CARD':
      return state.equipmentDiscard.length > 0 && bot.hand.length <= 5;
    case 'GRAB_FOOD_SHOP_CRATE':
      return state.shops.some((s) => !s.destroyed && s.crates > 0);
    case 'PERFECT_DICE':
      return state.phase === 'ROLL';
    case 'IMMUNE_EQUIP_CARD':
      return !bot.shieldEquipmentCard && (bot.crates > 0 || bot.hand.length >= 3);
    case 'INTERCEPT_SHOP_COLLECT':
      return !bot.interceptCollectArmed && getStockedShops(state).length > 0;
    case 'BAN_CARDS_TURN':
      return state.phase === 'ACTION' && others.some((p) => p.hand.length >= 2);
    case 'CANCEL_OPPONENT_SKILL':
      return others.some((p) => !p.skillUsed);
    case 'SUMMON_NEXT_OR_SCHOOL':
      return state.phase === 'ACTION' && others.length > 0;
    case 'STEAL_RANDOM_CARD':
      return others.some((p) => p.hand.length > 0) && bot.hand.length <= 5;
    case 'DESTROY_OPPONENT_CRATE':
      return others.some((p) => p.crates > 0);
    case 'OTHERS_DISCARD_1':
      return others.filter((p) => p.hand.length > 0).length >= 2;
    case 'EXTRA_ROLL_MOVE':
      return state.phase === 'ACTION' && bot.hasRolledThisTurn;
    case 'TELEPORT_STOCKED_SHOP':
      return (bot.sleepTurns ?? 0) === 0 && getStockedShops(state).length > 0 && state.phase === 'ACTION';
    case 'GRADUATE_TO_BUS':
      return Boolean(bot.inSchool) || (state.phase === 'ACTION' && getMinDistToStockedShop(state, bot.nodeId, knownDoomed, false) >= 3);
    case 'FORCE_DIRECTION':
      return state.phase === 'ACTION' && others.length > 0;
    case 'TILE_IMMUNITY':
      return state.phase === 'ROLL' || state.phase === 'MOVE';
    case 'REVERSE_OPPONENT_DICE':
      return others.length > 0 && state.phase === 'ACTION';
    case 'SLEEP_PLAYER':
      return others.some((p) => p.crates >= 1) && state.phase === 'ACTION';
    case 'SHARE_REMAINING_CRATES':
      return !bot.shareCratesArmed && state.shops.some((s) => !s.destroyed && s.crates >= 2);
    default:
      return false;
  }
}

/**
 * Quyết định 1 hành động hợp lệ tiếp theo cho Bot đang cần thao tác (hoặc đang giữ phản ứng).
 * TUYỆT ĐỐI không đọc trước xúc xắc, không đọc bài ẩn đối thủ, không đọc lá Sao Chổi chưa soi.
 */
export function decideBotAction(state: GameState): BotDecision | null {
  const knownDoomed = getKnownDoomedShopIds(state);

  // 1. Phản ứng thẻ xanh (kể cả khi đang là lượt người khác!)
  if (state.pendingReaction) {
    const defender = state.players.find((p) => p.id === state.pendingReaction!.defenderPlayerId);
    if (!defender?.isBot) return null;
    const diff = defender.botDifficulty ?? 'NORMAL';
    if (diff === 'EASY' && Math.random() > 0.6) {
      return { type: 'RESOLVE_REACTION', cardId: null, reason: `${defender.name} không kịp dùng thẻ phòng thủ.` };
    }
    const cardId = state.pendingReaction.matchingCardIds[0] ?? null;
    return {
      type: 'RESOLVE_REACTION',
      cardId,
      reason: cardId
        ? `${defender.name} kích hoạt thẻ xanh phòng thủ!`
        : `${defender.name} chịu mất 1 thùng đồ.`,
    };
  }

  // 2. Xác nhận đóng modal Sao Chổi nếu người đang cầm lượt là Bot
  const activePlayer = state.players[state.currentPlayerIndex];
  if (state.activeCometReveal) {
    if (!activePlayer.isBot) return null;
    return { type: 'DISMISS_COMET', reason: `${activePlayer.name} xác nhận sự kiện Sao Chổi.` };
  }

  // 3. Nếu người đang cầm lượt không phải Bot → trả null
  if (!activePlayer.isBot || state.phase === 'GAME_OVER') return null;
  const diff = activePlayer.botDifficulty ?? 'NORMAL';

  // 4. Tiebreaker intro
  if (state.phase === 'TIEBREAKER_INTRO') {
    return { type: 'START_TIEBREAKER', reason: `${activePlayer.name} bắt đầu vòng phân thắng bại!` };
  }

  // 5. Pending Selection (do thẻ / kỹ năng / Bus Stop / bỏ bài dư)
  if (state.pendingSelection) {
    const sel = state.pendingSelection;
    if (sel.kind === 'DISCARD_EXCESS' || sel.kind === 'DISCARD_ONE') {
      const cardId = chooseCardDiscard(state, activePlayer, diff);
      return { type: 'RESOLVE_SELECTION', value: cardId, reason: `${activePlayer.name} bỏ bớt 1 thẻ bài.` };
    }
    if (sel.kind === 'CHOOSE_DICE_VALUE') {
      const bestDice = activePlayer.inSchool ? 6 : 4;
      const pick = diff === 'EASY' ? Math.floor(Math.random() * 6) + 1 : bestDice;
      return { type: 'RESOLVE_SELECTION', value: String(pick), reason: `${activePlayer.name} chọn mặt xí ngầu ${pick}!` };
    }
    if (sel.validNodeIds && sel.validNodeIds.length > 0) {
      const pick =
        diff === 'EASY'
          ? pickRandom(sel.validNodeIds)
          : sel.validNodeIds
              .map((nid) => ({ nid, d: getMinDistToStockedShop(state, nid, knownDoomed, diff === 'HARD') }))
              .sort((a, b) => a.d - b.d)[0].nid;
      return { type: 'RESOLVE_SELECTION', value: pick, reason: `${activePlayer.name} chọn trạm xe buýt!` };
    }
    if (sel.validPlayerIds && sel.validPlayerIds.length > 0) {
      const ranked = rankOpponentsByThreat(state, activePlayer, sel.validPlayerIds);
      const pick =
        diff === 'EASY' || ranked.length === 0 ? pickRandom(sel.validPlayerIds) : ranked[0].id;
      const targetName = state.players.find((p) => p.id === pick)?.name ?? 'đối thủ';
      return {
        type: 'RESOLVE_SELECTION',
        value: pick,
        reason: `${activePlayer.name} chọn mục tiêu ${targetName}!`,
      };
    }
    if (sel.validShopIds && sel.validShopIds.length > 0) {
      const shops = state.shops.filter((s) => sel.validShopIds!.includes(s.id));
      let pickShop = shops[0];
      if (diff === 'EASY') {
        pickShop = pickRandom(shops);
      } else if (sel.kind === 'TARGET_SHOP_PROTECT') {
        const doomed = shops.filter((s) => knownDoomed.has(s.id) && !s.protectedOnce);
        pickShop = (doomed.length > 0 ? doomed : shops).sort((a, b) => b.crates - a.crates)[0];
      } else if (sel.kind === 'TARGET_SHOP_GRAB' || sel.kind === 'TARGET_SHOP_TELEPORT') {
        pickShop = shops.sort((a, b) => b.crates - a.crates)[0];
      } else {
        pickShop = shops.sort((a, b) => b.crates - a.crates)[0];
      }
      return {
        type: 'RESOLVE_SELECTION',
        value: pickShop?.id ?? null,
        reason: `${activePlayer.name} chọn ${pickShop?.name ?? 'Shop'}!`,
      };
    }
    return { type: 'RESOLVE_SELECTION', value: null, reason: `${activePlayer.name} bỏ qua chọn mục tiêu.` };
  }

  // 6. Pha Sao Chổi
  if (state.phase === 'COMET_PHASE') {
    return { type: 'FLIP_COMET', reason: `${activePlayer.name} lật lá bài Sao Chổi!` };
  }

  // 7. Pha DRAW (bước 1)
  if (state.phase === 'DRAW' && !activePlayer.hasDrawnThisTurn) {
    return { type: 'DRAW_CARD', reason: `${activePlayer.name} rút 1 thẻ trang bị.` };
  }

  // 8. Chờ gieo xúc xắc Nổ Shop
  if (state.shopBoomRollPending && !state.isDiceRolling) {
    return { type: 'ROLL_DICE', reason: `${activePlayer.name} gieo xúc xắc Nổ Shop!` };
  }

  // 9. Pha ROLL (có thể dùng thẻ tốt nghiệp / vé máy bay / úm ba la / tăng tốc trước khi gieo)
  if (state.phase === 'ROLL' && !state.isDiceRolling) {
    const gradCard = activePlayer.inSchool
      ? activePlayer.hand.find((c) => c.effect === 'A_PLUS_GRADUATE')
      : undefined;
    if (gradCard && diff !== 'EASY') {
      return {
        type: 'PLAY_CARD',
        cardId: gradCard.id,
        cardName: gradCard.name,
        targetId: activePlayer.id,
        reason: `${activePlayer.name} dùng ${gradCard.name} tốt nghiệp tới ô Tốt Nghiệp!`,
      };
    }

    if (shouldBotUseSkill(state, activePlayer, diff)) {
      return {
        type: 'USE_SKILL',
        reason: `${activePlayer.name} kích hoạt kỹ năng ${ZODIAC_MAP[activePlayer.zodiacId].skillName}!`,
      };
    }

    if (diff === 'HARD') {
      const preCard = chooseBestCardAction(state, activePlayer, diff);
      if (preCard && ['FLIGHT_TO_SHOP', 'SET_DICE_VALUE', 'PATIN_BOOST_2', 'DRAW_1_CARD', 'BUS_TICKET'].includes(preCard.card.effect)) {
        return {
          type: 'PLAY_CARD',
          cardId: preCard.card.id,
          cardName: preCard.card.name,
          targetId: preCard.targetId,
          reason: preCard.reason,
        };
      }
    }

    return { type: 'ROLL_DICE', reason: `${activePlayer.name} đang gieo xúc xắc...` };
  }

  // 10. Pha MOVE
  if (state.phase === 'MOVE' && state.remainingSteps > 0) {
    if (diff !== 'EASY') {
      const cardPlan = chooseBestCardAction(state, activePlayer, diff);
      if (cardPlan && ['PATIN_BOOST_2'].includes(cardPlan.card.effect)) {
        return {
          type: 'PLAY_CARD',
          cardId: cardPlan.card.id,
          cardName: cardPlan.card.name,
          targetId: cardPlan.targetId,
          reason: cardPlan.reason,
        };
      }
      if (shouldBotUseSkill(state, activePlayer, diff)) {
        return {
          type: 'USE_SKILL',
          reason: `${activePlayer.name} kích hoạt kỹ năng ${ZODIAC_MAP[activePlayer.zodiacId].skillName}!`,
        };
      }
    }

    const moverPlayer = state.controlledMoverPlayerId
      ? state.players.find((p) => p.id === state.controlledMoverPlayerId) ?? activePlayer
      : activePlayer;
    const prevNodeId = getPreviousMoveNodeId(state);
    const dirChoices = getDirectionalMoveChoices(moverPlayer.nodeId, state.remainingSteps, prevNodeId);
    if (dirChoices.length === 0) {
      return { type: 'STOP_MOVING', reason: `${activePlayer.name} dừng tại ô hiện tại.` };
    }

    // Đánh giá đệ quy có giới hạn theo từng chặng hướng đi (tới hết bước hoặc dừng tại ngã rẽ)
    const evaluateChoice = (
      choice: DirectionalMoveChoice,
      remainingBefore: number,
      depth: number
    ): number => {
      const remAfter = remainingBefore - choice.steps;
      if (remAfter <= 0 || choice.stopReason === 'DEAD_END' || depth >= 5) {
        return evaluateMoveNode(state, activePlayer, choice.destinationNodeId, diff);
      }
      const nextPrev = choice.path.length >= 2 ? choice.path[choice.path.length - 2] : null;
      const nextChoices = getDirectionalMoveChoices(choice.destinationNodeId, remAfter, nextPrev);
      if (nextChoices.length === 0) {
        return evaluateMoveNode(state, activePlayer, choice.destinationNodeId, diff);
      }
      // Ở ngã rẽ, Bot cũng cân nhắc việc dừng sớm nếu đang đứng ngay Shop có thùng / Hồi phục KN
      const stopHereScore = evaluateMoveNode(state, activePlayer, choice.destinationNodeId, diff);
      let bestFollow = stopHereScore;
      for (const nc of nextChoices) {
        const s = evaluateChoice(nc, remAfter, depth + 1);
        if (s > bestFollow) bestFollow = s;
      }
      return bestFollow;
    };

    const scoredMoves = dirChoices
      .map((choice) => ({
        choice,
        score: evaluateChoice(choice, state.remainingSteps, 0),
      }))
      .sort((a, b) => b.score - a.score);

    const best = scoredMoves[0].choice;
    const bestScore = scoredMoves[0].score;
    const curShop = getActiveShopAtNode(state, activePlayer.nodeId);
    const movedAlready = state.movePath.length > 1;
    // Nếu Bot đang đứng tại ngã rẽ có Shop còn hàng sau khi vừa bước tới thì ưu tiên dừng lấy thùng (trừ khi Tiebreaker nhắm shop khác)
    if (
      movedAlready &&
      curShop &&
      !curShop.destroyed &&
      curShop.crates > 0 &&
      (!state.isTiebreaker || state.tiebreakerShopId === curShop.id)
    ) {
      return { type: 'STOP_MOVING', reason: `${activePlayer.name} dừng tại ${curShop.name} để lấy thùng đồ!` };
    }
    const stayScore = evaluateMoveNode(state, activePlayer, activePlayer.nodeId, diff);
    if (movedAlready && bestScore < -30 && stayScore > bestScore && !state.isTiebreaker) {
      return { type: 'STOP_MOVING', reason: `${activePlayer.name} quyết định dừng lại tránh bẫy.` };
    }

    const destNode = BOARD_NODE_MAP[best.destinationNodeId];
    const dirLabel =
      best.stopReason === 'JUNCTION'
        ? `${activePlayer.name} đi tới ngã rẽ ${destNode?.label ?? best.destinationNodeId}.`
        : `${activePlayer.name} đi thẳng tới ${destNode?.label ?? best.destinationNodeId}.`;
    return {
      type: 'MOVE_TO_NODE',
      nodeId: best.directionNodeId,
      reason: dirLabel,
    };
  }

  // 11. Pha ACTION (dùng thẻ / kỹ năng có lợi trước khi kết thúc lượt)
  if (state.phase === 'ACTION') {
    const cardPlan = chooseBestCardAction(state, activePlayer, diff);
    if (cardPlan) {
      return {
        type: 'PLAY_CARD',
        cardId: cardPlan.card.id,
        cardName: cardPlan.card.name,
        targetId: cardPlan.targetId,
        reason: cardPlan.reason,
      };
    }

    if (shouldBotUseSkill(state, activePlayer, diff)) {
      return {
        type: 'USE_SKILL',
        reason: `${activePlayer.name} kích hoạt kỹ năng ${ZODIAC_MAP[activePlayer.zodiacId].skillName}!`,
      };
    }

    return { type: 'END_TURN', reason: `${activePlayer.name} kết thúc lượt.` };
  }

  return null;
}
