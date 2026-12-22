import {
  ADJACENCY_MAP,
  BOARD_NODE_MAP,
  BUS_STOP_NODE_IDS,
  createInitialShops,
  START_NODE_IDS,
} from '../data/boardMap';
import { createCometDeck } from '../data/cometDeck';
import { createEquipmentDeck, shuffleArray } from '../data/equipmentCards';
import { FOOD_SHOP_CATEGORIES, ZODIAC_MAP } from '../data/zodiacs';
import {
  EquipmentCardDef,
  GameLogEntry,
  GameSettings,
  GameState,
  PlayerState,
  SetupPlayerDraft,
  ShopState,
} from '../types/game';

export const MAX_HAND_SIZE = 6;
export const STARTING_HAND_SIZE = 3;
export const TURN_DURATION_SECONDS = 60;
export const MOVE_TIME_BONUS_SECONDS = 5;
export const CARD_OR_SKILL_TIME_BONUS_SECONDS = 10;

export function getTurnDurationSeconds(state?: Pick<GameState, 'settings'> | null): number {
  const val = state?.settings?.turnDurationSeconds;
  if (val === 15 || val === 30 || val === 60) return val;
  return TURN_DURATION_SECONDS;
}

function nextTurnDeadline(state?: Pick<GameState, 'settings'> | null): number {
  return Date.now() + getTurnDurationSeconds(state) * 1000;
}

function extendTurnDeadline(state: GameState, bonusSeconds: number): void {
  if (state.phase === 'GAME_OVER' || state.phase === 'TIEBREAKER_INTRO' || bonusSeconds <= 0) return;
  const base =
    typeof state.turnDeadlineMs === 'number' && Number.isFinite(state.turnDeadlineMs)
      ? Math.max(state.turnDeadlineMs, Date.now())
      : Date.now() + getTurnDurationSeconds(state) * 1000;
  state.turnDeadlineMs = base + bonusSeconds * 1000;
}

function nowTime(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function makeLog(round: number, text: string, tone: GameLogEntry['tone'] = 'INFO'): GameLogEntry {
  return {
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    round,
    timestamp: nowTime(),
    text,
    tone,
  };
}

export function appendLog(state: GameState, text: string, tone: GameLogEntry['tone'] = 'INFO'): GameState {
  const nextLogs = [makeLog(state.round, text, tone), ...state.logs].slice(0, 60);
  return { ...state, logs: nextLogs };
}

function cloneState(state: GameState): GameState {
  return JSON.parse(JSON.stringify(state)) as GameState;
}

/**
 * Rút 1 lá từ bộ bài trang bị (tự xáo bài bỏ nếu hết bài rút).
 */
function pullEquipmentCard(state: GameState): EquipmentCardDef | null {
  if (state.equipmentDeck.length === 0) {
    if (state.equipmentDiscard.length === 0) return null;
    state.equipmentDeck = shuffleArray(state.equipmentDiscard);
    state.equipmentDiscard = [];
  }
  return state.equipmentDeck.shift() ?? null;
}

/**
 * Tạo trạng thái ván chơi mới.
 */
export function createInitialGameState(
  drafts: SetupPlayerDraft[],
  settings: GameSettings
): GameState {
  const shops = createInitialShops(settings.totalCrates ?? 32);
  const equipmentDeck = createEquipmentDeck();
  const cometDeck = createCometDeck();

  // Phân đều vị trí xuất phát quanh vòng trong
  const startAssignments =
    drafts.length <= 3
      ? [0, 2, 4]
      : drafts.length === 4
        ? [0, 1, 3, 4]
        : [0, 1, 2, 3, 4, 5];

  const players: PlayerState[] = drafts.map((draft, idx) => {
    const startIdx = startAssignments[idx % startAssignments.length];
    const hand: EquipmentCardDef[] = [];
    for (let c = 0; c < STARTING_HAND_SIZE; c++) {
      const card = equipmentDeck.shift();
      if (card) hand.push(card);
    }
    return {
      id: draft.id,
      name: draft.name.trim() || `Người chơi ${idx + 1}`,
      zodiacId: draft.zodiacId,
      pawnColor: draft.pawnColor,
      nodeId: START_NODE_IDS[startIdx % START_NODE_IDS.length],
      crates: 0,
      hand,
      skillUsed: false,
      skipNextTurn: false,
      inSchool: false,
      shieldComet: false,
      shieldPush: false,
      shieldLoseCrate: false,
      bonusDiceNext: 0,
      extraCollectAvailable: false,
      hasDrawnThisTurn: false,
      hasRolledThisTurn: false,
      hasMovedThisTurn: false,
      eliminatedInTiebreaker: false,
      shieldEquipmentCard: false,
      interceptCollectArmed: false,
      shareCratesArmed: false,
      cardsBannedTurns: 0,
      tileImmuneTurns: 0,
      reverseDiceNext: false,
      sleepTurns: 0,
      forcedDiceNext: null,
      directionForcedById: null,
      cancelNextCardArmed: false,
      reflectAttackArmed: false,
      hitchhikeArmed: false,
      noCollectTurns: 0,
      fullSkipTurns: 0,
      isBot: Boolean(draft.isBot),
      botDifficulty: draft.isBot ? (draft.botDifficulty ?? 'NORMAL') : undefined,
      ...(draft.uid ? { uid: draft.uid } : {}),
      stats: {
        cratesCollected: 0,
        cratesStolen: 0,
        cratesLost: 0,
        pushesPerformed: 0,
        cardsPlayed: 0,
      },
    };
  });

  const now = new Date().toISOString();
  const first = players[0];
  return {
    version: 1,
    id: `match_${Date.now()}`,
    createdAt: now,
    updatedAt: now,
    round: 1,
    currentPlayerIndex: 0,
    cometHolderIndex: 0,
    phase: 'DRAW',
    diceValue: null,
    remainingSteps: 0,
    isDiceRolling: false,
    movePath: [first.nodeId],
    canCollectCurrentShop: false,
    extraRollQueued: false,
    shopBoomRollPending: false,
    pendingCometFlips: 0,
    turnDeadlineMs: nextTurnDeadline({ settings }),
    isTiebreaker: false,
    tiebreakerShopId: null,
    winnerIds: [],
    players,
    shops,
    equipmentDeck,
    equipmentDiscard: [],
    cometDeck,
    cometDiscard: [],
    destroyedCratesTotal: 0,
    pendingSelection: null,
    pendingReaction: null,
    activeCometReveal: null,
    peekedCometCards: null,
    revealedTopCard: null,
    lastPushInfo: null,
    logs: [
      makeLog(
        1,
        `Cuộc Đua Sao Chổi bắt đầu với ${players.length} tay đua! ${first.name} đi trước và giữ bộ bài Sao Chổi.`,
        'INFO'
      ),
    ],
    settings,
  };
}

export function getActiveShopAtNode(state: GameState, nodeId: string): ShopState | undefined {
  const node = BOARD_NODE_MAP[nodeId];
  if (!node || !node.shopId) return undefined;
  return state.shops.find((s) => s.id === node.shopId);
}

/**
 * BFS tính khoảng cách ngắn nhất từ một ô tới mọi ô khác.
 */
export function computeDistances(fromNodeId: string): Record<string, number> {
  const dist: Record<string, number> = { [fromNodeId]: 0 };
  const queue: string[] = [fromNodeId];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    const neighbors = ADJACENCY_MAP[cur] || [];
    for (const nb of neighbors) {
      if (dist[nb] === undefined) {
        dist[nb] = dist[cur] + 1;
        queue.push(nb);
      }
    }
  }
  return dist;
}

/**
 * Trả về đường đi ngắn nhất từ `from` tới `to` (bao gồm cả `from` và `to`).
 */
export function findShortestPath(fromNodeId: string, toNodeId: string): string[] {
  if (fromNodeId === toNodeId) return [fromNodeId];
  const prev: Record<string, string | null> = { [fromNodeId]: null };
  const queue: string[] = [fromNodeId];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const nb of ADJACENCY_MAP[cur] || []) {
      if (!(nb in prev)) {
        prev[nb] = cur;
        if (nb === toNodeId) {
          const path: string[] = [];
          let step: string | null = nb;
          while (step) {
            path.unshift(step);
            step = prev[step];
          }
          return path;
        }
        queue.push(nb);
      }
    }
  }
  return [fromNodeId];
}

/**
 * Tính các ô có thể đi tới với số bước còn lại (di chuyển tự do 1..remainingSteps — dùng cho AI/tham chiếu).
 */
export function getReachableNodes(fromNodeId: string, maxSteps: number): Record<string, number> {
  if (maxSteps <= 0) return {};
  const dist = computeDistances(fromNodeId);
  const result: Record<string, number> = {};
  for (const [nodeId, d] of Object.entries(dist)) {
    if (d >= 1 && d <= maxSteps) {
      result[nodeId] = d;
    }
  }
  return result;
}

export interface DirectionalMoveChoice {
  /** Ô kề đầu tiên của hướng đã chọn (nút mũi tên). */
  directionNodeId: string;
  /** Toàn bộ lộ trình tự động từ ô hiện tại đến hết bước hoặc đến ngã rẽ tiếp theo. */
  path: string[];
  /** Ô dừng lại sau khi đi hết chặng tự động. */
  destinationNodeId: string;
  /** Số bước tiêu tốn cho chặng này. */
  steps: number;
  /** Lý do dừng chặng: hết bước, tới ngã rẽ, hoặc ngõ cụt. */
  stopReason: 'OUT_OF_STEPS' | 'JUNCTION' | 'DEAD_END';
}

/**
 * Lấy ô đứng ngay trước ô hiện tại trong lượt di chuyển (để không quay đầu lại giữa chừng).
 * Trả null khi vừa gieo xúc xắc / mới bắt đầu di chuyển / mới dịch chuyển.
 */
export function getPreviousMoveNodeId(state: GameState): string | null {
  return state.movePath.length >= 2 ? state.movePath[state.movePath.length - 2] : null;
}

/**
 * Tính đường đi thẳng phía trước mặt tối đa `steps` ô theo hướng vừa đi vào (`prevNodeId` -> `startNodeId`).
 * Chỉ tiếp tục khi ứng viên có tích vô hướng đơn vị (dot product) >= 0.5 để đảm bảo đúng hướng thẳng.
 */
function computeStraightAheadPath(
  startNodeId: string,
  prevNodeId: string | null,
  steps: number
): string[] {
  const path: string[] = [startNodeId];
  if (!prevNodeId || steps <= 0) return path;

  let prev = prevNodeId;
  let cur = startNodeId;

  for (let i = 0; i < steps; i++) {
    const prevNode = BOARD_NODE_MAP[prev];
    const curNode = BOARD_NODE_MAP[cur];
    if (!prevNode || !curNode) break;

    const inDx = curNode.x - prevNode.x;
    const inDy = curNode.y - prevNode.y;
    const inLen = Math.hypot(inDx, inDy);
    if (inLen === 0) break;

    const candidates = (ADJACENCY_MAP[cur] || []).filter((nb) => nb !== prev);
    let bestNodeId: string | null = null;
    let bestDot = 0.5;

    for (const nbId of candidates) {
      const nbNode = BOARD_NODE_MAP[nbId];
      if (!nbNode) continue;
      const outDx = nbNode.x - curNode.x;
      const outDy = nbNode.y - curNode.y;
      const outLen = Math.hypot(outDx, outDy);
      if (outLen === 0) continue;

      const dot = (inDx * outDx + inDy * outDy) / (inLen * outLen);
      if (dot >= bestDot) {
        bestDot = dot;
        bestNodeId = nbId;
      }
    }

    if (!bestNodeId) break;
    prev = cur;
    cur = bestNodeId;
    path.push(cur);
  }

  return path;
}

/**
 * Tính danh sách các hướng đi hợp lệ từ ô hiện tại.
 * Khi chọn 1 hướng, quân cờ tự động đi thẳng (và tự cua qua góc 90° chỉ có 1 lối tiếp)
 * cho tới khi HẾT SỐ BƯỚC hoặc gặp NGÃ RẼ (từ 2 lối rẽ tiếp theo trở lên).
 */
export function getDirectionalMoveChoices(
  fromNodeId: string,
  remainingSteps: number,
  prevNodeId: string | null = null
): DirectionalMoveChoice[] {
  if (remainingSteps <= 0) return [];
  const allNeighbors = ADJACENCY_MAP[fromNodeId] || [];
  if (allNeighbors.length === 0) return [];

  const forwardNeighbors =
    prevNodeId && allNeighbors.length > 1
      ? allNeighbors.filter((nb) => nb !== prevNodeId)
      : allNeighbors;
  const startDirs = forwardNeighbors.length > 0 ? forwardNeighbors : allNeighbors;

  return startDirs.map((dirNodeId) => {
    const path: string[] = [fromNodeId, dirNodeId];
    let stepsLeft = remainingSteps - 1;
    let prev = fromNodeId;
    let cur = dirNodeId;
    let stopReason: DirectionalMoveChoice['stopReason'] = 'OUT_OF_STEPS';

    while (stepsLeft > 0) {
      const nextCandidates = (ADJACENCY_MAP[cur] || []).filter((nb) => nb !== prev);
      if (nextCandidates.length === 0) {
        stopReason = 'DEAD_END';
        break;
      }
      if (nextCandidates.length >= 2) {
        stopReason = 'JUNCTION';
        break;
      }
      const nextNode = nextCandidates[0];
      prev = cur;
      cur = nextNode;
      path.push(cur);
      stepsLeft -= 1;
    }

    if (stepsLeft === 0) {
      stopReason = 'OUT_OF_STEPS';
    }

    return {
      directionNodeId: dirNodeId,
      path,
      destinationNodeId: cur,
      steps: path.length - 1,
      stopReason,
    };
  });
}

export interface ExactMoveOption {
  /** Ô đích cuối cùng sau khi đi hết số bước. */
  destinationNodeId: string;
  /** Toàn bộ đường đi hợp lệ từ ô hiện tại đến ô đích. */
  path: string[];
  /** Số bước tiêu tốn. */
  steps: number;
  /** true nếu đây là ngõ cụt buộc dừng sớm. */
  isDeadEnd: boolean;
}

/**
 * Tính TẤT CẢ ô đích và đường đi hợp lệ khi đi từ 1 đến `steps` bước không quay đầu/lặp ô.
 * Người chơi có thể chọn bất kỳ ô nào trên đường cho đến khi hết số ô phải đi.
 */
export function getAllExactMoveOptions(
  fromNodeId: string,
  steps: number,
  prevNodeId: string | null = null,
  includeIntermediate = true
): ExactMoveOption[] {
  if (steps <= 0) return [];
  const resultsByDest = new Map<string, ExactMoveOption>();

  const dfs = (curId: string, prevId: string | null, remaining: number, path: string[], visited: Set<string>) => {
    const movedSteps = path.length - 1;
    if (movedSteps > 0 && (includeIntermediate || remaining === 0)) {
      const existing = resultsByDest.get(curId);
      if (!existing || movedSteps < existing.steps) {
        resultsByDest.set(curId, {
          destinationNodeId: curId,
          path: [...path],
          steps: movedSteps,
          isDeadEnd: false,
        });
      }
    }

    if (remaining === 0) return;

    const neighbors = ADJACENCY_MAP[curId] || [];
    const nextCandidates = neighbors.filter((nb) => nb !== prevId && !visited.has(nb));
    if (nextCandidates.length === 0) {
      if (movedSteps > 0) {
        const existing = resultsByDest.get(curId);
        if (!existing) {
          resultsByDest.set(curId, {
            destinationNodeId: curId,
            path: [...path],
            steps: movedSteps,
            isDeadEnd: true,
          });
        } else {
          existing.isDeadEnd = true;
        }
      }
      return;
    }

    for (const nb of nextCandidates) {
      visited.add(nb);
      path.push(nb);
      dfs(nb, curId, remaining - 1, path, visited);
      path.pop();
      visited.delete(nb);
    }
  };

  dfs(fromNodeId, prevNodeId, steps, [fromNodeId], new Set([fromNodeId]));
  return Array.from(resultsByDest.values());
}

/**
 * Khớp một nodeId người chơi click (mũi tên, ô kề, hoặc bất kỳ ô nào trên đoạn thẳng của hướng đó)
 * về đúng lựa chọn hướng đi tương ứng.
 */
export function matchDirectionalChoice(
  choices: DirectionalMoveChoice[],
  targetNodeId: string
): DirectionalMoveChoice | null {
  return (
    choices.find((c) => c.directionNodeId === targetNodeId) ??
    choices.find((c) => c.destinationNodeId === targetNodeId) ??
    choices.find((c) => c.path.slice(1).includes(targetNodeId)) ??
    null
  );
}

export function getActivePlayers(state: GameState): PlayerState[] {
  if (!state.isTiebreaker) return state.players;
  return state.players.filter((p) => !p.eliminatedInTiebreaker);
}

/**
 * Kiểm tra người chơi có thẻ xanh phản ứng hợp lệ với loại sự kiện không.
 */
function findReactiveCards(
  player: PlayerState,
  eventType: 'PUSH_STEAL' | 'COMET_PLAYER_HIT' | 'LOSE_CRATE_TILE'
): EquipmentCardDef[] {
  if (eventType === 'LOSE_CRATE_TILE') {
    return player.hand.filter((c) => c.effect === 'TEA_TILE_IMMUNITY');
  }
  return [];
}

function checkCanCollectAtCurrentPos(state: GameState, player: PlayerState): boolean {
  const shop = getActiveShopAtNode(state, player.nodeId);
  return Boolean(shop && !shop.destroyed && shop.crates > 0);
}

/**
 * Kiểm tra giới hạn 6 thẻ trên tay.
 */
function enforceHandLimit(state: GameState, player: PlayerState) {
  if (player.hand.length > MAX_HAND_SIZE) {
    const excess = player.hand.length - MAX_HAND_SIZE;
    state.pendingSelection = {
      kind: 'DISCARD_EXCESS',
      title: `Bỏ bớt ${excess} thẻ trang bị`,
      subtitle: `${player.name} đang giữ ${player.hand.length}/${MAX_HAND_SIZE} thẻ. Hãy chọn thẻ cần bỏ.`,
      requiredCount: excess,
    };
  }
}

/**
 * Bước 1: Rút 1 thẻ trang bị.
 */
