import { Bot, Package, Sparkles, User, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  BOARD_EDGES,
  BOARD_IMAGE_HEIGHT,
  BOARD_IMAGE_URL,
  BOARD_IMAGE_WIDTH,
  BOARD_NODE_MAP,
  BOARD_NODES,
  NODE_ELLIPSE_MAP,
  SHOP_BLUEPRINT_MAP,
  SHOP_BLUEPRINTS,
} from '../data/boardMap';
import { CARD_LIBRARY_ENTRIES } from '../data/equipmentCards';
import { ZODIAC_MAP } from '../data/zodiacs';
import { BOT_DIFFICULTY_META } from '../game/BotAI';
import { getSessionHighlightNodeIds } from '../game/cardTargeting';
import {
  ExactMoveOption,
  getAllExactMoveOptions,
  getPreviousMoveNodeId,
  ValidCardDropTargets,
} from '../game/engine';
import {
  AutoCollectEvent,
  BoardDiceThrow,
  BoardNode,
  CardPlaySession,
  CardTileAlert,
  CrateLossEvent,
  FloatingNotice,
  GameState,
  ShopState,
  TargetActionAlert,
} from '../types/game';
import { CardShowcasePopup, ShowcaseTone } from './CardShowcasePopup';
import { ZodiacPawn } from './ZodiacPawn';

interface BoardCanvasProps {
  game: GameState;
  activeDragTargets: ValidCardDropTargets | null;
  cardSession?: CardPlaySession | null;
  pawnDisplayNodes?: Record<string, string>;
  hoppingPlayerId?: string | null;
  hoppingStepTick?: number;
  hoveredDropId: string | null;
  meteorTargetNodeId: string | null;
  flyingCrate: AutoCollectEvent | null;
  crateLosses?: CrateLossEvent[];
  cardTileAlert?: CardTileAlert | null;
  targetActionAlert?: TargetActionAlert | null;
  boardDiceThrow?: BoardDiceThrow | null;
  shakeBoard: boolean;
  notices: FloatingNotice[];
  canActSelection?: boolean;
  onNodeClick: (nodeId: string) => void;
  onPlayerTargetClick?: (playerId: string) => void;
  onCancelPendingSelection?: () => void;
}

const DICE_PIPS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[27, 27], [73, 73]],
  3: [[27, 27], [50, 50], [73, 73]],
  4: [[27, 27], [73, 27], [27, 73], [73, 73]],
  5: [[27, 27], [73, 27], [50, 50], [27, 73], [73, 73]],
  6: [[27, 23], [73, 23], [27, 50], [73, 50], [27, 77], [73, 77]],
};

function ThrownDiceOverlay({ diceThrow }: { diceThrow: BoardDiceThrow }) {
  const [displayFace, setDisplayFace] = useState<number>(diceThrow.value);

  useEffect(() => {
    if (!diceThrow.rolling) {
      setDisplayFace(diceThrow.value);
      return;
    }
    const id = window.setInterval(() => {
      setDisplayFace((prev) => ((prev + Math.floor(Math.random() * 5)) % 6) + 1);
    }, 68);
    return () => window.clearInterval(id);
  }, [diceThrow.id, diceThrow.rolling, diceThrow.value]);

  const pips = DICE_PIPS[displayFace] ?? DICE_PIPS[1];
  const isSix = !diceThrow.rolling && displayFace === 6;

  return (
    <div className="pointer-events-none fixed sm:absolute inset-0 z-40 flex flex-col items-center justify-center">
      <div className={diceThrow.rolling ? '' : 'animate-dice-fade-exit'}>
        <div className="relative flex flex-col items-center">
          {/* Grounded shadow underneath airborne die */}
          <div
            className={
              diceThrow.rolling
                ? 'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-6 rounded-full bg-slate-950/70 blur-[4px] animate-dice-shadow-arc'
                : 'absolute top-1/2 left-1/2 -translate-x-1/2 translate-y-[26px] w-16 h-5 rounded-full bg-slate-950/45 blur-[4px]'
            }
          />

          {/* Golden shockwave ring on landing */}
          {!diceThrow.rolling && (
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 rounded-full border-4 border-amber-300 bg-amber-300/20 animate-dice-land-ring" />
          )}

          {/* 3D comic-style tossed die */}
          <div
            className={`relative w-[68px] h-[68px] sm:w-[82px] sm:h-[82px] rounded-2xl bg-gradient-to-br from-[#fffdf7] via-[#fff6e3] to-[#ead9b7] border-[3.5px] border-[#12152c] shadow-[0_8px_0_#12152c,0_16px_28px_rgba(0,0,0,0.45)] flex items-center justify-center ${
              diceThrow.rolling ? 'animate-dice-throw-arc' : 'animate-dice-result-bounce'
            }`}
          >
            <svg viewBox="0 0 100 100" className="w-[54px] h-[54px] sm:w-[66px] sm:h-[66px]">
              {pips.map(([cx, cy], idx) => (
                <g key={idx}>
                  <circle cx={cx} cy={cy + 1.5} r={10.5} fill="rgba(15,23,42,0.18)" />
                  <circle
                    cx={cx}
                    cy={cy}
                    r={10.2}
                    fill={isSix ? '#dc2626' : '#1d2142'}
                  />
                  <circle cx={cx - 2.6} cy={cy - 2.6} r={2.6} fill="rgba(255,255,255,0.42)" />
                </g>
              ))}
            </svg>
          </div>

          {/* Roller name & result tag */}
          <div
            className="mt-4 px-3 py-1 rounded-full bg-[#141831]/78 backdrop-blur-md border-2 text-white font-display font-extrabold text-xs sm:text-sm shadow-lg whitespace-nowrap flex items-center gap-1.5"
            style={{ borderColor: diceThrow.rolling ? '#fbbf24' : diceThrow.rollerColor || '#fbbf24' }}
          >
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/80"
              style={{ backgroundColor: diceThrow.rollerColor }}
            />
            <span>{diceThrow.rollerName}</span>
            <span className="text-amber-300 tabular-nums">
              {diceThrow.rolling ? 'đang ném…' : `ra ${diceThrow.value} điểm!`}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Uniform 3D orange crate icon rendered at the EXACT same size across all 20 shops.
 * Filled when stocked, dashed empty outline when already collected.
 */
function UniformCrateSlot({ x, y, filled }: { x: number; y: number; filled: boolean }) {
  const w = 20;
  const h = 13.5;
  if (!filled) {
    return (
      <g transform={`translate(${x}, ${y})`}>
        <rect
          x={-w / 2}
          y={-h / 2}
          width={w}
          height={h}
          rx={2.8}
          fill="rgba(15,23,42,0.42)"
          stroke="rgba(226,232,240,0.48)"
          strokeWidth={1.5}
          strokeDasharray="2.8 2.2"
        />
      </g>
    );
  }
  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Grounded shadow */}
      <ellipse cx={1} cy={h * 0.52} rx={w * 0.56} ry={3} fill="rgba(15,23,42,0.38)" />
      {/* Front bright orange face */}
      <rect
        x={-w / 2}
        y={-h * 0.12}
        width={w}
        height={h * 0.66}
        rx={2}
        fill="#f97316"
        stroke="#7c2d12"
        strokeWidth={1.3}
      />
      {/* Top sunlit face */}
      <path
        d={`M ${-w / 2} ${-h * 0.12} L ${-w * 0.26} ${-h * 0.58} L ${w * 0.72} ${-h * 0.58} L ${w / 2} ${-h * 0.12} Z`}
        fill="#fdba74"
        stroke="#7c2d12"
        strokeWidth={1.25}
        strokeLinejoin="round"
      />
      {/* Right shaded face */}
      <path
        d={`M ${w / 2} ${-h * 0.12} L ${w * 0.72} ${-h * 0.58} L ${w * 0.72} ${h * 0.08} L ${w / 2} ${h * 0.54} Z`}
        fill="#ea580c"
        stroke="#7c2d12"
        strokeWidth={1.25}
        strokeLinejoin="round"
      />
      {/* Crisp packing tape highlight */}
      <rect x={-2.6} y={-h * 0.12} width={5.2} height={h * 0.34} fill="#fed7aa" opacity={0.82} />
      <line x1={-2.6} y1={-h * 0.44} x2={7} y2={-h * 0.44} stroke="#fff7ed" strokeWidth={1.4} strokeLinecap="round" opacity={0.85} />
    </g>
  );
}

