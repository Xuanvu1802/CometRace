import { Bot, Package, Sparkles, User, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  BOARD_EDGES,
  BOARD_NODE_MAP,
  BOARD_NODES,
  NODE_TINT_MAP,
  SHOP_BLUEPRINT_MAP,
  SHOP_BLUEPRINTS,
  TILE_META,
} from '../data/boardMap';
import { ZODIAC_MAP } from '../data/zodiacs';
import { BOT_DIFFICULTY_META } from '../game/BotAI';
import { getSessionHighlightNodeIds } from '../game/cardTargeting';
import {
  DirectionalMoveChoice,
  getDirectionalMoveChoices,
  getPreviousMoveNodeId,
  matchDirectionalChoice,
  ValidCardDropTargets,
} from '../game/engine';
import {
  AutoCollectEvent,
  BoardNode,
  CardPlaySession,
  FloatingNotice,
  GameState,
  ShopState,
} from '../types/game';
import { ShopIslandArt } from './ShopIslandArt';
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
  shakeBoard: boolean;
  notices: FloatingNotice[];
  onNodeClick: (nodeId: string) => void;
  onPlayerTargetClick?: (playerId: string) => void;
}

// Các cụm mây trắng bồng bềnh trên dải trời xanh phía trên bàn cờ
const SKY_CLOUDS: { x: number; y: number; s: number }[] = [
  { x: 64, y: 12, s: 1.0 },
  { x: 185, y: 7, s: 0.78 },
  { x: 356, y: 10, s: 0.9 },
  { x: 528, y: 6, s: 1.05 },
  { x: 695, y: 11, s: 0.85 },
  { x: 842, y: 8, s: 0.92 },
  { x: 948, y: 14, s: 0.76 },
];

// Các cụm tán cây rừng dày đặc, nhiều tầng xanh sáng/đậm bao quanh 4 cạnh
const FOREST_CLUSTERS: { x: number; y: number; r: number; c: string; hi?: string }[] = [
  // Top dense canopy strip
  { x: 10, y: 24, r: 44, c: '#15803d', hi: '#4ade80' },
  { x: 52, y: 28, r: 34, c: '#22c55e', hi: '#86efac' },
  { x: 98, y: 22, r: 36, c: '#16a34a', hi: '#4ade80' },
  { x: 146, y: 20, r: 28, c: '#65a30d', hi: '#bef264' },
  { x: 194, y: 18, r: 26, c: '#15803d', hi: '#4ade80' },
  { x: 244, y: 20, r: 27, c: '#22c55e', hi: '#86efac' },
  { x: 294, y: 18, r: 25, c: '#16a34a', hi: '#4ade80' },
  { x: 342, y: 20, r: 26, c: '#4ade80', hi: '#bef264' },
  { x: 392, y: 17, r: 25, c: '#15803d', hi: '#4ade80' },
  { x: 440, y: 20, r: 26, c: '#22c55e', hi: '#86efac' },
  { x: 488, y: 18, r: 27, c: '#16a34a', hi: '#4ade80' },
  { x: 538, y: 19, r: 26, c: '#65a30d', hi: '#bef264' },
  { x: 586, y: 18, r: 27, c: '#15803d', hi: '#4ade80' },
  { x: 636, y: 20, r: 26, c: '#22c55e', hi: '#86efac' },
  { x: 686, y: 18, r: 25, c: '#16a34a', hi: '#4ade80' },
  { x: 734, y: 19, r: 27, c: '#4ade80', hi: '#bef264' },
  { x: 784, y: 18, r: 26, c: '#15803d', hi: '#4ade80' },
  { x: 834, y: 20, r: 28, c: '#22c55e', hi: '#86efac' },
  { x: 886, y: 22, r: 34, c: '#16a34a', hi: '#4ade80' },
  { x: 940, y: 26, r: 38, c: '#65a30d', hi: '#bef264' },
  { x: 988, y: 28, r: 44, c: '#15803d', hi: '#4ade80' },
  // Bottom dense canopy strip
  { x: 14, y: 978, r: 42, c: '#15803d', hi: '#4ade80' },
  { x: 72, y: 984, r: 34, c: '#22c55e', hi: '#86efac' },
  { x: 138, y: 982, r: 32, c: '#16a34a', hi: '#4ade80' },
  { x: 198, y: 984, r: 28, c: '#65a30d', hi: '#bef264' },
  { x: 254, y: 984, r: 28, c: '#15803d', hi: '#4ade80' },
  { x: 312, y: 984, r: 28, c: '#22c55e', hi: '#86efac' },
  { x: 372, y: 985, r: 27, c: '#16a34a', hi: '#4ade80' },
  { x: 432, y: 984, r: 28, c: '#4ade80', hi: '#bef264' },
  { x: 492, y: 985, r: 27, c: '#15803d', hi: '#4ade80' },
  { x: 552, y: 984, r: 28, c: '#22c55e', hi: '#86efac' },
  { x: 612, y: 985, r: 27, c: '#16a34a', hi: '#4ade80' },
  { x: 672, y: 984, r: 28, c: '#65a30d', hi: '#bef264' },
  { x: 732, y: 985, r: 27, c: '#15803d', hi: '#4ade80' },
  { x: 792, y: 984, r: 29, c: '#22c55e', hi: '#86efac' },
  { x: 852, y: 982, r: 32, c: '#16a34a', hi: '#4ade80' },
  { x: 916, y: 980, r: 36, c: '#4ade80', hi: '#bef264' },
  { x: 978, y: 976, r: 44, c: '#15803d', hi: '#4ade80' },
  // Left lush strip
  { x: 12, y: 98, r: 34, c: '#16a34a', hi: '#4ade80' },
  { x: 8, y: 158, r: 38, c: '#65a30d', hi: '#bef264' },
  { x: 14, y: 218, r: 34, c: '#15803d', hi: '#4ade80' },
  { x: 10, y: 278, r: 36, c: '#22c55e', hi: '#86efac' },
  { x: 12, y: 340, r: 34, c: '#16a34a', hi: '#4ade80' },
  { x: 8, y: 404, r: 36, c: '#4ade80', hi: '#bef264' },
  { x: 14, y: 468, r: 36, c: '#15803d', hi: '#4ade80' },
  { x: 10, y: 530, r: 34, c: '#22c55e', hi: '#86efac' },
  { x: 12, y: 594, r: 36, c: '#16a34a', hi: '#4ade80' },
  { x: 8, y: 658, r: 36, c: '#65a30d', hi: '#bef264' },
  { x: 14, y: 722, r: 34, c: '#15803d', hi: '#4ade80' },
  { x: 10, y: 786, r: 36, c: '#22c55e', hi: '#86efac' },
  { x: 12, y: 850, r: 34, c: '#16a34a', hi: '#4ade80' },
  { x: 10, y: 916, r: 36, c: '#4ade80', hi: '#bef264' },
  // Right lush strip
  { x: 988, y: 98, r: 34, c: '#22c55e', hi: '#86efac' },
  { x: 992, y: 158, r: 38, c: '#15803d', hi: '#4ade80' },
  { x: 986, y: 218, r: 34, c: '#65a30d', hi: '#bef264' },
  { x: 990, y: 278, r: 36, c: '#16a34a', hi: '#4ade80' },
  { x: 988, y: 340, r: 34, c: '#22c55e', hi: '#86efac' },
  { x: 992, y: 404, r: 36, c: '#15803d', hi: '#4ade80' },
  { x: 986, y: 468, r: 36, c: '#4ade80', hi: '#bef264' },
  { x: 990, y: 530, r: 34, c: '#16a34a', hi: '#4ade80' },
  { x: 988, y: 594, r: 36, c: '#15803d', hi: '#4ade80' },
  { x: 992, y: 658, r: 36, c: '#22c55e', hi: '#86efac' },
  { x: 986, y: 722, r: 34, c: '#65a30d', hi: '#bef264' },
  { x: 990, y: 786, r: 36, c: '#16a34a', hi: '#4ade80' },
  { x: 988, y: 850, r: 34, c: '#15803d', hi: '#4ade80' },
  { x: 990, y: 916, r: 36, c: '#22c55e', hi: '#86efac' },
];