export function drawTurnCard(prevState: GameState): GameState {
  const state = cloneState(prevState);
  const player = state.players[state.currentPlayerIndex];
  if (state.phase !== 'DRAW' || player.hasDrawnThisTurn) return state;

  // Bị hiệu ứng Nhà Xí Vẫy Gọi: mất toàn bộ lượt (không bốc bài, đổ xí ngầu, di chuyển, dùng bài)
  if ((player.fullSkipTurns ?? 0) > 0) {
    player.hasDrawnThisTurn = true;
    player.hasRolledThisTurn = true;
    player.hasMovedThisTurn = true;
    state.diceValue = null;
    state.remainingSteps = 0;
    state.phase = 'ACTION';
    state.logs = [
      makeLog(
        state.round,
        `NHÀ XÍ VẪY GỌI! ${player.name} bị tiêu chảy nên mất toàn bộ lượt này!`,
        'ACTION'
      ),
      ...state.logs,
    ].slice(0, 60);
    return state;
  }

  const card = pullEquipmentCard(state);
  player.hasDrawnThisTurn = true;
  if (card) {
    player.hand.push(card);
    state.lastDrawEvent = {
      id: `draw_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      playerId: player.id,
      playerUid: player.uid,
      playerName: player.name,
      cardName: card.name,
      cardType: card.type,
      source: 'TURN',
    };
    state.logs = [
      makeLog(state.round, `${player.name} rút +1 thẻ trang bị.`, 'ACTION'),
      ...state.logs,
    ].slice(0, 60);
  } else {
    state.lastDrawEvent = null;
    state.logs = [
      makeLog(state.round, `Bộ bài trang bị đã hết, ${player.name} không rút thêm được.`, 'INFO'),
      ...state.logs,
    ].slice(0, 60);
  }

  state.phase = 'ROLL';
  enforceHandLimit(state, player);
  return state;
}

/**
 * Bước 2: Gieo xúc xắc (hoặc xử lý bị Dừng 1 lượt / Nổ Shop).
 */
export function applyDiceRoll(prevState: GameState, forcedValue?: number): GameState {
  const curPlayer = prevState.players[prevState.currentPlayerIndex];
  if ((prevState.phase === 'DRAW' || !curPlayer.hasDrawnThisTurn) && !prevState.shopBoomRollPending) {
    return prevState;
  }
  const state = cloneState(prevState);
  const player = state.players[state.currentPlayerIndex];
  const baseForced = forcedValue ?? player.forcedDiceNext ?? undefined;
  if (player.forcedDiceNext != null) {
    player.forcedDiceNext = null;
  }
  let roll = baseForced ?? (Math.floor(Math.random() * 6) + 1);
  let reversedNote = '';
  if (player.reverseDiceNext && !state.shopBoomRollPending) {
    const originalRoll = roll;
    roll = 7 - roll;
    player.reverseDiceNext = false;
    reversedNote = ` (bị đảo mặt ngược từ ${originalRoll} → ${roll}!)`;
  }

  // Ghi nhận sự kiện gieo xúc xắc duy nhất để đồng bộ animation online đúng 1 lần
  state.lastDiceRollEvent = {
    id: `dre_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    playerId: player.id,
    playerUid: player.uid,
    value: roll,
  };

  // Trường hợp ô NỔ SHOP yêu cầu gieo số lá Sao Chổi cần lật
  if (state.shopBoomRollPending) {
    state.shopBoomRollPending = false;
    state.diceValue = roll;
    state.pendingCometFlips += roll;
    state.logs = [
      makeLog(
        state.round,
        `Ô NỔ SHOP! ${player.name} gieo được ${roll} — sẽ lật ${roll} lá Sao Chổi liên tiếp!`,
        'COMET'
      ),
      ...state.logs,
    ].slice(0, 60);
    // Tự động chuyển sang xử lý các lá Sao Chổi ngay
    state.phase = 'COMET_PHASE';
    return state;
  }

  if (state.phase !== 'ROLL') return state;

  // Bị mất lượt do Nhà Xí Vẫy Gọi
  if ((player.fullSkipTurns ?? 0) > 0) {
    player.hasRolledThisTurn = true;
    player.hasMovedThisTurn = true;
    state.remainingSteps = 0;
    state.diceValue = null;
    state.phase = 'ACTION';
    state.logs = [
      makeLog(state.round, `NHÀ XÍ VẪY GỌI! ${player.name} không thể đổ xí ngầu trong lượt này.`, 'ACTION'),
      ...state.logs,
    ].slice(0, 60);
    return state;
  }

  // Bị ru ngủ bởi Song Ngư Nam (Ầu ơ...z.z.z)
  if ((player.sleepTurns ?? 0) > 0) {
    player.hasRolledThisTurn = true;
    player.hasMovedThisTurn = true;
    state.remainingSteps = 0;
    state.diceValue = null;
    state.phase = 'ACTION';
    state.logs = [
      makeLog(
        state.round,
        `${player.name} đang ngủ say (Ầu ơ...z.z.z), không thể di chuyển trong lượt này!`,
        'SKILL'
      ),
      ...state.logs,
    ].slice(0, 60);
    return state;
  }

  // Đang ở TRƯỜNG HỌC: gieo xúc xắc ra 1 hoặc 6 thì Tốt nghiệp tới ô Tốt nghiệp (m-mid-g)!
  if (player.inSchool) {
    state.diceValue = roll;
    player.hasRolledThisTurn = true;
    player.hasMovedThisTurn = true;
    state.remainingSteps = 0;
    if (roll === 1 || roll === 6) {
      player.inSchool = false;
      player.nodeId = 'm-mid-g';
      player.hasRolledThisTurn = false;
      player.hasMovedThisTurn = false;
      state.movePath = ['m-mid-g'];
      state.phase = 'ROLL';
      state.logs = [
        makeLog(
          state.round,
          `${player.name} gieo được ${roll}${reversedNote}! TỐT NGHIỆP tới ô Tốt nghiệp và được THÊM 1 lượt gieo xúc xắc!`,
          'ACTION'
        ),
        ...state.logs,
      ].slice(0, 60);
      return state;
    } else {
      state.logs = [
        makeLog(
          state.round,
          `${player.name} gieo được ${roll}${reversedNote} (cần ra 1 hoặc 6 hoặc dùng Thẻ Tốt Nghiệp) nên tiếp tục ở lại Trường học.`,
          'INFO'
        ),
        ...state.logs,
      ].slice(0, 60);
    }
    state.phase = 'ACTION';
    return state;
  }

  // Theo luật: Vô trường / Dừng 1 lượt — vẫn được rút 1 bài nhưng bỏ qua di chuyển lượt này
  if (player.skipNextTurn) {
    player.skipNextTurn = false;
    player.hasRolledThisTurn = true;
    player.hasMovedThisTurn = true;
    state.remainingSteps = 0;
    state.diceValue = null;
    state.phase = 'ACTION';
    state.logs = [
      makeLog(
        state.round,
        `${player.name} đang Vô trường (Dừng 1 lượt): đã rút 1 bài nhưng bỏ qua di chuyển lượt này.`,
        'INFO'
      ),
      ...state.logs,
    ].slice(0, 60);
    return state;
  }

  const bonus = player.bonusDiceNext;
  player.bonusDiceNext = 0;
  state.diceValue = roll;
  state.remainingSteps = roll + bonus;
  player.hasRolledThisTurn = true;
  state.movePath = [player.nodeId];
  state.phase = 'MOVE';

  const bonusText = bonus > 0 ? ` (+${bonus} bước từ thẻ/kỹ năng = ${state.remainingSteps} bước)` : '';
  state.logs = [
    makeLog(state.round, `${player.name} gieo được ${roll}${reversedNote}${bonusText}.`, 'ACTION'),
    ...state.logs,
  ].slice(0, 60);

  return state;
}

/**
 * Thuật toán đẩy dây chuyền (Chain Push):
 * - Đẩy tất cả đối thủ trên ô đích sang ô bên cạnh hợp lệ.
 * - Nếu ô bên cạnh đã có người chơi khác, tiếp tục đẩy dây chuyền.
 * - Xử lý đầy đủ trường hợp hết ô trống, nhiều người đứng cùng ô, tránh lặp vô hạn.
 * - Người cuối cùng trong dây chuyền mất 1 thùng đồ cho người đẩy (trừ khi có khiên / thẻ xanh).
 */
function executeChainPush(
  state: GameState,
  pusher: PlayerState,
  impactNodeId: string,
  fromNodeId: string,
  chosenFirstDir?: string,
  pendingTileAfter = false
): boolean {
  // Ô Tốt nghiệp và Trường học cho phép nhiều nhân vật đứng chung — không đẩy quân!
  const impactNode = BOARD_NODE_MAP[impactNodeId];
  if (impactNode?.type === 'GRADUATION' || impactNode?.type === 'SCHOOL') {
    return false;
  }
  const initialTargets = state.players.filter(
    (p) => p.id !== pusher.id && !p.eliminatedInTiebreaker && p.nodeId === impactNodeId
  );
  if (initialTargets.length === 0) return false;

  // Cho phép người đá tự chọn hướng văng khi có từ 2 hướng kề trở lên
  if (!chosenFirstDir && !state.pendingSelection && !pusher.isBot) {
    const allNb = ADJACENCY_MAP[impactNodeId] || [];
    const nonBackNb = allNb.filter((nb) => nb !== fromNodeId);
    const candidates = nonBackNb.length > 0 ? nonBackNb : allNb;
    if (candidates.length >= 2) {
      const victimNames = initialTargets.map((p) => p.name).join(', ');
      state.pendingSelection = {
        kind: 'TARGET_KICK_DIRECTION',
        title: `Chọn hướng văng cho ${victimNames}`,
        subtitle: `Chọn 1 ô kế tiếp để đá văng ${victimNames} tới.`,
        pendingTargetPlayerId: pusher.id,
        pendingTileNodeId: pendingTileAfter ? impactNodeId : undefined,
        pendingFromNodeId: fromNodeId,
        validNodeIds: candidates,
      };
      return true;
    }
  }

  const visitedNodes = new Set<string>([impactNodeId, fromNodeId]);
  const pushedOrder: PlayerState[] = [];
  const queue: { player: PlayerState; curNodeId: string; prevNodeId: string }[] = initialTargets.map(
    (t) => ({ player: t, curNodeId: impactNodeId, prevNodeId: fromNodeId })
  );

  // Bảo vệ giới hạn lặp tối đa = số người chơi * 2
  let safety = 0;
  const MAX_SAFETY = state.players.length * 3 + 4;

  while (queue.length > 0 && safety < MAX_SAFETY) {
    safety++;
    const item = queue.shift()!;
    if (pushedOrder.some((p) => p.id === item.player.id)) continue;

    const neighbors = (ADJACENCY_MAP[item.curNodeId] || []).filter((nb) => nb !== item.prevNodeId);
    const allNeighbors = ADJACENCY_MAP[item.curNodeId] || [];
    const candidateList = neighbors.length > 0 ? neighbors : allNeighbors;

    // Ưu tiên: (1) ô trống chưa ghé & chưa bị phá hủy, (2) ô chưa ghé & chưa có pusher, (3) bất kỳ ô kề nào
    const getOccupants = (nodeId: string) =>
      state.players.filter(
        (p) =>
          p.id !== pusher.id &&
          p.id !== item.player.id &&
          !p.eliminatedInTiebreaker &&
          p.nodeId === nodeId
      );

    let chosenNode: string | undefined;
    if (chosenFirstDir && item.curNodeId === impactNodeId && allNeighbors.includes(chosenFirstDir)) {
      chosenNode = chosenFirstDir;
    }

    if (!chosenNode) {
      chosenNode = candidateList.find((nb) => {
        const shop = getActiveShopAtNode(state, nb);
        return !visitedNodes.has(nb) && getOccupants(nb).length === 0 && !(shop && shop.destroyed);
      });
    }

    if (!chosenNode) {
      chosenNode = candidateList.find((nb) => !visitedNodes.has(nb) && getOccupants(nb).length === 0);
    }

    if (!chosenNode) {
      chosenNode = candidateList.find((nb) => !visitedNodes.has(nb));
    }

    if (!chosenNode) {
      chosenNode = candidateList[0] ?? item.curNodeId;
    }

    const occupantsAtChosen = getOccupants(chosenNode);
    item.player.nodeId = chosenNode;
    pushedOrder.push(item.player);
    visitedNodes.add(chosenNode);

    // Nếu ô vừa bị đẩy tới đã có người chơi khác (và chưa vượt số người), đẩy dây chuyền tiếp!
    if (occupantsAtChosen.length > 0) {
      for (const nextVictim of occupantsAtChosen) {
        if (!pushedOrder.some((p) => p.id === nextVictim.id)) {
          queue.push({ player: nextVictim, curNodeId: chosenNode, prevNodeId: item.curNodeId });
        }
      }
    }
  }

  if (pushedOrder.length === 0) return false;

  pusher.stats.pushesPerformed += 1;
  const lastVictim = pushedOrder[pushedOrder.length - 1];
  const chainNames = pushedOrder.map((p) => p.name).join(' → ');

  if (pushedOrder.length > 1) {
    state.logs = [
      makeLog(
        state.round,
        `Đẩy dây chuyền! ${pusher.name} đẩy liên tiếp: ${chainNames}.`,
        'STEAL'
      ),
      ...state.logs,
    ].slice(0, 60);
  } else {
    state.logs = [
      makeLog(state.round, `${pusher.name} đẩy ${lastVictim.name} sang ${BOARD_NODE_MAP[lastVictim.nodeId].label}.`, 'STEAL'),
      ...state.logs,
    ].slice(0, 60);
  }

  let stoleFrom: string | null = null;
  if (lastVictim.crates > 0) {
    if (lastVictim.shieldPush) {
      lastVictim.shieldPush = false;
      state.logs = [
        makeLog(state.round, `Khiên của ${lastVictim.name} đã chặn đứng cú cướp thùng đồ từ ${pusher.name}!`, 'ACTION'),
        ...state.logs,
      ].slice(0, 60);
    } else {
      const reactiveCards = findReactiveCards(lastVictim, 'PUSH_STEAL');
      if (reactiveCards.length > 0) {
        state.pendingReaction = {
          id: `react_${Date.now()}`,
          type: 'PUSH_STEAL',
          defenderPlayerId: lastVictim.id,
          attackerPlayerId: pusher.id,
          title: `${lastVictim.name} bị ${pusher.name} cướp 1 thùng đồ!`,
          description: `${lastVictim.name} có thẻ Xanh phản ứng trên tay. Dùng thẻ để chặn cú cướp?`,
          matchingCardIds: reactiveCards.map((c) => c.id),
          pushedChainIds: pushedOrder.map((p) => p.id),
        };
      } else {
        lastVictim.crates -= 1;
        lastVictim.stats.cratesLost += 1;
        pusher.crates += 1;
        pusher.stats.cratesStolen += 1;
        stoleFrom = lastVictim.name;
        state.logs = [
          makeLog(state.round, `${pusher.name} cướp 1 thùng đồ từ ${lastVictim.name}!`, 'STEAL'),
          ...state.logs,
        ].slice(0, 60);
      }
    }
  } else {
    state.logs = [
      makeLog(state.round, `${lastVictim.name} không có thùng đồ nào để ${pusher.name} cướp.`, 'INFO'),
      ...state.logs,
    ].slice(0, 60);
  }

  state.lastPushInfo = {
    pusherName: pusher.name,
    victimNames: pushedOrder.map((p) => p.name),
    stoleFrom,
  };
  return false;
}

/**
 * Tự động thu thập 1 thùng đồ khi quân cờ đến đúng 1 Shop còn hoạt động & còn hàng.
 * Thực thi trong hàm thuần của state transition để đảm bảo KHÔNG BAO GIỜ bị cộng trùng do React re-render.
 */
function autoCollectAtShop(state: GameState, player: PlayerState): boolean {
  const shop = getActiveShopAtNode(state, player.nodeId);
  if (!shop) {
    state.canCollectCurrentShop = false;
    return false;
  }
  if (shop.destroyed) {
    state.canCollectCurrentShop = false;
    return false;
  }
  if (shop.crates <= 0) {
    state.canCollectCurrentShop = false;
    state.logs = [
      makeLog(state.round, `${shop.name} đã hết thùng đồ tiếp tế!`, 'INFO'),
      ...state.logs,
    ].slice(0, 60);
    return false;
  }
  if ((player.noCollectTurns ?? 0) > 0) {
    state.canCollectCurrentShop = false;
    state.logs = [
      makeLog(state.round, `CÚP ĐIỆN! ${player.name} bị cấm lấy thùng hàng tại ${shop.name} trong lượt này!`, 'ACTION'),
      ...state.logs,
    ].slice(0, 60);
    return false;
  }

  const cratesBefore = shop.crates;
  let amount = 0;
  shop.crates -= 1;
  player.crates += 1;
  player.stats.cratesCollected += 1;
  amount += 1;

  // Nếu có hiệu ứng thu thập thêm (Xe Đẩy Hai Tầng) thì tự động nhặt luôn thùng thứ 2 nếu còn
  if (player.extraCollectAvailable && shop.crates > 0) {
    shop.crates -= 1;
    player.crates += 1;
    player.stats.cratesCollected += 1;
    player.extraCollectAvailable = false;
    amount += 1;
  } else {
    player.extraCollectAvailable = false;
  }

  // Kỹ năng Sư Tử Nữ (Chỉ đạo): lấy 1 thùng vừa được người chơi khác thu thập
  const interceptor = state.players.find(
    (p) => p.id !== player.id && !p.eliminatedInTiebreaker && p.interceptCollectArmed
  );
  if (interceptor && player.crates > 0) {
    interceptor.interceptCollectArmed = false;
    player.crates -= 1;
    player.stats.cratesLost += 1;
    interceptor.crates += 1;
    interceptor.stats.cratesStolen += 1;
    state.logs = [
      makeLog(
        state.round,
        `CHỈ ĐẠO! ${interceptor.name} yêu cầu ${player.name} đưa 1 thùng đồ vừa lấy tại ${shop.name}!`,
        'SKILL'
      ),
      ...state.logs,
    ].slice(0, 60);
  }

  // Kỹ năng Song Ngư Nữ (Thơm lây): nếu shop có từ 2 thùng trở lên trước khi lấy, lấy hết thùng còn lại
  const sharer = state.players.find(
    (p) => p.id !== player.id && !p.eliminatedInTiebreaker && p.shareCratesArmed
  );
  if (sharer && cratesBefore >= 2 && shop.crates > 0) {
    const taken = shop.crates;
    shop.crates = 0;
    sharer.crates += taken;
    sharer.stats.cratesCollected += taken;
    sharer.shareCratesArmed = false;
    state.logs = [
      makeLog(
        state.round,
        `THƠM LÂY! ${sharer.name} lấy toàn bộ ${taken} thùng còn lại tại ${shop.name}!`,
        'SKILL'
      ),
      ...state.logs,
    ].slice(0, 60);
  }

  // Thẻ Quá Giang: khi người chơi khác lấy thùng tại shop có >= 2 thùng trước đó, lấy ké 1 thùng còn lại
  if (cratesBefore >= 2 && shop.crates > 0) {
    const hitchhikers = state.players.filter(
      (p) => p.id !== player.id && !p.eliminatedInTiebreaker && p.hitchhikeArmed
    );
    for (const h of hitchhikers) {
      if (shop.crates <= 0) break;
      h.hitchhikeArmed = false;
      shop.crates -= 1;
      h.crates += 1;
      h.stats.cratesCollected += 1;
      state.logs = [
        makeLog(
          state.round,
          `QUÁ GIANG! ${h.name} lấy ké 1 thùng hàng còn lại tại ${shop.name}!`,
          'ACTION'
        ),
        ...state.logs,
      ].slice(0, 60);
    }
  }

  state.lastAutoCollect = {
    id: `ac_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    playerId: player.id,
    playerName: player.name,
    shopId: shop.id,
    shopName: shop.name,
    nodeId: shop.nodeId,
    amount,
  };
  state.canCollectCurrentShop = false;

  state.logs = [
    makeLog(
      state.round,
      `${player.name} tự động thu thập +${amount} thùng đồ tại ${shop.name}! (Shop còn ${shop.crates} thùng).`,
      'ACTION'
    ),
    ...state.logs,
  ].slice(0, 60);
  return true;
}

/**
 * Xử lý hiệu ứng khi người chơi dừng chân tại 1 ô.
 */
function resolveLandingTile(state: GameState, player: PlayerState, enteredViaMove = false): void {
  const node = BOARD_NODE_MAP[player.nodeId];
  state.canCollectCurrentShop = false;

  if (node.type === 'SHOP') {
    // Chức năng đặc biệt của Siêu Thị Vàng (ô r-4): được chọn 1 thùng hàng từ bất kỳ cửa hàng nào trên bản đồ
    if (node.id === 'r-4') {
      if ((player.noCollectTurns ?? 0) > 0) {
        state.logs = [
          makeLog(state.round, `CÚP ĐIỆN! ${player.name} bị cấm lấy thùng hàng tại Siêu Thị Vàng trong lượt này!`, 'ACTION'),
          ...state.logs,
        ].slice(0, 60);
        state.phase = 'ACTION';
        return;
      }
      const stockedShops = state.shops.filter((s) => !s.destroyed && s.crates > 0);
      if (stockedShops.length > 0) {
        state.pendingSelection = {
          kind: 'TARGET_SHOP_GRAB',
          title: 'Siêu Thị Vàng — Chọn 1 thùng hàng',
          subtitle: 'Chọn bất kỳ cửa hàng nào còn hàng trên bản đồ để lấy 1 thùng.',
          validShopIds: stockedShops.map((s) => s.id),
        };
        state.logs = [
          makeLog(
            state.round,
            `${player.name} đứng tại Siêu Thị Vàng — được chọn 1 thùng hàng từ bất kỳ cửa hàng nào trên bản đồ!`,
            'ACTION'
          ),
          ...state.logs,
        ].slice(0, 60);
      } else {
        state.logs = [
          makeLog(state.round, `${player.name} ghé Siêu Thị Vàng nhưng không còn cửa hàng nào còn hàng!`, 'INFO'),
          ...state.logs,
        ].slice(0, 60);
      }
      state.phase = 'ACTION';
      return;
    }
    autoCollectAtShop(state, player);
    state.phase = 'ACTION';
    return;
  }

  if (node.type === 'BUS_STOP') {
    const otherStops = BUS_STOP_NODE_IDS.filter((id) => id !== node.id);
    if (otherStops.length > 0) {
      state.pendingSelection = {
        kind: 'BUS_STOP',
        title: 'Trạm Xe Buýt Cầu Vồng',
        subtitle: 'Chọn một trạm xe buýt khác để dịch chuyển tới ngay, hoặc bỏ qua.',
        validNodeIds: otherStops,
      };
    }
    state.phase = 'ACTION';
    return;
  }

  if (node.type === 'CARD_ADD') {
    const card = pullEquipmentCard(state);
    if (card) {
      player.hand.push(card);
      state.lastDrawEvent = {
        id: `draw_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        playerId: player.id,
        playerUid: player.uid,
        playerName: player.name,
        cardName: card.name,
        cardType: card.type,
        source: 'TILE',
      };
      state.logs = [
        makeLog(state.round, `${player.name} ghé ô Thêm Trang Bị (+1 thẻ).`, 'ACTION'),
        ...state.logs,
      ].slice(0, 60);
      enforceHandLimit(state, player);
    }
    state.phase = 'ACTION';
    return;
  }

  if (node.type === 'CARD_DROP') {
    if ((player.tileImmuneTurns ?? 0) > 0) {
      state.logs = [
        makeLog(state.round, `${player.name} đang uống trà (miễn nhiễm ô sự kiện), bỏ qua ô Bớt Trang Bị!`, 'SKILL'),
        ...state.logs,
      ].slice(0, 60);
      state.phase = 'ACTION';
      return;
    }
    if (player.hand.length > 0) {
      state.pendingSelection = {
        kind: 'DISCARD_ONE',
        title: 'Ô Bớt Trang Bị',
        subtitle: `${player.name} cần chọn 1 thẻ trang bị trên tay để bỏ đi.`,
        requiredCount: 1,
      };
    } else {
      state.logs = [
        makeLog(state.round, `${player.name} vào ô Bớt Trang Bị nhưng không còn thẻ để bỏ.`, 'INFO'),
        ...state.logs,
      ].slice(0, 60);
    }
    state.phase = 'ACTION';
    return;
  }

  if (node.type === 'SKIP_TURN') {
    if ((player.tileImmuneTurns ?? 0) > 0) {
      state.logs = [
        makeLog(state.round, `${player.name} đang uống trà (miễn nhiễm ô sự kiện), bỏ qua ô ${node.label}!`, 'SKILL'),
        ...state.logs,
      ].slice(0, 60);
      state.phase = 'ACTION';
      return;
    }
    if (node.label.toLowerCase().includes('vô trường')) {
      player.inSchool = true;
      player.skipNextTurn = false;
      player.nodeId = 'school-0';
      state.logs = [
        makeLog(
          state.round,
          `${player.name} bước vào ô Vô trường và được đưa vào Trường học! Gieo ra 1 hoặc 6 (hoặc dùng Thẻ Tốt Nghiệp) để ra ô Tốt nghiệp.`,
          'ACTION'
        ),
        ...state.logs,
      ].slice(0, 60);
    } else {
      player.skipNextTurn = true;
      state.logs = [
        makeLog(
          state.round,
          `${player.name} bước vào ô ${node.label}! Ở lượt kế tiếp vẫn được rút 1 thẻ nhưng KHÔNG được di chuyển.`,
          'ACTION'
        ),
        ...state.logs,
      ].slice(0, 60);
    }
    state.phase = 'ACTION';
    return;
  }

  if (node.type === 'MOVE_FORWARD_3') {
    if (enteredViaMove) {
      const straightPath =
        player.nodeId === 'b-4'
          ? ['b-4', 'b-5', 'b-6', 'b-7']
          : computeStraightAheadPath(player.nodeId, getPreviousMoveNodeId(state), 3);
      if (straightPath.length < 2) {
        state.remainingSteps = 3;
        state.phase = 'MOVE';
        state.logs = [
          makeLog(
            state.round,
            `${player.name} bước vào ô ĐI 3 Ô! Không có đường thẳng phía trước — hãy chọn hướng rẽ đi tiếp 3 bước!`,
            'ACTION'
          ),
          ...state.logs,
        ].slice(0, 60);
        return;
      }

      const destNodeId = straightPath[straightPath.length - 1];
      const prevBeforeDest = straightPath[straightPath.length - 2];
      const stepsMoved = straightPath.length - 1;
      player.nodeId = destNodeId;
      state.remainingSteps = 0;
      state.movePath = [...state.movePath, ...straightPath.slice(1)];
      state.logs = [
        makeLog(
          state.round,
          `${player.name} bước vào ô ĐI 3 Ô! Tiến ${stepsMoved} ô tới ${BOARD_NODE_MAP[destNodeId].label}!`,
          'ACTION'
        ),
        ...state.logs,
      ].slice(0, 60);
      executeChainPush(state, player, destNodeId, prevBeforeDest);
      resolveLandingTile(state, player, true);
      return;
    }
    state.phase = 'ACTION';
    return;
  }

  if (node.type === 'SHOP_BOOM') {
    if ((player.tileImmuneTurns ?? 0) > 0) {
      state.logs = [
        makeLog(state.round, `${player.name} đang uống trà (miễn nhiễm ô sự kiện), bỏ qua ô NỔ SHOP!`, 'SKILL'),
        ...state.logs,
      ].slice(0, 60);
      state.phase = 'ACTION';
      return;
    }
    state.shopBoomRollPending = true;
    state.logs = [
      makeLog(state.round, `${player.name} kích hoạt ô NỔ SHOP! Hãy gieo xúc xắc để quyết định số lá Sao Chổi bị lật.`, 'COMET'),
      ...state.logs,
    ].slice(0, 60);
    state.phase = 'ACTION';
    return;
  }

  if (node.type === 'LOSE_CRATE') {
    if ((player.tileImmuneTurns ?? 0) > 0) {
      state.logs = [
        makeLog(state.round, `${player.name} đang uống trà (miễn nhiễm ô sự kiện), không bị mất thùng đồ!`, 'SKILL'),
        ...state.logs,
      ].slice(0, 60);
      state.phase = 'ACTION';
      return;
    }
    if (player.crates <= 0) {
      state.logs = [
        makeLog(state.round, `${player.name} vào ô Mất Thùng Đồ nhưng đang có 0 thùng nên thoát nạn!`, 'INFO'),
        ...state.logs,
      ].slice(0, 60);
    } else if (player.shieldLoseCrate) {
      player.shieldLoseCrate = false;
      state.logs = [
        makeLog(state.round, `Khóa chống rơi đã bảo vệ thùng đồ của ${player.name}!`, 'ACTION'),
        ...state.logs,
      ].slice(0, 60);
    } else {
      const reactive = findReactiveCards(player, 'LOSE_CRATE_TILE');
      if (reactive.length > 0) {
        state.pendingReaction = {
          id: `react_lose_${Date.now()}`,
          type: 'LOSE_CRATE_TILE',
          defenderPlayerId: player.id,
          title: `${player.name} sắp mất 1 thùng đồ!`,
          description: 'Dùng thẻ Xanh phòng thủ để giữ lại thùng đồ?',
          matchingCardIds: reactive.map((c) => c.id),
        };
      } else {
        player.crates -= 1;
        player.stats.cratesLost += 1;
        state.destroyedCratesTotal += 1;
        state.logs = [
          makeLog(state.round, `${player.name} rơi vào ô Mất Thùng Đồ và bị hủy 1 thùng!`, 'COMET'),
          ...state.logs,
        ].slice(0, 60);
      }
    }
    state.phase = 'ACTION';
    return;
  }

  if (node.type === 'SKILL_RESTORE') {
    // CHỈ khôi phục khi thực sự bước vào ô này VÀ kỹ năng đang ở trạng thái đã sử dụng
    if (enteredViaMove && player.skillUsed) {
      player.skillUsed = false;
      state.lastSkillRestore = {
        id: `sr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        playerId: player.id,
        playerName: player.name,
        nodeId: node.id,
        source: 'TILE',
      };
      state.logs = [
        makeLog(
          state.round,
          `KỸ NĂNG ĐÃ HỒI PHỤC! ${player.name} bước vào ô Khôi phục kỹ năng và có thể dùng lại kỹ năng.`,
          'SKILL'
        ),
        ...state.logs,
      ].slice(0, 60);
    } else if (enteredViaMove && !player.skillUsed) {
      state.logs = [
        makeLog(state.round, `${player.name} đi qua ô Khôi phục kỹ năng (kỹ năng vốn đang sẵn sàng).`, 'INFO'),
        ...state.logs,
      ].slice(0, 60);
    }
    state.phase = 'ACTION';
    return;
  }

  state.phase = 'ACTION';
}

/**
 * Bước 3: Chọn hướng di chuyển — quân cờ tự động đi thẳng tới khi hết số bước hoặc gặp ngã rẽ.
 */
export function movePlayerToNode(prevState: GameState, targetNodeId: string): GameState {
  const state = cloneState(prevState);
  if (state.phase !== 'MOVE' || state.remainingSteps <= 0) return state;

  const current = state.players[state.currentPlayerIndex];
  const mover = state.controlledMoverPlayerId
    ? state.players.find((p) => p.id === state.controlledMoverPlayerId) ?? current
    : current;
  const prevNodeId = getPreviousMoveNodeId(state);
  const exactOptions = getAllExactMoveOptions(mover.nodeId, state.remainingSteps, prevNodeId);
  const exactMatch = exactOptions.find((opt) => opt.destinationNodeId === targetNodeId) ?? null;

  let chosenPath: string[];
  let chosenDest: string;
  let chosenSteps: number;
  let chosenStopReason: DirectionalMoveChoice['stopReason'];

  if (exactMatch) {
    chosenPath = exactMatch.path;
    chosenDest = exactMatch.destinationNodeId;
    chosenSteps = exactMatch.steps;
    chosenStopReason = exactMatch.isDeadEnd ? 'DEAD_END' : 'OUT_OF_STEPS';
  } else {
    const choices = getDirectionalMoveChoices(mover.nodeId, state.remainingSteps, prevNodeId);
    const choice = matchDirectionalChoice(choices, targetNodeId);
    if (!choice) return state;
    chosenPath = choice.path;
    chosenDest = choice.destinationNodeId;
    chosenSteps = choice.steps;
    chosenStopReason = choice.stopReason;
  }

  const choice = {
    path: chosenPath,
    destinationNodeId: chosenDest,
    steps: chosenSteps,
    stopReason: chosenStopReason,
  };

  const impactPrevNodeId = choice.path.length >= 2 ? choice.path[choice.path.length - 2] : mover.nodeId;
  const targetNode = BOARD_NODE_MAP[choice.destinationNodeId];

  mover.nodeId = choice.destinationNodeId;
  if (mover.id === current.id) {
    mover.hasMovedThisTurn = true;
  }
  state.remainingSteps -= choice.steps;
  state.movePath = [...state.movePath, ...choice.path.slice(1)];
  state.lastAutoCollect = null;
  state.lastSkillRestore = null;
  extendTurnDeadline(state, MOVE_TIME_BONUS_SECONDS);

  if (state.remainingSteps === 0 || choice.stopReason === 'DEAD_END') {
    state.remainingSteps = 0;
    mover.directionForcedById = null;
    const isControlledOther = mover.id !== current.id;
    state.controlledMoverPlayerId = null;
    state.logs = [
      makeLog(
        state.round,
        isControlledOther
          ? `${current.name} đi giúp ${mover.name} ${choice.steps} bước tới ${targetNode.label}!`
          : `${mover.name} di chuyển ${choice.steps} bước tới ${targetNode.label}.`,
        isControlledOther ? 'SKILL' : 'INFO'
      ),
      ...state.logs,
    ].slice(0, 60);
    const pausedForKick = executeChainPush(state, mover, choice.destinationNodeId, impactPrevNodeId, undefined, true);
    if (!pausedForKick) {
      resolveLandingTile(state, mover, true);
    } else {
      state.phase = 'ACTION';
    }

    // Kỹ năng Nhân Mã Nam (Tốc biến): đổ xí ngầu và di chuyển thêm 1 lần nữa
    const phaseAfterMove = state.phase as GameState['phase'];
    if (
      !isControlledOther &&
      state.extraRollQueued &&
      phaseAfterMove === 'ACTION' &&
      !state.pendingSelection &&
      !state.pendingReaction
    ) {
      state.extraRollQueued = false;
      current.hasRolledThisTurn = false;
      current.hasMovedThisTurn = false;
      state.phase = 'ROLL';
      state.logs = [
        makeLog(state.round, `TỐC BIẾN! ${current.name} được đổ xí ngầu và di chuyển thêm 1 lần nữa!`, 'SKILL'),
        ...state.logs,
      ].slice(0, 60);
    }
  } else {
    state.canCollectCurrentShop = false;
    state.logs = [
      makeLog(
        state.round,
        `${mover.name} đi ${choice.steps} bước tới ${targetNode.label} (còn ${state.remainingSteps} bước — chọn ô tiếp!).`,
        'INFO'
      ),
      ...state.logs,
    ].slice(0, 60);
  }

  return checkGameEndCondition(state);
}

/**
 * Cho phép người chơi dừng lại sớm khi đang đứng tại ngã rẽ và vẫn còn dư bước xúc xắc.
 * Nếu đã bước tới ô này trong lượt (movePath.length > 1), vẫn xử lý đẩy quân & hiệu ứng ô đích.
 */
export function stopMovingEarly(prevState: GameState): GameState {
  const state = cloneState(prevState);
  if (state.phase !== 'MOVE') return state;
  const current = state.players[state.currentPlayerIndex];
  const mover = state.controlledMoverPlayerId
    ? state.players.find((p) => p.id === state.controlledMoverPlayerId) ?? current
    : current;
  const isControlledOther = mover.id !== current.id;
  const movedThisTurn = state.movePath.length > 1;
  const prevNodeId = getPreviousMoveNodeId(state) ?? mover.nodeId;
  state.remainingSteps = 0;
  mover.directionForcedById = null;
  state.controlledMoverPlayerId = null;
  state.lastAutoCollect = null;
  state.lastSkillRestore = null;
  let pausedForKick = false;
  if (movedThisTurn) {
    pausedForKick = executeChainPush(state, mover, mover.nodeId, prevNodeId, undefined, true);
  }
  if (!pausedForKick) {
    resolveLandingTile(state, mover, movedThisTurn);
  } else {
    state.phase = 'ACTION';
  }
  const phaseAfterStop = state.phase as GameState['phase'];
  if (
    !isControlledOther &&
    state.extraRollQueued &&
    phaseAfterStop === 'ACTION' &&
    !state.pendingSelection &&
    !state.pendingReaction
  ) {
    state.extraRollQueued = false;
    current.hasRolledThisTurn = false;
    current.hasMovedThisTurn = false;
    state.phase = 'ROLL';
    state.logs = [
      makeLog(state.round, `TỐC BIẾN! ${current.name} được đổ xí ngầu và di chuyển thêm 1 lần nữa!`, 'SKILL'),
      ...state.logs,
    ].slice(0, 60);
  }
  return checkGameEndCondition(state);
}

/**
 * Bước 5: Thu thập 1 thùng đồ tại Shop hiện tại.
 */
export function collectCrateAtCurrentShop(prevState: GameState): GameState {
  const state = cloneState(prevState);
  const player = state.players[state.currentPlayerIndex];
  const shop = getActiveShopAtNode(state, player.nodeId);
  if (!shop || shop.destroyed || shop.crates <= 0) return state;

  // Nếu đang di chuyển mà bấm thu thập → kết thúc di chuyển tại Shop này
  if (state.phase === 'MOVE') {
    state.remainingSteps = 0;
    state.phase = 'ACTION';
  }

  const canTakeExtra = player.extraCollectAvailable;
  shop.crates -= 1;
  player.crates += 1;
  player.stats.cratesCollected += 1;

  if (canTakeExtra && shop.crates > 0) {
    player.extraCollectAvailable = false;
    state.logs = [
      makeLog(state.round, `${player.name} thu thập 1 thùng đồ tại ${shop.name} (còn được nhặt thêm 1 thùng!).`, 'ACTION'),
      ...state.logs,
    ].slice(0, 60);
  } else {
    player.extraCollectAvailable = false;
    state.logs = [
      makeLog(state.round, `${player.name} thu thập 1 thùng đồ tại ${shop.name}! (Shop còn ${shop.crates} thùng).`, 'ACTION'),
      ...state.logs,
    ].slice(0, 60);
  }

  state.canCollectCurrentShop = shop.crates > 0 && player.extraCollectAvailable;
  return checkGameEndCondition(state);
}

/**
 * Đánh dấu đã hết quyền thu thập bình thường của lượt (dùng nội bộ nếu chỉ cho phép 1 thùng mỗi lần ghé Shop).
 */
export function resolveReaction(
  prevState: GameState,
  cardId: string | null
): GameState {
  const state = cloneState(prevState);
  const reaction = state.pendingReaction;
  if (!reaction) return state;

  const defender = state.players.find((p) => p.id === reaction.defenderPlayerId);
  const attacker = reaction.attackerPlayerId
    ? state.players.find((p) => p.id === reaction.attackerPlayerId)
    : undefined;

  state.pendingReaction = null;
  if (!defender) return state;

  if (cardId) {
    const idx = defender.hand.findIndex((c) => c.id === cardId);
    if (idx !== -1) {
      const [played] = defender.hand.splice(idx, 1);
      state.equipmentDiscard.push(played);
      defender.stats.cardsPlayed += 1;

      if (played.effect === 'TEA_TILE_IMMUNITY') {
        defender.tileImmuneTurns = Math.max(defender.tileImmuneTurns ?? 0, 1);
        state.logs = [
          makeLog(
            state.round,
            `${defender.name} uống "${played.name}" nên miễn nhiễm tác động của ô sự kiện!`,
            'ACTION'
          ),
          ...state.logs,
        ].slice(0, 60);
      } else {
        state.logs = [
          makeLog(state.round, `${defender.name} dùng thẻ "${played.name}" để phòng thủ thành công!`, 'ACTION'),
          ...state.logs,
        ].slice(0, 60);
      }
      extendTurnDeadline(state, CARD_OR_SKILL_TIME_BONUS_SECONDS);
      return checkGameEndCondition(state);
    }
  }

  // Không dùng thẻ phòng thủ → nhận tác động
  if (reaction.type === 'PUSH_STEAL' && attacker) {
    if (defender.crates > 0) {
      defender.crates -= 1;
      defender.stats.cratesLost += 1;
      attacker.crates += 1;
      attacker.stats.cratesStolen += 1;
      state.logs = [
        makeLog(state.round, `${attacker.name} cướp 1 thùng đồ từ ${defender.name}.`, 'STEAL'),
        ...state.logs,
      ].slice(0, 60);
    }
  } else if (reaction.type === 'COMET_PLAYER_HIT' || reaction.type === 'LOSE_CRATE_TILE') {
    if (defender.crates > 0) {
      defender.crates -= 1;
      defender.stats.cratesLost += 1;
      state.destroyedCratesTotal += 1;
      state.logs = [
        makeLog(state.round, `${defender.name} mất 1 thùng đồ (bị loại khỏi trò chơi).`, 'COMET'),
        ...state.logs,
      ].slice(0, 60);
    }
  }

  return checkGameEndCondition(state);
}

/**
 * Xử lý chọn mục tiêu từ pendingSelection (Bus Stop, Discard, Target Player, Target Shop).
 */
export function resolvePendingSelection(
  prevState: GameState,
  value: string | null
): GameState {
  const state = cloneState(prevState);
  const sel = state.pendingSelection;
  if (!sel) return state;

  const player = state.players[state.currentPlayerIndex];

  const resolveAttackTarget = (target: PlayerState): PlayerState | null => {
    if (sel.sourceSkill) return target;
    if (target.id === player.id) return target;
    if (target.cancelNextCardArmed) {
      target.cancelNextCardArmed = false;
      state.logs = [
        makeLog(
          state.round,
          `SAO CŨNG ĐƯỢC! ${target.name} đã huỷ bỏ hiệu ứng thẻ của ${player.name}!`,
          'ACTION'
        ),
        ...state.logs,
      ].slice(0, 60);
      return null;
    }
    if (target.shieldEquipmentCard) {
      target.shieldEquipmentCard = false;
      state.logs = [
        makeLog(
          state.round,
          `NĂNG LƯỢNG TÍCH CỰC! ${target.name} miễn nhiễm thẻ tấn công của ${player.name}!`,
          'SKILL'
        ),
        ...state.logs,
      ].slice(0, 60);
      return null;
    }
    if (target.reflectAttackArmed) {
      target.reflectAttackArmed = false;
      state.logs = [
        makeLog(
          state.round,
          `ĂN MIẾNG TRẢ MIẾNG! ${target.name} phản ngược hiệu ứng thẻ lại cho ${player.name}!`,
          'ACTION'
        ),
        ...state.logs,
      ].slice(0, 60);
      return player;
    }
    return target;
  };

  // Bỏ qua nếu được phép (ví dụ Bus Stop)
  if (value === null) {
    if (sel.kind === 'DISCARD_EXCESS' || sel.kind === 'DISCARD_ONE') {
      return state; // Bắt buộc phải bỏ thẻ
    }
    if (sel.kind === 'TARGET_KICK_DIRECTION') {
      const fallbackDir = sel.validNodeIds?.[0];
      const kicker = state.players.find((p) => p.id === sel.pendingTargetPlayerId) ?? player;
      state.pendingSelection = null;
      if (fallbackDir) {
        executeChainPush(state, kicker, kicker.nodeId, sel.pendingFromNodeId ?? kicker.nodeId, fallbackDir, false);
      }
      if (sel.pendingTileNodeId && sel.pendingTileNodeId === kicker.nodeId && !state.pendingSelection) {
        resolveLandingTile(state, kicker, true);
      }
      return checkGameEndCondition(state);
    }
    state.pendingSelection = null;
    return state;
  }

  if (sel.kind === 'TARGET_KICK_DIRECTION') {
    if (!sel.validNodeIds?.includes(value)) return state;
    const kicker = state.players.find((p) => p.id === sel.pendingTargetPlayerId) ?? player;
    state.pendingSelection = null;
    executeChainPush(state, kicker, kicker.nodeId, sel.pendingFromNodeId ?? kicker.nodeId, value, false);
    if (sel.pendingTileNodeId && sel.pendingTileNodeId === kicker.nodeId && !state.pendingSelection) {
      resolveLandingTile(state, kicker, true);
    }
    return checkGameEndCondition(state);
  }

  if (sel.kind === 'BUS_STOP') {
    if (!sel.validNodeIds?.includes(value)) return state;
    const prevNode = player.nodeId;
    player.nodeId = value;
    state.pendingSelection = null;
    state.lastAutoCollect = null;
    state.logs = [
      makeLog(state.round, `${player.name} dùng "Vé Xe Bus" đi tới ${BOARD_NODE_MAP[value].label}!`, 'ACTION'),
      ...state.logs,
    ].slice(0, 60);
    executeChainPush(state, player, value, prevNode);
    autoCollectAtShop(state, player);
    extendTurnDeadline(state, MOVE_TIME_BONUS_SECONDS);
    return checkGameEndCondition(state);
  }

  if (sel.kind === 'BUS_STOP_FOR_PLAYER') {
    if (!sel.validNodeIds?.includes(value)) return state;
    const target = state.players.find((p) => p.id === sel.pendingTargetPlayerId) ?? player;
    state.pendingSelection = null;
    if ((target.sleepTurns ?? 0) > 0) {
      state.logs = [
        makeLog(state.round, `${target.name} đang ngủ say (Ầu ơ...z.z.z), không thể di chuyển tới trạm xe buýt!`, 'SKILL'),
        ...state.logs,
      ].slice(0, 60);
      return state;
    }
    const prevNode = target.nodeId;
    target.inSchool = false;
    target.nodeId = value;
    state.lastAutoCollect = null;
    state.logs = [
      makeLog(state.round, `${player.name} đưa ${target.name} tới ${BOARD_NODE_MAP[value].label}!`, 'SKILL'),
      ...state.logs,
    ].slice(0, 60);
    executeChainPush(state, target, value, prevNode);
    autoCollectAtShop(state, target);
    extendTurnDeadline(state, MOVE_TIME_BONUS_SECONDS);
    return checkGameEndCondition(state);
  }

  if (sel.kind === 'CHOOSE_DICE_VALUE') {
    const chosen = Number(value);
    if (!Number.isInteger(chosen) || chosen < 1 || chosen > 6) return state;
    state.pendingSelection = null;
    if (state.phase === 'ROLL' || state.shopBoomRollPending) {
      return applyDiceRoll(state, chosen);
    }
    if (state.phase === 'MOVE') {
      state.diceValue = chosen;
      state.remainingSteps = chosen;
      state.logs = [
        makeLog(state.round, `${player.name} dùng "${sel.sourceSkill ? 'Xí Ngầu Hoàn Hảo (Kỹ năng)' : 'Xí Ngầu Hoàn Hảo'}" — đổi xí ngầu thành ${chosen} bước!`, sel.sourceSkill ? 'SKILL' : 'ACTION'),
        ...state.logs,
      ].slice(0, 60);
      return state;
    }
    player.forcedDiceNext = chosen;
    state.logs = [
      makeLog(state.round, `${player.name} dùng "${sel.sourceSkill ? 'Xí Ngầu Hoàn Hảo (Kỹ năng)' : 'Xí Ngầu Hoàn Hảo'}" — lần đổ kế tiếp sẽ ra số ${chosen}.`, sel.sourceSkill ? 'SKILL' : 'ACTION'),
      ...state.logs,
    ].slice(0, 60);
    return state;
  }

  if (sel.kind === 'DISCARD_EXCESS' || sel.kind === 'DISCARD_ONE') {
    const idx = player.hand.findIndex((c) => c.id === value);
    if (idx === -1) return state;
    const [removed] = player.hand.splice(idx, 1);
    state.equipmentDiscard.push(removed);
    state.logs = [
      makeLog(state.round, `${player.name} đã bỏ thẻ "${removed.name}".`, 'INFO'),
      ...state.logs,
    ].slice(0, 60);
    const remaining = (sel.requiredCount ?? 1) - 1;
    if (remaining > 0) {
      state.pendingSelection = {
        ...sel,
        title: `Bỏ bớt ${remaining} thẻ trang bị`,
        requiredCount: remaining,
      };
    } else {
      state.pendingSelection = null;
    }
    return state;
  }

  if (sel.kind === 'TARGET_PLAYER_SWAP') {
    const target = state.players.find((p) => p.id === value);
    if (!target) return state;
    state.pendingSelection = null;
    if (!sel.sourceSkill && target.shieldEquipmentCard) {
      target.shieldEquipmentCard = false;
      state.logs = [
        makeLog(state.round, `Năng lượng tích cực! ${target.name} miễn nhiễm thẻ hoán đổi của ${player.name}!`, 'SKILL'),
        ...state.logs,
      ].slice(0, 60);
      return state;
    }
    const temp = player.nodeId;
    player.nodeId = target.nodeId;
    target.nodeId = temp;
    state.lastAutoCollect = null;
    state.logs = [
      makeLog(state.round, `${player.name} hoán đổi vị trí với ${target.name}!`, 'SKILL'),
      ...state.logs,
    ].slice(0, 60);
    autoCollectAtShop(state, player);
    return checkGameEndCondition(state);
  }

  if (sel.kind === 'TARGET_PLAYER_STEAL') {
    const target = state.players.find((p) => p.id === value);
    if (!target) return state;
    state.pendingSelection = null;
    if (!sel.sourceSkill && target.shieldEquipmentCard) {
      target.shieldEquipmentCard = false;
      state.logs = [
        makeLog(state.round, `Năng lượng tích cực! ${target.name} miễn nhiễm thẻ hút thùng của ${player.name}!`, 'SKILL'),
        ...state.logs,
      ].slice(0, 60);
      return state;
    }
    if (target.crates > 0) {
      if (target.shieldPush) {
        target.shieldPush = false;
        state.logs = [
          makeLog(state.round, `Khiên của ${target.name} đã chặn đứng cú hút thùng của ${player.name}!`, 'ACTION'),
          ...state.logs,
        ].slice(0, 60);
      } else {
        target.crates -= 1;
        target.stats.cratesLost += 1;
        player.crates += 1;
        player.stats.cratesStolen += 1;
        state.logs = [
          makeLog(state.round, `${player.name} cướp 1 thùng đồ từ ${target.name}!`, 'STEAL'),
          ...state.logs,
        ].slice(0, 60);
      }
    }
    return checkGameEndCondition(state);
  }

  if (sel.kind === 'TARGET_PLAYER_SKIP') {
    const target = state.players.find((p) => p.id === value);
    if (!target) return state;
    state.pendingSelection = null;
    if (!sel.sourceSkill && target.shieldEquipmentCard) {
      target.shieldEquipmentCard = false;
      state.logs = [
        makeLog(state.round, `Năng lượng tích cực! ${target.name} miễn nhiễm thẻ dừng lượt của ${player.name}!`, 'SKILL'),
        ...state.logs,
      ].slice(0, 60);
      return state;
    }
    target.skipNextTurn = true;
    state.logs = [
      makeLog(state.round, `${player.name} khiến ${target.name} bị Dừng 1 lượt kế tiếp!`, 'ACTION'),
      ...state.logs,
    ].slice(0, 60);
    return state;
  }

  if (sel.kind === 'TARGET_PLAYER_PUSH') {
    const target = state.players.find((p) => p.id === value);
    if (!target) return state;
    state.pendingSelection = null;
    if (!sel.sourceSkill && target.shieldEquipmentCard) {
      target.shieldEquipmentCard = false;
      state.logs = [
        makeLog(state.round, `Năng lượng tích cực! ${target.name} miễn nhiễm thẻ đẩy của ${player.name}!`, 'SKILL'),
        ...state.logs,
      ].slice(0, 60);
      return state;
    }
    executeChainPush(state, player, target.nodeId, player.nodeId);
    return state;
  }

  if (sel.kind === 'TARGET_PLAYER_RAM_DISCARD') {
    const target = state.players.find((p) => p.id === value);
    if (!target) return state;
    if (target.hand.length > 0) {
      const rIdx = Math.floor(Math.random() * target.hand.length);
      const [discarded] = target.hand.splice(rIdx, 1);
      state.equipmentDiscard.push(discarded);
      state.logs = [
        makeLog(state.round, `HÚC VĂNG! ${player.name} húc rơi thẻ "${discarded.name}" của ${target.name}!`, 'SKILL'),
        ...state.logs,
      ].slice(0, 60);
    } else {
      state.logs = [
        makeLog(state.round, `${player.name} dùng "Húc Văng" lên ${target.name} nhưng không có thẻ trang bị để húc rơi.`, 'SKILL'),
        ...state.logs,
      ].slice(0, 60);
    }
    const pushTargets = Object.keys(getReachableNodes(target.nodeId, 2));
    if (pushTargets.length > 0 && (target.sleepTurns ?? 0) === 0) {
      state.pendingSelection = {
        kind: 'TARGET_DIRECTION_PUSH_2',
        title: `Húc văng ${target.name} đi 2 ô`,
        subtitle: `Chọn 1 ô trong phạm vi 2 bước để đẩy ${target.name} tới.`,
        pendingTargetPlayerId: target.id,
        validNodeIds: pushTargets,
        sourceSkill: true,
      };
    } else {
      state.pendingSelection = null;
    }
    return state;
  }

  if (sel.kind === 'TARGET_DIRECTION_PUSH_2') {
    const target = state.players.find((p) => p.id === sel.pendingTargetPlayerId);
    if (!target || !sel.validNodeIds?.includes(value)) return state;
    state.pendingSelection = null;
    if ((target.sleepTurns ?? 0) > 0) {
      state.logs = [
        makeLog(state.round, `${target.name} đang ngủ say, không thể bị đẩy đi!`, 'SKILL'),
        ...state.logs,
      ].slice(0, 60);
      return state;
    }
    const prevNode = target.nodeId;
    target.nodeId = value;
    state.logs = [
      makeLog(state.round, `${player.name} đẩy ${target.name} tới ${BOARD_NODE_MAP[value].label}!`, 'SKILL'),
      ...state.logs,
    ].slice(0, 60);
    executeChainPush(state, target, value, prevNode);
    return checkGameEndCondition(state);
  }

  if (sel.kind === 'TARGET_PLAYER_PULL_TO_BUS') {
    const target = state.players.find((p) => p.id === value);
    if (!target) return state;
    const stops = BUS_STOP_NODE_IDS.filter((id) => id !== target.nodeId);
    if (stops.length === 0) {
      state.pendingSelection = null;
      return state;
    }
    state.pendingSelection = {
      kind: 'BUS_STOP_FOR_PLAYER',
      title: `Kéo ${target.name} tới trạm xe buýt`,
      subtitle: 'Chọn 1 trạm xe buýt bất kỳ.',
      pendingTargetPlayerId: target.id,
      validNodeIds: stops,
      sourceSkill: true,
    };
    return state;
  }

  if (sel.kind === 'TARGET_PLAYER_TRADE_1_FOR_2') {
    const target = state.players.find((p) => p.id === value);
    if (!target) return state;
    state.pendingSelection = null;
    if (player.hand.length > 0 && target.hand.length > 0) {
      const gIdx = Math.floor(Math.random() * player.hand.length);
      const [given] = player.hand.splice(gIdx, 1);
      const takeCount = Math.min(2, target.hand.length);
      const taken: EquipmentCardDef[] = [];
      for (let i = 0; i < takeCount; i++) {
        const tIdx = Math.floor(Math.random() * target.hand.length);
        const [card] = target.hand.splice(tIdx, 1);
        taken.push(card);
      }
      target.hand.push(given);
      player.hand.push(...taken);
      state.logs = [
        makeLog(
          state.round,
          `CHO ĐI - NHẬN LẠI! ${player.name} tặng "${given.name}" cho ${target.name} và nhận lại ${taken.length} lá bài!`,
          'SKILL'
        ),
        ...state.logs,
      ].slice(0, 60);
      enforceHandLimit(state, player);
    }
    return state;
  }

  if (sel.kind === 'TARGET_PLAYER_HELP_ROLL') {
    const target = state.players.find((p) => p.id === value);
    if (!target) return state;
    state.pendingSelection = null;
    if ((target.sleepTurns ?? 0) > 0) {
      state.logs = [
        makeLog(state.round, `${target.name} đang ngủ say (Ầu ơ...z.z.z), không thể di chuyển!`, 'SKILL'),
        ...state.logs,
      ].slice(0, 60);
      return state;
    }
    if (target.id === player.id) {
      player.hasRolledThisTurn = false;
      player.hasMovedThisTurn = false;
      state.phase = 'ROLL';
      state.logs = [
        makeLog(state.round, `ĐỂ TỚ GIÚP CHO! ${player.name} được đổ lại xí ngầu ngay!`, 'SKILL'),
        ...state.logs,
      ].slice(0, 60);
      return state;
    }
    const roll = Math.floor(Math.random() * 6) + 1;
    state.controlledMoverPlayerId = target.id;
    state.diceValue = roll;
    state.remainingSteps = roll;
    state.movePath = [target.nodeId];
    state.phase = 'MOVE';
    state.logs = [
      makeLog(
        state.round,
        `ĐỂ TỚ GIÚP CHO! ${player.name} đổ được ${roll} để đi giúp ${target.name} theo hướng bạn muốn!`,
        'SKILL'
      ),
      ...state.logs,
    ].slice(0, 60);
    return state;
  }

  if (sel.kind === 'TARGET_PLAYER_BAN_CARDS') {
    const target = state.players.find((p) => p.id === value);
    if (!target) return state;
    state.pendingSelection = null;
    target.cardsBannedTurns = 1;
    state.logs = [
      makeLog(state.round, `TRẬT TỰ!!! ${player.name} cấm ${target.name} dùng bài trang bị trong 1 lượt!`, 'SKILL'),
      ...state.logs,
    ].slice(0, 60);
    return state;
  }

  if (sel.kind === 'TARGET_PLAYER_CANCEL_SKILL') {
    const target = state.players.find((p) => p.id === value);
    if (!target) return state;
    state.pendingSelection = null;
    target.skillUsed = true;
    state.logs = [
      makeLog(state.round, `QUÊN ĐI! ${player.name} đã huỷ và úp kỹ năng nhân vật của ${target.name}!`, 'SKILL'),
      ...state.logs,
    ].slice(0, 60);
    return state;
  }

  if (sel.kind === 'TARGET_PLAYER_SUMMON') {
    const target = state.players.find((p) => p.id === value);
    if (!target) return state;
    state.pendingSelection = null;
    if ((target.sleepTurns ?? 0) > 0) {
      state.logs = [
        makeLog(state.round, `${target.name} đang ngủ say (Ầu ơ...z.z.z), không thể bị triệu hồi!`, 'SKILL'),
        ...state.logs,
      ].slice(0, 60);
      return state;
    }
    if (player.inSchool) {
      target.inSchool = true;
      target.nodeId = 'school-0';
      state.logs = [
        makeLog(state.round, `NƯỚC HOA QUYẾN RŨ! ${player.name} triệu hồi ${target.name} vào chung Trường học!`, 'SKILL'),
        ...state.logs,
      ].slice(0, 60);
      return state;
    }
    const neighbors = ADJACENCY_MAP[player.nodeId] || [];
    const emptyNb = neighbors.find(
      (nid) => !state.players.some((p) => !p.eliminatedInTiebreaker && p.nodeId === nid)
    );
    const dest = emptyNb ?? neighbors[0] ?? player.nodeId;
    target.inSchool = false;
    target.nodeId = dest;
    state.logs = [
      makeLog(
        state.round,
        `NƯỚC HOA QUYẾN RŨ! ${player.name} triệu hồi ${target.name} tới ${BOARD_NODE_MAP[dest].label}!`,
        'SKILL'
      ),
      ...state.logs,
    ].slice(0, 60);
    return checkGameEndCondition(state);
  }

  if (sel.kind === 'TARGET_PLAYER_STEAL_CARD') {
    const rawTarget = state.players.find((p) => p.id === value);
    if (!rawTarget) return state;
    state.pendingSelection = null;
    const target = resolveAttackTarget(rawTarget);
    if (!target) return state;
    if (target.id === player.id) {
      state.logs = [
        makeLog(state.round, `Bị phản đòn nên ${player.name} không thể tự lấy bài của mình.`, 'INFO'),
        ...state.logs,
      ].slice(0, 60);
      return state;
    }
    if (target.hand.length > 0) {
      const rIdx = Math.floor(Math.random() * target.hand.length);
      const [stolen] = target.hand.splice(rIdx, 1);
      player.hand.push(stolen);
      state.logs = [
        makeLog(
          state.round,
          `${player.name} dùng "${sel.sourceSkill ? 'Ngoại Giao Khéo Léo' : 'Siêu Đạo Chích'}" lấy 1 lá trang bị từ tay ${target.name}!`,
          sel.sourceSkill ? 'SKILL' : 'ACTION'
        ),
        ...state.logs,
      ].slice(0, 60);
      enforceHandLimit(state, player);
    }
    return state;
  }

  if (sel.kind === 'TARGET_PLAYER_TRIPWIRE') {
    const rawTarget = state.players.find((p) => p.id === value);
    if (!rawTarget) return state;
    state.pendingSelection = null;
    const target = resolveAttackTarget(rawTarget);
    if (!target) return state;
    if (target.hand.length > 0) {
      const rIdx = Math.floor(Math.random() * target.hand.length);
      const [destroyed] = target.hand.splice(rIdx, 1);
      state.equipmentDiscard.push(destroyed);
      state.logs = [
        makeLog(
          state.round,
          `${player.name} dùng "Giăng Dây Thừng" lên ${target.name} và huỷ thẻ "${destroyed.name}"!`,
          'ACTION'
        ),
        ...state.logs,
      ].slice(0, 60);
    } else {
      state.logs = [
        makeLog(state.round, `${player.name} dùng "Giăng Dây Thừng" lên ${target.name} nhưng không còn thẻ để huỷ.`, 'INFO'),
        ...state.logs,
      ].slice(0, 60);
    }
    return state;
  }

  if (sel.kind === 'TARGET_PLAYER_STOMACH_SKIP') {
    const rawTarget = state.players.find((p) => p.id === value);
    if (!rawTarget) return state;
    state.pendingSelection = null;
    const target = resolveAttackTarget(rawTarget);
    if (!target) return state;
    target.fullSkipTurns = 1;
    state.logs = [
      makeLog(
        state.round,
        `${player.name} dùng "Nhà Xí Vẫy Gọi" lên ${target.name} — mất toàn bộ lượt kế tiếp!`,
        'ACTION'
      ),
      ...state.logs,
    ].slice(0, 60);
    return state;
  }

  if (sel.kind === 'TARGET_PLAYER_FOLLOW') {
    const target = state.players.find((p) => p.id === value);
    if (!target) return state;
    state.pendingSelection = null;
    if ((player.sleepTurns ?? 0) > 0) {
      state.logs = [
        makeLog(state.round, `${player.name} đang ngủ say, không thể đeo bám!`, 'SKILL'),
        ...state.logs,
      ].slice(0, 60);
      return state;
    }
    const prevNode = player.nodeId;
    const neighbors = ADJACENCY_MAP[target.nodeId] || [];
    const emptyNb = neighbors.find(
      (nid) => !state.players.some((p) => !p.eliminatedInTiebreaker && p.nodeId === nid)
    );
    const dest = emptyNb ?? neighbors[0] ?? target.nodeId;
    player.inSchool = target.inSchool && dest === 'school-0';
    player.nodeId = dest;
    state.lastAutoCollect = null;
    state.logs = [
      makeLog(state.round, `${player.name} dùng "Đeo Bám" bám tới ${BOARD_NODE_MAP[dest].label} ngay sát ${target.name}!`, 'ACTION'),
      ...state.logs,
    ].slice(0, 60);
    executeChainPush(state, player, dest, prevNode);
    autoCollectAtShop(state, player);
    return checkGameEndCondition(state);
  }

  if (sel.kind === 'TARGET_PLAYER_SCHOOL_BUDDY') {
    const rawTarget = state.players.find((p) => p.id === value);
    if (!rawTarget) return state;
    state.pendingSelection = null;
    const target = resolveAttackTarget(rawTarget);
    if (!target) return state;
    target.inSchool = true;
    target.nodeId = 'school-0';
    state.logs = [
      makeLog(state.round, `${player.name} dùng "Đôi Bạn Cùng Tiến" kéo ${target.name} vào Trường Học!`, 'ACTION'),
      ...state.logs,
    ].slice(0, 60);
    return state;
  }

  if (sel.kind === 'TARGET_PLAYER_BLACKOUT') {
    const rawTarget = state.players.find((p) => p.id === value);
    if (!rawTarget) return state;
    state.pendingSelection = null;
    const target = resolveAttackTarget(rawTarget);
    if (!target) return state;
    target.noCollectTurns = 1;
    state.logs = [
      makeLog(state.round, `${player.name} dùng "Cúp Điện" lên ${target.name} — cấm lấy thùng hàng tại shop trong 1 lượt!`, 'ACTION'),
      ...state.logs,
    ].slice(0, 60);
    return state;
  }

  if (sel.kind === 'TARGET_PLAYER_SNATCH_CRATE') {
    const rawTarget = state.players.find((p) => p.id === value);
    if (!rawTarget) return state;
    state.pendingSelection = null;
    const target = resolveAttackTarget(rawTarget);
    if (!target) return state;
    if (target.id === player.id) {
      if (player.crates > 0) {
        player.crates -= 1;
        player.stats.cratesLost += 1;
        state.destroyedCratesTotal += 1;
        state.logs = [
          makeLog(state.round, `Bị phản đòn Tranh Hàng! ${player.name} đánh rơi mất 1 thùng hàng!`, 'STEAL'),
          ...state.logs,
        ].slice(0, 60);
      }
      return checkGameEndCondition(state);
    }
    if (target.crates > 0) {
      target.crates -= 1;
      target.stats.cratesLost += 1;
      player.crates += 1;
      player.stats.cratesStolen += 1;
      state.logs = [
        makeLog(state.round, `${player.name} dùng "Tranh Hàng" lấy mất 1 thùng hàng từ ${target.name}!`, 'STEAL'),
        ...state.logs,
      ].slice(0, 60);
    }
    return checkGameEndCondition(state);
  }

  if (sel.kind === 'TARGET_PLAYER_GRADUATE_ONLY') {
    const target = state.players.find((p) => p.id === value);
    if (!target) return state;
    state.pendingSelection = null;
    target.inSchool = false;
    target.nodeId = 'm-mid-g';
    state.logs = [
      makeLog(state.round, `${player.name} dùng "Bài Kiểm Tra A+" lên ${target.name} — đưa về ô Tốt Nghiệp!`, 'ACTION'),
      ...state.logs,
    ].slice(0, 60);
    return state;
  }

  if (sel.kind === 'TARGET_PLAYER_SWAP_FIRST') {
    const first = state.players.find((p) => p.id === value);
    if (!first) return state;
    const others = getActivePlayers(state).filter((p) => p.id !== first.id);
    if (others.length === 0) {
      state.pendingSelection = null;
      return state;
    }
    state.pendingSelection = {
      kind: 'TARGET_PLAYER_SWAP_SECOND',
      title: `Lớp Trưởng Uy Quyền: đổi ${first.name} với ai?`,
      subtitle: 'Chọn người chơi thứ 2 để hoán đổi vị trí.',
      pendingTargetPlayerId: first.id,
      validPlayerIds: others.map((p) => p.id),
    };
    return state;
  }

  if (sel.kind === 'TARGET_PLAYER_SWAP_SECOND') {
    const first = state.players.find((p) => p.id === sel.pendingTargetPlayerId);
    const second = state.players.find((p) => p.id === value);
    if (!first || !second || first.id === second.id) return state;
    state.pendingSelection = null;
    const tempNode = first.nodeId;
    const tempSchool = first.inSchool;
    first.nodeId = second.nodeId;
    first.inSchool = second.inSchool;
    second.nodeId = tempNode;
    second.inSchool = tempSchool;
    state.lastAutoCollect = null;
    state.logs = [
      makeLog(state.round, `${player.name} dùng "Lớp Trưởng Uy Quyền" hoán đổi vị trí giữa ${first.name} và ${second.name}!`, 'ACTION'),
      ...state.logs,
    ].slice(0, 60);
    if (first.id === player.id) autoCollectAtShop(state, first);
    if (second.id === player.id) autoCollectAtShop(state, second);
    return checkGameEndCondition(state);
  }

  if (sel.kind === 'TARGET_PLAYER_DESTROY_CRATE') {
    const target = state.players.find((p) => p.id === value);
    if (!target) return state;
    state.pendingSelection = null;
    if (target.crates > 0) {
      target.crates -= 1;
      target.stats.cratesLost += 1;
      state.destroyedCratesTotal += 1;
      state.logs = [
        makeLog(
          state.round,
          `SAO CÁC CẬU LẠC QUAN QUÁ VẬY? ${player.name} bắt ${target.name} huỷ 1 thùng đồ để làm từ thiện!`,
          'SKILL'
        ),
        ...state.logs,
      ].slice(0, 60);
    }
    return checkGameEndCondition(state);
  }

  if (sel.kind === 'TARGET_PLAYER_GRADUATE_BUS') {
    const target = state.players.find((p) => p.id === value);
    if (!target) return state;
    target.inSchool = false;
    const stops = BUS_STOP_NODE_IDS.filter((id) => id !== target.nodeId);
    state.pendingSelection = {
      kind: 'BUS_STOP_FOR_PLAYER',
      title: `Điểm A+ siêu cấp: đưa ${target.name} tới trạm xe buýt`,
      subtitle: 'Chọn 1 ô xe buýt bất kỳ.',
      pendingTargetPlayerId: target.id,
      validNodeIds: stops.length > 0 ? stops : BUS_STOP_NODE_IDS,
      sourceSkill: true,
    };
    return state;
  }

  if (sel.kind === 'TARGET_PLAYER_FORCE_DIRECTION') {
    const rawTarget = state.players.find((p) => p.id === value);
    if (!rawTarget) return state;
    state.pendingSelection = null;
    const target = resolveAttackTarget(rawTarget);
    if (!target) return state;
    target.directionForcedById = player.id;
    state.logs = [
      makeLog(
        state.round,
        `${player.name} dùng "${sel.sourceSkill ? 'Tạo Độ Khó' : 'Đường Cấm'}" — sẽ chỉ định hướng di chuyển kế tiếp của ${target.name}!`,
        sel.sourceSkill ? 'SKILL' : 'ACTION'
      ),
      ...state.logs,
    ].slice(0, 60);
    return state;
  }

  if (sel.kind === 'TARGET_PLAYER_TILE_IMMUNE') {
    const target = state.players.find((p) => p.id === value);
    if (!target) return state;
    state.pendingSelection = null;
    target.tileImmuneTurns = 1;
    state.logs = [
        makeLog(
          state.round,
          `${player.name} dùng "Uống Trà Không?" lên ${target.name} — miễn nhiễm ô sự kiện trong 1 lượt!`,
          'SKILL'
        ),
        ...state.logs,
      ].slice(0, 60);
      return state;
  }

  if (sel.kind === 'TARGET_PLAYER_REVERSE_DICE') {
    const target = state.players.find((p) => p.id === value);
    if (!target) return state;
    state.pendingSelection = null;
    target.reverseDiceNext = true;
    state.logs = [
      makeLog(
        state.round,
        `${player.name} dùng "Đi Ngược Xu Hướng" lên ${target.name} — đảo ngược mặt xí ngầu kế tiếp!`,
        'SKILL'
      ),
      ...state.logs,
    ].slice(0, 60);
    return state;
  }

  if (sel.kind === 'TARGET_PLAYER_SLEEP') {
    const rawTarget = state.players.find((p) => p.id === value);
    if (!rawTarget) return state;
    state.pendingSelection = null;
    const target = resolveAttackTarget(rawTarget);
    if (!target) return state;
    target.sleepTurns = 1;
    if (state.phase === 'MOVE' && state.players[state.currentPlayerIndex].id === target.id) {
      state.remainingSteps = 0;
      state.phase = 'ACTION';
    }
    state.logs = [
      makeLog(
        state.round,
        `${player.name} dùng "${sel.sourceSkill ? 'Ầu ơ...z.z.z' : 'Dừng Lại!'}" lên ${target.name} — cấm di chuyển 1 lượt!`,
        sel.sourceSkill ? 'SKILL' : 'ACTION'
      ),
      ...state.logs,
    ].slice(0, 60);
    return state;
  }

  if (sel.kind === 'TARGET_SHOP_GRAB') {
    const shop = state.shops.find((s) => s.id === value);
    if (!shop || shop.destroyed || shop.crates <= 0) return state;
    let amount = 1;
    shop.crates -= 1;
    player.crates += 1;
    player.stats.cratesCollected += 1;
    if (player.extraCollectAvailable && shop.crates > 0) {
      shop.crates -= 1;
      player.crates += 1;
      player.stats.cratesCollected += 1;
      player.extraCollectAvailable = false;
      amount += 1;
    } else {
      player.extraCollectAvailable = false;
    }
    state.pendingSelection = null;
    state.lastAutoCollect = {
      id: `collect_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      playerId: player.id,
      playerName: player.name,
      shopId: shop.id,
      shopName: shop.name,
      nodeId: shop.nodeId,
      amount,
    };
    state.logs = [
      makeLog(
        state.round,
        sel.sourceSkill
          ? `${player.name} dùng kỹ năng nhận ${amount} thùng đồ từ ${shop.name}!`
          : sel.title === 'Mua Hàng Online'
            ? `${player.name} dùng "Mua Hàng Online" nhận ${amount} thùng đồ từ ${shop.name}!`
            : `${player.name} nhận ${amount} thùng đồ từ ${shop.name}!`,
        sel.sourceSkill ? 'SKILL' : 'ACTION'
      ),
      ...state.logs,
    ].slice(0, 60);
    return checkGameEndCondition(state);
  }

  if (sel.kind === 'TARGET_SHOP_PROTECT') {
    const shop = state.shops.find((s) => s.id === value);
    if (!shop || shop.destroyed) return state;
    shop.protectedOnce = true;
    state.pendingSelection = null;
    state.logs = [
      makeLog(state.round, `${player.name} dựng mái vòm bảo vệ ${shop.name} khỏi Sao Chổi kế tiếp!`, 'SKILL'),
      ...state.logs,
    ].slice(0, 60);
    return state;
  }

  if (sel.kind === 'TARGET_SHOP_RESTORE') {
    const shop = state.shops.find((s) => s.id === value);
    if (!shop || shop.destroyed) return state;
    shop.crates += 1;
    state.pendingSelection = null;
    state.logs = [
      makeLog(state.round, `${player.name} bổ sung 1 thùng đồ tiếp tế vào ${shop.name}!`, 'SKILL'),
      ...state.logs,
    ].slice(0, 60);
    return state;
  }

  if (sel.kind === 'TARGET_SHOP_TELEPORT') {
    const shop = state.shops.find((s) => s.id === value);
    if (!shop || shop.destroyed) return state;
    player.nodeId = shop.nodeId;
    state.pendingSelection = null;
    state.lastAutoCollect = null;
    state.logs = [
      makeLog(
        state.round,
        sel.title === 'Vé Máy Bay'
          ? `${player.name} dùng "Vé Máy Bay" bay thẳng tới ${shop.name}!`
          : `${player.name} lướt sóng tới ngay ${shop.name}!`,
        sel.title === 'Vé Máy Bay' ? 'ACTION' : 'SKILL'
      ),
      ...state.logs,
    ].slice(0, 60);
    autoCollectAtShop(state, player);
    return checkGameEndCondition(state);
  }

  if (sel.kind === 'TARGET_SHOP_TIEBREAKER') {
    const shop = state.shops.find((s) => s.id === value);
    if (!shop || shop.destroyed) return state;
    shop.crates = 1;
    state.tiebreakerShopId = shop.id;
    state.pendingSelection = null;
    state.phase = 'DRAW';
    state.logs = [
      makeLog(state.round, `Phân thắng bại! 1 thùng đồ vàng đã xuất hiện tại ${shop.name}. Ai lấy trước sẽ chiến thắng!`, 'WIN'),
      ...state.logs,
    ].slice(0, 60);
    return state;
  }

  return state;
}