/**
 * Exact perspective ellipse radii matching each painted circular tile on the 1200×896 clean board.
 */
function getNodeEllipse(node: BoardNode): { rx: number; ry: number } {
  return NODE_ELLIPSE_MAP[node.id] ?? { rx: 32, ry: 24 };
}

/**
 * Compact crisp Vietnamese badge drawn as a perspective-matched ellipse covering ONLY
 * tiles whose raw image text was misleading/garbled ("HỖ TRỢ", blank SHOP circle, wrong icon).
 */
function renderTileRuleBadge(node: BoardNode, rx: number, ry: number, shop?: ShopState) {
  switch (node.type) {
    case 'SHOP': {
      const isGoldenMall = node.id === 'r-4';
      return (
        <g pointerEvents="none">
          <ellipse
            rx={rx - 4.5}
            ry={ry - 4.5}
            fill="none"
            stroke={shop?.destroyed ? '#ef4444' : isGoldenMall ? '#fde047' : 'rgba(15,23,42,0.4)'}
            strokeWidth={isGoldenMall ? 2.4 : 1.8}
          />
          <rect
            x={isGoldenMall ? -16.5 : -15.5}
            y={-10}
            width={isGoldenMall ? 33 : 31}
            height={20}
            rx={10}
            fill={
              shop?.destroyed
                ? '#7f1d1d'
                : isGoldenMall
                  ? '#b45309'
                  : shop && shop.crates > 0
                    ? '#0f172a'
                    : '#475569'
            }
            fillOpacity={0.9}
            stroke={shop?.destroyed ? '#fca5a5' : isGoldenMall ? '#fef08a' : '#ffffff'}
            strokeWidth={1.5}
          />
          <text
            y={0.8}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={shop?.destroyed ? 13.5 : isGoldenMall ? 13 : 12}
            fontWeight={900}
            fill={shop?.destroyed ? '#fca5a5' : isGoldenMall || (shop && shop.crates > 0) ? '#fef08a' : '#e2e8f0'}
          >
            {shop?.destroyed ? '×' : isGoldenMall ? '★' : shop && shop.crates > 0 ? `×${shop.crates}` : '0'}
          </text>
        </g>
      );
    }

    case 'SKIP_TURN': {
      const isSchool = node.label.toLowerCase().includes('trường');
      return (
        <g pointerEvents="none">
          <ellipse
            rx={rx - 0.5}
            ry={ry - 0.5}
            fill={isSchool ? '#b91c1c' : '#9f1239'}
            stroke="#ffffff"
            strokeWidth={2.8}
          />
          <ellipse
            rx={rx - 5}
            ry={ry - 4.5}
            fill="none"
            stroke="rgba(255,255,255,0.48)"
            strokeWidth={1.25}
          />
          {isSchool ? (
            <>
              <text
                y={-5}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={10}
                fontWeight={900}
                fill="#fef08a"
              >
                VÔ
              </text>
              <text
                y={6}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={8.2}
                fontWeight={900}
                fill="#ffffff"
              >
                TRƯỜNG
              </text>
            </>
          ) : (
            <>
              <text
                y={-5}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={9.8}
                fontWeight={900}
                fill="#fef08a"
              >
                STOP
              </text>
              <text
                y={6}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={8.2}
                fontWeight={900}
                fill="#ffffff"
              >
                1 LƯỢT
              </text>
            </>
          )}
        </g>
      );
    }

    case 'SHOP_BOOM':
      return (
        <g pointerEvents="none">
          <ellipse rx={rx - 0.5} ry={ry - 0.5} fill="#dc2626" stroke="#ffffff" strokeWidth={2.8} />
          <ellipse
            rx={rx - 5}
            ry={ry - 4.5}
            fill="none"
            stroke="#fef08a"
            strokeWidth={1.5}
            strokeDasharray="3.8 2.6"
          />
          <text
            y={-5}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={10.5}
            fontWeight={900}
            fill="#fef08a"
          >
            NỔ
          </text>
          <text
            y={6.2}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={9.2}
            fontWeight={900}
            fill="#ffffff"
          >
            SHOP
          </text>
        </g>
      );

    case 'MOVE_FORWARD_3':
      return (
        <g pointerEvents="none">
          <ellipse rx={rx - 0.5} ry={ry - 0.5} fill="#eab308" stroke="#ffffff" strokeWidth={2.8} />
          <ellipse rx={rx - 5} ry={ry - 4.5} fill="#dc2626" stroke="#fef08a" strokeWidth={1.3} />
          <text
            y={-4.8}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={10.8}
            fontWeight={900}
            fill="#fef08a"
          >
            ĐI 3
          </text>
          <text
            y={6.8}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={9}
            fontWeight={900}
            fill="#ffffff"
          >
            Ô →
          </text>
        </g>
      );

    case 'CARD_DROP':
      return (
        <g pointerEvents="none">
          <ellipse rx={rx - 0.5} ry={ry - 0.5} fill="#e11d48" stroke="#ffffff" strokeWidth={2.8} />
          <ellipse
            rx={rx - 5}
            ry={ry - 4.5}
            fill="none"
            stroke="rgba(255,255,255,0.48)"
            strokeWidth={1.25}
          />
          <text
            y={-5}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={11.2}
            fontWeight={900}
            fill="#fef08a"
          >
            -1
          </text>
          <text
            y={6.8}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={9}
            fontWeight={900}
            fill="#ffffff"
          >
            THẺ
          </text>
        </g>
      );

    case 'LOSE_CRATE':
      return (
        <g pointerEvents="none">
          <ellipse rx={rx - 0.5} ry={ry - 0.5} fill="#92400e" stroke="#ffffff" strokeWidth={2.8} />
          <ellipse
            rx={rx - 5}
            ry={ry - 4.5}
            fill="none"
            stroke="rgba(254,240,138,0.5)"
            strokeWidth={1.25}
          />
          <text
            y={-5}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={11.2}
            fontWeight={900}
            fill="#fef08a"
          >
            -1
          </text>
          <text
            y={6.8}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={8.2}
            fontWeight={900}
            fill="#fde68a"
          >
            THÙNG
          </text>
        </g>
      );

    default:
      return null;
  }
}

