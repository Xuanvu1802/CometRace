import {
  Clock,
  Dices,
  Flame,
  Hand,
  Layers,
  Package,
  Pause,
  ScrollText,
  Sparkles,
  StepForward,
  Store,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BoardCanvas } from './components/BoardCanvas';
import { CardHandFan } from './components/CardHandFan';
import { CardTargetingBar } from './components/CardTargetingBar';
import { LibraryModal } from './components/LibraryModal';
import { MainMenu } from './components/MainMenu';
import { MobilePlayerCrates } from './components/MobilePlayerCrates';
import { ModalsOverlay } from './components/ModalsOverlay';
import { MultiplayerLobby } from './components/MultiplayerLobby';
import { PauseModal } from './components/PauseModal';
import { RightSidebar } from './components/RightSidebar';
import { RulesModal } from './components/RulesModal';
import { SettingsModal } from './components/SettingsModal';
import { SetupScreen } from './components/SetupScreen';
import { TutorialOverlay } from './components/TutorialOverlay';
import { BOARD_NODE_MAP } from './data/boardMap';
import { CARD_LIBRARY_ENTRIES } from './data/equipmentCards';
import { ZODIACS } from './data/zodiacs';
import { createTutorialGameState, TUTORIAL_STEPS } from './game/tutorial';
import { decideBotAction } from './game/BotAI';
import {
  canInitiateCardPlay,
  clearSessionTarget,
  createCardPlaySession,
  createSkillPlaySession,
  isTargetValidInSession,
  selectSessionTarget,
} from './game/cardTargeting';
import {
  applyDiceRoll,
  createInitialGameState,
  dismissCometReveal,
  drawTurnCard,
  endPlayerTurn,
  findShortestPath,
  flipNextCometCard,
  getAllExactMoveOptions,
  getDirectionalMoveChoices,
  getPreviousMoveNodeId,
  getTurnDurationSeconds,
  getValidSkillTargets,
  handleTurnTimeout,
  matchDirectionalChoice,
  movePlayerToNode,
  playEquipmentCardWithTarget,
  removePlayerFromMatch,
  resolvePendingSelection,
  resolveReaction,
  startTiebreakerRound,
  useZodiacSkill,
  useZodiacSkillWithTarget,
} from './game/engine';
import {
  getMatchStateDoc,
  getOrCreateGuestIdentity,
  isValidRoomCodeFormat,
  leaveRoom,
  normalizeRoomCode,
  pushGameState,
  subscribeMatchState,
  subscribeRoom,
} from './services/multiplayerService';
import {
  AutoCollectEvent,
  BoardDiceThrow,
  CardPlaySession,
  CardTileAlert,
  CrateLossEvent,
  EquipmentCardDef,
  FloatingNotice,
  GameSettings,
  GameState,
  GuestPlayerIdentity,
  MultiplayerRoom,
  PlayerState,
  ScreenMode,
  SetupPlayerDraft,
  TargetActionAlert,
} from './types/game';
import { soundFX } from './utils/audio';
import {
  clearGameState,
  loadGameState,
  loadSettings,
  saveGameState,
  saveSettings,
} from './utils/storage';