/**
 * Sử dụng thẻ trang bị (kiểm tra điều kiện Đỏ/Xanh).
 */
export function playEquipmentCard(prevState: GameState, cardId: string): GameState {
  const state = cloneState(prevState);
  const player = state.players[state.currentPlayerIndex];
  const idx = player.hand.findIndex((c) => c.id === cardId);
  if (idx === -1) return state;
  const card = player.hand[idx];

  if (state.phase === 'DRAW' || !player.hasDrawnThisTurn) {
    return state;
  }
  if ((player.cardsBannedTurns ?? 0) > 0 || (player.fullSkipTurns ?? 0) > 0) {
    return state;
  }
  if (card.type === 'RED' && (state.phase === 'COMET_PHASE' || state.phase === 'GAME_OVER')) {
    return state;
  }

  const beforeRoll = !player.hasRolledThisTurn && state.phase !== 'MOVE';
  let consumed = true;

  switch (card.effect) {
    // ============ PHÒNG THỦ (11 lá) ============
    case 'TEA_TILE_IMMUNITY': {
      player.tileImmuneTurns = Math.max(player.tileImmuneTurns ?? 0, 1);
      state.logs = [
        makeLog(state.round, `${player.name} uống "${card.name}" — miễn nhiễm mọi ô sự kiện trên bản đồ (lợi & hại)!`, 'ACTION'),
        ...state.logs,
      ].slice(0, 60);
      break;
    }

    case 'CANCEL_LAST_CARD': {
      player.cancelNextCardArmed = true;
      state.logs = [
        makeLog(state.round, `${player.name} kích hoạt "${card.name}" — tự động huỷ lá tấn công kế tiếp từ người chơi khác!`, 'ACTION'),
        ...state.logs,
      ].slice(0, 60);
      break;
    }

    case 'REFLECT_ATTACK_CARD': {
      player.reflectAttackArmed = true;
      state.logs = [
        makeLog(state.round, `${player.name} kích hoạt "${card.name}" — phản ngược lá tấn công kế tiếp về phía đối thủ!`, 'ACTION'),
        ...state.logs,
      ].slice(0, 60);
      break;
    }

    case 'BUS_TICKET': {
      const stops = BUS_STOP_NODE_IDS.filter((id) => id !== player.nodeId);
      if (player.inSchool || !beforeRoll || stops.length === 0) {
        consumed = false;
      } else {
        state.pendingSelection = {
          kind: 'BUS_STOP',
          title: 'Vé Xe Bus',
          subtitle: 'Chọn 1 trạm xe bus bất kỳ để di chuyển tới ngay.',
          validNodeIds: stops,
        };
      }
      break;
    }

    // ============ TẤN CÔNG (21 lá) ============
    case 'REVEAL_TOP_DECK_CARD': {
      if (state.equipmentDeck.length === 0) {
        consumed = false;
      } else {
        const topCard = state.equipmentDeck[0];
        state.revealedTopCard = topCard;
        state.logs = [
          makeLog(state.round, `${player.name} dùng "${card.name}" — lá trên cùng chồng rút là "${topCard.name}"!`, 'ACTION'),
          ...state.logs,
        ].slice(0, 60);
      }
      break;
    }

    case 'TRIPWIRE_DESTROY_CARD': {
      const victims = getActivePlayers(state).filter((p) => p.id !== player.id && p.hand.length > 0);
      if (victims.length === 0) {
        consumed = false;
      } else {
        state.pendingSelection = {
          kind: 'TARGET_PLAYER_TRIPWIRE',
          title: 'Giăng Dây Thừng',
          subtitle: 'Chọn 1 người chơi để rút ngẫu nhiên và HUỶ 1 lá trang bị trên tay họ.',
          validPlayerIds: victims.map((p) => p.id),
        };
      }
      break;
    }

    case 'STEAL_OPPONENT_CARD': {
      const victims = getActivePlayers(state).filter((p) => p.id !== player.id && p.hand.length > 0);
      if (victims.length === 0) {
        consumed = false;
      } else {
        state.pendingSelection = {
          kind: 'TARGET_PLAYER_STEAL_CARD',
          title: 'Siêu Đạo Chích',
          subtitle: 'Chọn 1 người chơi để lấy 1 lá trang bị trên tay họ.',
          validPlayerIds: victims.map((p) => p.id),
        };
      }
      break;
    }

    case 'SWAP_ANY_TWO_PLAYERS': {
      const active = getActivePlayers(state);
      if (player.inSchool || !beforeRoll || active.length < 2) {
        consumed = false;
      } else {
        state.pendingSelection = {
          kind: 'TARGET_PLAYER_SWAP_FIRST',
          title: 'Lớp Trưởng Uy Quyền',
          subtitle: 'Chọn người chơi thứ 1 (có thể chọn bản thân) để hoán đổi vị trí.',
          validPlayerIds: active.map((p) => p.id),
        };
      }
      break;
    }

    case 'FOLLOW_PLAYER': {
      const others = getActivePlayers(state).filter((p) => p.id !== player.id);
      if (player.inSchool || !beforeRoll || others.length === 0) {
        consumed = false;
      } else {
        state.pendingSelection = {
          kind: 'TARGET_PLAYER_FOLLOW',
          title: 'Đeo Bám',
          subtitle: 'Chọn 1 người chơi để di chuyển tới ô kế bên họ.',
          validPlayerIds: others.map((p) => p.id),
        };
      }
      break;
    }

    case 'STOMACH_SKIP_TURN': {
      const others = getActivePlayers(state).filter((p) => p.id !== player.id);
      if (others.length === 0) {
        consumed = false;
      } else {
        state.pendingSelection = {
          kind: 'TARGET_PLAYER_STOMACH_SKIP',
          title: 'Nhà Xí Vẫy Gọi',
          subtitle: 'Chọn 1 người chơi khác bị tiêu chảy, mất toàn bộ 1 lượt.',
          validPlayerIds: others.map((p) => p.id),
        };
      }
      break;
    }

    case 'LIBRA_PERFUME_SUMMON': {
      const others = getActivePlayers(state).filter((p) => p.id !== player.id);
      if (others.length === 0) {
        consumed = false;
      } else {
        state.pendingSelection = {
          kind: 'TARGET_PLAYER_SUMMON',
          title: 'Nước Hoa Thiên Bình',
          subtitle: player.inSchool
            ? 'Chọn 1 người chơi để triệu hồi vào chung Trường Học!'
            : 'Chọn 1 người chơi để triệu hồi tới ô kế bên bạn.',
          validPlayerIds: others.map((p) => p.id),
        };
      }
      break;
    }

    case 'ROADBLOCK_FORCE_DIR': {
      const others = getActivePlayers(state).filter((p) => p.id !== player.id);
      if (others.length === 0) {
        consumed = false;
      } else {
        state.pendingSelection = {
          kind: 'TARGET_PLAYER_FORCE_DIRECTION',
          title: 'Đường Cấm',
          subtitle: 'Chọn 1 người chơi để chỉ định hướng di chuyển của họ.',
          validPlayerIds: others.map((p) => p.id),
        };
      }
      break;
    }

    case 'HITCHHIKE_SHARE_CRATE': {
      player.hitchhikeArmed = true;
      state.logs = [
        makeLog(state.round, `${player.name} kích hoạt "${card.name}" — chờ lấy ké 1 thùng hàng khi đối thủ ghé shop >= 2 thùng!`, 'ACTION'),
        ...state.logs,
      ].slice(0, 60);
      break;
    }

    case 'ALL_TO_SCHOOL': {
      for (const p of getActivePlayers(state)) {
        p.inSchool = true;
        p.nodeId = 'school-0';
      }
      state.logs = [
        makeLog(state.round, `${player.name} dùng "${card.name}" — tất cả người chơi đều bị đưa vào Trường Học ôn bài!`, 'ACTION'),
        ...state.logs,
      ].slice(0, 60);
      break;
    }

    case 'PULL_FRIEND_TO_SCHOOL': {
      const others = getActivePlayers(state).filter((p) => p.id !== player.id);
      if (!player.inSchool || others.length === 0) {
        consumed = false;
      } else {
        state.pendingSelection = {
          kind: 'TARGET_PLAYER_SCHOOL_BUDDY',
          title: 'Đôi Bạn Cùng Tiến',
          subtitle: 'Chọn 1 người chơi khác vào Trường Học chung với bạn!',
          validPlayerIds: others.map((p) => p.id),
        };
      }
      break;
    }

    case 'STOP_MOVE_TURN': {
      const others = getActivePlayers(state).filter((p) => p.id !== player.id);
      if (others.length === 0) {
        consumed = false;
      } else {
        state.pendingSelection = {
          kind: 'TARGET_PLAYER_SLEEP',
          title: 'Dừng Lại',
          subtitle: 'Chọn 1 người chơi bị cấm di chuyển trong 1 lượt dưới mọi hình thức.',
          validPlayerIds: others.map((p) => p.id),
        };
      }
      break;
    }

    case 'BLACKOUT_NO_COLLECT': {
      const others = getActivePlayers(state).filter((p) => p.id !== player.id);
      if (others.length === 0) {
        consumed = false;
      } else {
        state.pendingSelection = {
          kind: 'TARGET_PLAYER_BLACKOUT',
          title: 'Cúp Điện',
          subtitle: 'Chọn 1 người chơi bị cấm lấy thùng hàng tại shop trong 1 lượt.',
          validPlayerIds: others.map((p) => p.id),
        };
      }
      break;
    }

    case 'SNATCH_CRATE': {
      const rich = getActivePlayers(state).filter((p) => p.id !== player.id && p.crates > 0);
      if (rich.length === 0) {
        consumed = false;
      } else {
        state.pendingSelection = {
          kind: 'TARGET_PLAYER_SNATCH_CRATE',
          title: 'Tranh Hàng',
          subtitle: 'Chọn 1 người chơi đang có thùng hàng để lấy 1 thùng.',
          validPlayerIds: rich.map((p) => p.id),
        };
      }
      break;
    }

    // ============ HỖ TRỢ (16 lá) ============
    case 'SET_DICE_VALUE': {
      const chosen = Math.min(6, Math.max(1, card.value ?? 1));
      if (state.phase === 'ACTION' && !state.shopBoomRollPending) {
        consumed = false;
        break;
      }
      if (player.inSchool && !state.shopBoomRollPending && chosen !== 1 && chosen !== 6) {
        consumed = false;
        break;
      }
      if (state.phase === 'ROLL' || state.shopBoomRollPending) {
        const removeIdx = player.hand.findIndex((c) => c.id === cardId);
        if (removeIdx !== -1) {
          const [removed] = player.hand.splice(removeIdx, 1);
          state.equipmentDiscard.push(removed);
        }
        player.stats.cardsPlayed += 1;
        state.logs = [
          makeLog(state.round, `${player.name} dùng "${card.name}" — biến xí ngầu thành số ${chosen}!`, 'ACTION'),
          ...state.logs,
        ].slice(0, 60);
        return applyDiceRoll(state, chosen);
      }
      if (state.phase === 'MOVE') {
        state.diceValue = chosen;
        state.remainingSteps = chosen;
        state.logs = [
          makeLog(state.round, `${player.name} dùng "${card.name}" — đổi số bước thành ${chosen}!`, 'ACTION'),
          ...state.logs,
        ].slice(0, 60);
      } else {
        consumed = false;
      }
      break;
    }

    case 'DRAW_1_CARD': {
      const drawn = pullEquipmentCard(state);
      if (!drawn) {
        consumed = false;
        break;
      }
      player.hand.push(drawn);
      state.lastDrawEvent = {
        id: `draw_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        playerId: player.id,
        playerUid: player.uid,
        playerName: player.name,
        cardName: drawn.name,
        cardType: drawn.type,
        source: 'TURN',
      };
      state.logs = [
        makeLog(state.round, `${player.name} dùng "${card.name}" và rút thêm +1 thẻ.`, 'ACTION'),
        ...state.logs,
      ].slice(0, 60);
      break;
    }

    case 'ALL_DRAW_1_CARD': {
      let count = 0;
      for (const p of getActivePlayers(state)) {
        const drawn = pullEquipmentCard(state);
        if (drawn) {
          p.hand.push(drawn);
          count += 1;
        }
      }
      state.logs = [
        makeLog(state.round, `${player.name} dùng "${card.name}" — mỗi người chơi nhận thêm 1 lá trang bị (tổng ${count} lá).`, 'ACTION'),
        ...state.logs,
      ].slice(0, 60);
      break;
    }

    case 'A_PLUS_GRADUATE': {
      const inSchoolPlayers = getActivePlayers(state).filter((p) => p.inSchool);
      if (inSchoolPlayers.length === 0) {
        consumed = false;
      } else {
        state.pendingSelection = {
          kind: 'TARGET_PLAYER_GRADUATE_ONLY',
          title: 'Bài Kiểm Tra A+',
          subtitle: 'Chọn 1 người chơi đang trong Trường Học để ra khỏi trường về ô Tốt Nghiệp.',
          validPlayerIds: inSchoolPlayers.map((p) => p.id),
        };
      }
      break;
    }

    case 'FLIGHT_TO_SHOP': {
      const aliveShops = state.shops.filter((s) => !s.destroyed);
      if (player.inSchool || !beforeRoll || aliveShops.length === 0) {
        consumed = false;
      } else {
        state.pendingSelection = {
          kind: 'TARGET_SHOP_TELEPORT',
          title: 'Vé Máy Bay',
          subtitle: 'Chọn 1 shop bất kỳ để dịch chuyển tới ngay.',
          validShopIds: aliveShops.map((s) => s.id),
        };
      }
      break;
    }

    case 'ONLINE_BUY_CRATE': {
      const validShops = state.shops.filter((s) => !s.destroyed && s.crates > 0);
      if (validShops.length === 0) {
        consumed = false;
      } else {
        state.pendingSelection = {
          kind: 'TARGET_SHOP_GRAB',
          title: 'Mua Hàng Online',
          subtitle: 'Chọn 1 shop còn hàng để nhận ngay 1 thùng hàng.',
          validShopIds: validShops.map((s) => s.id),
        };
      }
      break;
    }

    case 'PERFECT_DICE_CARD': {
      if (state.phase === 'ACTION' && !state.shopBoomRollPending) {
        consumed = false;
      } else {
        state.pendingSelection = {
          kind: 'CHOOSE_DICE_VALUE',
          title: 'Xí Ngầu Hoàn Hảo',
          subtitle: 'Chọn bất kỳ mặt xí ngầu nào (1–6) bạn muốn.',
        };
      }
      break;
    }

    case 'PATIN_BOOST_2': {
      if (player.inSchool || (state.phase === 'ACTION' && !state.shopBoomRollPending)) {
        consumed = false;
      } else {
        if (state.phase === 'MOVE') {
          state.remainingSteps += 2;
        } else {
          player.bonusDiceNext += 2;
        }
        state.logs = [
          makeLog(state.round, `${player.name} dùng "${card.name}" (+2 ô di chuyển trong lượt)!`, 'ACTION'),
          ...state.logs,
        ].slice(0, 60);
      }
      break;
    }

    default:
      consumed = false;
  }

  if (consumed) {
    const removeIdx = player.hand.findIndex((c) => c.id === cardId);
    if (removeIdx !== -1) {
      const [removed] = player.hand.splice(removeIdx, 1);
      state.equipmentDiscard.push(removed);
    }
    player.stats.cardsPlayed += 1;
    extendTurnDeadline(state, CARD_OR_SKILL_TIME_BONUS_SECONDS);
    if (!state.pendingSelection) {
      enforceHandLimit(state, player);
    }
  }

  return state;
}

/**
 * Kích hoạt kỹ năng riêng của cung hoàng đạo (1 lần đến khi được hồi phục).
 */
export function useZodiacSkill(prevState: GameState): GameState {
  const state = cloneState(prevState);
  const player = state.players[state.currentPlayerIndex];
  const z = ZODIAC_MAP[player.zodiacId];
  if (
    player.skillUsed ||
    state.phase === 'DRAW' ||
    !player.hasDrawnThisTurn ||
    state.phase === 'GAME_OVER' ||
    state.pendingSelection ||
    state.pendingReaction ||
    state.activeCometReveal ||
    (z.skillTiming === 'OWN_TURN' && state.phase === 'COMET_PHASE')
  ) {
    return state;
  }
  let activated = true;
  const activePlayers = getActivePlayers(state);
  const others = activePlayers.filter((p) => p.id !== player.id);

  switch (z.skillEffect) {
    case 'RAM_DISCARD_PUSH_2': {
      if (others.length === 0) {
        activated = false;
      } else {
        state.pendingSelection = {
          kind: 'TARGET_PLAYER_RAM_DISCARD',
          title: `Kỹ năng ${z.skillName}`,
          subtitle: 'Chọn 1 người chơi khác để húc rơi 1 lá bài và đẩy đi 2 ô.',
          validPlayerIds: others.map((p) => p.id),
          sourceSkill: true,
        };
      }
      break;
    }

    case 'PULL_TO_BUS': {
      state.pendingSelection = {
        kind: 'TARGET_PLAYER_PULL_TO_BUS',
        title: `Kỹ năng ${z.skillName}`,
        subtitle: 'Chọn 1 người chơi (có thể chọn bản thân) để kéo đến trạm xe buýt.',
        validPlayerIds: activePlayers.map((p) => p.id),
        sourceSkill: true,
      };
      break;
    }

    case 'RECOVER_2_DISCARD': {
      if (state.equipmentDiscard.length === 0) {
        activated = false;
      } else {
        const count = Math.min(2, state.equipmentDiscard.length);
        const pickedNames: string[] = [];
        for (let i = 0; i < count; i++) {
          const rIdx = Math.floor(Math.random() * state.equipmentDiscard.length);
          const [card] = state.equipmentDiscard.splice(rIdx, 1);
          player.hand.push(card);
          pickedNames.push(card.name);
        }
        state.logs = [
          makeLog(
            state.round,
            `BỎ UỔNG VẬY? ${player.name} rút ngẫu nhiên ${count} lá từ chồng bài bỏ: ${pickedNames.join(', ')}.`,
            'SKILL'
          ),
          ...state.logs,
        ].slice(0, 60);
      }
      break;
    }

    case 'TRADE_1_FOR_2': {
      const eligible = others.filter((p) => p.hand.length > 0);
      if (player.hand.length === 0 || eligible.length === 0) {
        activated = false;
      } else {
        state.pendingSelection = {
          kind: 'TARGET_PLAYER_TRADE_1_FOR_2',
          title: `Kỹ năng ${z.skillName}`,
          subtitle: 'Chọn 1 người chơi để tặng 1 lá và nhận lại 2 lá ngẫu nhiên.',
          validPlayerIds: eligible.map((p) => p.id),
          sourceSkill: true,
        };
      }
      break;
    }

    case 'HELP_REROLL_MOVE': {
      state.pendingSelection = {
        kind: 'TARGET_PLAYER_HELP_ROLL',
        title: `Kỹ năng ${z.skillName}`,
        subtitle: 'Chọn 1 người chơi (có thể chọn bản thân) để đổ lại xí ngầu và đi giúp họ.',
        validPlayerIds: activePlayers.map((p) => p.id),
        sourceSkill: true,
      };
      break;
    }

    case 'COPY_LAST_USED_CARD': {
      const lastUsed = state.equipmentDiscard[state.equipmentDiscard.length - 1];
      if (!lastUsed) {
        activated = false;
      } else {
        const copy: EquipmentCardDef = {
          ...lastUsed,
          id: `copy_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        };
        player.hand.push(copy);
        state.logs = [
          makeLog(state.round, `SAO CHÉP! ${player.name} sao chép lá "${lastUsed.name}" về tay!`, 'SKILL'),
          ...state.logs,
        ].slice(0, 60);
      }
      break;
    }

    case 'GRAB_FOOD_SHOP_CRATE': {
      const foodShops = state.shops.filter(
        (s) => !s.destroyed && s.crates > 0 && FOOD_SHOP_CATEGORIES.has(s.category)
      );
      if (foodShops.length === 0) {
        activated = false;
      } else {
        state.pendingSelection = {
          kind: 'TARGET_SHOP_GRAB',
          title: `Kỹ năng ${z.skillName}`,
          subtitle: 'Chọn 1 shop đồ ăn còn thùng hàng để lấy ngay 1 thùng.',
          validShopIds: foodShops.map((s) => s.id),
          sourceSkill: true,
        };
      }
      break;
    }

    case 'PERFECT_DICE': {
      state.pendingSelection = {
        kind: 'CHOOSE_DICE_VALUE',
        title: `Kỹ năng ${z.skillName}`,
        subtitle: 'Chọn bất kỳ mặt xí ngầu nào (1–6) bạn muốn.',
        validDiceValues: [1, 2, 3, 4, 5, 6],
        sourceSkill: true,
      };
      break;
    }

    case 'IMMUNE_EQUIP_CARD': {
      player.shieldEquipmentCard = true;
      break;
    }

    case 'INTERCEPT_SHOP_COLLECT': {
      player.interceptCollectArmed = true;
      break;
    }

    case 'BAN_CARDS_TURN': {
      const targets = others.length > 0 ? others : activePlayers;
      state.pendingSelection = {
        kind: 'TARGET_PLAYER_BAN_CARDS',
        title: `Kỹ năng ${z.skillName}`,
        subtitle: 'Chọn 1 người chơi bị cấm dùng bài trang bị trong 1 lượt.',
        validPlayerIds: targets.map((p) => p.id),
        sourceSkill: true,
      };
      break;
    }

    case 'CANCEL_OPPONENT_SKILL': {
      const canCancel = others.filter((p) => !p.skillUsed);
      if (canCancel.length === 0) {
        activated = false;
      } else {
        state.pendingSelection = {
          kind: 'TARGET_PLAYER_CANCEL_SKILL',
          title: `Kỹ năng ${z.skillName}`,
          subtitle: 'Chọn 1 người chơi khác để huỷ và úp thẻ kỹ năng của họ.',
          validPlayerIds: canCancel.map((p) => p.id),
          sourceSkill: true,
        };
      }
      break;
    }

    case 'SUMMON_NEXT_OR_SCHOOL': {
      if (others.length === 0) {
        activated = false;
      } else {
        state.pendingSelection = {
          kind: 'TARGET_PLAYER_SUMMON',
          title: `Kỹ năng ${z.skillName}`,
          subtitle: player.inSchool
            ? 'Bạn đang ở trường — chọn 1 người để triệu hồi vào chung trường.'
            : 'Chọn 1 người chơi để triệu hồi tới ô kế bên bạn.',
          validPlayerIds: others.map((p) => p.id),
          sourceSkill: true,
        };
      }
      break;
    }

    case 'STEAL_RANDOM_CARD': {
      const hasCards = others.filter((p) => p.hand.length > 0);
      if (hasCards.length === 0) {
        activated = false;
      } else {
        state.pendingSelection = {
          kind: 'TARGET_PLAYER_STEAL_CARD',
          title: `Kỹ năng ${z.skillName}`,
          subtitle: 'Chọn 1 người chơi khác để rút ngẫu nhiên 1 lá trang bị.',
          validPlayerIds: hasCards.map((p) => p.id),
          sourceSkill: true,
        };
      }
      break;
    }

    case 'DESTROY_OPPONENT_CRATE': {
      const hasCrates = others.filter((p) => p.crates > 0);
      if (hasCrates.length === 0) {
        activated = false;
      } else {
        state.pendingSelection = {
          kind: 'TARGET_PLAYER_DESTROY_CRATE',
          title: `Kỹ năng ${z.skillName}`,
          subtitle: 'Chọn 1 người chơi bắt họ huỷ 1 thùng đồ làm từ thiện.',
          validPlayerIds: hasCrates.map((p) => p.id),
          sourceSkill: true,
        };
      }
      break;
    }

    case 'OTHERS_DISCARD_1': {
      const dropped: string[] = [];
      for (const o of others) {
        if (o.hand.length > 0) {
          const rIdx = Math.floor(Math.random() * o.hand.length);
          const [card] = o.hand.splice(rIdx, 1);
          state.equipmentDiscard.push(card);
          dropped.push(o.name);
        }
      }
      state.logs = [
        makeLog(
          state.round,
          dropped.length > 0
            ? `CHƠI CÔNG BẰNG! Tất cả người chơi khác (${dropped.join(', ')}) phải bỏ 1 lá trang bị — riêng ${player.name} không cần bỏ!`
            : `CHƠI CÔNG BẰNG! Không có người chơi khác nào còn bài để bỏ.`,
          'SKILL'
        ),
        ...state.logs,
      ].slice(0, 60);
      break;
    }

    case 'EXTRA_ROLL_MOVE': {
      if (state.phase === 'MOVE' || state.phase === 'ROLL') {
        state.extraRollQueued = true;
      } else {
        player.hasRolledThisTurn = false;
        player.hasMovedThisTurn = false;
        state.phase = 'ROLL';
      }
      break;
    }

    case 'TELEPORT_STOCKED_SHOP': {
      if ((player.sleepTurns ?? 0) > 0) {
        activated = false;
      } else {
        const stocked = state.shops.filter((s) => !s.destroyed && s.crates > 0);
        if (stocked.length === 0) {
          activated = false;
        } else {
          state.pendingSelection = {
            kind: 'TARGET_SHOP_TELEPORT',
            title: `Kỹ năng ${z.skillName}`,
            subtitle: 'Chọn 1 shop đang có thùng đồ để dịch chuyển đến ngay.',
            validShopIds: stocked.map((s) => s.id),
            sourceSkill: true,
          };
        }
      }
      break;
    }

    case 'GRADUATE_TO_BUS': {
      const inSchoolPlayers = activePlayers.filter((p) => p.inSchool);
      const pool = inSchoolPlayers.length > 0 ? inSchoolPlayers : activePlayers;
      state.pendingSelection = {
        kind: 'TARGET_PLAYER_GRADUATE_BUS',
        title: `Kỹ năng ${z.skillName}`,
        subtitle: 'Chọn bản thân hoặc 1 người chơi để ra khỏi trường và đến trạm xe buýt.',
        validPlayerIds: pool.map((p) => p.id),
        sourceSkill: true,
      };
      break;
    }

    case 'FORCE_DIRECTION': {
      const targets = others.length > 0 ? others : activePlayers;
      state.pendingSelection = {
        kind: 'TARGET_PLAYER_FORCE_DIRECTION',
        title: `Kỹ năng ${z.skillName}`,
        subtitle: 'Chọn 1 người chơi để chỉ định hướng di chuyển kế tiếp của họ.',
        validPlayerIds: targets.map((p) => p.id),
        sourceSkill: true,
      };
      break;
    }

    case 'TILE_IMMUNITY': {
      state.pendingSelection = {
        kind: 'TARGET_PLAYER_TILE_IMMUNE',
        title: `Kỹ năng ${z.skillName}`,
        subtitle: 'Chọn 1 người chơi miễn nhiễm tác động của ô sự kiện trên bản đồ.',
        validPlayerIds: activePlayers.map((p) => p.id),
        sourceSkill: true,
      };
      break;
    }

    case 'REVERSE_OPPONENT_DICE': {
      if (others.length === 0) {
        activated = false;
      } else {
        state.pendingSelection = {
          kind: 'TARGET_PLAYER_REVERSE_DICE',
          title: `Kỹ năng ${z.skillName}`,
          subtitle: 'Chọn 1 người chơi khác phải nhận mặt ngược lại của xí ngầu.',
          validPlayerIds: others.map((p) => p.id),
          sourceSkill: true,
        };
      }
      break;
    }

    case 'SLEEP_PLAYER': {
      state.pendingSelection = {
        kind: 'TARGET_PLAYER_SLEEP',
        title: `Kỹ năng ${z.skillName}`,
        subtitle: 'Chọn 1 người chơi (có thể chọn bản thân) để ru ngủ, không thể di chuyển.',
        validPlayerIds: activePlayers.map((p) => p.id),
        sourceSkill: true,
      };
      break;
    }

    case 'SHARE_REMAINING_CRATES': {
      player.shareCratesArmed = true;
      break;
    }
  }

  if (activated) {
    player.skillUsed = true;
    extendTurnDeadline(state, CARD_OR_SKILL_TIME_BONUS_SECONDS);
    state.logs = [
      makeLog(state.round, `${player.name} (${z.name}) kích hoạt kỹ năng "${z.skillName}"!`, 'SKILL'),
      ...state.logs,
    ].slice(0, 60);
    if (!state.pendingSelection) {
      enforceHandLimit(state, player);
    }
    return checkGameEndCondition(state);
  }
  return state;
}