export function BoardCanvas({
  game,
  activeDragTargets,
  cardSession,
  pawnDisplayNodes,
  hoppingPlayerId,
  hoppingStepTick = 0,
  hoveredDropId,
  meteorTargetNodeId,
  flyingCrate,
  crateLosses = [],
  cardTileAlert,
  targetActionAlert,
  boardDiceThrow,
  shakeBoard,
  notices,
  canActSelection = true,
  onNodeClick,
  onPlayerTargetClick,
  onCancelPendingSelection,
}: BoardCanvasProps) {
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [inspectedPlayerId, setInspectedPlayerId] = useState<string | null>(null);

  const currentPlayer = game.players[game.currentPlayerIndex];

  const shopById = useMemo(() => {
    const map: Record<string, ShopState> = {};
    for (const s of game.shops) map[s.id] = s;
    return map;
  }, [game.shops]);

  const moverPlayer = game.controlledMoverPlayerId
    ? game.players.find((p) => p.id === game.controlledMoverPlayerId) ?? currentPlayer
    : currentPlayer;

  const exactMoveOptions = useMemo(() => {
    if (
      game.phase !== 'MOVE' ||
      game.remainingSteps <= 0 ||
      Boolean(hoppingPlayerId) ||
      game.pendingSelection ||
      game.pendingReaction ||
      cardSession
    ) {
      return [] as ExactMoveOption[];
    }
    return getAllExactMoveOptions(
      moverPlayer.nodeId,
      game.remainingSteps,
      getPreviousMoveNodeId(game)
    );
  }, [
    game.phase,
    game.remainingSteps,
    game.movePath,
    hoppingPlayerId,
    moverPlayer.nodeId,
    game.pendingSelection,
    game.pendingReaction,
    cardSession,
  ]);

  const hoveredOption = useMemo(() => {
    if (!hoveredNodeId || exactMoveOptions.length === 0) return null;
    return exactMoveOptions.find((opt) => opt.destinationNodeId === hoveredNodeId) ?? null;
  }, [hoveredNodeId, exactMoveOptions]);

  const reachableMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const opt of exactMoveOptions) {
      map[opt.destinationNodeId] = opt.steps;
    }
    return map;
  }, [exactMoveOptions]);

  const destinationChoiceMap = useMemo(() => {
    const map: Record<string, ExactMoveOption> = {};
    for (const opt of exactMoveOptions) {
      map[opt.destinationNodeId] = opt;
    }
    return map;
  }, [exactMoveOptions]);

  const allAvailableEdges = useMemo(() => {
    const edgeKeys = new Set<string>();
    for (const opt of exactMoveOptions) {
      const path = opt.path;
      for (let i = 0; i < path.length - 1; i++) {
        const a = path[i];
        const b = path[i + 1];
        edgeKeys.add(a < b ? `${a}|${b}` : `${b}|${a}`);
      }
    }
    return edgeKeys;
  }, [exactMoveOptions]);

  const previewPath = useMemo(() => {
    const edgeKeys = new Set<string>();
    if (!hoveredOption) return edgeKeys;
    const path = hoveredOption.path;
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i];
      const b = path[i + 1];
      edgeKeys.add(a < b ? `${a}|${b}` : `${b}|${a}`);
    }
    return edgeKeys;
  }, [hoveredOption]);

  const sessionNodeIds = useMemo(
    () => getSessionHighlightNodeIds(game, cardSession ?? null),
    [game, cardSession]
  );

  const activeMapSelection = useMemo(() => {
    const sel = game.pendingSelection;
    if (!sel || !canActSelection || cardSession || currentPlayer.isBot) return null;
    if (
      sel.kind === 'DISCARD_EXCESS' ||
      sel.kind === 'DISCARD_ONE' ||
      sel.kind === 'CHOOSE_DICE_VALUE'
    ) {
      return null;
    }
    const hasMapTargets =
      (sel.validNodeIds?.length ?? 0) > 0 ||
      (sel.validShopIds?.length ?? 0) > 0 ||
      (sel.validPlayerIds?.length ?? 0) > 0;
    return hasMapTargets ? sel : null;
  }, [game.pendingSelection, canActSelection, cardSession, currentPlayer.isBot]);

  const selectionNodeIds = useMemo(() => {
    const set = new Set<string>();
    if (activeMapSelection) {
      if (activeMapSelection.validNodeIds) {
        activeMapSelection.validNodeIds.forEach((id) => set.add(id));
      }
      if (activeMapSelection.validShopIds) {
        activeMapSelection.validShopIds.forEach((sid) => {
          const bp = SHOP_BLUEPRINT_MAP[sid];
          if (bp) {
            bp.entryNodeIds.forEach((eid) => set.add(eid));
          } else {
            const s = shopById[sid];
            if (s) set.add(s.nodeId);
          }
        });
      }
    }
    sessionNodeIds.forEach((id) => set.add(id));
    return set;
  }, [activeMapSelection, shopById, sessionNodeIds]);

  const selectionPlayerIds = useMemo(() => {
    const set = new Set<string>();
    if (activeMapSelection?.validPlayerIds) {
      activeMapSelection.validPlayerIds.forEach((id) => set.add(id));
    }
    return set;
  }, [activeMapSelection]);

  const isSelectionRequired = Boolean(
    activeMapSelection && activeMapSelection.kind === 'TARGET_KICK_DIRECTION'
  );

  const playersByNode = useMemo(() => {
    const map: Record<string, typeof game.players> = {};
    for (const p of game.players) {
      if (p.eliminatedInTiebreaker) continue;
      const displayNodeId = pawnDisplayNodes?.[p.id] ?? p.nodeId;
      if (!map[displayNodeId]) map[displayNodeId] = [];
      map[displayNodeId].push(p);
    }
    return map;
  }, [game.players, pawnDisplayNodes]);

  const inspectedPlayer = inspectedPlayerId
    ? game.players.find((p) => p.id === inspectedPlayerId) ?? null
    : null;

  const hoveredNode = hoveredNodeId ? BOARD_NODE_MAP[hoveredNodeId] : null;
  const hoveredShop = hoveredNode?.shopId ? shopById[hoveredNode.shopId] : null;

  const isSelfDropActive = Boolean(activeDragTargets?.canDropSelf);
  const isSelfDropHovered = hoveredDropId === 'self';

  return (
    <div
      data-drop-self-zone="true"
      style={{
        aspectRatio: `${BOARD_IMAGE_WIDTH} / ${BOARD_IMAGE_HEIGHT}`,
        width: `min(100cqw, calc(100cqh * ${BOARD_IMAGE_WIDTH} / ${BOARD_IMAGE_HEIGHT}))`,
        height: `min(100cqh, calc(100cqw * ${BOARD_IMAGE_HEIGHT} / ${BOARD_IMAGE_WIDTH}))`,
      }}
      className={`relative rounded-none sm:rounded-[18px] overflow-hidden border-0 sm:border-[3px] sm:comic-shadow select-none bg-[#2f9a26] transition-colors shrink-0 ${
        isSelfDropActive
          ? isSelfDropHovered
            ? 'max-sm:ring-inset ring-4 ring-emerald-400 sm:border-emerald-400 sm:ring-emerald-400/50'
            : 'max-sm:ring-inset ring-4 ring-amber-300 sm:border-amber-300 drop-zone-active'
          : 'sm:border-[#163a12]'
      } ${shakeBoard ? 'animate-board-shake' : ''}`}
    >
      <svg
        viewBox={`0 0 ${BOARD_IMAGE_WIDTH} ${BOARD_IMAGE_HEIGHT}`}
        preserveAspectRatio="xMidYMid meet"
        shapeRendering="geometricPrecision"
        textRendering="geometricPrecision"
        className="relative z-10 w-full h-full block"
      >
        <defs>
          <linearGradient id="cometOuterTailGrad" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ef4444" stopOpacity="0" />
            <stop offset="28%" stopColor="#dc2626" stopOpacity="0.28" />
            <stop offset="65%" stopColor="#f97316" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#fb923c" stopOpacity="0.95" />
          </linearGradient>
          <linearGradient id="cometMidTailGrad" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#f97316" stopOpacity="0" />
            <stop offset="40%" stopColor="#facc15" stopOpacity="0.52" />
            <stop offset="82%" stopColor="#fef08a" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
          </linearGradient>
          <linearGradient id="cometCoreTailGrad" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#bae6fd" stopOpacity="0" />
            <stop offset="48%" stopColor="#fef9c3" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
          </linearGradient>
          <radialGradient id="cometHeadGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="30%" stopColor="#fef08a" stopOpacity="0.95" />
            <stop offset="62%" stopColor="#fb923c" stopOpacity="0.62" />
            <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="blueIceBridgeGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1e40af" />
            <stop offset="35%" stopColor="#2563eb" />
            <stop offset="72%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#0ea5e9" />
          </linearGradient>
        </defs>

        {/* Full-resolution illustrated game board */}
        <image
          href={BOARD_IMAGE_URL}
          x={0}
          y={0}
          width={BOARD_IMAGE_WIDTH}
          height={BOARD_IMAGE_HEIGHT}
          preserveAspectRatio="none"
        />

        {/* Vertical illustrated bridge: Đường Cờ Xanh (t-5) → top of Tiệm Băng Kính (shop_19) */}
        <g pointerEvents="none">
          {/* Outer dark outline rails */}
          <rect x={684} y={60} width={28} height={17} fill="#111827" />
          {/* Crisp white side rails matching the board art */}
          <rect x={686.5} y={60} width={23} height={17} fill="#f8fafc" />
          {/* Inner dark seam bordering the colored walkway */}
          <rect x={690} y={60} width={16} height={17} fill="#172554" />
          {/* Solid blue walkway fill matching Đường Cờ Xanh */}
          <rect x={691} y={60} width={14} height={17} fill="url(#blueIceBridgeGrad)" />
          {/* Subtle highlight plank lines inside the bridge for illustrated depth */}
          <line x1={691.5} y1={66.5} x2={704.5} y2={66.5} stroke="#93c5fd" strokeWidth={1.1} opacity={0.45} />
          <line x1={691.5} y1={71.5} x2={704.5} y2={71.5} stroke="#1e3a8a" strokeWidth={1.1} opacity={0.45} />
          {/* Top rim cap tucked neatly against bottom white border of t-5 */}
          <path d="M 683 60 Q 698 63.5 713 60" fill="none" stroke="#111827" strokeWidth={1.8} opacity={0.65} />
        </g>

        {/* All reachable route edges highlighted at once so player can see every valid path */}
        {allAvailableEdges.size > 0 && game.settings.showMoveHints && (
          <g pointerEvents="none">
            {BOARD_EDGES.map((edge) => {
              const key = edge.from < edge.to ? `${edge.from}|${edge.to}` : `${edge.to}|${edge.from}`;
              if (!allAvailableEdges.has(key) || previewPath.has(key)) return null;
              const a = BOARD_NODE_MAP[edge.from];
              const b = BOARD_NODE_MAP[edge.to];
              if (!a || !b) return null;
              const x1 = key === 'c-1|t-5' ? 698 : a.x;
              const y1 = key === 'c-1|t-5' ? 41 : a.y;
              const x2 = key === 'c-1|t-5' ? 698 : b.x;
              const y2 = key === 'c-1|t-5' ? 79 : b.y;
              return (
                <g key={`avail-${key}`}>
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="#38bdf8"
                    strokeWidth={17}
                    strokeLinecap="round"
                    opacity={0.42}
                  />
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="#e0f2fe"
                    strokeWidth={4.5}
                    strokeDasharray="10 8"
                    strokeLinecap="round"
                    opacity={0.92}
                  />
                </g>
              );
            })}
          </g>
        )}

        {/* Dynamic hover route preview path highlight */}
        {previewPath.size > 0 && (
          <g pointerEvents="none">
            {BOARD_EDGES.map((edge) => {
              const key = edge.from < edge.to ? `${edge.from}|${edge.to}` : `${edge.to}|${edge.from}`;
              if (!previewPath.has(key)) return null;
              const a = BOARD_NODE_MAP[edge.from];
              const b = BOARD_NODE_MAP[edge.to];
              if (!a || !b) return null;
              const isBlueIceLink = key === 'c-1|t-5';
              if (isBlueIceLink) {
                return (
                  <g key={`preview-${key}`}>
                    <line
                      x1={698}
                      y1={41}
                      x2={698}
                      y2={79}
                      stroke="#facc15"
                      strokeWidth={22}
                      strokeLinecap="round"
                      opacity={0.5}
                    />
                    <line
                      x1={698}
                      y1={41}
                      x2={698}
                      y2={79}
                      stroke="#fef08a"
                      strokeWidth={6}
                      strokeLinecap="round"
                    />
                  </g>
                );
              }
              return (
                <g key={`preview-${key}`}>
                  <line
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke="#facc15"
                    strokeWidth={24}
                    strokeLinecap="round"
                    opacity={0.5}
                  />
                  <line
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke="#fef08a"
                    strokeWidth={7}
                    strokeLinecap="round"
                  />
                </g>
              );
            })}
          </g>
        )}

        {/* Dynamic Shop Overlays: click hitboxes, crate count badges, shield & destroyed overlays */}
        <g>
          {SHOP_BLUEPRINTS.map((bp) => {
            const shop = shopById[bp.id];
            if (!shop) return null;
            const nodeId = bp.nodeId;
            const w = bp.islandW ?? 140;
            const h = bp.islandH ?? 120;
            const hw = w / 2;
            const hh = h / 2;
            const isReachable = !cardSession && Boolean(reachableMap[nodeId]);
            const isSelectionShop = Boolean(activeMapSelection?.validShopIds?.includes(shop.id));
            const isSelectableTarget =
              isSelectionShop || bp.entryNodeIds.some((eid) => selectionNodeIds.has(eid));
            const isDragShopTarget = Boolean(activeDragTargets?.shopIds.includes(shop.id));
            const isHovered =
              hoveredNodeId === nodeId ||
              Boolean(hoveredNodeId && bp.entryNodeIds.includes(hoveredNodeId));
            const isTiebreakerShop = game.isTiebreaker && game.tiebreakerShopId === shop.id;
            const isSessionSelected = Boolean(
              cardSession && cardSession.targetMode === 'SHOP' && cardSession.selectedTargetId === shop.id
            );
            const isSelectionDimmed = Boolean(
              activeMapSelection?.validShopIds &&
                activeMapSelection.validShopIds.length > 0 &&
                !isSelectionShop
            );
            const isSessionDimmed = Boolean(
              (cardSession &&
                (cardSession.targetMode === 'SHOP' || cardSession.targetMode === 'NODE') &&
                !sessionNodeIds.has(nodeId)) ||
                isSelectionDimmed
            );
            const interactive = isReachable || isSelectableTarget || isDragShopTarget;
            const showHighlight = interactive || isSessionSelected || isHovered || isTiebreakerShop;

            return (
              <g
                key={`island-${bp.id}`}
                transform={`translate(${bp.x}, ${bp.y})`}
                data-drop-shop-id={shop.id}
                className={interactive ? 'cursor-pointer' : isSessionDimmed ? 'cursor-not-allowed' : 'cursor-default'}
                style={{ opacity: isSessionDimmed ? 0.45 : 1 }}
                onMouseEnter={() => setHoveredNodeId(nodeId)}
                onMouseLeave={() => setHoveredNodeId((prev) => (prev === nodeId ? null : prev))}
                onClick={() => onNodeClick(nodeId)}
              >
                {/* Invisible full-island hitbox + optional highlight border */}
                <rect
                  x={-hw}
                  y={-hh}
                  width={w}
                  height={h}
                  rx={18}
                  fill={
                    shop.destroyed
                      ? 'rgba(15,23,42,0.72)'
                      : isSessionSelected
                        ? 'rgba(74,222,128,0.2)'
                        : showHighlight
                          ? 'rgba(250,204,21,0.12)'
                          : 'transparent'
                  }
                  stroke={
                    isSessionSelected
                      ? '#4ade80'
                      : isTiebreakerShop || isHovered || interactive
                        ? '#facc15'
                        : shop.destroyed
                          ? '#ef4444'
                          : 'transparent'
                  }
                  strokeWidth={showHighlight || shop.destroyed ? 5.5 : 0}
                />

                {/* Destroyed cross overlay */}
                {shop.destroyed && (
                  <g pointerEvents="none">
                    <line x1={-32} y1={-32} x2={32} y2={32} stroke="#ef4444" strokeWidth={11} strokeLinecap="round" />
                    <line x1={32} y1={-32} x2={-32} y2={32} stroke="#ef4444" strokeWidth={11} strokeLinecap="round" />
                  </g>
                )}

                {/* Uniform-size live crate dock */}
                {!shop.destroyed && (() => {
                  const totalSlots = Math.max(shop.initialCrates, shop.crates, 1);
                  const isVertical = w <= 78;
                  const useGrid2x2 = !isVertical && totalSlots >= 4 && w < 126;
                  const gapX = 26;
                  const gapY = isVertical ? 23 : 21;
                  const dockW = isVertical
                    ? 34
                    : useGrid2x2
                      ? 2 * gapX + 10
                      : totalSlots * gapX + 10;
                  const dockH = isVertical
                    ? totalSlots * gapY + 10
                    : useGrid2x2
                      ? Math.ceil(totalSlots / 2) * gapY + 10
                      : 26;
                  const dockY = isVertical ? -4 : -Math.min(14, hh * 0.24);
                  return (
                    <g transform={`translate(0, ${dockY})`} pointerEvents="none">
                      <rect
                        x={-dockW / 2}
                        y={-dockH / 2}
                        width={dockW}
                        height={dockH}
                        rx={8}
                        fill={shop.crates > 0 ? 'rgba(15,23,42,0.82)' : 'rgba(30,41,59,0.72)'}
                        stroke={shop.crates > 0 ? '#fb923c' : '#94a3b8'}
                        strokeWidth={1.8}
                      />
                      {Array.from({ length: totalSlots }).map((_, idx) => {
                        let slotX = -1.4;
                        let slotY = 1.2;
                        if (isVertical) {
                          slotY = (idx - (totalSlots - 1) / 2) * gapY + 1.2;
                        } else if (useGrid2x2) {
                          const rows = Math.ceil(totalSlots / 2);
                          const col = idx % 2;
                          const row = Math.floor(idx / 2);
                          slotX = (col - 0.5) * gapX - 1.4;
                          slotY = (row - (rows - 1) / 2) * gapY + 1.2;
                        } else {
                          slotX = (idx - (totalSlots - 1) / 2) * gapX - 1.4;
                        }
                        return (
                          <UniformCrateSlot
                            key={idx}
                            x={slotX}
                            y={slotY}
                            filled={idx < shop.crates}
                          />
                        );
                      })}
                    </g>
                  );
                })()}

                {/* Crate count badge (×1 / ×2 / ×3 / HẾT) */}
                {!shop.destroyed && (
                  <g transform={`translate(${hw - 10}, ${-hh + 10})`} pointerEvents="none">
                    <circle r={14.5} fill="rgba(15,23,42,0.32)" cy={1.8} />
                    <circle
                      r={14}
                      fill={shop.crates > 0 ? '#fff7ed' : '#e2e8f0'}
                      stroke={shop.crates > 0 ? '#c2410c' : '#475569'}
                      strokeWidth={2.8}
                    />
                    <circle r={15.8} fill="none" stroke="#ffffff" strokeWidth={1.4} />
                    <text
                      y={0.8}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={shop.crates > 0 ? 12.2 : 7.8}
                      fontWeight={900}
                      fill={shop.crates > 0 ? '#9a3412' : '#334155'}
                    >
                      {shop.crates > 0 ? `×${shop.crates}` : 'HẾT'}
                    </text>
                  </g>
                )}

                {/* Shield dome badge */}
                {!shop.destroyed && shop.protectedOnce && (
                  <g transform={`translate(${-hw + 12}, ${-hh + 12})`} pointerEvents="none">
                    <circle r={13} fill="#0ea5e9" stroke="#ffffff" strokeWidth={2.6} />
                    <path d="M 0 -6 L 4.8 -3.4 V 1.2 C 4.8 4.4 2.4 6.2 0 7.4 C -2.4 6.2 -4.8 4.4 -4.8 1.2 V -3.4 Z" fill="#ffffff" />
                  </g>
                )}

                {/* Direct-on-map selection badge on eligible shops */}
                {isSelectionShop && (
                  <g transform={`translate(0, ${-hh + 6})`} pointerEvents="none" className="animate-target-pulse">
                    <rect
                      x={-28}
                      y={-10}
                      width={56}
                      height={20}
                      rx={10}
                      fill="#0ea5e9"
                      stroke="#ffffff"
                      strokeWidth={2.2}
                    />
                    <text
                      y={0.8}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={9.5}
                      fontWeight={900}
                      fill="#ffffff"
                    >
                      CHỌN
                    </text>
                  </g>
                )}

                {/* Compact crisp bottom Shop name ribbon */}
                <g transform={`translate(0, ${hh - 8})`} pointerEvents="none">
                  <rect
                    x={-Math.min(hw - 3, 46)}
                    y={-8.5}
                    width={Math.min(w - 6, 92)}
                    height={17}
                    rx={6}
                    fill={shop.destroyed ? '#0f172a' : 'rgba(15,23,42,0.88)'}
                    stroke={shop.destroyed ? '#ef4444' : '#ffffff'}
                    strokeWidth={1.4}
                  />
                  <text
                    y={0.6}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={w <= 72 ? 7.2 : 8.8}
                    fontWeight={800}
                    fill={shop.destroyed ? '#fca5a5' : '#fef08a'}
                    letterSpacing={0.2}
                  >
                    {bp.shortName}
                  </text>
                </g>
              </g>
            );
          })}
        </g>

        {/* Interactive Node Hitboxes, Highlights & Crisp Rule Labels */}
        <g>
          {BOARD_NODES.map((node) => {
            const isSchoolCampus = node.type === 'SCHOOL';
            const shop = node.shopId ? shopById[node.shopId] : undefined;
            const isReachable = !cardSession && Boolean(reachableMap[node.id]);
            const isSelectableTarget = selectionNodeIds.has(node.id);
            const isSessionTarget = sessionNodeIds.has(node.id);
            const isSessionSelected = Boolean(
              cardSession &&
                cardSession.selectedTargetId &&
                ((cardSession.targetMode === 'NODE' && cardSession.selectedTargetId === node.id) ||
                  (cardSession.targetMode === 'SHOP' && shop && cardSession.selectedTargetId === shop.id))
            );
            const isSessionDimmed = Boolean(
              cardSession &&
                (cardSession.targetMode === 'NODE' || cardSession.targetMode === 'SHOP') &&
                !isSessionTarget
            );
            const isDragShopTarget = Boolean(shop && activeDragTargets?.shopIds.includes(shop.id));
            const isDragNodeTarget = Boolean(activeDragTargets?.nodeIds.includes(node.id));
            const isDragHover =
              (shop && hoveredDropId === `shop:${shop.id}`) || hoveredDropId === `node:${node.id}`;
            const isHovered =
              hoveredNodeId === node.id ||
              Boolean(shop && hoveredNodeId && BOARD_NODE_MAP[hoveredNodeId]?.shopId === shop.id);
            const isCurrentPlayerNode = currentPlayer.nodeId === node.id;
            const interactive = isReachable || isSelectableTarget;
            const { rx, ry } = getNodeEllipse(node);

            return (
              <g
                key={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                data-drop-shop-id={shop ? shop.id : undefined}
                data-drop-node-id={node.id}
                className={
                  interactive
                    ? 'cursor-pointer'
                    : isSessionDimmed
                      ? 'cursor-not-allowed'
                      : 'cursor-default'
                }
                style={{ opacity: isSessionDimmed ? 0.5 : 1 }}
                onMouseEnter={() => setHoveredNodeId(node.id)}
                onMouseLeave={() => setHoveredNodeId((prev) => (prev === node.id ? null : prev))}
                onClick={() => onNodeClick(node.id)}
              >
                {/* Invisible generous tap target (especially helpful on mobile) */}
                {isSchoolCampus ? (
                  <rect
                    x={-68}
                    y={-52}
                    width={136}
                    height={104}
                    rx={14}
                    fill={isHovered || interactive ? 'rgba(250,204,21,0.14)' : 'transparent'}
                    stroke={isHovered || interactive || isCurrentPlayerNode ? '#facc15' : 'transparent'}
                    strokeWidth={isHovered || interactive || isCurrentPlayerNode ? 4.8 : 0}
                  />
                ) : (
                  <ellipse rx={rx + 8} ry={ry + 8} fill="transparent" />
                )}

                {/* School name ribbon right below soccer field */}
                {isSchoolCampus && (
                  <g transform="translate(0, 48)" pointerEvents="none">
                    <rect
                      x={-48}
                      y={-10}
                      width={96}
                      height={20}
                      rx={6}
                      fill="#991b1b"
                      stroke="#ffffff"
                      strokeWidth={1.6}
                    />
                    <text
                      y={0.8}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={9.4}
                      fontWeight={900}
                      fill="#fef08a"
                      letterSpacing={0.3}
                    >
                      TRƯỜNG HỌC
                    </text>
                  </g>
                )}

                {/* Clean perspective-matched rule badges covering only garbled/blank image tiles */}
                {!isSchoolCampus && renderTileRuleBadge(node, rx, ry, shop)}

                {/* Reachable / Selection / Target Pulse Ring */}
                {!isSchoolCampus &&
                ((isReachable && game.settings.showMoveHints) ||
                  isSelectableTarget ||
                  isDragShopTarget ||
                  isDragNodeTarget) ? (
                  <ellipse
                    rx={rx + 6.5}
                    ry={ry + 6}
                    fill={isDragHover || isSessionSelected ? 'rgba(74,222,128,0.34)' : 'none'}
                    stroke={
                      isDragHover || isSessionSelected
                        ? '#4ade80'
                        : isDragShopTarget || isDragNodeTarget || isSelectableTarget
                          ? '#38bdf8'
                          : '#facc15'
                    }
                    strokeWidth={isDragHover || isSessionSelected ? 7.5 : 5.5}
                    className={isSessionSelected ? '' : 'animate-target-pulse'}
                    pointerEvents="none"
                  />
                ) : null}

                {/* Current player halo */}
                {isCurrentPlayerNode && !isSchoolCampus && (
                  <ellipse
                    rx={rx + 3.5}
                    ry={ry + 3.5}
                    fill="none"
                    stroke="#fef08a"
                    strokeWidth={3.6}
                    opacity={0.95}
                    pointerEvents="none"
                  />
                )}

                {/* Hover glow ring */}
                {isHovered && !isSchoolCampus && !isSessionDimmed && (
                  <ellipse
                    rx={rx + 2.5}
                    ry={ry + 2.5}
                    fill="rgba(250,204,21,0.12)"
                    stroke="#facc15"
                    strokeWidth={3.5}
                    pointerEvents="none"
                  />
                )}

                {/* Step / Junction badge on destination tile when reachable */}
                {activeMapSelection?.validNodeIds?.includes(node.id) && (
                  <g transform={`translate(0, ${-ry - 11})`} pointerEvents="none" className="animate-target-pulse">
                    <rect
                      x={activeMapSelection.kind === 'TARGET_KICK_DIRECTION' ? -30 : -24}
                      y={-9.5}
                      width={activeMapSelection.kind === 'TARGET_KICK_DIRECTION' ? 60 : 48}
                      height={19}
                      rx={9.5}
                      fill={activeMapSelection.kind === 'TARGET_KICK_DIRECTION' ? '#f43f5e' : '#0ea5e9'}
                      stroke="#ffffff"
                      strokeWidth={2}
                    />
                    <text
                      y={0.6}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={8.8}
                      fontWeight={900}
                      fill="#ffffff"
                    >
                      {activeMapSelection.kind === 'TARGET_KICK_DIRECTION'
                        ? 'ĐÁ VĂNG'
                        : activeMapSelection.kind === 'TARGET_DIRECTION_PUSH_2'
                          ? 'ĐẨY TỚI'
                          : 'CHỌN'}
                    </text>
                  </g>
                )}

                {isReachable && game.settings.showMoveHints && destinationChoiceMap[node.id] && (() => {
                  const destChoice = destinationChoiceMap[node.id];
                  const isDeadEnd = destChoice.isDeadEnd;
                  return (
                    <g
                      transform={isSchoolCampus ? 'translate(52, -44)' : `translate(${rx - 2}, ${-ry + 2})`}
                      pointerEvents="none"
                    >
                      <circle
                        r={15}
                        fill={isDeadEnd ? '#78350f' : '#064e3b'}
                        stroke={isDeadEnd ? '#fbbf24' : '#4ade80'}
                        strokeWidth={3}
                        className="animate-target-pulse"
                      />
                      <text
                        y={0.8}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={12.5}
                        fontWeight={900}
                        fill={isDeadEnd ? '#fef08a' : '#86efac'}
                      >
                        {destChoice.steps}
                      </text>
                    </g>
                  );
                })()}
              </g>
            );
          })}
        </g>

        {/* Player 3D-Styled Character Pawns */}
        <g>
          {(() => {
            const layoutMap: Record<string, { px: number; py: number; scale: number }> = {};
            for (const [nodeId, occupants] of Object.entries(playersByNode)) {
              const node = BOARD_NODE_MAP[nodeId];
              if (!node) continue;
              const total = occupants.length;
              occupants.forEach((player, idx) => {
                const isMultiSlot =
                  node.type === 'START' || node.type === 'SCHOOL' || node.type === 'GRADUATION';
                const spacing = isMultiSlot
                  ? total >= 5
                    ? 26
                    : 30
                  : total >= 4
                    ? 21
                    : total === 3
                      ? 24
                      : 28;
                const rowY =
                  isMultiSlot && total >= 3
                    ? idx < Math.ceil(total / 2)
                      ? -13
                      : 16
                    : node.type === 'SCHOOL'
                      ? 5
                      : 9;
                const colIdx =
                  isMultiSlot && total >= 3
                    ? idx < Math.ceil(total / 2)
                      ? idx
                      : idx - Math.ceil(total / 2)
                    : idx;
                const colCount =
                  isMultiSlot && total >= 3
                    ? idx < Math.ceil(total / 2)
                      ? Math.ceil(total / 2)
                      : total - Math.ceil(total / 2)
                    : total;
                const offsetX = total === 1 ? 0 : (colIdx - (colCount - 1) / 2) * spacing;
                const isCurrent = player.id === currentPlayer.id;
                layoutMap[player.id] = {
                  px: node.x + offsetX,
                  py: node.y + rowY,
                  scale: total >= 4 ? 0.86 : total === 3 ? 0.94 : isCurrent ? 1.12 : 1.0,
                };
              });
            }

            return game.players
              .filter((p) => !p.eliminatedInTiebreaker && layoutMap[p.id])
              .map((player) => {
                const { px, py, scale: pawnScale } = layoutMap[player.id];
                const isCurrent = player.id === currentPlayer.id;
                const isHopping = hoppingPlayerId === player.id;
                const isSelectablePendingPawn = selectionPlayerIds.has(player.id);
                const isTargetPawn = Boolean(
                  isSelectablePendingPawn ||
                    (activeDragTargets &&
                      (activeDragTargets.playerIds.includes(player.id) ||
                        (activeDragTargets.canDropSelf && isCurrent))) ||
                    (cardSession?.targetMode === 'PLAYER' &&
                      cardSession.validPlayerIds.includes(player.id))
                );
                const isSelectedSessionPawn = Boolean(
                  cardSession?.targetMode === 'PLAYER' &&
                    cardSession.selectedTargetId === player.id
                );
                const isHoveredPawn =
                  hoveredDropId === `player:${player.id}` || (hoveredDropId === 'self' && isCurrent);
                const isSessionPlayerClickable = Boolean(
                  isSelectablePendingPawn ||
                    (cardSession?.targetMode === 'PLAYER' &&
                      cardSession.validPlayerIds.includes(player.id))
                );
                const isPawnDimmed = Boolean(
                  (cardSession?.targetMode === 'PLAYER' &&
                    !cardSession.validPlayerIds.includes(player.id)) ||
                    (selectionPlayerIds.size > 0 && !isSelectablePendingPawn)
                );
                const hasShield = Boolean(
                  player.shieldComet || player.shieldPush || player.shieldLoseCrate
                );

                return (
                  <g
                    key={player.id}
                    data-drop-player-id={player.id}
                    data-drop-is-self={isCurrent ? 'true' : 'false'}
                    className="cursor-pointer"
                    style={{
                      transform: `translate(${px}px, ${py}px)`,
                      transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
                      pointerEvents: 'auto',
                      opacity: isPawnDimmed ? 0.42 : 1,
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isSessionPlayerClickable && onPlayerTargetClick) {
                        onPlayerTargetClick(player.id);
                      } else if (!cardSession && !activeDragTargets) {
                        setInspectedPlayerId((prev) => (prev === player.id ? null : player.id));
                      }
                    }}
                  >
                    <g
                      key={isHopping ? `hop-${hoppingStepTick}` : 'idle'}
                      className={isHopping ? 'animate-pawn-hop' : undefined}
                    >
                      <ZodiacPawn
                        player={player}
                        scale={pawnScale}
                        isCurrentTurn={isCurrent}
                        isHopping={false}
                        isTargetable={isTargetPawn}
                        isSelected={isSelectedSessionPawn || isHoveredPawn}
                        hasShield={hasShield}
                      />
                    </g>
                  </g>
                );
              });
          })()}
        </g>

        {/* Comet Meteor Impact using uploaded meteor illustration */}
        {meteorTargetNodeId && BOARD_NODE_MAP[meteorTargetNodeId] && (() => {
          const t = BOARD_NODE_MAP[meteorTargetNodeId];
          return (
            <g transform={`translate(${t.x}, ${t.y}) scale(1.18)`} pointerEvents="none">
              <g className="animate-comet-shockwave">
                <circle r={44} fill="#fef08a" fillOpacity={0.3} stroke="#fb923c" strokeWidth={8} />
                <circle r={29} fill="none" stroke="#ffffff" strokeWidth={4} />
              </g>
              <g className="animate-meteor-drop">
                <circle r={54} fill="url(#cometHeadGlow)" opacity={0.85} />
                <image
                  href="/assets/aistudio/e35ffa6a-d664-4654-b402-26493c2d707a_a3f8cd5f.png"
                  x={-106}
                  y={-179}
                  width={360}
                  height={240}
                  preserveAspectRatio="xMidYMid meet"
                />
              </g>
            </g>
          );
        })()}
      </svg>

      {/* Flying Auto-Collect Crate Animation */}
      {flyingCrate && BOARD_NODE_MAP[flyingCrate.nodeId] && (() => {
        const n = BOARD_NODE_MAP[flyingCrate.nodeId];
        const leftPct = (n.x / BOARD_IMAGE_WIDTH) * 100;
        const topPct = (n.y / BOARD_IMAGE_HEIGHT) * 100;
        return (
          <div
            key={flyingCrate.id}
            className="pointer-events-none absolute z-40 animate-crate-fly"
            style={{
              left: `${leftPct}%`,
              top: `${topPct}%`,
              ['--fly-dx' as string]: '0px',
              ['--fly-dy' as string]: `-${Math.round((topPct / 100) * 280)}px`,
            }}
          >
            <div className="px-2.5 sm:px-3 py-1 rounded-full bg-amber-300 text-slate-950 font-display font-extrabold text-[11px] sm:text-sm border-2 border-[#0e1124] shadow-lg whitespace-nowrap">
              +{flyingCrate.amount} THÙNG ĐỒ
            </div>
          </div>
        );
      })()}

      {/* Tumbling Crate-Loss Burst Effect */}
      {crateLosses.map((ev) => {
        const n = BOARD_NODE_MAP[ev.nodeId];
        if (!n) return null;
        const leftPct = (n.x / BOARD_IMAGE_WIDTH) * 100;
        const topPct = (n.y / BOARD_IMAGE_HEIGHT) * 100;
        const shards = [
          { tx: '-54px', ty: '-48px', rot: '-210deg', delay: '0ms' },
          { tx: '58px', ty: '-58px', rot: '220deg', delay: '45ms' },
          { tx: '12px', ty: '-74px', rot: '155deg', delay: '85ms' },
        ];
        return (
          <div
            key={ev.id}
            className="pointer-events-none absolute z-45"
            style={{ left: `${leftPct}%`, top: `${topPct}%` }}
          >
            {shards.map((s, idx) => (
              <div
                key={idx}
                className="animate-crate-loss-shard absolute top-0 left-0 w-6 h-5 sm:w-7 sm:h-6 rounded-md bg-gradient-to-br from-orange-400 via-amber-500 to-orange-700 border-2 border-[#451a03] shadow-lg flex items-center justify-center"
                style={{
                  animationDelay: s.delay,
                  ['--toss-x' as string]: s.tx,
                  ['--toss-y' as string]: s.ty,
                  ['--toss-rot' as string]: s.rot,
                }}
              >
                <Package className="w-3.5 h-3.5 text-amber-100 drop-shadow" />
              </div>
            ))}
            <div className="animate-crate-loss-label absolute top-0 left-0 px-2.5 sm:px-3 py-1 rounded-full bg-rose-600 text-white font-display font-extrabold text-[11px] sm:text-sm border-2 border-[#0e1124] shadow-xl whitespace-nowrap">
              -{ev.amount} THÙNG ĐỒ
            </div>
          </div>
        );
      })}

      {/* Centered Slay-the-Spire-style Card Showcase Frame (1s) for Draw/Discard & Played Cards/Skills */}
      {(() => {
        const hasBoth = Boolean(cardTileAlert && targetActionAlert);
        const cardSlot = hasBoth ? 'RIGHT' : 'CENTER';
        const actionSlot = hasBoth ? 'LEFT' : 'CENTER';

        return (
          <>
            {cardTileAlert && (() => {
              const isAdd = cardTileAlert.kind === 'ADD';
              const isDrop = cardTileAlert.kind === 'DROP';
              const isImmune = cardTileAlert.kind === 'IMMUNE';
              const drawnEntry =
                isAdd && cardTileAlert.cardName
                  ? CARD_LIBRARY_ENTRIES.find(
                      (c) => c.name.toLowerCase() === cardTileAlert.cardName?.toLowerCase()
                    )
                  : undefined;

              const tone: ShowcaseTone = isAdd
                ? drawnEntry
                  ? drawnEntry.type === 'RED'
                    ? 'RED'
                    : 'BLUE'
                  : cardTileAlert.cardType === 'RED'
                    ? 'RED'
                    : cardTileAlert.cardType === 'BLUE'
                      ? 'BLUE'
                      : 'GREEN'
                : isDrop
                  ? 'RED'
                  : isImmune
                    ? 'BLUE'
                    : 'SLATE';

              const title = isAdd
                ? cardTileAlert.cardName ?? '+1 THẺ'
                : isImmune
                  ? 'MIỄN NHIỄM'
                  : isDrop
                    ? '-1 THẺ'
                    : 'HẾT THẺ';

              const badgeText = isAdd
                ? '+1'
                : isDrop
                  ? '-1'
                  : isImmune
                    ? '🛡'
                    : '0';

              const typeLabel = isAdd
                ? drawnEntry
                  ? drawnEntry.type === 'RED'
                    ? 'THẺ ĐỎ'
                    : 'THẺ XANH'
                  : 'RÚT THẺ'
                : isImmune
                  ? 'BẢO VỆ'
                  : isDrop
                    ? 'MẤT THẺ'
                    : 'TRỐNG';

              const description = isAdd
                ? drawnEntry
                  ? `${cardTileAlert.playerName}: ${drawnEntry.description}`
                  : `${cardTileAlert.playerName} nhận +1 thẻ`
                : isImmune
                  ? `${cardTileAlert.playerName} miễn nhiễm ô -1 thẻ`
                  : isDrop
                    ? `${cardTileAlert.playerName} bỏ 1 thẻ`
                    : `${cardTileAlert.playerName} không còn thẻ`;

              return (
                <CardShowcasePopup
                  id={cardTileAlert.id}
                  tone={tone}
                  title={title}
                  typeLabel={typeLabel}
                  badgeText={badgeText}
                  description={description}
                  artKey={drawnEntry?.artKey}
                  category={drawnEntry?.category}
                  value={drawnEntry?.value}
                  fallbackIcon={cardTileAlert.kind}
                  slot={cardSlot}
                />
              );
            })()}

            {targetActionAlert && (
              <CardShowcasePopup
                id={targetActionAlert.id}
                tone={targetActionAlert.tone}
                title={targetActionAlert.title ?? 'HÀNH ĐỘNG'}
                typeLabel={targetActionAlert.typeLabel ?? 'THẺ BÀI'}
                badgeText={targetActionAlert.badgeText ?? '!'}
                description={targetActionAlert.text}
                artKey={targetActionAlert.artKey}
                category={targetActionAlert.category}
                value={targetActionAlert.value}
                zodiacSymbol={targetActionAlert.zodiacSymbol}
                zodiacColor={targetActionAlert.zodiacColor}
                fallbackIcon={targetActionAlert.tone === 'PURPLE' ? 'SKILL' : 'ZAP'}
                slot={actionSlot}
              />
            )}
          </>
        );
      })()}

      {/* Hover Tooltip */}
      {hoveredNode && !activeDragTargets && (
        <div className="pointer-events-none absolute top-2 left-2 z-20 max-w-[180px] sm:max-w-[235px] rounded-xl bg-[#141831]/68 backdrop-blur-md border-2 border-amber-300/80 px-2.5 py-1.5 sm:px-3 sm:py-2 text-white shadow-lg">
          <div className="font-display font-bold text-[11px] sm:text-sm text-amber-300 leading-tight">
            {hoveredShop ? hoveredShop.name : hoveredNode.label}
          </div>
          <div className="text-[9.5px] sm:text-[10.5px] text-indigo-100/90 mt-0.5 leading-snug">
            {hoveredNode.id === 'r-4' ? (
              <span className="text-amber-200 font-semibold">
                Đặc biệt: Đứng tại đây được chọn 1 thùng từ bất kỳ cửa hàng nào còn hàng!
              </span>
            ) : hoveredShop ? (
              hoveredShop.destroyed ? (
                <span className="text-rose-300 font-semibold">Đã bị Sao Chổi phá hủy</span>
              ) : hoveredShop.crates === 0 ? (
                <span className="text-slate-300 font-semibold">Shop đã hết hàng</span>
              ) : (
                <span>
                  {hoveredShop.category} · Còn{' '}
                  <strong className="text-amber-200 tabular-nums">{hoveredShop.crates}</strong> thùng
                  {SHOP_BLUEPRINT_MAP[hoveredShop.id]?.entryNodeIds.length === 2 ? ' · 2 ô lấy rương' : ''}
                  {hoveredShop.protectedOnce ? ' · Có mái vòm' : ''}
                </span>
              )
            ) : (
              hoveredNode.description
            )}
          </div>
          {hoveredOption && (() => {
            const destLabel = BOARD_NODE_MAP[hoveredOption.destinationNodeId]?.label ?? '';
            const remAfter = Math.max(0, game.remainingSteps - hoveredOption.steps);
            return (
              <div className="text-[9.5px] sm:text-[10px] text-emerald-300 font-bold mt-1 tabular-nums">
                {hoveredOption.isDeadEnd
                  ? `Ngõ cụt: ${hoveredOption.steps} bước → dừng tại ${destLabel}`
                  : remAfter > 0
                    ? `Đi ${hoveredOption.steps} bước → ${destLabel} (còn ${remAfter} bước)`
                    : `Đi ${hoveredOption.steps} bước → ${destLabel}`}
              </div>
            );
          })()}
        </div>
      )}

      {/* Thrown Dice Animation directly on the map */}
      {boardDiceThrow && <ThrownDiceOverlay key={boardDiceThrow.id} diceThrow={boardDiceThrow} />}

      {/* Direct-on-map selection prompt pill placed in bottom grassy border so no tiles are covered */}
      {activeMapSelection && (
        <div className="pointer-events-auto absolute bottom-1.5 sm:bottom-2 left-1/2 -translate-x-1/2 z-30 max-w-[94%] flex items-center gap-2 px-3 py-1 sm:py-1.5 rounded-2xl bg-[#141831]/76 backdrop-blur-xl border-2 border-sky-400/90 text-white shadow-2xl">
          <div className="min-w-0 leading-tight">
            <div className="font-display font-extrabold text-[11px] sm:text-xs text-amber-300 truncate">
              {activeMapSelection.title}
            </div>
            <div className="text-[9.5px] sm:text-[10.5px] text-sky-100/90 truncate">
              {activeMapSelection.subtitle}
            </div>
          </div>
          {!isSelectionRequired && onCancelPendingSelection && (
            <button
              type="button"
              onClick={onCancelPendingSelection}
              className="shrink-0 px-2 py-1 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 text-[10px] font-bold text-white cursor-pointer whitespace-nowrap"
            >
              Bỏ qua
            </button>
          )}
        </div>
      )}

      {/* Compact Non-blocking Move Prompt Pill in bottom grassy border */}
      {!activeMapSelection && exactMoveOptions.length > 0 && game.settings.showMoveHints && !cardSession && (
        <div className="pointer-events-none absolute bottom-1.5 sm:bottom-2 left-1/2 -translate-x-1/2 z-20 max-w-[92%] truncate px-2.5 sm:px-3.5 py-0.5 sm:py-1 rounded-full bg-[#141831]/72 backdrop-blur-md border-2 border-amber-300 text-amber-200 font-display font-extrabold text-[10.5px] sm:text-xs shadow-lg whitespace-nowrap">
          Chọn ô đi (1–{game.remainingSteps} bước · còn {game.remainingSteps})
        </div>
      )}

      {/* Pawn Inspector Popover */}
      {inspectedPlayer && !cardSession && (
        <div className="absolute top-2 right-2 z-30 w-[196px] sm:w-[225px] rounded-2xl bg-[#151936]/72 backdrop-blur-xl border-2 border-amber-300/90 shadow-2xl p-2.5 sm:p-3 text-white animate-pop-in">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-[#252b54] border border-white/15 flex items-center justify-center shrink-0 overflow-visible">
                <svg viewBox="-22 -48 44 54" className="w-9 h-9 sm:w-11 sm:h-11 overflow-visible">
                  <ZodiacPawn player={inspectedPlayer} scale={0.95} />
                </svg>
              </div>
              <div className="min-w-0">
                <div className="font-display font-extrabold text-xs sm:text-sm text-amber-300 leading-tight truncate">
                  {inspectedPlayer.name}
                </div>
                <div className="text-[10px] sm:text-[11px] text-indigo-200 leading-tight truncate">
                  {ZODIAC_MAP[inspectedPlayer.zodiacId].name}
                </div>
                <div className="mt-1 flex items-center gap-1 text-[9.5px] sm:text-[10px] font-bold">
                  {inspectedPlayer.isBot ? (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-sky-500/25 text-sky-200">
                      <Bot className="w-2.5 h-2.5" />
                      Bot · {BOT_DIFFICULTY_META[inspectedPlayer.botDifficulty ?? 'NORMAL'].label}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-200">
                      <User className="w-2.5 h-2.5" />
                      Người chơi
                    </span>
                  )}
                </div>
              </div>
            </div>
            <button
              onClick={() => setInspectedPlayerId(null)}
              className="p-1 rounded-lg bg-white/10 hover:bg-white/20 text-indigo-100 cursor-pointer shrink-0"
              aria-label="Đóng thông tin nhân vật"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="mt-2 pt-2 border-t border-white/10 grid grid-cols-2 gap-1.5 text-[10px] sm:text-[10.5px]">
            <div className="rounded-lg bg-[#0f1328] px-2 py-1 flex items-center gap-1 text-amber-200 font-bold tabular-nums">
              <Package className="w-3 h-3" />
              {inspectedPlayer.crates} thùng
            </div>
            <div
              className={`rounded-lg bg-[#0f1328] px-2 py-1 flex items-center gap-1 font-bold ${
                inspectedPlayer.skillUsed ? 'text-slate-400' : 'text-emerald-300'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              {inspectedPlayer.skillUsed ? 'KN đã dùng' : 'KN sẵn sàng'}
            </div>
          </div>
          <div className="mt-1.5 text-[9.5px] sm:text-[10px] text-indigo-200/85 truncate">
            Vị trí: {BOARD_NODE_MAP[inspectedPlayer.nodeId]?.label ?? inspectedPlayer.nodeId}
          </div>
        </div>
      )}

      {/* Floating event popups anchored in bottom grassy border */}
      <div
        className={`pointer-events-none absolute inset-x-0 z-30 flex flex-col items-center gap-1 px-2 sm:px-3 ${
          activeMapSelection || (exactMoveOptions.length > 0 && game.settings.showMoveHints && !cardSession)
            ? 'bottom-12 sm:bottom-14'
            : 'bottom-1.5 sm:bottom-2'
        }`}
      >
        {notices.map((n) => (
          <div
            key={n.id}
            className={`animate-toast-float px-2.5 sm:px-3.5 py-0.5 sm:py-1 rounded-full border-2 border-[#0e1124] font-bold text-[10.5px] sm:text-xs shadow-md max-w-[92%] truncate ${
              n.tone === 'GOLD'
                ? 'bg-amber-300 text-slate-950'
                : n.tone === 'RED'
                  ? 'bg-rose-500 text-white'
                  : n.tone === 'BLUE'
                    ? 'bg-sky-400 text-slate-950'
                    : n.tone === 'MINT'
                      ? 'bg-emerald-400 text-slate-950'
                      : 'bg-purple-400 text-white'
            }`}
          >
            {n.text}
          </div>
        ))}
      </div>
    </div>
  );
}
