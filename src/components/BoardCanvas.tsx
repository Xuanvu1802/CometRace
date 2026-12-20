import { Bot, Package, Sparkles, User, X } from 'lucide-react';
import { useMemo, useState } from 'react';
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
      return (
        <g pointerEvents="none">
          <ellipse
            rx={rx - 4.5}
            ry={ry - 4.5}
            fill="none"
            stroke={shop?.destroyed ? '#ef4444' : 'rgba(15,23,42,0.4)'}
            strokeWidth={1.8}
          />
          <rect
            x={-15.5}
            y={-10}
            width={31}
            height={20}
            rx={10}
            fill={shop?.destroyed ? '#7f1d1d' : shop && shop.crates > 0 ? '#0f172a' : '#475569'}
            fillOpacity={0.88}
            stroke={shop?.destroyed ? '#fca5a5' : '#ffffff'}
            strokeWidth={1.5}
          />
          <text
            y={0.8}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={shop?.destroyed ? 13.5 : 12}
            fontWeight={900}
            fill={shop?.destroyed ? '#fca5a5' : shop && shop.crates > 0 ? '#fef08a' : '#e2e8f0'}
          >
            {shop?.destroyed ? '×' : shop && shop.crates > 0 ? `×${shop.crates}` : '0'}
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

        {/* Dynamic hover route preview path highlight */}
        {previewPath.size > 0 && (
          <g pointerEvents="none">
            {BOARD_EDGES.map((edge) => {
              const key = edge.from < edge.to ? `${edge.from}|${edge.to}` : `${edge.to}|${edge.from}`;
              if (!previewPath.has(key)) return null;
              const a = BOARD_NODE_MAP[edge.from];
              const b = BOARD_NODE_MAP[edge.to];
              if (!a || !b) return null;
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

                {/* Uniform-size live crate dock — visually hides 1 crate immediately when taken! */}
                {!shop.destroyed && (() => {
                  const totalSlots = Math.max(shop.initialCrates, shop.crates, 1);
                  const isVertical = w <= 78;
                  const gap = isVertical ? 23 : 26;
                  const dockW = isVertical ? 34 : totalSlots * gap + 10;
                  const dockH = isVertical ? totalSlots * gap + 10 : 26;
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
                        const offset = (idx - (totalSlots - 1) / 2) * gap;
                        return (
                          <UniformCrateSlot
                            key={idx}
                            x={isVertical ? -1.4 : offset - 1.4}
                            y={isVertical ? offset + 1.2 : 1.2}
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
                {isReachable && game.settings.showMoveHints && destinationChoiceMap[node.id] && (() => {
                  const destChoice = destinationChoiceMap[node.id];
                  const isFork = destChoice.stopReason === 'JUNCTION' && game.remainingSteps > destChoice.steps;
                  return (
                    <g
                      transform={isSchoolCampus ? 'translate(52, -44)' : `translate(${rx - 2}, ${-ry + 2})`}
                      pointerEvents="none"
                    >
                      <circle
                        r={14}
                        fill={isFork ? '#78350f' : '#111827'}
                        stroke={isFork ? '#fbbf24' : '#4ade80'}
                        strokeWidth={2.8}
                      />
                      <text
                        y={0.8}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={12.5}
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
              const distFromOrigin = Math.min(Math.max(len * 0.46, 56), 92);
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
                    r={isDirHovered ? 24 : 20}
                    fill={isDirHovered ? '#4ade80' : '#facc15'}
                    stroke="#0f172a"
                    strokeWidth={3.6}
                    className={isDirHovered ? '' : 'animate-target-pulse'}
                  />
                  <polygon
                    points="-7,-9 11,0 -7,9 -2.5,0"
                    fill="#0f172a"
                    stroke="#0f172a"
                    strokeWidth={1}
                    strokeLinejoin="round"
                  />
                </g>
              );
            })}
          </g>
        )}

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
            <g transform={`translate(${t.x}, ${t.y}) scale(1.22)`} pointerEvents="none">
              <g className="animate-comet-shockwave">
                <circle r={42} fill="#fef08a" fillOpacity={0.28} stroke="#fb923c" strokeWidth={8} />
                <circle r={28} fill="none" stroke="#ffffff" strokeWidth={4} />
              </g>
              <g className="animate-meteor-drop">
                <path
                  d="M 350 -350 Q 210 -265 110 -165 Q 50 -105 -20 -18 Q -32 8 -8 24 Q 18 32 34 12 Q 112 -52 178 -118 Q 268 -212 350 -350 Z"
                  fill="url(#cometOuterTailGrad)"
                />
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
                <path
                  d="M 285 -285 Q 158 -195 72 -106 Q 28 -58 -10 -12 L 16 14 Q 62 -28 112 -76 Q 196 -160 285 -285 Z"
                  fill="url(#cometMidTailGrad)"
                />
                <path
                  d="M 215 -215 Q 112 -128 32 -42 L -4 -6 L 8 6 Q 44 -30 128 -112 Q 178 -164 215 -215 Z"
                  fill="url(#cometCoreTailGrad)"
                />
                <circle cx={92} cy={-122} r={7} fill="#fde047" opacity={0.95} />
                <circle cx={142} cy={-114} r={5.5} fill="#fb923c" opacity={0.9} />
                <circle cx={158} cy={-186} r={6} fill="#fef08a" opacity={0.85} />
                <circle cx={206} cy={-194} r={4.5} fill="#fde047" opacity={0.8} />
                <circle cx={232} cy={-262} r={5} fill="#fb7185" opacity={0.72} />
                <circle cx={116} cy={-78} r={4} fill="#ffffff" opacity={0.95} />
                <circle cx={268} cy={-246} r={3.5} fill="#fef08a" opacity={0.68} />
                <circle cx={72} cy={-46} r={3.5} fill="#ffffff" opacity={0.95} />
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
                <circle r={58} fill="url(#cometHeadGlow)" />
                <circle r={27} fill="#ea580c" stroke="#1d2142" strokeWidth={4} />
                <circle r={22} fill="#f97316" stroke="#fef08a" strokeWidth={3.5} />
                <circle cx={8} cy={-8} r={5.5} fill="#c2410c" opacity={0.7} />
                <circle cx={10} cy={9} r={4} fill="#c2410c" opacity={0.6} />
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