export interface ValidSkillTargets {
  playable: boolean;
  reason?: string;
  targetMode: 'NONE' | 'PLAYER' | 'SHOP' | 'NODE' | 'DICE';
  playerIds: string[];
  shopIds: string[];
  nodeIds: string[];
  diceValues: number[];
}

/**
 * Kiểm tra điều kiện và danh sách mục tiêu hợp lệ của kỹ năng nhân vật mà không tiêu hao kỹ năng.
 */
export function getValidSkillTargets(prevState: GameState): ValidSkillTargets {
  const player = prevState.players[prevState.currentPlayerIndex];
  const z = ZODIAC_MAP[player.zodiacId];
  const empty = (reason: string): ValidSkillTargets => ({
    playable: false,
    reason,
    targetMode: 'NONE',
    playerIds: [],
    shopIds: [],
    nodeIds: [],
    diceValues: [],
  });

  if (player.skillUsed) return empty('Kỹ năng đã được sử dụng.');
  if (prevState.phase === 'DRAW' || !player.hasDrawnThisTurn) {
    return empty('Hãy rút bài đầu lượt trước khi thực hiện hành động.');
  }
  if (prevState.phase === 'GAME_OVER') return empty('Trận đấu đã kết thúc.');
  if (prevState.pendingSelection || prevState.pendingReaction || prevState.activeCometReveal) {
    return empty('Hãy hoàn thành sự kiện hiện tại trước.');
  }
  if (z.skillTiming === 'OWN_TURN' && prevState.phase === 'COMET_PHASE') {
    return empty('Không thể dùng kỹ năng trong lượt ở pha Sao Chổi.');
  }

  const activePlayers = getActivePlayers(prevState);
  const others = activePlayers.filter((p) => p.id !== player.id);

  switch (z.skillEffect) {
    case 'RAM_DISCARD_PUSH_2':
      return others.length === 0
        ? empty('Chưa có đối thủ hợp lệ để húc văng.')
        : { playable: true, targetMode: 'PLAYER', playerIds: others.map((p) => p.id), shopIds: [], nodeIds: [], diceValues: [] };

    case 'PULL_TO_BUS':
    case 'HELP_REROLL_MOVE':
    case 'TILE_IMMUNITY':
    case 'SLEEP_PLAYER':
      return { playable: true, targetMode: 'PLAYER', playerIds: activePlayers.map((p) => p.id), shopIds: [], nodeIds: [], diceValues: [] };

    case 'RECOVER_2_DISCARD':
      return prevState.equipmentDiscard.length === 0
        ? empty('Chồng bài đã sử dụng đang trống.')
        : { playable: true, targetMode: 'NONE', playerIds: [], shopIds: [], nodeIds: [], diceValues: [] };

    case 'TRADE_1_FOR_2': {
      const eligible = others.filter((p) => p.hand.length > 0);
      if (player.hand.length === 0) return empty('Bạn cần có ít nhất 1 lá bài trên tay để trao đổi.');
      return eligible.length === 0
        ? empty('Không có đối thủ nào còn bài để trao đổi.')
        : { playable: true, targetMode: 'PLAYER', playerIds: eligible.map((p) => p.id), shopIds: [], nodeIds: [], diceValues: [] };
    }

    case 'COPY_LAST_USED_CARD':
      return prevState.equipmentDiscard.length === 0
        ? empty('Chưa có lá bài trang bị nào vừa được sử dụng.')
        : { playable: true, targetMode: 'NONE', playerIds: [], shopIds: [], nodeIds: [], diceValues: [] };

    case 'GRAB_FOOD_SHOP_CRATE': {
      const foodShops = prevState.shops.filter(
        (s) => !s.destroyed && s.crates > 0 && FOOD_SHOP_CATEGORIES.has(s.category)
      );
      return foodShops.length === 0
        ? empty('Không còn shop đồ ăn nào có thùng hàng.')
        : { playable: true, targetMode: 'SHOP', playerIds: [], shopIds: foodShops.map((s) => s.id), nodeIds: [], diceValues: [] };
    }

    case 'PERFECT_DICE':
      return { playable: true, targetMode: 'DICE', playerIds: [], shopIds: [], nodeIds: [], diceValues: [1, 2, 3, 4, 5, 6] };

    case 'BAN_CARDS_TURN':
    case 'FORCE_DIRECTION': {
      const targets = others.length > 0 ? others : activePlayers;
      return { playable: true, targetMode: 'PLAYER', playerIds: targets.map((p) => p.id), shopIds: [], nodeIds: [], diceValues: [] };
    }

    case 'CANCEL_OPPONENT_SKILL': {
      const canCancel = others.filter((p) => !p.skillUsed);
      return canCancel.length === 0
        ? empty('Không có đối thủ nào còn kỹ năng chưa sử dụng.')
        : { playable: true, targetMode: 'PLAYER', playerIds: canCancel.map((p) => p.id), shopIds: [], nodeIds: [], diceValues: [] };
    }

    case 'SUMMON_NEXT_OR_SCHOOL':
    case 'REVERSE_OPPONENT_DICE':
      return others.length === 0
        ? empty('Chưa có đối thủ hợp lệ.')
        : { playable: true, targetMode: 'PLAYER', playerIds: others.map((p) => p.id), shopIds: [], nodeIds: [], diceValues: [] };

    case 'STEAL_RANDOM_CARD': {
      const hasCards = others.filter((p) => p.hand.length > 0);
      return hasCards.length === 0
        ? empty('Không có đối thủ nào đang giữ bài trên tay.')
        : { playable: true, targetMode: 'PLAYER', playerIds: hasCards.map((p) => p.id), shopIds: [], nodeIds: [], diceValues: [] };
    }

    case 'DESTROY_OPPONENT_CRATE': {
      const hasCrates = others.filter((p) => p.crates > 0);
      return hasCrates.length === 0
        ? empty('Chưa có đối thủ nào đang giữ thùng hàng.')
        : { playable: true, targetMode: 'PLAYER', playerIds: hasCrates.map((p) => p.id), shopIds: [], nodeIds: [], diceValues: [] };
    }

    case 'TELEPORT_STOCKED_SHOP': {
      if ((player.sleepTurns ?? 0) > 0) return empty('Bạn đang ngủ, không thể dịch chuyển.');
      const stocked = prevState.shops.filter((s) => !s.destroyed && s.crates > 0);
      return stocked.length === 0
        ? empty('Không còn shop nào có thùng đồ.')
        : { playable: true, targetMode: 'SHOP', playerIds: [], shopIds: stocked.map((s) => s.id), nodeIds: [], diceValues: [] };
    }

    case 'GRADUATE_TO_BUS': {
      const inSchoolPlayers = activePlayers.filter((p) => p.inSchool);
      const pool = inSchoolPlayers.length > 0 ? inSchoolPlayers : activePlayers;
      return { playable: true, targetMode: 'PLAYER', playerIds: pool.map((p) => p.id), shopIds: [], nodeIds: [], diceValues: [] };
    }

    case 'IMMUNE_EQUIP_CARD':
    case 'INTERCEPT_SHOP_COLLECT':
    case 'OTHERS_DISCARD_1':
    case 'EXTRA_ROLL_MOVE':
    case 'SHARE_REMAINING_CRATES':
      return { playable: true, targetMode: 'NONE', playerIds: [], shopIds: [], nodeIds: [], diceValues: [] };
  }
}