export default function App() {
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [savedGame, setSavedGame] = useState<GameState | null>(() => loadGameState());
  const [game, setGame] = useState<GameState | null>(null);
  const [initialInviteCode] = useState<string | null>(() => {
    try {
      const raw = new URLSearchParams(window.location.search).get('room');
      if (!raw) return null;
      const code = normalizeRoomCode(raw);
      return isValidRoomCodeFormat(code) ? code : null;
    } catch {
      return null;
    }
  });
  const [screen, setScreen] = useState<ScreenMode>(() => {
    try {
      const raw = new URLSearchParams(window.location.search).get('room');
      if (raw && isValidRoomCodeFormat(normalizeRoomCode(raw))) {
        return 'MULTIPLAYER_LOBBY';
      }
    } catch {
      // ignore URL parse errors
    }
    return 'MENU';
  });

  // Name-only Guest Identity & Online Multiplayer state
  const [guestUser, setGuestUser] = useState<GuestPlayerIdentity>(() => getOrCreateGuestIdentity());
  const [onlineRoom, setOnlineRoom] = useState<MultiplayerRoom | null>(null);

  const [showRules, setShowRules] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showPause, setShowPause] = useState(false);
  const [showLogs, setShowLogs] = useState(false);
  const [showMobilePanel, setShowMobilePanel] = useState(false);
  const [landscapeHandOpen, setLandscapeHandOpen] = useState(false);
  const [isShortLandscape, setIsShortLandscape] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(orientation: landscape) and (max-height: 540px)').matches
      : false
  );
  const [confirmExit, setConfirmExit] = useState(false);
  const [confirmRestart, setConfirmRestart] = useState(false);

  const [isTutorialMode, setIsTutorialMode] = useState(false);
  const [tutorialStepIndex, setTutorialStepIndex] = useState(0);
  const [tutorialFinished, setTutorialFinished] = useState(false);
  const [tutorialCometTriggered, setTutorialCometTriggered] = useState(false);

  const [cardSession, setCardSession] = useState<CardPlaySession | null>(null);
  const [botStatusText, setBotStatusText] = useState<string | null>(null);

  const [meteorTargetNodeId, setMeteorTargetNodeId] = useState<string | null>(null);
  const [flyingCrate, setFlyingCrate] = useState<AutoCollectEvent | null>(null);
  const [crateLosses, setCrateLosses] = useState<CrateLossEvent[]>([]);
  const [cardTileAlert, setCardTileAlert] = useState<CardTileAlert | null>(null);
  const [targetActionAlert, setTargetActionAlert] = useState<TargetActionAlert | null>(null);
  const [boardDiceThrow, setBoardDiceThrow] = useState<BoardDiceThrow | null>(null);
  const [skillRestoredPlayerId, setSkillRestoredPlayerId] = useState<string | null>(null);
  const [pawnDisplayNodes, setPawnDisplayNodes] = useState<Record<string, string>>({});
  const [hoppingPlayerId, setHoppingPlayerId] = useState<string | null>(null);
  const [hoppingStepTick, setHoppingStepTick] = useState<number>(0);
  const [shakeBoard, setShakeBoard] = useState(false);
  const [notices, setNotices] = useState<FloatingNotice[]>([]);
  const [turnSecondsLeft, setTurnSecondsLeft] = useState<number>(60);

  const diceTimerRef = useRef<number | null>(null);
  const diceThrowHideTimerRef = useRef<number | null>(null);
  const cardTileAlertTimerRef = useRef<number | null>(null);
  const targetActionAlertTimerRef = useRef<number | null>(null);
  const lastSeenActionLogIdRef = useRef<string | null>(null);
  const lastProcessedDiceIdRef = useRef<string | null>(null);
  const lastProcessedCometIdRef = useRef<string | null>(null);
  const lastProcessedDrawIdRef = useRef<string | null>(null);
  const cometTimerRef = useRef<number | null>(null);
  const cometShakeTimerRef = useRef<number | null>(null);
  const remoteCometTimerRef = useRef<number | null>(null);
  const remoteCometShakeTimerRef = useRef<number | null>(null);
  const autoCometTimerRef = useRef<number | null>(null);
  const botTimerRef = useRef<number | null>(null);
  const pausedAtRef = useRef<number | null>(null);
  const timeoutFiredKeyRef = useRef<string | null>(null);
  const walkTimersRef = useRef<number[]>([]);
  const isWalkingRef = useRef<boolean>(false);
  const cardActionLockRef = useRef<boolean>(false);
  const lastProcessedCollectIdRef = useRef<string | null>(null);
  const lastProcessedSkillRestoreIdRef = useRef<string | null>(null);
  const gameRef = useRef<GameState | null>(null);
  const settingsRef = useRef<GameSettings>(settings);
  const onlineMatchVersionRef = useRef<number>(0);
  const hasLoadedOnlineSnapshotRef = useRef<boolean>(false);
  const prevOnlineMemberUidsRef = useRef<string[]>([]);

  gameRef.current = game;
  settingsRef.current = settings;

  const isOnlineMode = Boolean(onlineRoom);
  const localPlayerUid = isOnlineMode ? guestUser.uid : null;
  const isRoomHost = Boolean(onlineRoom && onlineRoom.hostUid === guestUser.uid);

  const canActAsCurrent = useCallback(
    (g: GameState | null): boolean => {
      if (!g) return false;
      const cur = g.players[g.currentPlayerIndex];
      if (!cur) return false;
      if (!isOnlineMode) return !cur.isBot;
      return cur.uid === guestUser.uid;
    },
    [isOnlineMode, guestUser.uid]
  );

  const canActAsDefender = useCallback(
    (g: GameState | null): boolean => {
      if (!g || !g.pendingReaction) return false;
      const defender = g.players.find((p) => p.id === g.pendingReaction?.defenderPlayerId);
      if (!defender) return false;
      if (!isOnlineMode) return !defender.isBot;
      if (defender.isBot) return isRoomHost;
      return defender.uid === guestUser.uid;
    },
    [isOnlineMode, isRoomHost, guestUser.uid]
  );

  // Sync audio mute state & comet meteor volume
  useEffect(() => {
    soundFX.setCometVolume((settings.cometVolume ?? 50) / 100);
    soundFX.setEnabled(settings.soundEnabled);
    saveSettings(settings);
  }, [settings]);

  // Auto-save active offline match only (online & tutorial matches do not overwrite save)
  useEffect(() => {
    if (game && !isOnlineMode && !isTutorialMode) {
      const updated = { ...game, settings };
      saveGameState(updated);
      setSavedGame(updated);
    }
  }, [game, settings, isOnlineMode, isTutorialMode]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (diceTimerRef.current) window.clearTimeout(diceTimerRef.current);
      if (diceThrowHideTimerRef.current) window.clearTimeout(diceThrowHideTimerRef.current);
      if (cardTileAlertTimerRef.current) window.clearTimeout(cardTileAlertTimerRef.current);
      if (targetActionAlertTimerRef.current) window.clearTimeout(targetActionAlertTimerRef.current);
      if (cometTimerRef.current) window.clearTimeout(cometTimerRef.current);
      if (cometShakeTimerRef.current) window.clearTimeout(cometShakeTimerRef.current);
      if (remoteCometTimerRef.current) window.clearTimeout(remoteCometTimerRef.current);
      if (remoteCometShakeTimerRef.current) window.clearTimeout(remoteCometShakeTimerRef.current);
      if (autoCometTimerRef.current) window.clearTimeout(autoCometTimerRef.current);
      if (botTimerRef.current) window.clearTimeout(botTimerRef.current);
      walkTimersRef.current.forEach((t) => window.clearTimeout(t));
      walkTimersRef.current = [];
      isWalkingRef.current = false;
    };
  }, []);

  // ESC hủy phiên chọn thẻ an toàn (giống nhấn KHÔNG DÙNG — không trừ tài nguyên)
  useEffect(() => {
    if (!cardSession || cardSession.status === 'RESOLVING') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCardSession(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cardSession]);

  // Theo dõi chế độ điện thoại xoay ngang để giải phóng toàn bộ chiều cao cho bản đồ
  useEffect(() => {
    const mq = window.matchMedia('(orientation: landscape) and (max-height: 540px)');
    const onChange = (e: MediaQueryListEvent) => setIsShortLandscape(e.matches);
    setIsShortLandscape(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Tự đóng khay bài nổi trên màn hình ngang khi mở khung chọn mục tiêu
  useEffect(() => {
    if (cardSession) setLandscapeHandOpen(false);
  }, [cardSession]);

  // Tự động xóa phiên chọn thẻ/kỹ năng nếu đổi lượt hoặc có overlay chặn
  useEffect(() => {
    if (!game || !cardSession) return;
    const cur = game.players[game.currentPlayerIndex];
    const missingResource = cardSession.isSkill
      ? cur.skillUsed
      : !cur.hand.some((c) => c.id === cardSession.cardId);
    if (
      !canActAsCurrent(game) ||
      missingResource ||
      game.pendingSelection ||
      game.pendingReaction ||
      game.activeCometReveal ||
      game.phase === 'GAME_OVER'
    ) {
      if (cardSession.status !== 'RESOLVING') {
        setCardSession(null);
      }
    }
  }, [game, cardSession, canActAsCurrent]);

  const pushNotice = useCallback((text: string, tone: FloatingNotice['tone'] = 'GOLD', nodeId?: string) => {
    const id = `nt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setNotices((prev) => [...prev.slice(-2), { id, text, tone, nodeId }]);
    window.setTimeout(() => {
      setNotices((prev) => prev.filter((item) => item.id !== id));
    }, 1550);
  }, []);

  const triggerShake = useCallback(() => {
    setShakeBoard(true);
    window.setTimeout(() => setShakeBoard(false), 500);
  }, []);

  // Phát hiệu ứng & âm thanh DUY NHẤT 1 LẦN mỗi khi có sự kiện auto-collect mới
  const triggerAutoCollectFX = useCallback(
    (nextState: GameState) => {
      const evt = nextState.lastAutoCollect;
      if (!evt || evt.id === lastProcessedCollectIdRef.current) return;
      lastProcessedCollectIdRef.current = evt.id;
      soundFX.playCollectCrate();
      setFlyingCrate(evt);
      pushNotice(`+${evt.amount} THÙNG ĐỒ (${evt.shopName})`, 'GOLD', evt.nodeId);
      window.setTimeout(() => {
        setFlyingCrate((cur) => (cur?.id === evt.id ? null : cur));
      }, 900);
    },
    [pushNotice]
  );

  // Phát hiệu ứng ánh sáng hồi phục kỹ năng DUY NHẤT 1 LẦN cho mỗi sự kiện lastSkillRestore
  const triggerSkillRestoreFX = useCallback(
    (nextState: GameState) => {
      const evt = nextState.lastSkillRestore;
      if (!evt || evt.id === lastProcessedSkillRestoreIdRef.current) return;
      lastProcessedSkillRestoreIdRef.current = evt.id;
      soundFX.playSkill();
      setSkillRestoredPlayerId(evt.playerId);
      pushNotice(`KỸ NĂNG ĐÃ HỒI PHỤC (${evt.playerName})!`, 'MINT', evt.nodeId);
      window.setTimeout(() => {
        setSkillRestoredPlayerId((cur) => (cur === evt.playerId ? null : cur));
      }, 1100);
    },
    [pushNotice]
  );

  // Phát hiệu ứng văng thùng đồ mỗi khi bất kỳ người chơi nào mất thùng (sao chổi, bị cướp, ô -1 thùng, kỹ năng...)
  const triggerCrateLossFX = useCallback((prevState: GameState | null, nextState: GameState) => {
    if (!prevState) return;
    const losses: CrateLossEvent[] = [];
    for (const after of nextState.players) {
      const before = prevState.players.find((p) => p.id === after.id);
      if (before && after.crates < before.crates) {
        const amount = before.crates - after.crates;
        losses.push({
          id: `cl_${Date.now()}_${after.id}_${Math.random().toString(36).slice(2, 6)}`,
          playerId: after.id,
          playerName: after.name,
          nodeId: after.nodeId,
          amount,
        });
      }
    }
    if (losses.length === 0) return;
    soundFX.playLose();
    setCrateLosses((prev) => [...prev, ...losses]);
    const ids = new Set(losses.map((l) => l.id));
    window.setTimeout(() => {
      setCrateLosses((prev) => prev.filter((item) => !ids.has(item.id)));
    }, 1220);
  }, []);

  // Thông báo rút thẻ riêng tư: người rút thấy tên thẻ, người khác chỉ thấy "+1 THẺ"
  const triggerDrawCardAlert = useCallback(
    (nextState: GameState) => {
      const evt = nextState.lastDrawEvent;
      if (!evt || evt.id === lastProcessedDrawIdRef.current) return;
      lastProcessedDrawIdRef.current = evt.id;

      const drawerPlayer = nextState.players.find((p) => p.id === evt.playerId);
      const isDrawer = isOnlineMode
        ? Boolean(evt.playerUid && evt.playerUid === guestUser.uid)
        : !drawerPlayer?.isBot;

      const alert: CardTileAlert = {
        id: `dca_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        kind: 'ADD',
        playerName: evt.playerName,
        ...(isDrawer ? { cardName: evt.cardName, cardType: evt.cardType } : {}),
      };

      setCardTileAlert(alert);
      if (cardTileAlertTimerRef.current) window.clearTimeout(cardTileAlertTimerRef.current);
      cardTileAlertTimerRef.current = window.setTimeout(() => {
        setCardTileAlert((cur) => (cur?.id === alert.id ? null : cur));
      }, 1000);
    },
    [isOnlineMode, guestUser.uid]
  );

  // Hiện khung thông báo ~1.1s khi người chơi dừng tại ô +1 Thẻ hoặc -1 Thẻ
  const triggerCardTileAlert = useCallback(
    (prevState: GameState | null, nextState: GameState, playerId: string) => {
      if (nextState.phase === 'MOVE') return;
      const afterPlayer = nextState.players.find((p) => p.id === playerId);
      if (!afterPlayer) return;
      const landedNode = BOARD_NODE_MAP[afterPlayer.nodeId];
      if (!landedNode || (landedNode.type !== 'CARD_ADD' && landedNode.type !== 'CARD_DROP')) {
        return;
      }
      const beforePlayer = prevState?.players.find((p) => p.id === playerId) ?? null;
      let alert: CardTileAlert;

      if (landedNode.type === 'CARD_ADD') {
        soundFX.playDrawCard();
        if (nextState.lastDrawEvent?.source === 'TILE') {
          triggerDrawCardAlert(nextState);
          return;
        }
        alert = {
          id: `cta_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          kind: 'ADD',
          playerName: afterPlayer.name,
        };
      } else {
        const latestLogText = nextState.logs[0]?.text ?? '';
        const isImmune =
          (beforePlayer?.tileImmuneTurns ?? 0) > 0 || latestLogText.includes('miễn nhiễm');
        const hasCards =
          nextState.pendingSelection?.kind === 'DISCARD_ONE' ||
          (beforePlayer ? beforePlayer.hand.length > 0 : afterPlayer.hand.length > 0);
        if (isImmune) {
          soundFX.playPlayCard(false);
          alert = {
            id: `cta_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            kind: 'IMMUNE',
            playerName: afterPlayer.name,
          };
        } else if (hasCards) {
          soundFX.playLose();
          alert = {
            id: `cta_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            kind: 'DROP',
            playerName: afterPlayer.name,
          };
        } else {
          alert = {
            id: `cta_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            kind: 'EMPTY',
            playerName: afterPlayer.name,
          };
        }
      }

      setCardTileAlert(alert);
      if (cardTileAlertTimerRef.current) window.clearTimeout(cardTileAlertTimerRef.current);
      cardTileAlertTimerRef.current = window.setTimeout(() => {
        setCardTileAlert((cur) => (cur?.id === alert.id ? null : cur));
      }, 1000);
    },
    [triggerDrawCardAlert]
  );

  // Thông báo rõ "ai đã dùng gì lên ai" mỗi khi có thẻ/kỹ năng tác động lên người chơi khác
  useEffect(() => {
    if (!game || game.logs.length === 0) {
      lastSeenActionLogIdRef.current = null;
      return;
    }
    const latestId = game.logs[0].id;
    const prevSeenId = lastSeenActionLogIdRef.current;
    if (!prevSeenId) {
      lastSeenActionLogIdRef.current = latestId;
      return;
    }
    if (latestId === prevSeenId) return;

    const freshLogs = [];
    for (const log of game.logs) {
      if (log.id === prevSeenId || freshLogs.length >= 4) break;
      freshLogs.push(log);
    }
    lastSeenActionLogIdRef.current = latestId;

    const cardOrSkillRegex =
      /dùng "|dùng thẻ "|uống "|kích hoạt "|kích hoạt kỹ năng|hoán đổi|miễn nhiễm|huỷ bỏ|phản ngược|chặn đứng|lấy 1 lá|lấy mất|húc rơi|chỉ định hướng|tặng "|triệu hồi|cấm |kéo |bám |đưa |úp kỹ năng|bắt |cướp 1 thùng|khiến .* dừng|đẩy |LẬT TẨY!|ĐEO BÁM!|TRANH HÀNG!|TỚI GIỜ HỌC!|TẾT THIẾU NHI!|XÍ NGẦU HOÀN HẢO!|dùng kỹ năng|đeo Giày Trượt Patin|lướt sóng tới ngay/i;
    const excludeRegex =
      /rút thẻ "|ghé ô Thêm Trang Bị|đã bỏ thẻ "|Đẩy dây chuyền!|bước vào ô|bộ bài trang bị đã hết|vừa đi qua ô Khôi phục/i;

    const matched = freshLogs.find((log) => {
      if (log.tone === 'COMET' || log.tone === 'WIN') return false;
      if (excludeRegex.test(log.text)) return false;
      return cardOrSkillRegex.test(log.text);
    });

    if (!matched) return;

    // Khớp thẻ trang bị hoặc kỹ năng cung hoàng đạo để hiển thị đúng khung & minh họa thẻ
    const quotedMatch = matched.text.match(/"([^"]+)"/);
    const quotedName = quotedMatch?.[1] ?? '';
    const matchedCard =
      (quotedName
        ? CARD_LIBRARY_ENTRIES.find((c) => c.name.toLowerCase() === quotedName.toLowerCase())
        : undefined) ??
      CARD_LIBRARY_ENTRIES.find((c) => matched.text.toLowerCase().includes(c.name.toLowerCase()));
    const matchedZodiac = !matchedCard
      ? ZODIACS.find(
          (z) =>
            (quotedName && z.skillName.toLowerCase() === quotedName.toLowerCase()) ||
            (matched.tone === 'SKILL' && matched.text.toLowerCase().includes(z.skillName.toLowerCase()))
        )
      : undefined;

    const tone: TargetActionAlert['tone'] = matchedCard
      ? matchedCard.type === 'RED'
        ? 'RED'
        : 'BLUE'
      : matchedZodiac || matched.tone === 'SKILL'
        ? 'PURPLE'
        : /miễn nhiễm|chặn|phản ngược|uống "|Uống Trà Không\?|Trà Lạc Quan|Sao Cũng Được|Ăn Miếng Trả Miếng|phòng thủ thành công|Bài Kiểm Tra A\+/i.test(
              matched.text
            )
          ? 'BLUE'
          : matched.tone === 'STEAL' || /huỷ|cấm |mất toàn bộ|húc rơi|bắt |Tranh Hàng|Giăng Dây Thừng|Nhà Xí Vẫy Gọi/i.test(matched.text)
            ? 'RED'
            : 'GOLD';

    const typeLabel = matchedCard
      ? matchedCard.category === 'DEFENSE'
        ? 'THẺ XANH'
        : matchedCard.category === 'ATTACK'
          ? 'THẺ ĐỎ'
          : matchedCard.type === 'RED'
            ? 'THẺ ĐỎ'
            : 'HỖ TRỢ'
      : matchedZodiac || tone === 'PURPLE'
        ? 'KỸ NĂNG'
        : tone === 'BLUE'
          ? 'PHÒNG THỦ'
          : tone === 'RED'
            ? 'TẤN CÔNG'
            : 'SỰ KIỆN';

    const alert: TargetActionAlert = {
      id: `taa_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      text: matched.text,
      tone,
      title: matchedCard?.name ?? matchedZodiac?.skillName ?? (quotedName || 'HÀNH ĐỘNG'),
      badgeText: matchedCard?.value ? String(matchedCard.value) : matchedZodiac ? matchedZodiac.symbol : '!',
      typeLabel,
      artKey: matchedCard?.artKey,
      category: matchedCard?.category,
      value: matchedCard?.value,
      zodiacSymbol: matchedZodiac?.symbol,
      zodiacColor: matchedZodiac?.color,
    };
    setTargetActionAlert(alert);
    if (targetActionAlertTimerRef.current) window.clearTimeout(targetActionAlertTimerRef.current);
    targetActionAlertTimerRef.current = window.setTimeout(() => {
      setTargetActionAlert((cur) => (cur?.id === alert.id ? null : cur));
    }, 1000);
  }, [game?.logs, game?.players]);

  const cancelWalkAnimation = useCallback(() => {
    walkTimersRef.current.forEach((t) => window.clearTimeout(t));
    walkTimersRef.current = [];
    isWalkingRef.current = false;
    setPawnDisplayNodes({});
    setHoppingPlayerId(null);
  }, []);

  // Hoạt ảnh bước từng ô dọc theo đường đi của bàn cờ (không dịch chuyển tức thời)
  const animatePawnPath = useCallback(
    (playerId: string, path: string[], onArrive?: () => void) => {
      if (path.length <= 1) {
        onArrive?.();
        return;
      }
      walkTimersRef.current.forEach((t) => window.clearTimeout(t));
      walkTimersRef.current = [];
      isWalkingRef.current = true;

      const STEP_MS = 290;

      // Vẽ khung hình đầu tiên tại đúng ô xuất phát trước khi bắt đầu bước từng ô
      setPawnDisplayNodes((prev) => ({ ...prev, [playerId]: path[0] }));
      setHoppingPlayerId(playerId);

      path.slice(1).forEach((nodeId, stepIdx) => {
        const delayMs = 45 + stepIdx * STEP_MS;
        const timer = window.setTimeout(() => {
          soundFX.playStep();
          setPawnDisplayNodes((prev) => ({ ...prev, [playerId]: nodeId }));
          setHoppingPlayerId(playerId);
          setHoppingStepTick((t) => t + 1);

          if (stepIdx === path.length - 2) {
            const endTimer = window.setTimeout(() => {
              isWalkingRef.current = false;
              setPawnDisplayNodes((prev) => {
                const next = { ...prev };
                delete next[playerId];
                return next;
              });
              setHoppingPlayerId((cur) => (cur === playerId ? null : cur));
              onArrive?.();
            }, 260);
            walkTimersRef.current.push(endTimer);
          }
        }, delayMs);
        walkTimersRef.current.push(timer);
      });
    },
    []
  );

  // Optimistic local update + atomic Firestore transaction commit when online
  const commitGameState = useCallback(
    (nextState: GameState) => {
      const prevState = gameRef.current;
      triggerCrateLossFX(prevState, nextState);
      triggerDrawCardAlert(nextState);
      setGame(nextState);
      if (onlineRoom) {
        void pushGameState(onlineRoom.code, nextState, guestUser.uid)
          .then((serverVersion) => {
            onlineMatchVersionRef.current = Math.max(onlineMatchVersionRef.current, serverVersion);
          })
          .catch((err) => {
            console.error(err);
            pushNotice('Lỗi đồng bộ máy chủ!', 'RED');
          });
      }
    },
    [onlineRoom, guestUser.uid, pushNotice, triggerCrateLossFX, triggerDrawCardAlert]
  );

  // Đồng bộ âm thanh, hoạt ảnh thiên thạch (1500ms) và rung màn hình ngay lúc va chạm (1050ms)
  const launchCometStrike = useCallback(
    (sourceState: GameState, noticeText?: string) => {
      soundFX.playCometStrike();
      const struck = flipNextCometCard(sourceState);
      const targetNode = struck.activeCometReveal?.nodeId ?? null;
      const finalized = dismissCometReveal(struck);
      if (finalized.lastCometStrike?.id) {
        lastProcessedCometIdRef.current = finalized.lastCometStrike.id;
      }
      if (noticeText) {
        pushNotice(noticeText, 'RED');
      }
      if (targetNode) {
        setMeteorTargetNodeId(targetNode);
        if (cometShakeTimerRef.current) window.clearTimeout(cometShakeTimerRef.current);
        cometShakeTimerRef.current = window.setTimeout(() => {
          triggerShake();
        }, 1020);
        if (cometTimerRef.current) window.clearTimeout(cometTimerRef.current);
        cometTimerRef.current = window.setTimeout(() => {
          setMeteorTargetNodeId(null);
          commitGameState(finalized);
          if (finalized.phase === 'GAME_OVER') soundFX.playVictory();
        }, 1500);
      } else {
        commitGameState(finalized);
        if (finalized.phase === 'GAME_OVER') soundFX.playVictory();
      }
    },
    [pushNotice, triggerShake, commitGameState]
  );

  // Subscribe live online match state from Firestore
  useEffect(() => {
    if (!onlineRoom) return;
    const unsub = subscribeMatchState(
      onlineRoom.code,
      (matchDoc) => {
        if (!matchDoc) return;
        if (matchDoc.version < onlineMatchVersionRef.current) return;

        const isFirst = !hasLoadedOnlineSnapshotRef.current;
        const prevGame = gameRef.current;
        onlineMatchVersionRef.current = matchDoc.version;
        hasLoadedOnlineSnapshotRef.current = true;

        const hydrated: GameState = {
          ...matchDoc.state,
          settings: { ...settingsRef.current, privacyGuard: false },
          isDiceRolling: false,
        };

        if (isFirst) {
          lastProcessedCollectIdRef.current = hydrated.lastAutoCollect?.id ?? null;
          lastProcessedSkillRestoreIdRef.current = hydrated.lastSkillRestore?.id ?? null;
          lastProcessedDiceIdRef.current = hydrated.lastDiceRollEvent?.id ?? null;
          lastProcessedCometIdRef.current = hydrated.lastCometStrike?.id ?? null;
          lastProcessedDrawIdRef.current = hydrated.lastDrawEvent?.id ?? null;
          setPawnDisplayNodes({});
          setHoppingPlayerId(null);
          setSkillRestoredPlayerId(null);
          setCardSession(null);
          setBotStatusText(null);
          setGame(hydrated);
          setScreen('PLAYING');
          return;
        }

        // Đồng bộ thiên thạch rơi + âm thanh + rung màn hình trên máy khách
        const remoteComet = hydrated.lastCometStrike;
        if (remoteComet && remoteComet.id !== lastProcessedCometIdRef.current) {
          lastProcessedCometIdRef.current = remoteComet.id;
          soundFX.playCometStrike();
          setMeteorTargetNodeId(remoteComet.nodeId);
          pushNotice(`Sao Chổi đang lao xuống ${remoteComet.shopName}!`, 'RED');
          if (remoteCometShakeTimerRef.current) window.clearTimeout(remoteCometShakeTimerRef.current);
          remoteCometShakeTimerRef.current = window.setTimeout(() => {
            triggerShake();
          }, 1020);
          if (remoteCometTimerRef.current) window.clearTimeout(remoteCometTimerRef.current);
          remoteCometTimerRef.current = window.setTimeout(() => {
            setMeteorTargetNodeId(null);
            triggerCrateLossFX(prevGame, hydrated);
            triggerAutoCollectFX(hydrated);
            triggerSkillRestoreFX(hydrated);
            triggerDrawCardAlert(hydrated);
            if (hydrated.phase === 'GAME_OVER' && prevGame?.phase !== 'GAME_OVER') {
              soundFX.playVictory();
            }
            setGame(hydrated);
            setScreen('PLAYING');
          }, 1500);
          return;
        }

        let remoteWalkScheduled = false;
        if (prevGame) {
          hydrated.players.forEach((nextPlayer) => {
            const prevPlayer = prevGame.players.find((p) => p.id === nextPlayer.id);
            if (prevPlayer && prevPlayer.nodeId !== nextPlayer.nodeId) {
              let path: string[] | null = null;
              if (
                nextPlayer.id === hydrated.players[hydrated.currentPlayerIndex]?.id &&
                hydrated.movePath.length >= 2
              ) {
                const startIdx = hydrated.movePath.lastIndexOf(prevPlayer.nodeId);
                if (startIdx !== -1 && startIdx < hydrated.movePath.length - 1) {
                  path = hydrated.movePath.slice(startIdx);
                }
              }
              if (!path) {
                path = findShortestPath(prevPlayer.nodeId, nextPlayer.nodeId);
              }
              if (path.length > 1 && path.length <= 12) {
                remoteWalkScheduled = true;
                animatePawnPath(nextPlayer.id, path, () => {
                  triggerCrateLossFX(prevGame, hydrated);
                  triggerAutoCollectFX(hydrated);
                  triggerSkillRestoreFX(hydrated);
                  triggerDrawCardAlert(hydrated);
                  triggerCardTileAlert(prevGame, hydrated, nextPlayer.id);
                  if (hydrated.phase === 'GAME_OVER' && prevGame.phase !== 'GAME_OVER') {
                    soundFX.playVictory();
                  }
                });
              }
            }
          });
          if (!remoteWalkScheduled && hydrated.phase === 'GAME_OVER' && prevGame.phase !== 'GAME_OVER') {
            soundFX.playVictory();
          }
        }
        if (!remoteWalkScheduled) {
          triggerCrateLossFX(prevGame, hydrated);
          triggerAutoCollectFX(hydrated);
          triggerSkillRestoreFX(hydrated);
          triggerDrawCardAlert(hydrated);
        }

        setGame(hydrated);
        setScreen('PLAYING');
      },
      (err) => {
        console.error(err);
        pushNotice('Mất kết nối đồng bộ phòng chơi!', 'RED');
      }
    );
    return unsub;
  }, [
    onlineRoom,
    animatePawnPath,
    triggerCrateLossFX,
    triggerAutoCollectFX,
    triggerSkillRestoreFX,
    triggerDrawCardAlert,
    triggerCardTileAlert,
    triggerShake,
    pushNotice,
  ]);

  // Theo dõi thành viên phòng online trong trận: nếu ai thoát phòng thì thông báo & loại khỏi trận ngay
  useEffect(() => {
    if (!onlineRoom || screen !== 'PLAYING') {
      prevOnlineMemberUidsRef.current = onlineRoom?.memberUids ?? [];
      return;
    }
    const roomCode = onlineRoom.code;
    const unsubRoom = subscribeRoom(
      roomCode,
      (nextRoom) => {
        if (!nextRoom) {
          pushNotice('Phòng chơi đã đóng!', 'RED');
          setOnlineRoom(null);
          setGame(null);
          onlineMatchVersionRef.current = 0;
          hasLoadedOnlineSnapshotRef.current = false;
          prevOnlineMemberUidsRef.current = [];
          setScreen('MENU');
          return;
        }

        const latestGame = gameRef.current;
        if (nextRoom.status === 'FINISHED' && latestGame?.phase !== 'GAME_OVER') {
          void getMatchStateDoc(roomCode).then((matchDoc) => {
            if (matchDoc?.state?.phase === 'GAME_OVER') {
              const finalGame: GameState = {
                ...matchDoc.state,
                settings: { ...settingsRef.current, privacyGuard: false },
                isDiceRolling: false,
              };
              onlineMatchVersionRef.current = Math.max(onlineMatchVersionRef.current, matchDoc.version);
              setGame(finalGame);
              soundFX.playVictory();
              return;
            }
            pushNotice('Chủ phòng đã thoát! Phòng chơi đã kết thúc.', 'RED');
            setOnlineRoom(null);
            setGame(null);
            onlineMatchVersionRef.current = 0;
            hasLoadedOnlineSnapshotRef.current = false;
            prevOnlineMemberUidsRef.current = [];
            setScreen('MENU');
          });
          return;
        }

        const prevUids = prevOnlineMemberUidsRef.current;
        if (prevUids.length > 0) {
          const leftUids = prevUids.filter(
            (uid) => uid !== guestUser.uid && !nextRoom.memberUids.includes(uid)
          );
          if (leftUids.length > 0) {
            let nextState = latestGame;
            for (const leftUid of leftUids) {
              const departed = nextState?.players.find((p) => p.uid === leftUid);
              const departedName = departed?.name ?? 'Một người chơi';
              pushNotice(`${departedName} đã thoát phòng và bị loại khỏi trận!`, 'RED');
              if (nextRoom.hostUid === guestUser.uid && nextState && departed) {
                nextState = removePlayerFromMatch(nextState, leftUid);
              }
            }
            if (nextRoom.hostUid === guestUser.uid && nextState && nextState !== latestGame) {
              commitGameState(nextState);
            }
          }
        }
        prevOnlineMemberUidsRef.current = nextRoom.memberUids;
      },
      () => {
        // Handled by match state listener
      }
    );
    return unsubRoom;
  }, [onlineRoom?.code, screen, guestUser.uid, pushNotice, commitGameState]);

  const handleRoomEntered = useCallback((room: MultiplayerRoom) => {
    setOnlineRoom(room);
  }, []);

  const handleMatchStarted = useCallback((room: MultiplayerRoom) => {
    onlineMatchVersionRef.current = 0;
    hasLoadedOnlineSnapshotRef.current = false;
    setIsTutorialMode(false);
    setTutorialFinished(false);
    setOnlineRoom(room);
    setShowPause(false);
    setShowLogs(false);
    setConfirmExit(false);
    setConfirmRestart(false);
    setScreen('PLAYING');
  }, []);

  const handleStartNewMatch = (drafts: SetupPlayerDraft[]) => {
    soundFX.playClick();
    setOnlineRoom(null);
    setIsTutorialMode(false);
    setTutorialFinished(false);
    onlineMatchVersionRef.current = 0;
    hasLoadedOnlineSnapshotRef.current = false;
    lastProcessedCollectIdRef.current = null;
    lastProcessedSkillRestoreIdRef.current = null;
    lastProcessedDiceIdRef.current = null;
    lastProcessedCometIdRef.current = null;
    lastProcessedDrawIdRef.current = null;
    setCrateLosses([]);
    cancelWalkAnimation();
    setSkillRestoredPlayerId(null);
    setCardSession(null);
    setBotStatusText(null);
    const fresh = createInitialGameState(drafts, settings);
    setGame(fresh);
    setScreen('PLAYING');
    setShowPause(false);
    setShowLogs(false);
    pushNotice('Bắt đầu cuộc đua! Hãy rút bài.', 'MINT');
  };

  const handleStartTutorial = useCallback(() => {
    soundFX.playClick();
    setOnlineRoom(null);
    onlineMatchVersionRef.current = 0;
    hasLoadedOnlineSnapshotRef.current = false;
    lastProcessedCollectIdRef.current = null;
    lastProcessedSkillRestoreIdRef.current = null;
    lastProcessedDiceIdRef.current = null;
    lastProcessedCometIdRef.current = null;
    lastProcessedDrawIdRef.current = null;
    setCrateLosses([]);
    cancelWalkAnimation();
    setSkillRestoredPlayerId(null);
    setCardSession(null);
    setBotStatusText(null);
    setShowRules(false);
    setShowPause(false);
    setShowLogs(false);
    setShowSettings(false);
    setConfirmExit(false);
    setConfirmRestart(false);
    const tutState = createTutorialGameState(settings);
    setIsTutorialMode(true);
    setTutorialStepIndex(0);
    setTutorialFinished(false);
    setTutorialCometTriggered(false);
    setGame(tutState);
    setScreen('PLAYING');
    pushNotice('Bắt đầu trận hướng dẫn nhanh!', 'GOLD');
  }, [cancelWalkAnimation, settings, pushNotice]);

  const handleExitTutorial = useCallback(
    (targetScreen: ScreenMode = 'MENU') => {
      soundFX.playClick();
      cancelWalkAnimation();
      setIsTutorialMode(false);
      setTutorialFinished(false);
      setTutorialStepIndex(0);
      setTutorialCometTriggered(false);
      setCardSession(null);
      setBotStatusText(null);
      setGame(null);
      setShowPause(false);
      setShowRules(false);
      setScreen(targetScreen);
    },
    [cancelWalkAnimation]
  );

  const handleTestTutorialComet = useCallback(() => {
    const latest = gameRef.current;
    if (!latest || meteorTargetNodeId) return;
    setTutorialCometTriggered(true);
    launchCometStrike(latest, 'Sao Chổi thử nghiệm đang lao xuống!');
  }, [meteorTargetNodeId, launchCometStrike]);

  // Tự chuyển sang bước hướng dẫn kế tiếp sau khi người chơi thực hiện xong thao tác thực tế
  useEffect(() => {
    if (!isTutorialMode || screen !== 'PLAYING' || tutorialFinished || !game) return;
    if (game.pendingSelection || game.pendingReaction || hoppingPlayerId || meteorTargetNodeId) return;
    const p = game.players[0];
    if (!p) return;
    const stepKey = TUTORIAL_STEPS[tutorialStepIndex]?.key;
    const shouldAdvance =
      (stepKey === 'DRAW' && p.hasDrawnThisTurn) ||
      (stepKey === 'PLAY_CARD' && p.stats.cardsPlayed > 0) ||
      (stepKey === 'USE_SKILL' && p.skillUsed) ||
      (stepKey === 'ROLL_MOVE' && p.hasRolledThisTurn && game.phase === 'ACTION');
    if (!shouldAdvance) return;
    const timer = window.setTimeout(() => {
      setTutorialStepIndex((idx) =>
        idx === tutorialStepIndex && idx < TUTORIAL_STEPS.length - 1 ? idx + 1 : idx
      );
    }, 900);
    return () => window.clearTimeout(timer);
  }, [
    isTutorialMode,
    screen,
    tutorialFinished,
    tutorialStepIndex,
    game?.players,
    game?.phase,
    game?.pendingSelection,
    game?.pendingReaction,
    hoppingPlayerId,
    meteorTargetNodeId,
  ]);

  const handleContinueSaved = () => {
    if (!savedGame) return;
    soundFX.playClick();
    setOnlineRoom(null);
    setIsTutorialMode(false);
    setTutorialFinished(false);
    onlineMatchVersionRef.current = 0;
    hasLoadedOnlineSnapshotRef.current = false;
    lastProcessedCollectIdRef.current = savedGame.lastAutoCollect?.id ?? null;
    lastProcessedSkillRestoreIdRef.current = savedGame.lastSkillRestore?.id ?? null;
    lastProcessedDiceIdRef.current = savedGame.lastDiceRollEvent?.id ?? null;
    lastProcessedCometIdRef.current = savedGame.lastCometStrike?.id ?? null;
    lastProcessedDrawIdRef.current = savedGame.lastDrawEvent?.id ?? null;
    setCrateLosses([]);
    cancelWalkAnimation();
    setSkillRestoredPlayerId(null);
    setCardSession(null);
    setBotStatusText(null);
    setGame({ ...savedGame, settings, isDiceRolling: false });
    setScreen('PLAYING');
    setShowPause(false);
  };

  const handleUpdateSettings = (next: GameSettings) => {
    setSettings(next);
    setGame((prev) => (prev ? { ...prev, settings: next } : prev));
  };

  const handleDeleteSave = () => {
    cancelWalkAnimation();
    clearGameState();
    setSavedGame(null);
    setGame(null);
    setCardSession(null);
    setBotStatusText(null);
    setShowSettings(false);
    setShowPause(false);
    setScreen('MENU');
  };

  const handleDrawCard = () => {
    if (!game || isWalkingRef.current || !canActAsCurrent(game) || cardSession) return;
    soundFX.playDrawCard();
    const next = drawTurnCard(game);
    commitGameState(next);
  };

  const triggerBoardDiceThrow = useCallback((roller: PlayerState, finalValue: number, rollingMs = 560) => {
    if (diceThrowHideTimerRef.current) window.clearTimeout(diceThrowHideTimerRef.current);
    const id = `dt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setBoardDiceThrow({
      id,
      value: finalValue,
      rolling: true,
      rollerName: roller.name,
      rollerColor: roller.pawnColor,
    });
    diceThrowHideTimerRef.current = window.setTimeout(() => {
      setBoardDiceThrow((cur) => (cur && cur.id === id ? { ...cur, rolling: false } : cur));
      diceThrowHideTimerRef.current = window.setTimeout(() => {
        setBoardDiceThrow((cur) => (cur && cur.id === id ? null : cur));
      }, 1150);
    }, rollingMs);
  }, []);

  // Cleanup dice throw animation timer on unmount
  useEffect(() => {
    return () => {
      if (diceThrowHideTimerRef.current) window.clearTimeout(diceThrowHideTimerRef.current);
    };
  }, []);

  // Animate dice throw on the board strictly ONCE per remote roll event
  useEffect(() => {
    const evt = game?.lastDiceRollEvent;
    if (!isOnlineMode || !game || !evt) return;
    if (lastProcessedDiceIdRef.current === evt.id) return;
    lastProcessedDiceIdRef.current = evt.id;
    const roller = game.players.find((p) => p.id === evt.playerId);
    if (!roller || evt.playerUid === guestUser.uid || roller.isBot) return;
    soundFX.playDiceRoll();
    triggerBoardDiceThrow(roller, evt.value, 420);
  }, [isOnlineMode, game?.lastDiceRollEvent?.id, guestUser.uid, triggerBoardDiceThrow]);

  const handleRollDice = () => {
    if (!game || isWalkingRef.current || game.isDiceRolling || !canActAsCurrent(game) || cardSession) return;
    const player = game.players[game.currentPlayerIndex];
    if ((game.phase === 'DRAW' || !player.hasDrawnThisTurn) && !game.shopBoomRollPending) {
      pushNotice('Hãy rút bài đầu lượt trước!', 'MINT');
      return;
    }

    if (player.skipNextTurn && !game.shopBoomRollPending) {
      soundFX.playLose();
      commitGameState(applyDiceRoll(game));
      pushNotice(`${player.name} bị dừng lượt di chuyển!`, 'RED');
      return;
    }

    soundFX.playDiceRoll();
    setGame((prev) => (prev ? { ...prev, isDiceRolling: true } : prev));

    if (diceTimerRef.current) window.clearTimeout(diceTimerRef.current);
    const wasInSchool = Boolean(player.inSchool);
    const finalValue = Math.floor(Math.random() * 6) + 1;
    triggerBoardDiceThrow(player, finalValue, 620);
    diceTimerRef.current = window.setTimeout(() => {
      const latest = gameRef.current;
      if (!latest) return;
      const resolved = applyDiceRoll({ ...latest, isDiceRolling: false }, finalValue);
      if (latest.shopBoomRollPending) {
        pushNotice(`NỔ SHOP! Phải lật ${finalValue} lá Sao Chổi!`, 'RED');
      } else if (wasInSchool) {
        if (finalValue === 1 || finalValue === 6) {
          pushNotice(`Ra ${finalValue}! TỐT NGHIỆP & thêm 1 lượt xúc xắc!`, 'MINT');
        } else {
          pushNotice(`Ra ${finalValue} — Cần 1 hoặc 6 để rời Trường học!`, 'RED');
        }
      } else {
        pushNotice(`Gieo được ${finalValue} điểm!`, 'GOLD');
      }
      if (resolved.lastDiceRollEvent?.id) {
        lastProcessedDiceIdRef.current = resolved.lastDiceRollEvent.id;
      }
      commitGameState(resolved);
    }, 620);
  };

  const handleBoardNodeClick = (nodeId: string) => {
    if (!game || isWalkingRef.current || !canActAsCurrent(game)) return;

    // Ưu tiên chọn vị trí cho phiên chọn mục tiêu thẻ bài
    if (cardSession && cardSession.status !== 'RESOLVING') {
      if (cardSession.targetMode === 'NODE') {
        const updated = selectSessionTarget(game, cardSession, nodeId);
        if (updated) {
          soundFX.playClick();
          setCardSession(updated);
        } else {
          pushNotice('Ô này không hợp lệ cho thẻ đang chọn!', 'RED');
        }
        return;
      }
      if (cardSession.targetMode === 'SHOP') {
        const nodeShopId = BOARD_NODE_MAP[nodeId]?.shopId;
        const shop = nodeShopId
          ? game.shops.find((s) => s.id === nodeShopId)
          : game.shops.find((s) => s.nodeId === nodeId);
        const updated = shop ? selectSessionTarget(game, cardSession, shop.id) : null;
        if (updated) {
          soundFX.playClick();
          setCardSession(updated);
        } else {
          pushNotice('Shop này không hợp lệ cho thẻ đang chọn!', 'RED');
        }
        return;
      }
      if (cardSession.targetMode === 'PLAYER') {
        const occupants = game.players.filter(
          (p) => p.nodeId === nodeId && cardSession.validPlayerIds.includes(p.id)
        );
        if (occupants.length === 1) {
          const updated = selectSessionTarget(game, cardSession, occupants[0].id);
          if (updated) {
            soundFX.playClick();
            setCardSession(updated);
            return;
          }
        }
        pushNotice('Hãy chọn một người chơi được làm nổi bật!', 'RED');
        return;
      }
      return;
    }

    if (game.pendingSelection) {
      if (game.pendingSelection.validNodeIds?.includes(nodeId)) {
        soundFX.playBusStop();
        const next = resolvePendingSelection(game, nodeId);
        triggerAutoCollectFX(next);
        commitGameState(next);
        if (next.phase === 'GAME_OVER') soundFX.playVictory();
        return;
      }
      if (game.pendingSelection.validShopIds) {
        const nodeShopId = BOARD_NODE_MAP[nodeId]?.shopId;
        const shop = nodeShopId
          ? game.shops.find((s) => s.id === nodeShopId)
          : game.shops.find((s) => s.nodeId === nodeId);
        if (shop && game.pendingSelection.validShopIds.includes(shop.id)) {
          soundFX.playClick();
          const next = resolvePendingSelection(game, shop.id);
          triggerAutoCollectFX(next);
          commitGameState(next);
          if (next.phase === 'GAME_OVER') soundFX.playVictory();
          return;
        }
      }
      return;
    }

    if (game.phase !== 'MOVE' || game.remainingSteps <= 0) return;

    const currentP = game.players[game.currentPlayerIndex];
    const mover = game.controlledMoverPlayerId
      ? game.players.find((p) => p.id === game.controlledMoverPlayerId) ?? currentP
      : currentP;
    const fromNodeId = mover.nodeId;
    const prevMoveNodeId = getPreviousMoveNodeId(game);
    const exactOption = getAllExactMoveOptions(fromNodeId, game.remainingSteps, prevMoveNodeId).find(
      (opt) => opt.destinationNodeId === nodeId
    );
    const dirChoices = exactOption ? [] : getDirectionalMoveChoices(fromNodeId, game.remainingSteps, prevMoveNodeId);
    const chosenDir = exactOption ? null : matchDirectionalChoice(dirChoices, nodeId);
    const prevMovePathLen = game.movePath.length;
    const prevPushCount = mover.stats.pushesPerformed;
    const prevStolenCount = mover.stats.cratesStolen;
    const next = movePlayerToNode(game, nodeId);
    if (next === game) return;

    const afterMover = next.players.find((p) => p.id === mover.id) ?? next.players[next.currentPlayerIndex];
    const movedStartIdx = prevMovePathLen - 1;
    const path = exactOption
      ? exactOption.path
      : movedStartIdx >= 0 &&
          next.movePath.length > prevMovePathLen &&
          next.movePath[movedStartIdx] === fromNodeId
        ? next.movePath.slice(movedStartIdx)
        : chosenDir
          ? chosenDir.path
          : findShortestPath(fromNodeId, afterMover.nodeId);
    const cur = afterMover;

    // Bước từng ô trên bàn cờ trước khi xác nhận kết quả tại ô đích
    animatePawnPath(mover.id, path, () => {
      if (cur.stats.pushesPerformed > prevPushCount) {
        soundFX.playPush();
        triggerShake();
        if (cur.stats.cratesStolen > prevStolenCount) {
          soundFX.playSteal();
          pushNotice('Đẩy quân & cướp +1 thùng đồ!', 'GOLD');
        } else {
          pushNotice('Đẩy quân thành công!', 'PURPLE');
        }
      } else if (next.phase === 'MOVE' && next.remainingSteps > 0) {
        pushNotice(`Còn ${next.remainingSteps} bước — chọn ô tiếp!`, 'GOLD');
      }

      // Tự động kích hoạt hiệu ứng thùng đồ bay, hồi phục kỹ năng hoặc thông báo ô +1/-1 thẻ khi đặt chân tới ô!
      triggerAutoCollectFX(next);
      triggerSkillRestoreFX(next);
      triggerCardTileAlert(game, next, mover.id);

      if (next.phase === 'GAME_OVER') {
        soundFX.playVictory();
      }
      commitGameState(next);
    });
  };

  const handleUseSkill = () => {
    if (!game || isWalkingRef.current || !canActAsCurrent(game) || cardActionLockRef.current) return;
    if (cardSession) return;
    const valid = getValidSkillTargets(game);
    if (!valid.playable) {
      pushNotice(valid.reason ?? 'Chưa đủ điều kiện dùng kỹ năng này!', 'RED');
      return;
    }
    const cur = game.players[game.currentPlayerIndex];
    soundFX.playClick();
    setCardSession(createSkillPlaySession(cur, valid));
  };

  const handleStartCardSelection = useCallback(
    (card: EquipmentCardDef, initialTargetId?: string) => {
      if (!game || !canActAsCurrent(game) || cardActionLockRef.current) return;
      const check = canInitiateCardPlay(game, card, false);
      if (!check.ok) {
        pushNotice(check.reason ?? 'Chưa đủ điều kiện dùng thẻ này!', 'RED');
        return;
      }
      soundFX.playClick();
      const session = createCardPlaySession(game, card, check.targets, initialTargetId);
      setCardSession(session);
    },
    [game, canActAsCurrent, pushNotice]
  );

  const handleSelectSessionTarget = useCallback(
    (targetId: string) => {
      if (!game || !cardSession || cardSession.status === 'RESOLVING') return;
      const updated = selectSessionTarget(game, cardSession, targetId);
      if (updated) {
        soundFX.playClick();
        setCardSession(updated);
      } else {
        pushNotice('Mục tiêu này không hợp lệ!', 'RED');
      }
    },
    [game, cardSession, pushNotice]
  );

  const handleSelectSessionPlayer = useCallback(
    (playerId: string) => {
      if (cardSession) {
        if (cardSession.targetMode !== 'PLAYER') return;
        handleSelectSessionTarget(playerId);
        return;
      }
      if (
        game &&
        game.pendingSelection?.validPlayerIds?.includes(playerId) &&
        canActAsCurrent(game)
      ) {
        soundFX.playClick();
        const next = resolvePendingSelection(game, playerId);
        triggerAutoCollectFX(next);
        commitGameState(next);
        if (next.phase === 'GAME_OVER') soundFX.playVictory();
      }
    },
    [cardSession, game, canActAsCurrent, handleSelectSessionTarget, triggerAutoCollectFX, commitGameState]
  );

  const handleClearSessionTarget = useCallback(() => {
    setCardSession((cur) => {
      if (!cur || cur.status === 'RESOLVING') return cur;
      soundFX.playClick();
      return clearSessionTarget(cur);
    });
  }, []);

  const handleSkipCardSession = useCallback(() => {
    setCardSession((cur) => {
      if (!cur || cur.status === 'RESOLVING') return cur;
      soundFX.playClick();
      pushNotice(
        cur.isSkill ? 'Đã hủy kích hoạt kỹ năng.' : 'Đã trả thẻ về tay (không dùng thẻ).',
        'BLUE'
      );
      return null;
    });
  }, [pushNotice]);

  const handleConfirmCardSession = useCallback(() => {
    if (!game || !cardSession || cardActionLockRef.current) return;
    if (cardSession.status !== 'CONFIRMING') return;
    const isNoTarget = cardSession.targetMode === 'NONE';
    if (!isNoTarget && (!cardSession.selectedTargetId || !isTargetValidInSession(cardSession, cardSession.selectedTargetId))) {
      pushNotice('Mục tiêu không còn hợp lệ!', 'RED');
      return;
    }

    if (cardSession.isSkill) {
      cardActionLockRef.current = true;
      setCardSession((cur) => (cur ? { ...cur, status: 'RESOLVING' } : cur));

      const next = useZodiacSkillWithTarget(
        game,
        isNoTarget ? undefined : cardSession.selectedTargetId ?? undefined
      );
      if (next !== game) {
        soundFX.playSkill();
        triggerAutoCollectFX(next);
        triggerSkillRestoreFX(next);
        commitGameState(next);
        pushNotice(`Đã kích hoạt: ${cardSession.cardName}`, 'PURPLE');
        if (next.phase === 'GAME_OVER') soundFX.playVictory();
      } else {
        pushNotice('Chưa đủ điều kiện dùng kỹ năng này!', 'RED');
      }

      setCardSession(null);
      window.setTimeout(() => {
        cardActionLockRef.current = false;
      }, 120);
      return;
    }

    const player = game.players[game.currentPlayerIndex];
    const card = player.hand.find((c) => c.id === cardSession.cardId);
    if (!card) {
      pushNotice('Thẻ bài không còn trên tay!', 'RED');
      setCardSession(null);
      return;
    }

    // Khóa đồng bộ để chống double-click / React re-render kích hoạt 2 lần
    cardActionLockRef.current = true;
    setCardSession((cur) => (cur ? { ...cur, status: 'RESOLVING' } : cur));

    const prevPushCount = player.stats.pushesPerformed;
    const prevStolenCount = player.stats.cratesStolen;
    const next = playEquipmentCardWithTarget(game, card.id, cardSession.selectedTargetId ?? undefined);

    if (next !== game) {
      const nextCur = next.players[next.currentPlayerIndex];
      if (nextCur.stats.pushesPerformed > prevPushCount) {
        soundFX.playPush();
        triggerShake();
        if (nextCur.stats.cratesStolen > prevStolenCount) soundFX.playSteal();
      } else {
        soundFX.playPlayCard(card.type === 'RED');
      }
      triggerAutoCollectFX(next);
      triggerSkillRestoreFX(next);
      commitGameState(next);
      pushNotice(`Đã dùng: ${card.name}`, card.type === 'RED' ? 'RED' : 'BLUE');
      if (next.phase === 'GAME_OVER') soundFX.playVictory();
    } else {
      pushNotice('Không thể thực hiện hiệu ứng thẻ này!', 'RED');
    }

    setCardSession(null);
    window.setTimeout(() => {
      cardActionLockRef.current = false;
    }, 120);
  }, [game, cardSession, pushNotice, triggerAutoCollectFX, triggerSkillRestoreFX, triggerShake, commitGameState]);

  const handleCardPlayWithTarget = useCallback(
    (card: EquipmentCardDef, targetId?: string) => {
      if (!game || !canActAsCurrent(game) || cardActionLockRef.current) return;
      const check = canInitiateCardPlay(game, card, false);
      if (!check.ok) {
        pushNotice(check.reason ?? 'Chưa đủ điều kiện dùng thẻ này!', 'RED');
        return;
      }

      cardActionLockRef.current = true;
      const next = playEquipmentCardWithTarget(game, card.id, targetId);
      if (next !== game) {
        soundFX.playPlayCard(card.type === 'RED');
        triggerAutoCollectFX(next);
        triggerSkillRestoreFX(next);
        commitGameState(next);
        pushNotice(`Đã dùng: ${card.name}`, card.type === 'RED' ? 'RED' : 'BLUE');
        if (next.phase === 'GAME_OVER') soundFX.playVictory();
      } else {
        pushNotice('Chưa đủ điều kiện dùng thẻ này!', 'RED');
      }
      window.setTimeout(() => {
        cardActionLockRef.current = false;
      }, 120);
    },
    [game, canActAsCurrent, pushNotice, triggerAutoCollectFX, triggerSkillRestoreFX, commitGameState]
  );

  const handleSelectTarget = (value: string | null) => {
    if (!game || !canActAsCurrent(game)) return;
    soundFX.playClick();
    const next = resolvePendingSelection(game, value);
    triggerAutoCollectFX(next);
    commitGameState(next);
    if (next.phase === 'GAME_OVER') soundFX.playVictory();
  };

  const handleResolveReaction = (cardId: string | null) => {
    if (!game || !canActAsDefender(game)) return;
    if (cardId) {
      soundFX.playPlayCard(false);
      pushNotice('Phòng thủ thành công!', 'BLUE');
    } else {
      soundFX.playLose();
      pushNotice('Đã mất 1 thùng đồ!', 'RED');
    }
    const next = resolveReaction(game, cardId);
    commitGameState(next);
    if (next.phase === 'GAME_OVER') soundFX.playVictory();
  };

  const handleFlipComet = () => {
    if (!game || meteorTargetNodeId || !canActAsCurrent(game)) return;
    launchCometStrike(game);
  };

  const handleDismissComet = () => {
    if (!game) return;
    const curIsBot = game.players[game.currentPlayerIndex]?.isBot;
    if (!canActAsCurrent(game) && !(curIsBot && (!isOnlineMode || isRoomHost))) return;
    const next = dismissCometReveal(game);
    commitGameState(next);
    if (next.phase === 'GAME_OVER') soundFX.playVictory();
  };

  const handleEndTurn = () => {
    if (!game || isWalkingRef.current || !canActAsCurrent(game) || cardSession) return;
    soundFX.playClick();
    const next = endPlayerTurn(game);
    commitGameState(next);
    if (next.phase === 'GAME_OVER') soundFX.playVictory();
  };

  const handleStartTiebreaker = () => {
    if (!game) return;
    if (isOnlineMode && !isRoomHost) return;
    soundFX.playSkill();
    commitGameState(startTiebreakerRound(game));
  };

  // ==================== TẠM DỪNG OFFLINE: ĐÓNG BĂNG ĐỒNG HỒ 60 GIÂY ====================
  useEffect(() => {
    if (isOnlineMode || screen !== 'PLAYING') {
      pausedAtRef.current = null;
      return;
    }
    if (showPause) {
      if (pausedAtRef.current === null) {
        pausedAtRef.current = Date.now();
      }
    } else if (pausedAtRef.current !== null) {
      const pausedMs = Date.now() - pausedAtRef.current;
      pausedAtRef.current = null;
      setGame((prev) => {
        if (!prev || !prev.turnDeadlineMs) return prev;
        return { ...prev, turnDeadlineMs: prev.turnDeadlineMs + pausedMs };
      });
    }
  }, [showPause, isOnlineMode, screen]);

  // ==================== TỰ ĐỘNG RÚT THẺ SAO CHỔI KHI HẾT LƯỢT NGƯỜI CUỐI CÙNG ====================
  useEffect(() => {
    if (
      screen !== 'PLAYING' ||
      !game ||
      game.phase !== 'COMET_PHASE' ||
      game.pendingCometFlips <= 0 ||
      game.activeCometReveal ||
      game.pendingReaction ||
      game.pendingSelection ||
      meteorTargetNodeId ||
      game.isDiceRolling ||
      isWalkingRef.current
    ) {
      if (autoCometTimerRef.current) {
        window.clearTimeout(autoCometTimerRef.current);
        autoCometTimerRef.current = null;
      }
      return;
    }
    if (isOnlineMode && !isRoomHost) return;

    autoCometTimerRef.current = window.setTimeout(() => {
      autoCometTimerRef.current = null;
      const latest = gameRef.current;
      if (
        !latest ||
        latest.phase !== 'COMET_PHASE' ||
        latest.pendingCometFlips <= 0 ||
        latest.activeCometReveal ||
        latest.pendingReaction ||
        latest.pendingSelection
      ) {
        return;
      }
      launchCometStrike(latest, 'Sao Chổi đang lao xuống!');
    }, 320);

    return () => {
      if (autoCometTimerRef.current) {
        window.clearTimeout(autoCometTimerRef.current);
        autoCometTimerRef.current = null;
      }
    };
  }, [
    screen,
    game?.phase,
    game?.pendingCometFlips,
    game?.activeCometReveal,
    game?.pendingReaction,
    game?.pendingSelection,
    game?.isDiceRolling,
    meteorTargetNodeId,
    isOnlineMode,
    isRoomHost,
    launchCometStrike,
  ]);

  // ==================== ĐỒNG HỒ ĐẾM NGƯỢC MỖI LƯỢT (15/30/60s) ====================
  useEffect(() => {
    const turnSecs = getTurnDurationSeconds(game);
    if (screen !== 'PLAYING' || !game || isTutorialMode) {
      setTurnSecondsLeft(settings.turnDurationSeconds ?? 60);
      return;
    }
    if (game.phase === 'GAME_OVER' || game.phase === 'TIEBREAKER_INTRO') {
      return;
    }

    const deadline = game.turnDeadlineMs ?? null;
    if (!deadline) {
      // Khởi tạo hạn giờ cho ván cũ chưa có turnDeadlineMs
      const newDeadline = Date.now() + turnSecs * 1000;
      setGame((prev) => (prev && !prev.turnDeadlineMs ? { ...prev, turnDeadlineMs: newDeadline } : prev));
      setTurnSecondsLeft(turnSecs);
      return;
    }

    const tick = () => {
      if (!isOnlineMode && showPause) return;
      const now = Date.now();
      const remainingMs = Math.max(0, deadline - now);
      setTurnSecondsLeft(Math.ceil(remainingMs / 1000));

      if (remainingMs > 0) return;

      const latest = gameRef.current;
      if (!latest || latest.phase === 'GAME_OVER' || latest.phase === 'TIEBREAKER_INTRO') return;
      if (isWalkingRef.current || latest.isDiceRolling || meteorTargetNodeId) return;

      const timeoutKey = `${deadline}_${latest.phase}_${latest.currentPlayerIndex}_${latest.remainingSteps}`;
      if (timeoutFiredKeyRef.current === timeoutKey) return;

      const isDefenderTimeout = Boolean(latest.pendingReaction);
      const shouldAct = isDefenderTimeout
        ? canActAsDefender(latest) || (isOnlineMode && isRoomHost && now > deadline + 2000)
        : canActAsCurrent(latest) || (isOnlineMode && isRoomHost && now > deadline + 2000);
      if (!shouldAct) return;

      timeoutFiredKeyRef.current = timeoutKey;
      setCardSession(null);

      const curP = latest.players[latest.currentPlayerIndex];
      const mover = latest.controlledMoverPlayerId
        ? latest.players.find((p) => p.id === latest.controlledMoverPlayerId) ?? curP
        : curP;
      const prevMovePathLen = latest.movePath.length;
      const fromNodeId = mover.nodeId;

      const next = handleTurnTimeout(latest);
      if (next === latest) return;

      const movedStartIdx = prevMovePathLen - 1;
      if (
        latest.phase === 'MOVE' &&
        movedStartIdx >= 0 &&
        next.movePath.length > prevMovePathLen &&
        next.movePath[movedStartIdx] === fromNodeId
      ) {
        pushNotice(`Hết ${turnSecs}s! Tự động chọn hướng ngẫu nhiên.`, 'GOLD');
        animatePawnPath(mover.id, next.movePath.slice(movedStartIdx), () => {
          triggerAutoCollectFX(next);
          triggerSkillRestoreFX(next);
          if (
            next.phase === 'ACTION' &&
            !next.shopBoomRollPending &&
            !next.pendingReaction &&
            !next.pendingSelection &&
            !next.activeCometReveal
          ) {
            const afterEnd = endPlayerTurn(next);
            if (afterEnd.phase === 'GAME_OVER') soundFX.playVictory();
            commitGameState(afterEnd);
          } else {
            if (next.phase === 'GAME_OVER') soundFX.playVictory();
            commitGameState(next);
          }
        });
        return;
      }

      pushNotice(`Hết ${turnSecs}s! Chuyển lượt tiếp theo.`, 'GOLD');
      if (next.phase === 'GAME_OVER') soundFX.playVictory();
      commitGameState(next);
    };

    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [
    screen,
    game?.turnDeadlineMs,
    game?.phase,
    game?.currentPlayerIndex,
    game?.pendingReaction,
    game?.settings?.turnDurationSeconds,
    settings.turnDurationSeconds,
    meteorTargetNodeId,
    showPause,
    isOnlineMode,
    isRoomHost,
    canActAsCurrent,
    canActAsDefender,
  ]);

  // ==================== BOT AI TURN RUNNER (delay 1.1–1.7s, Host-only online) ====================
  useEffect(() => {
    if (
      screen !== 'PLAYING' ||
      !game ||
      isTutorialMode ||
      (isOnlineMode && !isRoomHost) ||
      game.phase === 'GAME_OVER' ||
      game.isDiceRolling ||
      Boolean(hoppingPlayerId) ||
      Boolean(meteorTargetNodeId) ||
      showPause ||
      showSettings ||
      showRules ||
      confirmExit ||
      confirmRestart
    ) {
      return;
    }

    const decision = decideBotAction(game);
    if (!decision) {
      setBotStatusText(null);
      return;
    }

    const actingPlayer = game.pendingReaction
      ? game.players.find((p) => p.id === game.pendingReaction!.defenderPlayerId)
      : game.players[game.currentPlayerIndex];

    const actorName = actingPlayer?.name ?? 'Bot';
    setBotStatusText(`${actorName} đang suy nghĩ…`);

    const delayMs =
      decision.type === 'DISMISS_COMET'
        ? 1600
        : decision.type === 'PLAY_CARD' || decision.type === 'USE_SKILL'
          ? 1450
          : decision.type === 'MOVE_TO_NODE'
            ? 1250
            : decision.type === 'RESOLVE_REACTION'
              ? 1100
              : 1050;

    if (botTimerRef.current) window.clearTimeout(botTimerRef.current);
    botTimerRef.current = window.setTimeout(() => {
      const latest = gameRef.current;
      if (!latest) return;
      setBotStatusText(decision.reason);

      switch (decision.type) {
        case 'RESOLVE_REACTION': {
          if (decision.cardId) {
            soundFX.playPlayCard(false);
            pushNotice(decision.reason, 'BLUE');
          } else {
            soundFX.playLose();
            pushNotice(decision.reason, 'RED');
          }
          commitGameState(resolveReaction(latest, decision.cardId));
          break;
        }
        case 'DISMISS_COMET': {
          const next = dismissCometReveal(latest);
          if (next.phase === 'GAME_OVER') soundFX.playVictory();
          commitGameState(next);
          break;
        }
        case 'START_TIEBREAKER': {
          soundFX.playSkill();
          commitGameState(startTiebreakerRound(latest));
          break;
        }
        case 'RESOLVE_SELECTION': {
          soundFX.playClick();
          const next = resolvePendingSelection(latest, decision.value);
          triggerAutoCollectFX(next);
          if (next.phase === 'GAME_OVER') soundFX.playVictory();
          commitGameState(next);
          pushNotice(decision.reason, 'BLUE');
          break;
        }
        case 'FLIP_COMET': {
          launchCometStrike(latest, decision.reason);
          break;
        }
        case 'DRAW_CARD': {
          soundFX.playDrawCard();
          commitGameState(drawTurnCard(latest));
          pushNotice(decision.reason, 'MINT');
          break;
        }
        case 'ROLL_DICE': {
          const cur = latest.players[latest.currentPlayerIndex];
          if (cur.skipNextTurn && !latest.shopBoomRollPending) {
            soundFX.playLose();
            commitGameState(applyDiceRoll(latest));
            pushNotice(`${cur.name} bị dừng lượt di chuyển!`, 'RED');
            break;
          }
          soundFX.playDiceRoll();
          setGame((prev) => (prev ? { ...prev, isDiceRolling: true } : prev));
          const wasInSchool = Boolean(cur.inSchool);
          const finalValue = Math.floor(Math.random() * 6) + 1;
          triggerBoardDiceThrow(cur, finalValue, 620);
          if (diceTimerRef.current) window.clearTimeout(diceTimerRef.current);
          diceTimerRef.current = window.setTimeout(() => {
            const currentLatest = gameRef.current;
            if (!currentLatest) return;
            const resolved = applyDiceRoll({ ...currentLatest, isDiceRolling: false }, finalValue);
            if (currentLatest.shopBoomRollPending) {
              pushNotice(`${cur.name} gieo ${finalValue} — NỔ SHOP!`, 'RED');
            } else if (wasInSchool) {
              pushNotice(
                finalValue === 1 || finalValue === 6
                  ? `${cur.name} ra ${finalValue}! Tốt nghiệp & thêm 1 lượt xúc xắc!`
                  : `${cur.name} ra ${finalValue} — vẫn ở Trường học.`,
                finalValue === 1 || finalValue === 6 ? 'MINT' : 'RED'
              );
            } else {
              pushNotice(`${cur.name} gieo được ${finalValue} điểm!`, 'GOLD');
            }
            if (resolved.lastDiceRollEvent?.id) {
              lastProcessedDiceIdRef.current = resolved.lastDiceRollEvent.id;
            }
            commitGameState(resolved);
          }, 620);
          break;
        }
        case 'MOVE_TO_NODE': {
          const currentP = latest.players[latest.currentPlayerIndex];
          const mover = latest.controlledMoverPlayerId
            ? latest.players.find((p) => p.id === latest.controlledMoverPlayerId) ?? currentP
            : currentP;
          const fromNodeId = mover.nodeId;
          const prevMoveNodeId = getPreviousMoveNodeId(latest);
          const dirChoices = getDirectionalMoveChoices(fromNodeId, latest.remainingSteps, prevMoveNodeId);
          const chosenDir = matchDirectionalChoice(dirChoices, decision.nodeId);
          const prevMovePathLen = latest.movePath.length;
          const prevPush = mover.stats.pushesPerformed;
          const next = movePlayerToNode(latest, decision.nodeId);
          if (next !== latest) {
            const afterCur = next.players.find((p) => p.id === mover.id) ?? next.players[next.currentPlayerIndex];
            const movedStartIdx = prevMovePathLen - 1;
            const path =
              movedStartIdx >= 0 &&
              next.movePath.length > prevMovePathLen &&
              next.movePath[movedStartIdx] === fromNodeId
                ? next.movePath.slice(movedStartIdx)
                : chosenDir
                  ? chosenDir.path
                  : findShortestPath(fromNodeId, afterCur.nodeId);
            animatePawnPath(mover.id, path, () => {
              if (afterCur.stats.pushesPerformed > prevPush) {
                soundFX.playPush();
                triggerShake();
              }
              triggerAutoCollectFX(next);
              triggerSkillRestoreFX(next);
              triggerCardTileAlert(latest, next, mover.id);
              if (next.phase === 'GAME_OVER') soundFX.playVictory();
              commitGameState(next);
            });
          }
          break;
        }
        case 'STOP_MOVING': {
          break;
        }
        case 'PLAY_CARD': {
          const next = playEquipmentCardWithTarget(latest, decision.cardId, decision.targetId);
          if (next !== latest) {
            soundFX.playPlayCard(true);
            triggerAutoCollectFX(next);
            triggerSkillRestoreFX(next);
            pushNotice(decision.reason, 'PURPLE');
            if (next.phase === 'GAME_OVER') soundFX.playVictory();
            commitGameState(next);
          }
          break;
        }
        case 'USE_SKILL': {
          const next = useZodiacSkill(latest);
          if (next !== latest) {
            soundFX.playSkill();
            triggerAutoCollectFX(next);
            pushNotice(decision.reason, 'PURPLE');
            if (next.phase === 'GAME_OVER') soundFX.playVictory();
            commitGameState(next);
          }
          break;
        }
        case 'END_TURN': {
          const next = endPlayerTurn(latest);
          if (next.phase === 'GAME_OVER') soundFX.playVictory();
          commitGameState(next);
          break;
        }
      }
    }, delayMs);

    return () => {
      if (botTimerRef.current) window.clearTimeout(botTimerRef.current);
    };
  }, [
    screen,
    game,
    isOnlineMode,
    isRoomHost,
    hoppingPlayerId,
    meteorTargetNodeId,
    showPause,
    showSettings,
    showRules,
    confirmExit,
    confirmRestart,
    settings.privacyGuard,
    pushNotice,
    triggerShake,
    triggerAutoCollectFX,
    triggerSkillRestoreFX,
    triggerCardTileAlert,
    launchCometStrike,
    animatePawnPath,
    commitGameState,
  ]);

  const handlePlayAgain = () => {
    cancelWalkAnimation();
    setConfirmRestart(false);
    setShowPause(false);
    setCardSession(null);
    setBotStatusText(null);
    setGame(null);
    if (isTutorialMode) {
      handleStartTutorial();
      return;
    }
    if (isOnlineMode && onlineRoom) {
      void leaveRoom(onlineRoom.code, guestUser.uid, isRoomHost);
      setOnlineRoom(null);
      onlineMatchVersionRef.current = 0;
      hasLoadedOnlineSnapshotRef.current = false;
      prevOnlineMemberUidsRef.current = [];
      setScreen('MULTIPLAYER_LOBBY');
    } else {
      setScreen('SETUP');
    }
  };

  const handleExitToMenu = () => {
    cancelWalkAnimation();
    setConfirmExit(false);
    setShowPause(false);
    setCardSession(null);
    setBotStatusText(null);
    if (isTutorialMode) {
      handleExitTutorial('MENU');
      return;
    }
    if (isOnlineMode && onlineRoom) {
      void leaveRoom(onlineRoom.code, guestUser.uid, isRoomHost);
      setOnlineRoom(null);
      onlineMatchVersionRef.current = 0;
      hasLoadedOnlineSnapshotRef.current = false;
      prevOnlineMemberUidsRef.current = [];
      setGame(null);
    }
    setScreen('MENU');
  };

  // ==================== SCREEN ROUTER ====================
  if (screen === 'MENU') {
    return (
      <>
        <MainMenu
          savedGame={savedGame}
          onStartNew={() => {
            soundFX.playClick();
            setScreen('SETUP');
          }}
          onOpenMultiplayer={() => {
            soundFX.playClick();
            setScreen('MULTIPLAYER_LOBBY');
          }}
          onContinue={handleContinueSaved}
          onOpenLibrary={() => setShowLibrary(true)}
          onOpenRules={() => setShowRules(true)}
          onOpenSettings={() => setShowSettings(true)}
        />
        {showLibrary && <LibraryModal onClose={() => setShowLibrary(false)} />}
        {showRules && (
          <RulesModal
            onClose={() => setShowRules(false)}
            onStartTutorial={handleStartTutorial}
          />
        )}
        {showSettings && (
          <SettingsModal
            settings={settings}
            hasSavedGame={Boolean(savedGame)}
            onChange={handleUpdateSettings}
            onDeleteSave={handleDeleteSave}
            onClose={() => setShowSettings(false)}
          />
        )}
      </>
    );
  }

  if (screen === 'MULTIPLAYER_LOBBY') {
    return (
      <>
        <MultiplayerLobby
          user={guestUser}
          initialRoomCode={initialInviteCode}
          settings={settings}
          onUpdateName={(name) => setGuestUser((prev) => ({ ...prev, displayName: name }))}
          onOpenLibrary={() => setShowLibrary(true)}
          onBack={() => {
            soundFX.playClick();
            setOnlineRoom(null);
            onlineMatchVersionRef.current = 0;
            hasLoadedOnlineSnapshotRef.current = false;
            setScreen('MENU');
          }}
          onRoomEntered={handleRoomEntered}
          onMatchStarted={handleMatchStarted}
        />
        {showLibrary && <LibraryModal onClose={() => setShowLibrary(false)} />}
      </>
    );
  }

  if (screen === 'SETUP') {
    return (
      <>
        <SetupScreen
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onBack={() => setScreen('MENU')}
          onOpenLibrary={() => setShowLibrary(true)}
          onStartGame={handleStartNewMatch}
        />
        {showLibrary && <LibraryModal onClose={() => setShowLibrary(false)} />}
      </>
    );
  }

  if (!game) return null;

  // ==================== SINGLE-SCREEN 70/30 LAYOUT + BOTTOM CARD FAN ====================
  const aliveShopCount = game.shops.filter((s) => !s.destroyed).length;
  const totalCratesRemaining = game.shops
    .filter((s) => !s.destroyed)
    .reduce((sum, s) => sum + s.crates, 0);
  const mobileActivePlayer = game.players[game.currentPlayerIndex];
  const mobileLocalPlayer = localPlayerUid
    ? game.players.find((p) => p.uid === localPlayerUid) ?? mobileActivePlayer
    : mobileActivePlayer;
  const mobileIsMyTurn = localPlayerUid
    ? mobileActivePlayer.uid === localPlayerUid
    : !mobileActivePlayer.isBot;
  const mobileBlocked = Boolean(
    !mobileIsMyTurn ||
      cardSession ||
      game.pendingSelection ||
      game.pendingReaction ||
      game.activeCometReveal ||
      game.phase === 'GAME_OVER'
  );
  const mobileCanDraw = game.phase === 'DRAW' && !mobileLocalPlayer.hasDrawnThisTurn && !mobileBlocked;
  const mobileCanRoll =
    (game.phase === 'ROLL' || game.shopBoomRollPending) && !mobileBlocked && !game.isDiceRolling;
  const mobileCanComet = game.phase === 'COMET_PHASE' && !mobileBlocked;
  const mobileCanEndTurn = game.phase === 'ACTION' && !game.shopBoomRollPending && !mobileBlocked;
  const mobileCanSkill = !mobileBlocked && getValidSkillTargets(game).playable;

  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden cosmic-table-bg text-white flex flex-col">
      {/* Ambient blurred Start Menu artwork backdrop so board screen matches Start Menu palette */}
      <div className="fixed inset-0 pointer-events-none select-none overflow-hidden">
        <img
          src="/assets/aistudio/Cosmic_Chibi_Comet_Race_c6a1c2ec.png"
          alt=""
          aria-hidden="true"
          className="w-full h-full object-cover object-center blur-2xl scale-110 opacity-32"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(160deg, rgba(16,29,92,0.74) 0%, rgba(28,24,96,0.74) 50%, rgba(9,14,42,0.9) 100%)',
          }}
        />
      </div>

      {/* MOBILE PORTRAIT ULTRA-SLIM TOP BAR (hidden on short landscape so map gets 100% height) */}
      {!isShortLandscape && (
        <header className="relative lg:hidden shrink-0 px-2 pt-[max(0.2rem,env(safe-area-inset-top))] pb-1 bg-[#0d1644]/82 backdrop-blur-xl border-b border-sky-200/18 flex items-center justify-between gap-1 text-[10.5px] z-30">
          <div className="flex items-center gap-1 min-w-0 flex-1">
            <span className="px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-300/40 font-mono-num font-extrabold text-amber-300 shrink-0 text-[10px]">
              V{game.round}
            </span>
            {game.phase !== 'GAME_OVER' && game.phase !== 'TIEBREAKER_INTRO' && (
              <span
                className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border font-mono-num font-extrabold shrink-0 text-[10px] tabular-nums ${
                  turnSecondsLeft <= 10
                    ? 'bg-rose-500/30 border-rose-400 text-rose-100 animate-pulse'
                    : turnSecondsLeft <= 15
                      ? 'bg-amber-400/25 border-amber-300 text-amber-200'
                      : 'bg-sky-500/20 border-sky-400/45 text-sky-100'
                }`}
              >
                <Clock className="w-2.5 h-2.5 shrink-0" />
                {turnSecondsLeft}s
              </span>
            )}
            <span className="font-display font-bold text-white truncate max-w-[78px]">
              {mobileActivePlayer.name}
            </span>
            <div className="flex items-center gap-1.5 text-[9.5px] font-bold tabular-nums shrink-0 text-indigo-100/90">
              <span className="inline-flex items-center gap-0.5 text-emerald-300">
                <Store className="w-2.5 h-2.5" />
                {aliveShopCount}
              </span>
              <span className="inline-flex items-center gap-0.5 text-amber-300">
                <Package className="w-2.5 h-2.5" />
                {totalCratesRemaining}
              </span>
              <span className="inline-flex items-center gap-0.5 text-orange-300">
                <Flame className="w-2.5 h-2.5" />
                {game.cometDeck.length}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => handleUpdateSettings({ ...settings, soundEnabled: !settings.soundEnabled })}
              className="p-1 rounded-md bg-white/10 text-indigo-100 cursor-pointer"
              aria-label="Âm thanh"
            >
              {settings.soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-emerald-300" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-slate-400" />
              )}
            </button>
            <button
              onClick={() => setShowMobilePanel(true)}
              className="flex items-center gap-0.5 px-1.5 py-1 rounded-md bg-sky-500/20 border border-sky-400/40 text-sky-200 font-bold text-[10px] cursor-pointer"
              aria-label="Xem bảng người chơi"
            >
              <Users className="w-3 h-3" />
              {game.players.length}
            </button>
            <button
              onClick={() => setShowLogs(true)}
              className="p-1 rounded-md bg-white/10 text-indigo-100 cursor-pointer"
              aria-label="Nhật ký"
            >
              <ScrollText className="w-3.5 h-3.5 text-amber-300" />
            </button>
            <button
              onClick={() => setShowPause(true)}
              className="p-1 rounded-md bg-amber-400/20 border border-amber-300/35 text-amber-200 cursor-pointer"
              aria-label="Menu"
            >
              <Pause className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>
      )}

      {/* UPPER GRID: Edge-to-edge Board on mobile + Right Sidebar (desktop) or Compact Rail (short landscape) */}
      <div
        className={`relative flex-1 min-h-0 w-full overflow-hidden ${
          isShortLandscape
            ? 'grid grid-cols-[minmax(0,1fr)_116px]'
            : 'grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_336px] xl:grid-cols-[minmax(0,1fr)_368px]'
        }`}
      >
        {/* LEFT: Maximized 1:1 Ultra-Crisp Vector Board (edge-to-edge on mobile) */}
        <main className="w-full h-full min-h-0 min-w-0 p-0 sm:p-1.5 lg:p-2 flex items-center justify-center overflow-hidden [container-type:size]">
          <BoardCanvas
            game={game}
            activeDragTargets={null}
            cardSession={cardSession}
            pawnDisplayNodes={pawnDisplayNodes}
            hoppingPlayerId={hoppingPlayerId}
            hoppingStepTick={hoppingStepTick}
            hoveredDropId={null}
            meteorTargetNodeId={meteorTargetNodeId}
            flyingCrate={flyingCrate}
            crateLosses={crateLosses}
            cardTileAlert={cardTileAlert}
            targetActionAlert={targetActionAlert}
            boardDiceThrow={boardDiceThrow}
            shakeBoard={shakeBoard}
            notices={notices}
            canActSelection={canActAsCurrent(game)}
            onNodeClick={handleBoardNodeClick}
            onPlayerTargetClick={handleSelectSessionPlayer}
            onCancelPendingSelection={() => handleSelectTarget(null)}
          />
        </main>

        {/* SHORT LANDSCAPE PHONE: Slim Right Control Rail so map gets 100% of screen height */}
        {isShortLandscape && (
          <aside className="lg:hidden h-full bg-[#0d1644]/82 backdrop-blur-xl border-l border-sky-200/18 px-1.5 pt-[max(0.25rem,env(safe-area-inset-top))] pb-[max(0.25rem,env(safe-area-inset-bottom))] pr-[max(0.375rem,env(safe-area-inset-right))] flex flex-col justify-between gap-1.5 overflow-y-auto slim-scroll z-30">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-1">
                <div className="flex items-center gap-1">
                  <span className="px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-300/40 font-mono-num font-extrabold text-amber-300 text-[10px]">
                    V{game.round}
                  </span>
                  {game.phase !== 'GAME_OVER' && game.phase !== 'TIEBREAKER_INTRO' && (
                    <span
                      className={`inline-flex items-center gap-0.5 px-1 py-0.5 rounded border font-mono-num font-extrabold text-[9.5px] tabular-nums ${
                        turnSecondsLeft <= 10
                          ? 'bg-rose-500/30 border-rose-400 text-rose-100 animate-pulse'
                          : turnSecondsLeft <= 15
                            ? 'bg-amber-400/25 border-amber-300 text-amber-200'
                            : 'bg-sky-500/20 border-sky-400/45 text-sky-100'
                      }`}
                    >
                      {turnSecondsLeft}s
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-0.5">
                  <button
                    onClick={() => handleUpdateSettings({ ...settings, soundEnabled: !settings.soundEnabled })}
                    className="p-1 rounded bg-white/10 cursor-pointer"
                    aria-label="Âm thanh"
                  >
                    {settings.soundEnabled ? (
                      <Volume2 className="w-3 h-3 text-emerald-300" />
                    ) : (
                      <VolumeX className="w-3 h-3 text-slate-400" />
                    )}
                  </button>
                  <button
                    onClick={() => setShowPause(true)}
                    className="p-1 rounded bg-amber-400/20 text-amber-200 cursor-pointer"
                    aria-label="Menu"
                  >
                    <Pause className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className="text-[10.5px] font-display font-bold text-white truncate">
                {mobileActivePlayer.name}
              </div>

              <div className="flex items-center justify-between text-[9.5px] font-bold tabular-nums px-1 py-0.5 rounded bg-black/25">
                <span className="inline-flex items-center gap-0.5 text-emerald-300">
                  <Store className="w-2.5 h-2.5" />
                  {aliveShopCount}
                </span>
                <span className="inline-flex items-center gap-0.5 text-amber-300">
                  <Package className="w-2.5 h-2.5" />
                  {totalCratesRemaining}
                </span>
                <span className="inline-flex items-center gap-0.5 text-orange-300">
                  <Flame className="w-2.5 h-2.5" />
                  {game.cometDeck.length}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1">
                <button
                  onClick={() => setShowMobilePanel(true)}
                  className="flex items-center justify-center gap-0.5 py-1 rounded-md bg-sky-500/20 border border-sky-400/40 text-sky-200 font-bold text-[9.5px] cursor-pointer"
                  aria-label="Bảng người chơi"
                >
                  <Users className="w-3 h-3" />
                  {game.players.length}
                </button>
                <button
                  onClick={() => setShowLogs(true)}
                  className="flex items-center justify-center gap-0.5 py-1 rounded-md bg-white/10 text-amber-200 font-bold text-[9.5px] cursor-pointer"
                  aria-label="Nhật ký"
                >
                  <ScrollText className="w-3 h-3" />
                </button>
              </div>
            </div>

            <MobilePlayerCrates player={mobileLocalPlayer} />

            <div className="space-y-1 shrink-0">
              {(game.diceValue !== null || game.phase === 'MOVE') && (
                <div className="text-center py-0.5 rounded bg-[#fffaf0] text-slate-950 font-mono-num font-extrabold text-[11px] border border-[#0d1022]">
                  {game.phase === 'MOVE' ? `↺ ${game.remainingSteps} bước` : `⚄ ${game.diceValue}`}
                </div>
              )}

              {mobileCanDraw && (
                <button
                  onClick={handleDrawCard}
                  className="comic-btn w-full flex items-center justify-center gap-1 py-1.5 rounded-lg bg-emerald-400 text-slate-950 font-extrabold text-[10.5px] border-2 border-[#0d1022] cursor-pointer"
                >
                  <Hand className="w-3 h-3" />
                  RÚT BÀI
                </button>
              )}
              {mobileCanRoll && (
                <button
                  onClick={handleRollDice}
                  className={`comic-btn w-full flex items-center justify-center gap-1 py-1.5 rounded-lg font-extrabold text-[10.5px] border-2 border-[#0d1022] cursor-pointer ${
                    game.shopBoomRollPending ? 'bg-rose-500 text-white' : 'bg-amber-400 text-slate-950'
                  }`}
                >
                  <Dices className="w-3 h-3" />
                  {game.shopBoomRollPending ? 'NỔ SHOP' : 'GIEO XX'}
                </button>
              )}
              {mobileCanComet && (
                <button
                  onClick={handleFlipComet}
                  className="comic-btn w-full flex items-center justify-center gap-1 py-1.5 rounded-lg bg-rose-500 text-white font-extrabold text-[10.5px] border-2 border-[#0d1022] cursor-pointer"
                >
                  <Flame className="w-3 h-3" />
                  SAO ({game.pendingCometFlips})
                </button>
              )}
              {mobileCanEndTurn && (
                <button
                  onClick={handleEndTurn}
                  className="comic-btn w-full flex items-center justify-center gap-1 py-1.5 rounded-lg bg-indigo-400 text-slate-950 font-extrabold text-[10.5px] border-2 border-[#0d1022] cursor-pointer"
                >
                  <StepForward className="w-3 h-3" />
                  HẾT LƯỢT
                </button>
              )}
            </div>

            <div className="space-y-1">
              <button
                onClick={handleUseSkill}
                disabled={!mobileCanSkill}
                className="w-full flex items-center justify-center gap-1 py-1.5 rounded-lg bg-purple-600/85 hover:bg-purple-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-extrabold text-[10px] border border-purple-300/60 cursor-pointer"
              >
                <Sparkles className="w-3 h-3 text-amber-300" />
                Kỹ năng
              </button>
              <button
                onClick={() => setLandscapeHandOpen((v) => !v)}
                className="w-full flex items-center justify-center gap-1 py-1.5 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/50 text-amber-200 font-extrabold text-[10px] cursor-pointer"
              >
                <Layers className="w-3 h-3" />
                Bài ({mobileLocalPlayer.hand.length})
              </button>
            </div>
          </aside>
        )}

        {/* RIGHT: Fixed Sidebar — CardTargetingBar overlays cleanly here as a rectangular panel */}
        <div className="hidden lg:block relative h-full min-h-0 min-w-0 overflow-hidden">
          <RightSidebar
            game={game}
            localPlayerUid={localPlayerUid}
            roomCode={onlineRoom?.code ?? null}
            turnSecondsLeft={turnSecondsLeft}
            activeDragTargets={null}
            cardSession={cardSession}
            botStatusText={botStatusText}
            hoveredDropId={null}
            soundEnabled={settings.soundEnabled}
            onToggleSound={() =>
              handleUpdateSettings({ ...settings, soundEnabled: !settings.soundEnabled })
            }
            onOpenPause={() => setShowPause(true)}
            onOpenFullLogs={() => setShowLogs(true)}
            onDrawCard={handleDrawCard}
            onRollDice={handleRollDice}
            onUseSkill={handleUseSkill}
            onFlipComet={handleFlipComet}
            onEndTurn={handleEndTurn}
            onClosePeek={() => {
              if (!canActAsCurrent(game)) return;
              commitGameState({ ...game, peekedCometCards: null });
            }}
            onPlayerTargetClick={handleSelectSessionPlayer}
          />

          {cardSession && (
            <div className="absolute inset-0 z-40">
              <CardTargetingBar
                session={cardSession}
                game={game}
                onSelectTarget={handleSelectSessionTarget}
                onConfirm={handleConfirmCardSession}
                onClearTarget={handleClearSessionTarget}
                onSkipCard={handleSkipCardSession}
              />
            </div>
          )}
        </div>

        {/* MOBILE RIGHT-SIDE RECTANGULAR CARD/SKILL USE OVERLAY (leaves left board visible) */}
        {cardSession && (
          <div className="lg:hidden absolute top-1 right-1 bottom-1 w-[min(264px,78vw)] z-40 rounded-2xl overflow-hidden shadow-2xl border border-white/20">
            <CardTargetingBar
              session={cardSession}
              game={game}
              onSelectTarget={handleSelectSessionTarget}
              onConfirm={handleConfirmCardSession}
              onClearTarget={handleClearSessionTarget}
              onSkipCard={handleSkipCardSession}
            />
          </div>
        )}
      </div>

      {/* BOTTOM: CARD HAND FAN (permanent on portrait/desktop; on-demand overlay drawer on short landscape) */}
      {(!isShortLandscape || landscapeHandOpen) && (
        <CardHandFan
          game={game}
          localPlayerUid={localPlayerUid}
          cardSession={cardSession}
          botStatusText={botStatusText}
          skillRestoredPlayerId={skillRestoredPlayerId}
          isOverlayDrawer={isShortLandscape}
          onCloseDrawer={() => setLandscapeHandOpen(false)}
          onDrawCard={handleDrawCard}
          onRollDice={handleRollDice}
          onUseSkill={handleUseSkill}
          onFlipComet={handleFlipComet}
          onEndTurn={handleEndTurn}
          onCardPlayWithTarget={handleCardPlayWithTarget}
          onStartCardSelection={handleStartCardSelection}
        />
      )}

      {/* Mobile Slide-Over Players & Match Info Drawer (reuses full RightSidebar) */}
      {showMobilePanel && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex justify-end bg-[#090c1c]/30 backdrop-blur-md"
          onClick={() => setShowMobilePanel(false)}
        >
          <div
            className="w-[88vw] max-w-sm h-full bg-[#0d1644]/82 backdrop-blur-xl shadow-2xl flex flex-col animate-pop-in border-l border-sky-200/20"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="shrink-0 px-3 py-2 bg-[#162568]/68 border-b border-sky-200/16 flex items-center justify-between">
              <span className="font-display font-extrabold text-sm text-amber-300 flex items-center gap-1.5">
                <Users className="w-4 h-4" />
                Bảng thông tin trận đấu
              </span>
              <button
                onClick={() => setShowMobilePanel(false)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
                aria-label="Đóng bảng thông tin"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden">
              <RightSidebar
                game={game}
                localPlayerUid={localPlayerUid}
                roomCode={onlineRoom?.code ?? null}
                turnSecondsLeft={turnSecondsLeft}
                activeDragTargets={null}
                cardSession={cardSession}
                botStatusText={botStatusText}
                hoveredDropId={null}
                soundEnabled={settings.soundEnabled}
                onToggleSound={() =>
                  handleUpdateSettings({ ...settings, soundEnabled: !settings.soundEnabled })
                }
                onOpenPause={() => {
                  setShowMobilePanel(false);
                  setShowPause(true);
                }}
                onOpenFullLogs={() => {
                  setShowMobilePanel(false);
                  setShowLogs(true);
                }}
                onDrawCard={() => {
                  setShowMobilePanel(false);
                  handleDrawCard();
                }}
                onRollDice={() => {
                  setShowMobilePanel(false);
                  handleRollDice();
                }}
                onUseSkill={() => {
                  setShowMobilePanel(false);
                  handleUseSkill();
                }}
                onFlipComet={() => {
                  setShowMobilePanel(false);
                  handleFlipComet();
                }}
                onEndTurn={() => {
                  setShowMobilePanel(false);
                  handleEndTurn();
                }}
                onClosePeek={() => {
                  if (!canActAsCurrent(game)) return;
                  commitGameState({ ...game, peekedCometCards: null });
                }}
                onPlayerTargetClick={(pid) => {
                  handleSelectSessionPlayer(pid);
                  setShowMobilePanel(false);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Slide-over Event Log Drawer (keeps main screen 100% scroll-free!) */}
      {showLogs && (
        <div className="fixed inset-0 z-40 flex justify-end bg-[#090c1c]/28 backdrop-blur-md" onClick={() => setShowLogs(false)}>
          <div
            className="w-full max-w-sm h-full bg-[#0d1644]/84 backdrop-blur-xl border-l-2 border-sky-200/20 shadow-2xl flex flex-col animate-pop-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3.5 bg-[#162568]/68 border-b border-sky-200/16 flex items-center justify-between">
              <div className="flex items-center gap-2 font-display font-extrabold text-lg text-amber-300">
                <ScrollText className="w-5 h-5" />
                Nhật ký trận đấu
              </div>
              <button
                onClick={() => setShowLogs(false)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
                aria-label="Đóng nhật ký"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto slim-scroll p-3.5 space-y-2">
              {game.logs.map((entry) => (
                <div
                  key={entry.id}
                  className={`text-xs leading-snug py-2 px-3 rounded-xl border ${
                    entry.tone === 'COMET'
                      ? 'bg-rose-500/15 border-rose-400/30 text-rose-100'
                      : entry.tone === 'STEAL'
                        ? 'bg-orange-500/15 border-orange-400/30 text-orange-100'
                        : entry.tone === 'SKILL'
                          ? 'bg-purple-500/15 border-purple-400/30 text-purple-100'
                          : entry.tone === 'WIN'
                            ? 'bg-amber-400/20 border-amber-300/50 text-amber-100 font-semibold'
                            : 'bg-[#0a1338]/62 border-sky-200/12 text-indigo-100/95'
                  }`}
                >
                  <span className="text-[10px] text-indigo-300/80 mr-1.5 tabular-nums">
                    V{entry.round} · {entry.timestamp}
                  </span>
                  {entry.text}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Overlays & Modals */}
      <ModalsOverlay
        game={game}
        localPlayerUid={localPlayerUid}
        isRoomHost={isRoomHost}
        confirmExit={confirmExit}
        confirmRestart={confirmRestart}
        onSelectTarget={handleSelectTarget}
        onResolveReaction={handleResolveReaction}
        onDismissComet={handleDismissComet}
        onStartTiebreaker={handleStartTiebreaker}
        onPlayAgain={handlePlayAgain}
        onExitToMenu={handleExitToMenu}
        onCancelConfirm={() => {
          setConfirmExit(false);
          setConfirmRestart(false);
        }}
      />
      {showPause && (
        <PauseModal
          onResume={() => setShowPause(false)}
          onOpenRules={() => {
            setShowPause(false);
            setShowRules(true);
          }}
          onOpenSettings={() => {
            setShowPause(false);
            setShowSettings(true);
          }}
          onRestart={() => {
            setShowPause(false);
            setConfirmRestart(true);
          }}
          onExitToMenu={() => {
            setShowPause(false);
            setConfirmExit(true);
          }}
        />
      )}
      {isTutorialMode && screen === 'PLAYING' && (() => {
        const tutPlayer = game?.players[0];
        const stepKey = TUTORIAL_STEPS[tutorialStepIndex]?.key;
        const stepCompleted =
          stepKey === 'DRAW'
            ? Boolean(tutPlayer?.hasDrawnThisTurn)
            : stepKey === 'PLAY_CARD'
              ? Boolean((tutPlayer?.stats.cardsPlayed ?? 0) > 0)
              : stepKey === 'USE_SKILL'
                ? Boolean(tutPlayer?.skillUsed)
                : stepKey === 'ROLL_MOVE'
                  ? Boolean(tutPlayer?.hasRolledThisTurn && game?.phase === 'ACTION')
                  : stepKey === 'COMET_END'
                    ? Boolean(tutorialCometTriggered || game?.phase === 'COMET_PHASE' || game?.currentPlayerIndex !== 0)
                    : true;
        return (
          <TutorialOverlay
            stepIndex={tutorialStepIndex}
            stepCompleted={stepCompleted}
            finished={tutorialFinished}
            onPrev={() => setTutorialStepIndex((idx) => Math.max(0, idx - 1))}
            onNext={() => {
              if (tutorialStepIndex >= TUTORIAL_STEPS.length - 1) {
                setTutorialFinished(true);
              } else {
                setTutorialStepIndex((idx) => idx + 1);
              }
            }}
            onTestComet={handleTestTutorialComet}
            onStartRealGame={() => handleExitTutorial('SETUP')}
            onRestartTutorial={handleStartTutorial}
            onExit={() => handleExitTutorial('MENU')}
          />
        );
      })()}
      {showRules && (
        <RulesModal
          onClose={() => setShowRules(false)}
          onStartTutorial={handleStartTutorial}
        />
      )}
      {showSettings && (
        <SettingsModal
          settings={settings}
          hasSavedGame={Boolean(savedGame)}
          onChange={handleUpdateSettings}
          onDeleteSave={handleDeleteSave}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}