// Hoa nhỏ & đá cuội trang trí dọc viền cỏ hai bên hông bàn cờ giống ảnh mẫu
const SIDE_PROPS: { x: number; y: number; kind: 'flower' | 'rock'; color?: string }[] = [
  { x: 20, y: 248, kind: 'flower', color: '#f472b6' },
  { x: 16, y: 318, kind: 'rock' },
  { x: 21, y: 618, kind: 'flower', color: '#fdf2f8' },
  { x: 17, y: 752, kind: 'rock' },
  { x: 981, y: 246, kind: 'rock' },
  { x: 979, y: 560, kind: 'flower', color: '#f472b6' },
  { x: 982, y: 690, kind: 'rock' },
  { x: 980, y: 812, kind: 'flower', color: '#fdf2f8' },
];

function renderSpecialTileContent(node: BoardNode) {
  switch (node.type) {
    case 'START':
      return (
        <g>
          {/* Checkered mini flags arcing on the upper-right rim */}
          <g transform="translate(22, -26) rotate(-14)">
            <rect x={-9} y={-6} width={18} height={11} rx={1.5} fill="#ffffff" stroke="#0f172a" strokeWidth={1.2} />
            <rect x={-9} y={-6} width={4.5} height={3.6} fill="#0f172a" />
            <rect x={0} y={-6} width={4.5} height={3.6} fill="#0f172a" />
            <rect x={-4.5} y={-2.4} width={4.5} height={3.6} fill="#0f172a" />
            <rect x={4.5} y={-2.4} width={4.5} height={3.6} fill="#0f172a" />
            <rect x={-9} y={1.2} width={4.5} height={3.8} fill="#0f172a" />
            <rect x={0} y={1.2} width={4.5} height={3.8} fill="#0f172a" />
          </g>
          <g transform="translate(36, -15) rotate(16)">
            <rect x={-8} y={-5} width={16} height={10} rx={1.5} fill="#ffffff" stroke="#0f172a" strokeWidth={1.2} />
            <rect x={-8} y={-5} width={4} height={3.3} fill="#0f172a" />
            <rect x={0} y={-5} width={4} height={3.3} fill="#0f172a" />
            <rect x={-4} y={-1.7} width={4} height={3.3} fill="#0f172a" />
            <rect x={4} y={-1.7} width={4} height={3.3} fill="#0f172a" />
            <rect x={-8} y={1.6} width={4} height={3.4} fill="#0f172a" />
            <rect x={0} y={1.6} width={4} height={3.4} fill="#0f172a" />
          </g>
          <text
            y={5}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={23}
            fontWeight={900}
            fontStyle="italic"
            fill="#ffffff"
            stroke="#0f172a"
            strokeWidth={1.5}
            paintOrder="stroke"
            letterSpacing={0.6}
            transform="rotate(-8)"
          >
            START
          </text>
        </g>
      );

    case 'BUS_STOP':
      return (
        <g transform="translate(0, 1)">
          <rect x={-15} y={-7.5} width={30} height={13} rx={4} fill="#fb923c" stroke="#7c2d12" strokeWidth={1.6} />
          <rect x={-11} y={-5} width={6.5} height={4.5} rx={1} fill="#e0f2fe" />
          <rect x={-2.5} y={-5} width={6.5} height={4.5} rx={1} fill="#e0f2fe" />
          <rect x={5.5} y={-5} width={5.5} height={4.5} rx={1} fill="#e0f2fe" />
          <circle cx={-8} cy={6.5} r={3.2} fill="#0f172a" stroke="#e2e8f0" strokeWidth={1.1} />
          <circle cx={8} cy={6.5} r={3.2} fill="#0f172a" stroke="#e2e8f0" strokeWidth={1.1} />
        </g>
      );

    case 'SHOP_BOOM':
      return (
        <g>
          <text y={-5.5} textAnchor="middle" dominantBaseline="central" fontSize={11.5} fontWeight={900} fill="#ffffff">
            NỔ
          </text>
          <text y={7.5} textAnchor="middle" dominantBaseline="central" fontSize={9.5} fontWeight={900} fill="#fef08a">
            SHOP
          </text>
        </g>
      );

    case 'SKIP_TURN': {
      const isStopLabel = node.label.toLowerCase().includes('stop');
      return (
        <g>
          <text y={-5.5} textAnchor="middle" dominantBaseline="central" fontSize={isStopLabel ? 11 : 10.2} fontWeight={900} fill="#ffffff">
            {isStopLabel ? 'STOP' : 'VÔ'}
          </text>
          <text y={7.5} textAnchor="middle" dominantBaseline="central" fontSize={isStopLabel ? 7.8 : 7.4} fontWeight={900} fill="#fef2f2">
            {isStopLabel ? '1 LƯỢT' : 'TRƯỜNG'}
          </text>
        </g>
      );
    }

    case 'MOVE_FORWARD_3':
      return (
        <g>
          <text y={-5.5} textAnchor="middle" dominantBaseline="central" fontSize={9.5} fontWeight={900} fill="#fef08a">
            ĐI
          </text>
          <text y={7} textAnchor="middle" dominantBaseline="central" fontSize={10.5} fontWeight={900} fill="#ffffff">
            3 Ô →
          </text>
        </g>
      );

    case 'CARD_ADD':
      return (
        <g>
          <rect x={-12} y={-10} width={14} height={19} rx={2.5} fill="#dcfce7" stroke="#14532d" strokeWidth={1.6} transform="rotate(-12)" />
          <text x={6.5} y={1} textAnchor="middle" dominantBaseline="central" fontSize={11.5} fontWeight={900} fill="#fef08a" stroke="#14532d" strokeWidth={0.4}>
            +1
          </text>
        </g>
      );

    case 'CARD_DROP':
      return (
        <g>
          <rect x={-12} y={-10} width={14} height={19} rx={2.5} fill="#ffe4e6" stroke="#881337" strokeWidth={1.6} transform="rotate(-12)" />
          <text x={6.5} y={1} textAnchor="middle" dominantBaseline="central" fontSize={11.5} fontWeight={900} fill="#fef08a" stroke="#881337" strokeWidth={0.4}>
            -1
          </text>
        </g>
      );

    case 'LOSE_CRATE':
      return (
        <g>
          <rect x={-13} y={-8.5} width={17} height={13} rx={2} fill="#b45309" stroke="#fef3c7" strokeWidth={1.2} />
          <line x1={-13} y1={-3} x2={4} y2={-3} stroke="#451a03" strokeWidth={1.5} />
          <text x={8.5} y={7.5} textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight={900} fill="#fef08a">
            -1
          </text>
        </g>
      );

    case 'SKILL_RESTORE':
      return (
        <g>
          <path
            d="M -9 -6.5 A 11 11 0 0 1 10 -4.5 M 10 -11 L 10 -4.5 L 3.5 -4.5"
            fill="none"
            stroke="#16a34a"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 9 5.5 A 11 11 0 0 1 -10 3.5 M -10 10 L -10 3.5 L -3.5 3.5"
            fill="none"
            stroke="#16a34a"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text y={16} textAnchor="middle" dominantBaseline="central" fontSize={6} fontWeight={900} fill="#14532d">
            HỒI KN
          </text>
        </g>
      );

    case 'GRADUATION':
      return (
        <g>
          {/* Graduation cap icon */}
          <polygon points="0,-16 17,-8 0,0 -17,-8" fill="#ffffff" stroke="#14532d" strokeWidth={1.6} strokeLinejoin="round" />
          <path d="M -9,-4 V 2 C -9,6 9,6 9,2 V -4" fill="#e2e8f0" stroke="#14532d" strokeWidth={1.2} />
          <line x1={15} y1={-7} x2={15} y2={3} stroke="#fde047" strokeWidth={2} strokeLinecap="round" />
          <circle cx={15} cy={4} r={2} fill="#fde047" />
          <text y={14.5} textAnchor="middle" dominantBaseline="central" fontSize={6.2} fontWeight={900} fill="#fef08a" letterSpacing={0.2}>
            TỐT NGHIỆP
          </text>
        </g>
      );

    case 'SCHOOL':
    case 'PATH':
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
  shakeBoard,
  notices,
  onNodeClick,
  onPlayerTargetClick,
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

  const directionalChoices = useMemo(() => {
    if (
      game.phase !== 'MOVE' ||
      game.remainingSteps <= 0 ||
      Boolean(hoppingPlayerId) ||
      game.pendingSelection ||
      game.pendingReaction ||
      cardSession
    ) {
      return [] as DirectionalMoveChoice[];
    }
    return getDirectionalMoveChoices(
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

  const hoveredChoice = useMemo(() => {
    if (!hoveredNodeId || directionalChoices.length === 0) return null;
    return matchDirectionalChoice(directionalChoices, hoveredNodeId);
  }, [hoveredNodeId, directionalChoices]);

  const reachableMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of directionalChoices) {
      map[c.directionNodeId] = c.steps;
      map[c.destinationNodeId] = c.steps;
    }
    return map;
  }, [directionalChoices]);

  const destinationChoiceMap = useMemo(() => {
    const map: Record<string, DirectionalMoveChoice> = {};
    for (const c of directionalChoices) {
      map[c.destinationNodeId] = c;
    }
    return map;
  }, [directionalChoices]);

  const previewPath = useMemo(() => {
    const edgeKeys = new Set<string>();
    if (!hoveredChoice) return edgeKeys;
    const path = hoveredChoice.path;
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i];
      const b = path[i + 1];
      edgeKeys.add(a < b ? `${a}|${b}` : `${b}|${a}`);
    }
    return edgeKeys;
  }, [hoveredChoice]);

  const sessionNodeIds = useMemo(
    () => getSessionHighlightNodeIds(game, cardSession ?? null),
    [game, cardSession]
  );

  const selectionNodeIds = useMemo(() => {
    const set = new Set<string>();
    if (game.pendingSelection) {
      if (game.pendingSelection.validNodeIds) {
        game.pendingSelection.validNodeIds.forEach((id) => set.add(id));
      }
      if (game.pendingSelection.validShopIds) {
        game.pendingSelection.validShopIds.forEach((sid) => {
          const s = shopById[sid];
          if (s) set.add(s.nodeId);
        });
      }
    }
    sessionNodeIds.forEach((id) => set.add(id));
    return set;
  }, [game.pendingSelection, shopById, sessionNodeIds]);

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
        aspectRatio: '1 / 1',
        width: 'min(100cqw, 100cqh)',
        height: 'min(100cqw, 100cqh)',
      }}
      className={`relative rounded-none sm:rounded-[18px] overflow-hidden border-0 sm:border-[3px] sm:comic-shadow select-none bg-[#4da832] transition-colors shrink-0 ${
        isSelfDropActive
          ? isSelfDropHovered
            ? 'max-sm:ring-inset ring-4 ring-emerald-400 sm:border-emerald-400 sm:ring-emerald-400/50'
            : 'max-sm:ring-inset ring-4 ring-amber-300 sm:border-amber-300 drop-zone-active'
          : 'sm:border-[#163a12]'
      } ${shakeBoard ? 'animate-board-shake' : ''}`}
    >
      {/* Pure-Vector Ultra-Crisp Board Surface (zero rasterized blur filters) */}
      <svg
        viewBox="-12 -12 1024 1024"
        preserveAspectRatio="xMidYMid meet"
        shapeRendering="geometricPrecision"
        textRendering="geometricPrecision"
        className="relative z-10 w-full h-full block"
      >
        <defs>
          <linearGradient id="skyHorizonGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#0284c7" />
            <stop offset="55%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#bae6fd" />
          </linearGradient>
          <radialGradient id="meadowGrad" cx="50%" cy="54%" r="72%">
            <stop offset="0%" stopColor="#4ade80" />
            <stop offset="55%" stopColor="#22c55e" />
            <stop offset="100%" stopColor="#14532d" />
          </radialGradient>
          <linearGradient id="asphaltGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#2a3037" />
            <stop offset="50%" stopColor="#1e2228" />
            <stop offset="100%" stopColor="#16191e" />
          </linearGradient>
          <linearGradient id="cometOuterTailGrad" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fb7185" stopOpacity="0" />
            <stop offset="28%" stopColor="#ef4444" stopOpacity="0.32" />
            <stop offset="62%" stopColor="#f97316" stopOpacity="0.82" />
            <stop offset="88%" stopColor="#fde047" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
          </linearGradient>
          <linearGradient id="cometMidTailGrad" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fb923c" stopOpacity="0" />
            <stop offset="40%" stopColor="#facc15" stopOpacity="0.58" />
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
        </defs>

        {/* Rich lush green grass meadow */}
        <rect x={-12} y={-12} width={1024} height={1024} fill="url(#meadowGrad)" />

        {/* Bright azure sky strip along top horizon with soft white clouds */}
        <rect x={-12} y={-12} width={1024} height={50} fill="url(#skyHorizonGrad)" />
        <g pointerEvents="none" opacity={0.92}>
          {SKY_CLOUDS.map((cl, idx) => (
            <g key={`cloud-${idx}`} transform={`translate(${cl.x}, ${cl.y}) scale(${cl.s})`}>
              <ellipse cx={-16} cy={4} rx={16} ry={9} fill="#ffffff" />
              <ellipse cx={0} cy={-1} rx={22} ry={12} fill="#ffffff" />
              <ellipse cx={18} cy={4} rx={15} ry={8.5} fill="#ffffff" />
            </g>
          ))}
        </g>

        {/* Dense layered cartoon forest clusters hugging all 4 edges */}
        <g pointerEvents="none">
          {FOREST_CLUSTERS.map((f, i) => (
            <g key={i}>
              <circle cx={f.x} cy={f.y + 4} r={f.r} fill="#0f3d1d" opacity={0.55} />
              <circle cx={f.x} cy={f.y} r={f.r} fill={f.c} stroke="#14532d" strokeWidth={1.6} />
              <circle
                cx={f.x - f.r * 0.24}
                cy={f.y - f.r * 0.24}
                r={f.r * 0.44}
                fill={f.hi ?? '#86efac'}
                opacity={0.42}
              />
            </g>
          ))}
          {/* Cute tiny flowers & stones peeking out of left/right foliage */}
          {SIDE_PROPS.map((prop, i) =>
            prop.kind === 'rock' ? (
              <g key={`prop-${i}`} transform={`translate(${prop.x}, ${prop.y})`}>
                <ellipse cx={0} cy={2} rx={7} ry={5} fill="#64748b" stroke="#334155" strokeWidth={1.2} />
                <ellipse cx={-1.5} cy={0.5} rx={3} ry={2} fill="#cbd5e1" opacity={0.75} />
              </g>
            ) : (
              <g key={`prop-${i}`} transform={`translate(${prop.x}, ${prop.y})`}>
                <circle cx={-3.5} cy={-2} r={2.8} fill={prop.color ?? '#f472b6'} />
                <circle cx={3.5} cy={-2} r={2.8} fill={prop.color ?? '#f472b6'} />
                <circle cx={-2.5} cy={3.5} r={2.8} fill={prop.color ?? '#f472b6'} />
                <circle cx={2.5} cy={3.5} r={2.8} fill={prop.color ?? '#f472b6'} />
                <circle cx={0} cy={0.5} r={2.2} fill="#facc15" />
              </g>
            )
          )}
        </g>

        {/* Pure-vector drop shadow + crisp white die-cut outer border around street board */}
        <rect x={22} y={28} width={956} height={956} rx={40} fill="#091f10" opacity={0.42} />
        <rect
          x={22}
          y={22}
          width={956}
          height={956}
          rx={40}
          fill="#ffffff"
        />
        <rect
          x={27}
          y={27}
          width={946}
          height={946}
          rx={35}
          fill="url(#asphaltGrad)"
          stroke="#111827"
          strokeWidth={2.5}
        />

        {/* Bold white dashed center lane lines connecting all road edges */}
        <g>
          {BOARD_EDGES.map((edge) => {
            const a = BOARD_NODE_MAP[edge.from];
            const b = BOARD_NODE_MAP[edge.to];
            if (!a || !b) return null;
            const key = edge.from < edge.to ? `${edge.from}|${edge.to}` : `${edge.to}|${edge.from}`;
            const isPreview = previewPath.has(key);
            return (
              <g key={`road-${key}`}>
                {isPreview && (
                  <line
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke="#facc15"
                    strokeWidth={20}
                    strokeLinecap="round"
                    opacity={0.48}
                  />
                )}
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={isPreview ? '#fde047' : '#ffffff'}
                  strokeWidth={isPreview ? 5.5 : 3.8}
                  strokeDasharray={isPreview ? 'none' : '12 11'}
                  strokeLinecap="round"
                  opacity={isPreview ? 1 : 0.92}
                />
              </g>
            );
          })}
        </g>

        {/* Signature thick colored Shop stub arms connecting each Shop island to its exact road circle(s) */}
        <g pointerEvents="none">
          {SHOP_BLUEPRINTS.map((bp) => {
            const shop = shopById[bp.id];
            if (!shop || shop.destroyed) return null;
            return bp.stubNodeIds.map((nid) => {
              const target = BOARD_NODE_MAP[nid];
              if (!target) return null;
              const sx = bp.stubX ?? bp.x;
              const sy = bp.stubY ?? bp.y;
              const waypoints = bp.stubWaypoints?.[nid] ?? [];
              const points = [
                `${sx},${sy}`,
                ...waypoints.map((pt) => `${pt.x},${pt.y}`),
                `${target.x},${target.y}`,
              ].join(' ');
              return (
                <g key={`stub-${bp.id}-${nid}`}>
                  {/* Thick crisp white sticker outline */}
                  <polyline
                    points={points}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth={32}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Dark cartoon trim */}
                  <polyline
                    points={points}
                    fill="none"
                    stroke="#111827"
                    strokeWidth={24}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Vibrant signature colored arm */}
                  <polyline
                    points={points}
                    fill="none"
                    stroke={bp.stubColor}
                    strokeWidth={19}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Subtle center glossy highlight dash */}
                  <polyline
                    points={points}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth={2.8}
                    strokeDasharray="6 8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={0.55}
                  />
                </g>
              );
            });
          })}
        </g>

        {/* 20 Illustrated Shop Islands nestled inside the street blocks (clicking moves to their road node!) */}
        <g>
          {SHOP_BLUEPRINTS.map((bp) => {
            const shop = shopById[bp.id];
            if (!shop) return null;
            const nodeId = bp.nodeId;
            const isReachable = !cardSession && Boolean(reachableMap[nodeId]);
            const isSelectableTarget = selectionNodeIds.has(nodeId);
            const isDragShopTarget = Boolean(activeDragTargets?.shopIds.includes(shop.id));
            const isHovered = hoveredNodeId === nodeId;
            const isTiebreakerShop = game.isTiebreaker && game.tiebreakerShopId === shop.id;
            const isSessionSelected = Boolean(
              cardSession && cardSession.targetMode === 'SHOP' && cardSession.selectedTargetId === shop.id
            );
            const isSessionDimmed = Boolean(
              cardSession &&
                (cardSession.targetMode === 'SHOP' || cardSession.targetMode === 'NODE') &&
                !sessionNodeIds.has(nodeId)
            );
            const interactive = isReachable || isSelectableTarget || isDragShopTarget;

            return (
              <g
                key={`island-${bp.id}`}
                transform={`translate(${bp.x}, ${bp.y})`}
                data-drop-shop-id={shop.id}
                className={interactive ? 'cursor-pointer' : isSessionDimmed ? 'cursor-not-allowed' : 'cursor-default'}
                style={{ opacity: isSessionDimmed ? 0.5 : 1 }}
                onMouseEnter={() => setHoveredNodeId(nodeId)}
                onMouseLeave={() => setHoveredNodeId((prev) => (prev === nodeId ? null : prev))}
                onClick={() => onNodeClick(nodeId)}
              >
                <ShopIslandArt
                  blueprint={bp}
                  shop={shop}
                  isTiebreakerShop={isTiebreakerShop}
                  isInteractive={interactive || isSessionSelected}
                  isHovered={isHovered}
                />
              </g>
            );
          })}
        </g>

        {/* Circular Playable Road & Special Tiles on top of the dark asphalt grid */}
        <g>
          {BOARD_NODES.map((node) => {
            const isSchoolCampus = node.type === 'SCHOOL';
            const meta = TILE_META[node.type];
            const shop = node.shopId ? shopById[node.shopId] : undefined;
            const tint = NODE_TINT_MAP[node.id];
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
            const radius =
              node.type === 'START'
                ? 56
                : node.type === 'GRADUATION'
                  ? 33
                  : node.type === 'BUS_STOP'
                    ? 29
                    : node.type === 'SHOP'
                      ? 27
                      : node.type === 'SKILL_RESTORE'
                        ? 29
                        : node.type === 'PATH'
                          ? 25
                          : 28;

            const circleFill =
              node.type === 'SHOP'
                ? shop?.destroyed
                  ? '#334155'
                  : tint ?? shop?.accentColor ?? '#fef08a'
                : node.type === 'PATH' && tint
                  ? tint
                  : meta.bg;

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
                {/* Reachable / Selection / Drag Target Pulse Ring */}
                {!isSchoolCampus &&
                ((isReachable && game.settings.showMoveHints) ||
                  isSelectableTarget ||
                  isDragShopTarget ||
                  isDragNodeTarget) ? (
                  <circle
                    r={radius + 8}
                    fill={isDragHover || isSessionSelected ? 'rgba(74,222,128,0.34)' : 'none'}
                    stroke={
                      isDragHover || isSessionSelected
                        ? '#4ade80'
                        : isDragShopTarget || isDragNodeTarget || isSelectableTarget
                          ? '#38bdf8'
                          : '#facc15'
                    }
                    strokeWidth={isDragHover || isSessionSelected ? 7 : 5}
                    className={isSessionSelected ? '' : 'animate-target-pulse'}
                  />
                ) : null}

                {/* Current player halo */}
                {isCurrentPlayerNode && !isSchoolCampus && (
                  <circle r={radius + 5} fill="none" stroke="#fef08a" strokeWidth={3.2} opacity={0.95} />
                )}

                {isSchoolCampus ? (
                  <g>
                    {/* Pure-vector grounded shadow around School campus */}
                    <rect x={-58} y={-62} width={116} height={136} rx={18} fill="#090d14" opacity={0.46} />
                    {/* Thick white die-cut sticker border around School campus */}
                    <rect
                      x={-58}
                      y={-68}
                      width={116}
                      height={136}
                      rx={18}
                      fill="#ffffff"
                      stroke={
                        isHovered || interactive || isCurrentPlayerNode
                          ? '#facc15'
                          : '#111827'
                      }
                      strokeWidth={isHovered || interactive || isCurrentPlayerNode ? 4.5 : 2.6}
                    />
                    {/* Bright red brick campus wall */}
                    <rect x={-51} y={-61} width={102} height={122} rx={12} fill="#dc2626" stroke="#7f1d1d" strokeWidth={1.6} />
                    {/* Lush light-green school courtyard */}
                    <rect x={-43} y={-53} width={86} height={106} rx={7} fill="#a3e635" stroke="#166534" strokeWidth={1.8} />
                    {/* Crisp sports pitch with white lines */}
                    <rect x={-33} y={-14} width={66} height={45} rx={4} fill="#84cc16" stroke="#ffffff" strokeWidth={1.8} />
                    <line x1={0} y1={-14} x2={0} y2={31} stroke="#ffffff" strokeWidth={1.6} />
                    <circle cx={0} cy={8.5} r={7.5} fill="none" stroke="#ffffff" strokeWidth={1.6} />
                    {/* Main school building (warm cream + bright red roof) */}
                    <rect x={-36} y={-46} width={72} height={24} rx={4} fill="#fef9c3" stroke="#991b1b" strokeWidth={1.8} />
                    <rect x={-39} y={-50} width={78} height={10} rx={3} fill="#ef4444" stroke="#7f1d1d" strokeWidth={1.4} />
                    {/* Tiny flagpole */}
                    <line x1={32} y1={-10} x2={32} y2={-30} stroke="#334155" strokeWidth={2} />
                    <polygon points="32,-30 44,-26 32,-22" fill="#facc15" stroke="#b91c1c" strokeWidth={0.9} />
                    {/* Bottom School ribbon */}
                    <rect x={-45} y={37} width={90} height={19} rx={6} fill="#991b1b" stroke="#ffffff" strokeWidth={1.5} />
                    <text
                      y={46.8}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={9}
                      fontWeight={900}
                      fill="#fef08a"
                      letterSpacing={0.4}
                    >
                      TRƯỜNG HỌC
                    </text>
                  </g>
                ) : (
                  <g>
                    {/* Pure-vector grounded shadow under circular tile */}
                    <circle cy={3.5} r={radius + 2} fill="#090d14" opacity={0.46} />
                    {/* Thick crisp white sticker ring */}
                    <circle
                      r={radius + 1.5}
                      fill={circleFill}
                      stroke={
                        isHovered || interactive || isDragNodeTarget || isDragShopTarget
                          ? '#facc15'
                          : node.type === 'GRADUATION'
                            ? '#fef08a'
                            : node.type === 'SKILL_RESTORE'
                              ? '#ffffff'
                              : '#ffffff'
                      }
                      strokeWidth={node.type === 'START' ? 5.6 : node.type === 'GRADUATION' ? 4.8 : 4.2}
                    />
                    {/* Glossy top sheen arc */}
                    <path
                      d={`M ${-radius * 0.65} ${-radius * 0.25} A ${radius * 0.72} ${radius * 0.72} 0 0 1 ${radius * 0.65} ${-radius * 0.25}`}
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth={node.type === 'START' ? 3.2 : 2.2}
                      strokeLinecap="round"
                      opacity={node.type === 'SKILL_RESTORE' ? 0.55 : 0.28}
                    />
                    {/* Inner ring like printed board nodes */}
                    {node.type !== 'SHOP' && (
                      <circle
                        r={radius - 5.2}
                        fill="none"
                        stroke={
                          node.type === 'START' || node.type === 'GRADUATION'
                            ? '#ffffff'
                            : 'rgba(17,24,39,0.55)'
                        }
                        strokeWidth={node.type === 'START' ? 1.8 : 1.5}
                      />
                    )}
                    {node.type === 'SHOP' && (
                      <g>
                        <circle
                          r={radius - 5}
                          fill="none"
                          stroke={shop?.destroyed ? '#ef4444' : 'rgba(17,24,39,0.52)'}
                          strokeWidth={1.8}
                        />
                        {shop?.destroyed ? (
                          <text y={1} textAnchor="middle" dominantBaseline="central" fontSize={14} fontWeight={900} fill="#ef4444">
                            ×
                          </text>
                        ) : (
                          <text
                            y={0.8}
                            textAnchor="middle"
                            dominantBaseline="central"
                            fontSize={10}
                            fontWeight={900}
                            fill="#0f172a"
                            opacity={0.78}
                          >
                            {shop && shop.crates > 0 ? `×${shop.crates}` : '0'}
                          </text>
                        )}
                      </g>
                    )}
                    {node.type !== 'SHOP' && renderSpecialTileContent(node)}
                  </g>
                )}

                {/* Step / Junction badge on destination tile when reachable */}
                {isReachable && game.settings.showMoveHints && destinationChoiceMap[node.id] && (() => {
                  const destChoice = destinationChoiceMap[node.id];
                  const isFork = destChoice.stopReason === 'JUNCTION' && game.remainingSteps > destChoice.steps;
                  return (
                    <g transform={isSchoolCampus ? 'translate(44, -56)' : `translate(${radius - 2}, ${-radius + 2})`}>
                      <circle
                        r={12.5}
                        fill={isFork ? '#78350f' : '#111827'}
                        stroke={isFork ? '#fbbf24' : '#4ade80'}
                        strokeWidth={2.4}
                      />
                      <text
                        y={0.8}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={10.5}
                        fontWeight={900}
                        fill={isFork ? '#fef08a' : '#86efac'}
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

        {/* Interactive Directional Arrow Buttons from Current Pawn Position */}
        {directionalChoices.length > 0 && game.settings.showMoveHints && (
          <g>
            {directionalChoices.map((choice) => {
              const fromNode = BOARD_NODE_MAP[moverPlayer.nodeId];
              const dirNode = BOARD_NODE_MAP[choice.directionNodeId];
              if (!fromNode || !dirNode) return null;
              const dx = dirNode.x - fromNode.x;
              const dy = dirNode.y - fromNode.y;
              const len = Math.hypot(dx, dy) || 1;
              const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
              const distFromOrigin = Math.min(Math.max(len * 0.48, 46), 68);
              const ax = fromNode.x + (dx / len) * distFromOrigin;
              const ay = fromNode.y + (dy / len) * distFromOrigin;
              const isDirHovered = hoveredChoice?.directionNodeId === choice.directionNodeId;
              return (
                <g
                  key={`dir-arrow-${choice.directionNodeId}`}
                  transform={`translate(${ax}, ${ay}) rotate(${angle})`}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredNodeId(choice.directionNodeId)}
                  onMouseLeave={() =>
                    setHoveredNodeId((prev) => (prev === choice.directionNodeId ? null : prev))
                  }
                  onClick={(e) => {
                    e.stopPropagation();
                    onNodeClick(choice.directionNodeId);
                  }}
                >
                  <circle
                    r={isDirHovered ? 21 : 18}
                    fill={isDirHovered ? '#4ade80' : '#facc15'}
                    stroke="#0f172a"
                    strokeWidth={3.2}
                    className={isDirHovered ? '' : 'animate-target-pulse'}
                  />
                  <polygon
                    points="-6,-8 10,0 -6,8 -2.5,0"
                    fill="#0f172a"
                    stroke="#0f172a"
                    strokeWidth={0.8}
                    strokeLinejoin="round"
                  />
                </g>
              );
            })}
          </g>
        )}

        {/* Player 3D-Styled Character Pawns (stable DOM order so CSS transform glides smoothly tile-by-tile!) */}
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
                    ? 23
                    : 26
                  : total >= 4
                    ? 19
                    : total === 3
                      ? 22
                      : 25;
                const rowY =
                  isMultiSlot && total >= 3
                    ? idx < Math.ceil(total / 2)
                      ? -12
                      : 16
                    : node.type === 'SCHOOL'
                      ? 4
                      : 8;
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
                  scale: total >= 4 ? 0.76 : total === 3 ? 0.84 : isCurrent ? 1.0 : 0.9,
                };
              });
            }

            return game.players
              .filter((p) => !p.eliminatedInTiebreaker && layoutMap[p.id])
              .map((player) => {
                const { px, py, scale: pawnScale } = layoutMap[player.id];
                const isCurrent = player.id === currentPlayer.id;
                const isHopping = hoppingPlayerId === player.id;
                const isTargetPawn = Boolean(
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
                  cardSession?.targetMode === 'PLAYER' &&
                    cardSession.validPlayerIds.includes(player.id)
                );
                const isPawnDimmed = Boolean(
                  cardSession?.targetMode === 'PLAYER' &&
                    !cardSession.validPlayerIds.includes(player.id)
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

        {/* Comet Meteor Impact with Layered Glowing Tail */}
        {meteorTargetNodeId && BOARD_NODE_MAP[meteorTargetNodeId] && (() => {
          const t = BOARD_NODE_MAP[meteorTargetNodeId];
          return (
            <g transform={`translate(${t.x}, ${t.y})`} pointerEvents="none">
              {/* Expanding shockwave rings on impact */}
              <g className="animate-comet-shockwave">
                <circle r={42} fill="#fef08a" fillOpacity={0.28} stroke="#fb923c" strokeWidth={8} />
                <circle r={28} fill="none" stroke="#ffffff" strokeWidth={4} />
              </g>

              {/* Blazing comic comet streaking in from upper-right */}
              <g className="animate-meteor-drop">
                {/* Wide outer fiery plume tail */}
                <path
                  d="M 350 -350 Q 210 -265 110 -165 Q 50 -105 -20 -18 Q -32 8 -8 24 Q 18 32 34 12 Q 112 -52 178 -118 Q 268 -212 350 -350 Z"
                  fill="url(#cometOuterTailGrad)"
                />
                {/* Sweeping side flame wisps */}
                <path
                  d="M 275 -290 Q 170 -205 90 -130 L 34 -42 Q 108 -102 185 -186 Q 235 -236 275 -290 Z"
                  fill="#fb923c"
                  fillOpacity={0.48}
                />
                <path
                  d="M 290 -240 Q 202 -170 112 -74 L 46 -22 Q 130 -88 212 -162 Q 258 -204 290 -240 Z"
                  fill="#fde047"
                  fillOpacity={0.4}
                />
                {/* Mid bright golden-orange stream */}
                <path
                  d="M 285 -285 Q 158 -195 72 -106 Q 28 -58 -10 -12 L 16 14 Q 62 -28 112 -76 Q 196 -160 285 -285 Z"
                  fill="url(#cometMidTailGrad)"
                />
                {/* Inner white-hot plasma streak */}
                <path
                  d="M 215 -215 Q 112 -128 32 -42 L -4 -6 L 8 6 Q 44 -30 128 -112 Q 178 -164 215 -215 Z"
                  fill="url(#cometCoreTailGrad)"
                />

                {/* Trailing glowing embers & comet sparkles */}
                <circle cx={92} cy={-122} r={7} fill="#fde047" opacity={0.95} />
                <circle cx={142} cy={-114} r={5.5} fill="#fb923c" opacity={0.9} />
                <circle cx={158} cy={-186} r={6} fill="#fef08a" opacity={0.85} />
                <circle cx={206} cy={-194} r={4.5} fill="#fde047" opacity={0.8} />
                <circle cx={232} cy={-262} r={5} fill="#fb7185" opacity={0.72} />
                <circle cx={116} cy={-78} r={4} fill="#ffffff" opacity={0.95} />
                <circle cx={268} cy={-246} r={3.5} fill="#fef08a" opacity={0.68} />
                <circle cx={72} cy={-46} r={3.5} fill="#ffffff" opacity={0.95} />

                {/* 4-point star sparkles inside the tail */}
                <path
                  d="M 184 -156 L 187 -146 L 197 -143 L 187 -140 L 184 -130 L 181 -140 L 171 -143 L 181 -146 Z"
                  fill="#ffffff"
                  opacity={0.95}
                />
                <path
                  d="M 122 -148 L 124 -141 L 131 -139 L 124 -137 L 122 -130 L 120 -137 L 113 -139 L 120 -141 Z"
                  fill="#fef08a"
                  opacity={0.92}
                />

                {/* Blazing head aura */}
                <circle r={58} fill="url(#cometHeadGlow)" />

                {/* Cartoon rock comet head with fiery rim */}
                <circle r={27} fill="#ea580c" stroke="#1d2142" strokeWidth={4} />
                <circle r={22} fill="#f97316" stroke="#fef08a" strokeWidth={3.5} />
                {/* Glowing craters */}
                <circle cx={8} cy={-8} r={5.5} fill="#c2410c" opacity={0.7} />
                <circle cx={10} cy={9} r={4} fill="#c2410c" opacity={0.6} />
                {/* Incandescent leading face */}
                <circle cx={-5} cy={5} r={12.5} fill="#fef08a" />
                <circle cx={-7} cy={7} r={7.5} fill="#ffffff" />
              </g>
            </g>
          );
        })()}
      </svg>

      {/* Flying Auto-Collect Crate Animation */}
      {flyingCrate && BOARD_NODE_MAP[flyingCrate.nodeId] && (() => {
        const n = BOARD_NODE_MAP[flyingCrate.nodeId];
        const leftPct = ((n.x + 12) / 1024) * 100;
        const topPct = ((n.y + 12) / 1024) * 100;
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

      {/* Hover Tooltip */}
      {hoveredNode && !activeDragTargets && (
        <div className="pointer-events-none absolute top-2 left-2 z-20 max-w-[180px] sm:max-w-[235px] rounded-xl bg-[#141831]/94 border-2 border-amber-300/80 px-2.5 py-1.5 sm:px-3 sm:py-2 text-white shadow-lg">
          <div className="font-display font-bold text-[11px] sm:text-sm text-amber-300 leading-tight">
            {hoveredShop ? hoveredShop.name : hoveredNode.label}
          </div>
          <div className="text-[9.5px] sm:text-[10.5px] text-indigo-100/90 mt-0.5 leading-snug">
            {hoveredShop ? (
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
          {hoveredChoice && (
            <div className="text-[9.5px] sm:text-[10px] text-emerald-300 font-bold mt-1 tabular-nums">
              {hoveredChoice.stopReason === 'JUNCTION' &&
              game.remainingSteps > hoveredChoice.steps
                ? `Đi hướng này: ${hoveredChoice.steps} bước → ngã rẽ ${BOARD_NODE_MAP[hoveredChoice.destinationNodeId]?.label ?? ''} (còn ${game.remainingSteps - hoveredChoice.steps} bước)`
                : `Đi hướng này: ${hoveredChoice.steps} bước → dừng tại ${BOARD_NODE_MAP[hoveredChoice.destinationNodeId]?.label ?? ''}`}
            </div>
          )}
        </div>
      )}

      {/* Compact Non-blocking Directional Move Prompt Pill */}
      {directionalChoices.length > 0 && game.settings.showMoveHints && !cardSession && (
        <div className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 z-20 max-w-[92%] truncate px-2.5 sm:px-3.5 py-0.5 sm:py-1 rounded-full bg-[#141831]/94 border-2 border-amber-300 text-amber-200 font-display font-extrabold text-[10.5px] sm:text-xs shadow-lg whitespace-nowrap">
          {game.movePath.length > 1
            ? `Ngã rẽ! Chọn hướng (${game.remainingSteps} bước)`
            : `Chọn hướng đi (${game.remainingSteps} bước)`}
        </div>
      )}

      {/* Pawn Inspector Popover */}
      {inspectedPlayer && !cardSession && (
        <div className="absolute top-2 right-2 z-30 w-[196px] sm:w-[225px] rounded-2xl bg-[#151936]/96 border-2 border-amber-300 shadow-2xl p-2.5 sm:p-3 text-white animate-pop-in">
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

      {/* Floating event popups */}
      <div className="pointer-events-none absolute inset-x-0 top-9 sm:top-10 z-30 flex flex-col items-center gap-1 px-2 sm:px-3">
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