/**
 * Kích hoạt kỹ năng nhân vật kèm mục tiêu đã chọn & xác nhận (tương tự playEquipmentCardWithTarget).
 */
export function useZodiacSkillWithTarget(
  prevState: GameState,
  targetId?: string
): GameState {
  const valid = getValidSkillTargets(prevState);
  if (!valid.playable) return prevState;

  if (valid.targetMode !== 'NONE' && targetId !== undefined) {
    const preTargetOk =
      (valid.targetMode === 'PLAYER' && valid.playerIds.includes(targetId)) ||
      (valid.targetMode === 'SHOP' && valid.shopIds.includes(targetId)) ||
      (valid.targetMode === 'NODE' && valid.nodeIds.includes(targetId)) ||
      (valid.targetMode === 'DICE' && valid.diceValues.includes(Number(targetId)));
    if (!preTargetOk) return prevState;
  }

  const afterSkill = useZodiacSkill(prevState);
  if (afterSkill === prevState) return prevState;

  if (targetId && afterSkill.pendingSelection) {
    const isTargetValid =
      (valid.playerIds.includes(targetId) && afterSkill.pendingSelection.validPlayerIds?.includes(targetId)) ||
      (valid.shopIds.includes(targetId) && afterSkill.pendingSelection.validShopIds?.includes(targetId)) ||
      (valid.nodeIds.includes(targetId) && afterSkill.pendingSelection.validNodeIds?.includes(targetId)) ||
      (valid.diceValues.includes(Number(targetId)) &&
        afterSkill.pendingSelection.validDiceValues?.includes(Number(targetId)));
    if (isTargetValid) {
      return resolvePendingSelection(afterSkill, targetId);
    }
  }

  return afterSkill;
}

/**
 * Lật 1 lá bài Sao Chổi và phá hủy Shop tương ứng.
 */
export function flipNextCometCard(prevState: GameState): GameState {
  const state = cloneState(prevState);

  if (state.cometDeck.length === 0) {
    // Nếu hết bài Sao Chổi nhưng còn Shop sống → tái tạo danh sách còn sống
    const aliveIds = new Set(state.shops.filter((s) => !s.destroyed).map((s) => s.id));
    state.cometDeck = shuffleArray(state.cometDiscard.filter((c) => aliveIds.has(c.shopId)));
    state.cometDiscard = [];
  }

  // Không bao giờ phá hủy một Shop đã bị phá hủy trước đó
  let card = state.cometDeck.shift();
  while (card) {
    const candidateShop = state.shops.find((s) => s.id === card!.shopId);
    if (candidateShop && !candidateShop.destroyed) {
      break;
    }
    state.cometDiscard.push(card);
    card = state.cometDeck.shift();
  }

  if (!card) {
    state.pendingCometFlips = 0;
    return checkGameEndCondition(state);
  }

  const shop = state.shops.find((s) => s.id === card!.shopId)!;
  state.cometDiscard.push(card);
  if (state.pendingCometFlips > 0) {
    state.pendingCometFlips -= 1;
  }

  let cratesDestroyed = 0;
  let wasProtectedByCard = false;
  const affectedPlayers: { playerId: string; name: string; lostCrate: boolean; blocked: boolean }[] = [];

  if (shop.protectedOnce) {
    shop.protectedOnce = false;
    wasProtectedByCard = true;
    state.logs = [
      makeLog(state.round, `Mái vòm bảo vệ đã cứu ${shop.name} khỏi thiên thạch Sao Chổi!`, 'ACTION'),
      ...state.logs,
    ].slice(0, 60);
  } else {
    cratesDestroyed = shop.crates;
    shop.destroyed = true;
    shop.crates = 0;
    state.destroyedCratesTotal += cratesDestroyed;

    // Nếu đang Tiebreaker và Shop có thùng vàng bị phá → chuyển thùng vàng sang 1 Shop khác còn sống
    if (state.isTiebreaker && state.tiebreakerShopId === shop.id) {
      const nextAlive = state.shops.find((s) => !s.destroyed);
      if (nextAlive) {
        nextAlive.crates = 1;
        state.tiebreakerShopId = nextAlive.id;
        state.logs = [
          makeLog(state.round, `Thùng đồ phân thắng bại kịp bay sang ${nextAlive.name}!`, 'WIN'),
          ...state.logs,
        ].slice(0, 60);
      }
    }

    // Xử lý người chơi đang đứng tại BẤT KỲ ô lấy rương nào của Shop bị phá hủy
    const victims = getActivePlayers(state).filter((p) => {
      const pNode = BOARD_NODE_MAP[p.nodeId];
      return p.nodeId === shop.nodeId || pNode?.shopId === shop.id;
    });
    for (const v of victims) {
      if (v.crates <= 0) {
        affectedPlayers.push({ playerId: v.id, name: v.name, lostCrate: false, blocked: false });
        continue;
      }
      if (v.shieldComet) {
        v.shieldComet = false;
        affectedPlayers.push({ playerId: v.id, name: v.name, lostCrate: false, blocked: true });
        state.logs = [
          makeLog(state.round, `Ô Che Thiên Thạch bảo vệ ${v.name} không bị mất thùng đồ!`, 'ACTION'),
          ...state.logs,
        ].slice(0, 60);
      } else {
        const reactive = findReactiveCards(v, 'COMET_PLAYER_HIT');
        if (reactive.length > 0 && !state.pendingReaction) {
          state.pendingReaction = {
            id: `react_comet_${Date.now()}_${v.id}`,
            type: 'COMET_PLAYER_HIT',
            defenderPlayerId: v.id,
            title: `${v.name} đứng tại ${shop.name} bị Sao Chổi!`,
            description: 'Dùng Ô Che Thiên Thạch để giữ lại 1 thùng đồ?',
            matchingCardIds: reactive.map((c) => c.id),
            contextShopId: shop.id,
          };
          affectedPlayers.push({ playerId: v.id, name: v.name, lostCrate: false, blocked: true });
        } else {
          v.crates -= 1;
          v.stats.cratesLost += 1;
          state.destroyedCratesTotal += 1;
          affectedPlayers.push({ playerId: v.id, name: v.name, lostCrate: true, blocked: false });
        }
      }
    }

    state.logs = [
      makeLog(
        state.round,
        `SAO CHỔI PHÁ HỦY ${shop.name}! ${cratesDestroyed} thùng đồ trong Shop bị loại khỏi trò chơi.`,
        'COMET'
      ),
      ...state.logs,
    ].slice(0, 60);
  }

  state.lastCometStrike = {
    id: `cmt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    shopId: shop.id,
    shopName: shop.name,
    nodeId: shop.nodeId,
    timestamp: Date.now(),
  };
  state.activeCometReveal = {
    card,
    shopId: shop.id,
    shopName: shop.name,
    nodeId: shop.nodeId,
    cratesDestroyed,
    affectedPlayers,
    wasProtectedByCard,
    remainingQueueCount: state.pendingCometFlips,
  };
  state.turnDeadlineMs = nextTurnDeadline(state);

  return state;
}

/**
 * Đóng modal hiển thị Sao Chổi và chuyển tiếp lượt hoặc lật lá tiếp theo (nếu còn hàng đợi).
 */
export function dismissCometReveal(prevState: GameState): GameState {
  const state = cloneState(prevState);
  state.activeCometReveal = null;

  const afterEndCheck = checkGameEndCondition(state);
  if (afterEndCheck.phase === 'GAME_OVER' || afterEndCheck.phase === 'TIEBREAKER_INTRO') {
    return afterEndCheck;
  }

  if (afterEndCheck.pendingReaction) {
    return afterEndCheck;
  }

  if (afterEndCheck.pendingCometFlips > 0) {
    return afterEndCheck; // Vẫn ở COMET_PHASE để lật lá tiếp theo
  }

  // Nếu từ giữa lượt (do ô NỔ SHOP) quay lại ACTION của người hiện tại hay sang vòng mới
  const current = afterEndCheck.players[afterEndCheck.currentPlayerIndex];
  if (current && current.hasMovedThisTurn && current.hasRolledThisTurn && afterEndCheck.pendingCometFlips === 0) {
    // Kiểm tra xem có phải kết thúc vòng hay không
    const nextIdx = findNextActivePlayerIndex(afterEndCheck, afterEndCheck.currentPlayerIndex);
    if (nextIdx === -1) return afterEndCheck;
    if (afterEndCheck.phase === 'COMET_PHASE') {
      // Nếu chưa kết thúc vòng, quay về ACTION để người chơi kết thúc lượt
      const activeIndices = afterEndCheck.players
        .map((p, idx) => (!p.eliminatedInTiebreaker ? idx : -1))
        .filter((i) => i !== -1);
      const isLastInRound = activeIndices[activeIndices.length - 1] === afterEndCheck.currentPlayerIndex;
      if (isLastInRound) {
        return advanceToNextPlayer(afterEndCheck, true);
      }
      afterEndCheck.phase = 'ACTION';
      afterEndCheck.turnDeadlineMs = nextTurnDeadline(afterEndCheck);
      return afterEndCheck;
    }
  }

  return afterEndCheck;
}

function findNextActivePlayerIndex(state: GameState, fromIdx: number): number {
  const n = state.players.length;
  for (let offset = 1; offset <= n; offset++) {
    const idx = (fromIdx + offset) % n;
    if (!state.players[idx].eliminatedInTiebreaker) {
      return idx;
    }
  }
  return -1;
}

function advanceToNextPlayer(state: GameState, incrementRound: boolean): GameState {
  const prevPlayer = state.players[state.currentPlayerIndex];
  if (prevPlayer) {
    if ((prevPlayer.cardsBannedTurns ?? 0) > 0) prevPlayer.cardsBannedTurns = Math.max(0, (prevPlayer.cardsBannedTurns ?? 0) - 1);
    if ((prevPlayer.sleepTurns ?? 0) > 0) prevPlayer.sleepTurns = Math.max(0, (prevPlayer.sleepTurns ?? 0) - 1);
    if ((prevPlayer.tileImmuneTurns ?? 0) > 0) prevPlayer.tileImmuneTurns = Math.max(0, (prevPlayer.tileImmuneTurns ?? 0) - 1);
    if ((prevPlayer.noCollectTurns ?? 0) > 0) prevPlayer.noCollectTurns = Math.max(0, (prevPlayer.noCollectTurns ?? 0) - 1);
    if ((prevPlayer.fullSkipTurns ?? 0) > 0) prevPlayer.fullSkipTurns = Math.max(0, (prevPlayer.fullSkipTurns ?? 0) - 1);
  }

  const nextIdx = findNextActivePlayerIndex(state, state.currentPlayerIndex);
  if (nextIdx === -1) return state;

  if (incrementRound) {
    state.round += 1;
    // Chuyển người giữ bộ bài Sao Chổi theo vòng
    state.cometHolderIndex = findNextActivePlayerIndex(state, state.cometHolderIndex);
  }

  state.currentPlayerIndex = nextIdx;
  const nextPlayer = state.players[nextIdx];
  nextPlayer.hasDrawnThisTurn = false;
  nextPlayer.hasRolledThisTurn = false;
  nextPlayer.hasMovedThisTurn = false;
  nextPlayer.extraCollectAvailable = false;

  state.phase = 'DRAW';
  state.diceValue = null;
  state.remainingSteps = 0;
  state.extraRollQueued = false;
  state.controlledMoverPlayerId = null;
  state.movePath = [nextPlayer.nodeId];
  state.canCollectCurrentShop = false;
  state.lastPushInfo = null;
  state.peekedCometCards = null;
  state.revealedTopCard = null;
  state.lastAutoCollect = null;
  state.lastSkillRestore = null;
  state.turnDeadlineMs = nextTurnDeadline(state);

  state.logs = [
    makeLog(state.round, `Đến lượt của ${nextPlayer.name}!`, 'INFO'),
    ...state.logs,
  ].slice(0, 60);

  return state;
}

/**
 * Bước 7: Kết thúc lượt người chơi hiện tại.
 */
export function endPlayerTurn(prevState: GameState): GameState {
  const state = cloneState(prevState);
  if (state.pendingSelection || state.pendingReaction || state.activeCometReveal) return state;

  const endCheck = checkGameEndCondition(state);
  if (endCheck.phase === 'GAME_OVER' || endCheck.phase === 'TIEBREAKER_INTRO') {
    return endCheck;
  }

  const activeIndices = endCheck.players
    .map((p, idx) => (!p.eliminatedInTiebreaker ? idx : -1))
    .filter((i) => i !== -1);
  const lastActiveIdx = activeIndices[activeIndices.length - 1];

  // Nếu người vừa xong là người cuối cùng trong vòng → kích hoạt Sự Kiện Sao Chổi cuối vòng!
  if (endCheck.currentPlayerIndex === lastActiveIdx) {
    const aliveShops = endCheck.shops.filter((s) => !s.destroyed);
    if (aliveShops.length > 0) {
      endCheck.phase = 'COMET_PHASE';
      endCheck.pendingCometFlips = 1;
      endCheck.turnDeadlineMs = nextTurnDeadline(endCheck);
      endCheck.logs = [
        makeLog(
          endCheck.round,
          `Kết thúc vòng ${endCheck.round}! Tự động rút 1 lá bài Sao Chổi!`,
          'COMET'
        ),
        ...endCheck.logs,
      ].slice(0, 60);
      return endCheck;
    }
  }

  return advanceToNextPlayer(endCheck, false);
}

/**
 * Xử lý khi hết thời gian 60 giây của lượt hiện tại:
 * - Nếu đang ở pha MOVE (đã gieo xúc xắc): tự động chọn hướng ngẫu nhiên cho tới khi đi hết số bước.
 * - Nếu đang chờ xác nhận Sao Chổi / phản ứng / chọn mục tiêu: tự động đóng hoặc bỏ qua an toàn.
 * - Các pha còn lại (DRAW / ROLL / ACTION): tự động chuyển sang lượt người chơi tiếp theo.
 */
export function handleTurnTimeout(prevState: GameState): GameState {
  let state = cloneState(prevState);
  if (state.phase === 'GAME_OVER' || state.phase === 'TIEBREAKER_INTRO') {
    return state;
  }

  // 1. Đang mở thẻ Sao Chổi → tự động đóng
  if (state.activeCometReveal) {
    return dismissCometReveal(state);
  }

  // 2. Đang chờ phản ứng phòng thủ → bỏ qua phản ứng (mất thùng / tiếp tục)
  if (state.pendingReaction) {
    const resolved = resolveReaction(state, null);
    resolved.turnDeadlineMs = nextTurnDeadline(resolved);
    return resolved;
  }

  // 3. Đang chờ chọn mục tiêu / bỏ bài dư
  if (state.pendingSelection) {
    const cur = state.players[state.currentPlayerIndex];
    if (state.pendingSelection.kind === 'DISCARD_EXCESS') {
      while (cur.hand.length > MAX_HAND_SIZE) {
        const randIdx = Math.floor(Math.random() * cur.hand.length);
        const [removed] = cur.hand.splice(randIdx, 1);
        if (removed) state.equipmentDiscard.push(removed);
      }
      state.pendingSelection = null;
      state.logs = [
        makeLog(state.round, `Hết ${getTurnDurationSeconds(state)} giây! Tự động bỏ bớt thẻ dư của ${cur.name}.`, 'INFO'),
        ...state.logs,
      ].slice(0, 60);
    } else if (state.pendingSelection.kind === 'TARGET_KICK_DIRECTION') {
      state = resolvePendingSelection(state, state.pendingSelection.validNodeIds?.[0] ?? null);
    } else {
      state.pendingSelection = null;
      state.logs = [
        makeLog(state.round, `Hết ${getTurnDurationSeconds(state)} giây! Tự động bỏ qua thao tác chọn mục tiêu của ${cur.name}.`, 'INFO'),
        ...state.logs,
      ].slice(0, 60);
    }
    state.turnDeadlineMs = nextTurnDeadline(state);
  }

  // 4. Đang chờ gieo xúc xắc Nổ Shop → tự động gieo ngẫu nhiên
  if (state.shopBoomRollPending) {
    const randRoll = Math.floor(Math.random() * 6) + 1;
    state = applyDiceRoll(state, randRoll);
    state.logs = [
      makeLog(state.round, `Hết ${getTurnDurationSeconds(state)} giây! Tự động gieo NỔ SHOP được ${randRoll} điểm.`, 'COMET'),
      ...state.logs,
    ].slice(0, 60);
    return state;
  }

  // 5. Đang di chuyển sau khi gieo xúc xắc → bắt buộc chọn hướng ngẫu nhiên để đi hết số bước
  if (state.phase === 'MOVE' && state.remainingSteps > 0) {
    const current = state.players[state.currentPlayerIndex];
    const startMover = state.controlledMoverPlayerId
      ? state.players.find((p) => p.id === state.controlledMoverPlayerId) ?? current
      : current;
    let movedAny = false;
    let safety = 0;
    while (state.phase === 'MOVE' && state.remainingSteps > 0 && safety < 20) {
      safety += 1;
      const curP = state.players[state.currentPlayerIndex];
      const mover = state.controlledMoverPlayerId
        ? state.players.find((p) => p.id === state.controlledMoverPlayerId) ?? curP
        : curP;
      const prevNodeId = getPreviousMoveNodeId(state);
      const choices = getDirectionalMoveChoices(mover.nodeId, state.remainingSteps, prevNodeId);
      if (choices.length === 0) break;
      const pick = choices[Math.floor(Math.random() * choices.length)];
      const nextState = movePlayerToNode(state, pick.destinationNodeId);
      if (nextState === state) break;
      state = nextState;
      movedAny = true;
    }

    if (movedAny) {
      state.logs = [
        makeLog(
          state.round,
          `Hết ${getTurnDurationSeconds(state)} giây! Tự động chọn hướng ngẫu nhiên cho ${startMover.name} để đi hết bước.`,
          'INFO'
        ),
        ...state.logs,
      ].slice(0, 60);
      if (state.phase === 'MOVE') {
        state.remainingSteps = 0;
        state.phase = 'ACTION';
      }
      state.turnDeadlineMs = nextTurnDeadline(state);
      return state;
    }
  }

  // 6. Các pha khác (DRAW / ROLL / ACTION / COMET_PHASE)
  if (state.phase === 'COMET_PHASE') {
    return flipNextCometCard(state);
  }

  const cur = state.players[state.currentPlayerIndex];
  state.logs = [
    makeLog(state.round, `Hết ${getTurnDurationSeconds(state)} giây! Tự động chuyển lượt của ${cur?.name ?? 'người chơi'}.`, 'INFO'),
    ...state.logs,
  ].slice(0, 60);
  return endPlayerTurn(state);
}

/**
 * Kiểm tra điều kiện kết thúc game hoặc hòa điểm cần phân thắng bại.
 */
export function checkGameEndCondition(prevState: GameState): GameState {
  const state = cloneState(prevState);
  if (state.phase === 'GAME_OVER') return state;

  // Chế độ phân thắng bại: ai lấy được thùng đồ vàng trước sẽ thắng ngay!
  if (state.isTiebreaker) {
    const tbShop = state.shops.find((s) => s.id === state.tiebreakerShopId);
    if (tbShop && tbShop.crates === 0 && !tbShop.destroyed) {
      const winner = state.players[state.currentPlayerIndex];
      state.winnerIds = [winner.id];
      state.phase = 'GAME_OVER';
      state.logs = [
        makeLog(state.round, `${winner.name} đã lấy được thùng đồ phân thắng bại và GIÀNH CHIẾN THẮNG!`, 'WIN'),
        ...state.logs,
      ].slice(0, 60);
    }
    return state;
  }

  const activeShops = state.shops.filter((s) => !s.destroyed);
  const remainingCollectibleCrates = activeShops.reduce((sum, s) => sum + s.crates, 0);

  if (activeShops.length === 0 || remainingCollectibleCrates === 0) {
    const maxCrates = Math.max(...state.players.map((p) => p.crates));
    const leaders = state.players.filter((p) => p.crates === maxCrates);

    if (leaders.length === 1) {
      state.winnerIds = [leaders[0].id];
      state.phase = 'GAME_OVER';
      state.logs = [
        makeLog(
          state.round,
          `TRÒ CHƠI KẾT THÚC! ${leaders[0].name} chiến thắng với ${leaders[0].crates} thùng đồ!`,
          'WIN'
        ),
        ...state.logs,
      ].slice(0, 60);
    } else {
      // Hòa điểm → kích hoạt chế độ phân thắng bại!
      state.isTiebreaker = true;
      state.phase = 'TIEBREAKER_INTRO';
      state.winnerIds = leaders.map((p) => p.id);
      const leaderIds = new Set(leaders.map((p) => p.id));
      state.players.forEach((p) => {
        p.eliminatedInTiebreaker = !leaderIds.has(p.id);
        p.hasDrawnThisTurn = false;
        p.hasRolledThisTurn = false;
        p.hasMovedThisTurn = false;
      });
      state.currentPlayerIndex = state.players.findIndex((p) => !p.eliminatedInTiebreaker);
      state.cometHolderIndex = state.currentPlayerIndex;
      // Xáo lại bài Sao Chổi
      state.cometDeck = shuffleArray([...state.cometDeck, ...state.cometDiscard]);
      state.cometDiscard = [];
      state.logs = [
        makeLog(
          state.round,
          `HÒA ĐIỂM (${maxCrates} thùng)! Kích hoạt chế độ Phân Thắng Bại giữa: ${leaders.map((l) => l.name).join(', ')}!`,
          'WIN'
        ),
        ...state.logs,
      ].slice(0, 60);
    }
  }

  return state;
}

/**
 * Bắt đầu vòng phân thắng bại: chọn 1 Shop hợp lệ để đặt thùng đồ vàng.
 */
export function startTiebreakerRound(prevState: GameState): GameState {
  const state = cloneState(prevState);
  let validShops = state.shops.filter((s) => !s.destroyed);

  // Nếu tất cả Shop đều đã bị phá hủy → khôi phục ngẫu nhiên 3 Shop làm sân đấu Tiebreaker
  if (validShops.length === 0) {
    const pick = shuffleArray(state.shops).slice(0, 3);
    pick.forEach((s) => {
      s.destroyed = false;
      s.crates = 0;
    });
    validShops = pick;
  }

  state.pendingSelection = {
    kind: 'TARGET_SHOP_TIEBREAKER',
    title: 'Chọn Shop Phân Thắng Bại',
    subtitle: 'Chọn 1 Shop hợp lệ để đặt thùng đồ vàng quyết định nhà vô địch!',
    validShopIds: validShops.map((s) => s.id),
  };
  return state;
}

/**
 * Tính bảng xếp hạng cuối game.
 */
export function getRankedPlayers(state: GameState): PlayerState[] {
  return [...state.players].sort((a, b) => {
    if (state.winnerIds.includes(a.id) && !state.winnerIds.includes(b.id)) return -1;
    if (!state.winnerIds.includes(a.id) && state.winnerIds.includes(b.id)) return 1;
    if (b.crates !== a.crates) return b.crates - a.crates;
    if (b.stats.cratesStolen !== a.stats.cratesStolen) return b.stats.cratesStolen - a.stats.cratesStolen;
    return b.stats.pushesPerformed - a.stats.pushesPerformed;
  });
}

/**
 * Xác định loại vùng thả hợp lệ của thẻ bài (phong cách Slay the Spire).
 */
export function getCardTargetCategory(card: EquipmentCardDef): 'SELF' | 'OPPONENT' | 'SHOP' | 'BUS_STOP' {
  switch (card.effect) {
    case 'TRIPWIRE_DESTROY_CARD':
    case 'STEAL_OPPONENT_CARD':
    case 'FOLLOW_PLAYER':
    case 'STOMACH_SKIP_TURN':
    case 'LIBRA_PERFUME_SUMMON':
    case 'ROADBLOCK_FORCE_DIR':
    case 'PULL_FRIEND_TO_SCHOOL':
    case 'STOP_MOVE_TURN':
    case 'BLACKOUT_NO_COLLECT':
    case 'SNATCH_CRATE':
    case 'A_PLUS_GRADUATE':
      return 'OPPONENT';
    case 'ONLINE_BUY_CRATE':
    case 'FLIGHT_TO_SHOP':
      return 'SHOP';
    case 'BUS_TICKET':
      return 'BUS_STOP';
    default:
      return 'SELF';
  }
}

export interface ValidCardDropTargets {
  category: 'SELF' | 'OPPONENT' | 'SHOP' | 'BUS_STOP';
  playable: boolean;
  canDropSelf: boolean;
  playerIds: string[];
  shopIds: string[];
  nodeIds: string[];
}

/**
 * Tính toàn bộ vùng thả hợp lệ trên bàn cờ & HUD cho 1 thẻ đang kéo.
 */
export function getValidDropTargets(state: GameState, card: EquipmentCardDef): ValidCardDropTargets {
  const player = state.players[state.currentPlayerIndex];
  const category = getCardTargetCategory(card);
  const blockedByOverlay = Boolean(
    state.pendingSelection || state.pendingReaction || state.activeCometReveal || state.phase === 'GAME_OVER'
  );
  const redBlocked = card.type === 'RED' && (state.phase === 'COMET_PHASE' || state.phase === 'GAME_OVER');

  const mustDrawFirst = state.phase === 'DRAW' || !player.hasDrawnThisTurn;

  if (
    blockedByOverlay ||
    redBlocked ||
    mustDrawFirst ||
    (player.cardsBannedTurns ?? 0) > 0 ||
    (player.fullSkipTurns ?? 0) > 0
  ) {
    return { category, playable: false, canDropSelf: false, playerIds: [], shopIds: [], nodeIds: [] };
  }

  const beforeRoll = !player.hasRolledThisTurn && !player.hasMovedThisTurn && state.phase === 'ROLL';
  const afterMoveNoRoll = state.phase === 'ACTION' && !state.shopBoomRollPending;
  const hasDrawableCards = state.equipmentDeck.length > 0 || state.equipmentDiscard.length > 0;

  switch (card.effect) {
    case 'BUS_TICKET': {
      const nids = BUS_STOP_NODE_IDS.filter((id) => id !== player.nodeId);
      const ok = !player.inSchool && beforeRoll && nids.length > 0;
      return { category, playable: ok, canDropSelf: false, playerIds: [], shopIds: [], nodeIds: ok ? nids : [] };
    }
    case 'REVEAL_TOP_DECK_CARD': {
      const ok = state.equipmentDeck.length > 0;
      return { category, playable: ok, canDropSelf: ok, playerIds: [], shopIds: [], nodeIds: [] };
    }
    case 'TRIPWIRE_DESTROY_CARD':
    case 'STEAL_OPPONENT_CARD': {
      const ids = getActivePlayers(state)
        .filter((p) => p.id !== player.id && p.hand.length > 0)
        .map((p) => p.id);
      return { category, playable: ids.length > 0, canDropSelf: false, playerIds: ids, shopIds: [], nodeIds: [] };
    }
    case 'SWAP_ANY_TWO_PLAYERS': {
      const ok = !player.inSchool && beforeRoll && getActivePlayers(state).length >= 2;
      return { category, playable: ok, canDropSelf: ok, playerIds: [], shopIds: [], nodeIds: [] };
    }
    case 'FOLLOW_PLAYER': {
      const ids = getActivePlayers(state).filter((p) => p.id !== player.id).map((p) => p.id);
      const ok = !player.inSchool && beforeRoll && ids.length > 0;
      return { category, playable: ok, canDropSelf: false, playerIds: ok ? ids : [], shopIds: [], nodeIds: [] };
    }
    case 'STOMACH_SKIP_TURN':
    case 'LIBRA_PERFUME_SUMMON':
    case 'ROADBLOCK_FORCE_DIR':
    case 'STOP_MOVE_TURN':
    case 'BLACKOUT_NO_COLLECT': {
      const ids = getActivePlayers(state).filter((p) => p.id !== player.id).map((p) => p.id);
      return { category, playable: ids.length > 0, canDropSelf: false, playerIds: ids, shopIds: [], nodeIds: [] };
    }
    case 'ALL_TO_SCHOOL': {
      const ok = getActivePlayers(state).some((p) => !p.inSchool);
      return { category, playable: ok, canDropSelf: ok, playerIds: [], shopIds: [], nodeIds: [] };
    }
    case 'PULL_FRIEND_TO_SCHOOL': {
      const ids = getActivePlayers(state).filter((p) => p.id !== player.id).map((p) => p.id);
      const ok = Boolean(player.inSchool) && ids.length > 0;
      return { category, playable: ok, canDropSelf: false, playerIds: ok ? ids : [], shopIds: [], nodeIds: [] };
    }
    case 'SNATCH_CRATE': {
      const ids = getActivePlayers(state)
        .filter((p) => p.id !== player.id && p.crates > 0)
        .map((p) => p.id);
      return { category, playable: ids.length > 0, canDropSelf: false, playerIds: ids, shopIds: [], nodeIds: [] };
    }
    case 'A_PLUS_GRADUATE': {
      const inSchoolIds = getActivePlayers(state).filter((p) => p.inSchool).map((p) => p.id);
      return { category, playable: inSchoolIds.length > 0, canDropSelf: false, playerIds: inSchoolIds, shopIds: [], nodeIds: [] };
    }
    case 'FLIGHT_TO_SHOP': {
      const sids = state.shops.filter((s) => !s.destroyed).map((s) => s.id);
      const ok = !player.inSchool && beforeRoll && sids.length > 0;
      return { category, playable: ok, canDropSelf: false, playerIds: [], shopIds: ok ? sids : [], nodeIds: [] };
    }
    case 'ONLINE_BUY_CRATE': {
      const sids = state.shops.filter((s) => !s.destroyed && s.crates > 0).map((s) => s.id);
      return { category, playable: sids.length > 0, canDropSelf: false, playerIds: [], shopIds: sids, nodeIds: [] };
    }
    case 'SET_DICE_VALUE': {
      const val = Math.min(6, Math.max(1, card.value ?? 1));
      const inSchoolUseful = !player.inSchool || state.shopBoomRollPending || val === 1 || val === 6;
      const ok = !afterMoveNoRoll && inSchoolUseful;
      return { category, playable: ok, canDropSelf: ok, playerIds: [], shopIds: [], nodeIds: [] };
    }
    case 'PERFECT_DICE_CARD': {
      const ok = !afterMoveNoRoll;
      return { category, playable: ok, canDropSelf: ok, playerIds: [], shopIds: [], nodeIds: [] };
    }
    case 'DRAW_1_CARD':
    case 'ALL_DRAW_1_CARD': {
      return { category, playable: hasDrawableCards, canDropSelf: hasDrawableCards, playerIds: [], shopIds: [], nodeIds: [] };
    }
    case 'PATIN_BOOST_2': {
      const ok = !player.inSchool && !afterMoveNoRoll && state.phase !== 'COMET_PHASE';
      return { category, playable: ok, canDropSelf: ok, playerIds: [], shopIds: [], nodeIds: [] };
    }
    default:
      return { category, playable: true, canDropSelf: true, playerIds: [], shopIds: [], nodeIds: [] };
  }
}

/**
 * Kích hoạt thẻ bài ngay lập tức khi thả đúng vào mục tiêu (đối thủ, Shop, Bus Stop hoặc bản thân).
 */
export function playEquipmentCardWithTarget(
  prevState: GameState,
  cardId: string,
  targetId?: string
): GameState {
  const player = prevState.players[prevState.currentPlayerIndex];
  const card = player.hand.find((c) => c.id === cardId);
  if (!card) return prevState;

  const valid = getValidDropTargets(prevState, card);
  if (!valid.playable) return prevState;

  if (valid.category !== 'SELF' && targetId !== undefined) {
    const preTargetOk =
      (valid.category === 'OPPONENT' && valid.playerIds.includes(targetId)) ||
      (valid.category === 'SHOP' && valid.shopIds.includes(targetId)) ||
      (valid.category === 'BUS_STOP' && valid.nodeIds.includes(targetId));
    if (!preTargetOk) return prevState;
  }

  const afterPlay = playEquipmentCard(prevState, cardId);
  if (afterPlay === prevState) return prevState;

  if (targetId && afterPlay.pendingSelection) {
    const isTargetValid =
      (valid.playerIds.includes(targetId) && afterPlay.pendingSelection.validPlayerIds?.includes(targetId)) ||
      (valid.shopIds.includes(targetId) && afterPlay.pendingSelection.validShopIds?.includes(targetId)) ||
      (valid.nodeIds.includes(targetId) && afterPlay.pendingSelection.validNodeIds?.includes(targetId));
    if (isTargetValid) {
      return resolvePendingSelection(afterPlay, targetId);
    }
  }

  return afterPlay;
}

/**
 * Loại người chơi đã thoát phòng khỏi ván đấu online đang diễn ra.
 */
export function removePlayerFromMatch(prevState: GameState, leftUid: string): GameState {
  const removeIdx = prevState.players.findIndex((p) => p.uid === leftUid);
  if (removeIdx === -1) return prevState;

  const state = cloneState(prevState);
  const [removed] = state.players.splice(removeIdx, 1);
  if (!removed) return prevState;

  state.logs = [
    makeLog(
      state.round,
      `${removed.name} đã thoát phòng và bị loại khỏi trận đấu!`,
      'COMET'
    ),
    ...state.logs,
  ].slice(0, 60);

  // Hoàn trả thẻ đang cầm về chồng bỏ nếu cần
  if (removed.hand.length > 0) {
    state.equipmentDiscard.push(...removed.hand);
  }

  // Xóa phản ứng hoặc chọn mục tiêu liên quan đến người vừa thoát
  if (state.pendingReaction?.defenderPlayerId === removed.id) {
    state.pendingReaction = null;
  }
  if (state.controlledMoverPlayerId === removed.id) {
    state.controlledMoverPlayerId = null;
  }
  if (state.pendingSelection) {
    const sel = state.pendingSelection;
    if (removeIdx === prevState.currentPlayerIndex || sel.pendingTargetPlayerId === removed.id) {
      state.pendingSelection = null;
    } else if (sel.validPlayerIds?.includes(removed.id)) {
      const remainingIds = sel.validPlayerIds.filter((id) => id !== removed.id);
      if (remainingIds.length === 0) {
        state.pendingSelection = null;
      } else {
        state.pendingSelection = { ...sel, validPlayerIds: remainingIds };
      }
    }
  }

  if (state.players.length === 0) {
    state.phase = 'GAME_OVER';
    state.winnerIds = [];
    state.currentPlayerIndex = 0;
    state.cometHolderIndex = 0;
    return state;
  }

  // Điều chỉnh chỉ số người giữ Sao Chổi & lượt hiện tại
  if (removeIdx < state.cometHolderIndex) {
    state.cometHolderIndex = Math.max(0, state.cometHolderIndex - 1);
  } else if (state.cometHolderIndex >= state.players.length) {
    state.cometHolderIndex = 0;
  }

  const wasCurrentTurn = removeIdx === prevState.currentPlayerIndex;
  if (removeIdx < state.currentPlayerIndex) {
    state.currentPlayerIndex -= 1;
  }
  if (state.currentPlayerIndex >= state.players.length) {
    state.currentPlayerIndex = 0;
  }

  // Nếu chỉ còn 1 người chơi duy nhất (không tính trường hợp đã thắng sẵn) → kết thúc trận đấu
  const remainingActive = state.players.filter((p) => !p.eliminatedInTiebreaker);
  if (state.phase !== 'GAME_OVER' && remainingActive.length <= 1) {
    state.phase = 'GAME_OVER';
    state.winnerIds = remainingActive.map((p) => p.id);
    state.pendingSelection = null;
    state.pendingReaction = null;
    state.turnDeadlineMs = undefined;
    if (remainingActive[0]) {
      state.logs = [
        makeLog(
          state.round,
          `${remainingActive[0].name} chiến thắng do các đối thủ đã rời phòng!`,
          'WIN'
        ),
        ...state.logs,
      ].slice(0, 60);
    }
    return state;
  }

  // Nếu người vừa thoát đang giữ lượt → chuyển ngay sang lượt người kế tiếp
  if (wasCurrentTurn && state.phase !== 'GAME_OVER' && state.phase !== 'TIEBREAKER_INTRO') {
    const nextPlayer = state.players[state.currentPlayerIndex];
    nextPlayer.hasDrawnThisTurn = false;
    nextPlayer.hasRolledThisTurn = false;
    nextPlayer.hasMovedThisTurn = false;
    state.phase = 'DRAW';
    state.diceValue = null;
    state.remainingSteps = 0;
    state.extraRollQueued = false;
    state.shopBoomRollPending = false;
    state.movePath = [nextPlayer.nodeId];
    state.turnDeadlineMs = nextTurnDeadline(state);
    state.logs = [
      makeLog(state.round, `Chuyển lượt sang ${nextPlayer.name}!`, 'INFO'),
      ...state.logs,
    ].slice(0, 60);
  }

  return state;
}


