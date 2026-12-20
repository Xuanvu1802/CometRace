import { ShopBlueprint } from '../data/boardMap';
import { ShopState } from '../types/game';

interface ShopIslandArtProps {
  blueprint: ShopBlueprint;
  shop: ShopState;
  isTiebreakerShop?: boolean;
  isInteractive?: boolean;
  isHovered?: boolean;
}

/**
 * Isometric 3D orange supply crate matching the vibrant boxes perched on every shop roof.
 */
function OrangeCrateBlock({ x, y, size = 18, tilt = 0 }: { x: number; y: number; size?: number; tilt?: number }) {
  const h = size * 0.72;
  return (
    <g transform={`translate(${x}, ${y})${tilt ? ` rotate(${tilt})` : ''}`}>
      {/* Soft grounded shadow */}
      <ellipse cx={size * 0.08} cy={h * 0.6} rx={size * 0.64} ry={h * 0.3} fill="rgba(15,23,42,0.32)" />
      {/* Front bright tangerine face */}
      <rect
        x={-size / 2}
        y={-h * 0.16}
        width={size}
        height={h * 0.74}
        rx={1.8}
        fill="#f97316"
        stroke="#7c2d12"
        strokeWidth={1.15}
      />
      {/* Front glossy bevel & tape */}
      <rect
        x={-size / 2 + 1.5}
        y={-h * 0.16 + 1.4}
        width={size - 3}
        height={h * 0.22}
        rx={0.9}
        fill="#fb923c"
        opacity={0.78}
      />
      <rect x={-size * 0.12} y={-h * 0.16} width={size * 0.24} height={h * 0.34} fill="#fed7aa" opacity={0.7} />
      {/* Top sunlit golden-orange face */}
      <path
        d={`M ${-size / 2} ${-h * 0.16} L ${-size * 0.22} ${-h * 0.62} L ${size * 0.76} ${-h * 0.62} L ${size / 2} ${-h * 0.16} Z`}
        fill="#fdba74"
        stroke="#7c2d12"
        strokeWidth={1.15}
        strokeLinejoin="round"
      />
      {/* Tape strip across top */}
      <path
        d={`M ${-size * 0.08} ${-h * 0.62} L ${size * 0.22} ${-h * 0.62} L ${size * 0.12} ${-h * 0.16} L ${-size * 0.18} ${-h * 0.16} Z`}
        fill="#fff7ed"
        opacity={0.62}
      />
      {/* Right shaded orange face */}
      <path
        d={`M ${size / 2} ${-h * 0.16} L ${size * 0.76} ${-h * 0.62} L ${size * 0.76} ${h * 0.12} L ${size / 2} ${h * 0.58} Z`}
        fill="#ea580c"
        stroke="#7c2d12"
        strokeWidth={1.15}
        strokeLinejoin="round"
      />
      {/* Crisp top highlight */}
      <path
        d={`M ${-size * 0.18} ${-h * 0.48} L ${size * 0.54} ${-h * 0.48}`}
        stroke="#fff7ed"
        strokeWidth={1.3}
        strokeLinecap="round"
        opacity={0.85}
      />
    </g>
  );
}

/**
 * Cute cartoon top-down/isometric leafy tree or bush puff.
 */
function MiniTree({ x, y, r = 7.5, tone = 'green' }: { x: number; y: number; r?: number; tone?: 'green' | 'lime' | 'teal' }) {
  const palette =
    tone === 'lime'
      ? { dark: '#15803d', mid: '#4ade80', light: '#bef264' }
      : tone === 'teal'
        ? { dark: '#0f766e', mid: '#14b8a6', light: '#5eead4' }
        : { dark: '#166534', mid: '#22c55e', light: '#86efac' };
  return (
    <g transform={`translate(${x}, ${y})`}>
      <ellipse cx={1} cy={r * 0.58} rx={r * 0.92} ry={r * 0.52} fill="rgba(15,23,42,0.28)" />
      <circle cx={-r * 0.36} cy={r * 0.08} r={r * 0.62} fill={palette.dark} />
      <circle cx={r * 0.36} cy={r * 0.1} r={r * 0.6} fill={palette.dark} />
      <circle cx={0} cy={-r * 0.22} r={r * 0.72} fill={palette.dark} />
      <circle cx={-r * 0.26} cy={-r * 0.06} r={r * 0.48} fill={palette.mid} />
      <circle cx={r * 0.26} cy={-r * 0.02} r={r * 0.46} fill={palette.mid} />
      <circle cx={0} cy={-r * 0.3} r={r * 0.55} fill={palette.mid} />
      <circle cx={-r * 0.16} cy={-r * 0.44} r={r * 0.28} fill={palette.light} />
      <circle cx={r * 0.2} cy={-r * 0.2} r={r * 0.18} fill={palette.light} opacity={0.85} />
    </g>
  );
}

/**
 * Tiny rounded sidewalk bush cluster.
 */
function BushCluster({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <ellipse cx={0} cy={2.8} rx={8.5} ry={3.2} fill="rgba(15,23,42,0.24)" />
      <circle cx={-4.5} cy={0.5} r={4} fill="#15803d" />
      <circle cx={4.2} cy={0.8} r={3.8} fill="#15803d" />
      <circle cx={0} cy={-1} r={4.5} fill="#22c55e" />
      <circle cx={-3.5} cy={-0.6} r={2.6} fill="#4ade80" />
      <circle cx={-0.8} cy={-2.4} r={2.2} fill="#86efac" />
    </g>
  );
}

/**
 * Rounded striped scalloped storefront awning.
 */
function StripedAwning({
  x,
  y,
  w,
  h,
  colorA,
  colorB = '#ffffff',
  stripes = 6,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  colorA: string;
  colorB?: string;
  stripes?: number;
}) {
  const sw = w / stripes;
  const rx = Math.min(3.5, sw * 0.5);
  return (
    <g>
      {/* Awning drop shadow */}
      <rect x={x} y={y + 2.5} width={w} height={h} rx={2.5} fill="rgba(15,23,42,0.28)" />
      {/* Slanted canopy */}
      {Array.from({ length: stripes }).map((_, i) => {
        const sx = x + i * sw;
        const fill = i % 2 === 0 ? colorA : colorB;
        return (
          <g key={i}>
            <rect
              x={sx}
              y={y}
              width={sw + 0.3}
              height={h - rx * 0.5}
              fill={fill}
              stroke="#0f172a"
              strokeWidth={0.7}
            />
            <circle cx={sx + sw / 2} cy={y + h - rx * 0.65} r={sw / 2} fill={fill} stroke="#0f172a" strokeWidth={0.7} />
          </g>
        );
      })}
      {/* Crisp top bar */}
      <line x1={x} y1={y} x2={x + w} y2={y} stroke="#0f172a" strokeWidth={1.1} />
    </g>
  );
}

/**
 * Base rounded sidewalk & lawn plaza shared by all 20 isometric mini-building islands.
 */
function PlazaBase({ w, h, grass = '#62cf32', curb = '#e2e8f0' }: { w: number; h: number; grass?: string; curb?: string }) {
  const hw = w / 2;
  const hh = h / 2;
  return (
    <g>
      {/* Concrete sidewalk outer slab */}
      <rect x={-hw + 2} y={-hh + 2} width={w - 4} height={h - 4} rx={15} fill="#94a3b8" stroke="#1e293b" strokeWidth={1.6} />
      <rect x={-hw + 2} y={-hh + 1.5} width={w - 4} height={h - 8} rx={14} fill={curb} stroke="#cbd5e1" strokeWidth={0.9} />
      {/* Inner sunlit lawn */}
      <rect x={-hw + 6.5} y={-hh + 6} width={w - 13} height={h - 15} rx={10} fill={grass} stroke="#15803d" strokeWidth={1.2} />
      {/* Subtle sunlit grass patch */}
      <rect x={-hw + 9} y={-hh + 8.5} width={w - 18} height={Math.max(10, (h - 24) * 0.42)} rx={7} fill="#86efac" opacity={0.38} />
    </g>
  );
}

/**
 * Custom cartoon miniature architecture for each of the 20 board shops,
 * closely modeled after the attached reference board image.
 */
function renderThemeDetail(theme: string, w: number, h: number) {
  const hw = w / 2;
  const hh = h / 2;

  switch (theme) {
    /* 1. Tiệm Gia Vị (Bottom-left) — Red Burger Diner with patio umbrella */
    case 'spice':
      return (
        <g>
          <PlazaBase w={w} h={h} grass="#58c72d" />
          {/* Side yard tiles */}
          <rect x={-hw + 12} y={14} width={w - 24} height={hh - 26} rx={5} fill="#cbd5e1" stroke="#64748b" strokeWidth={0.9} />
          {/* Building shadow */}
          <rect x={-36} y={-36} width={82} height={66} rx={7} fill="rgba(15,23,42,0.28)" />
          {/* Cream lower storefront wall */}
          <rect x={-38} y={-8} width={78} height={34} rx={3} fill="#fef3c7" stroke="#7c2d12" strokeWidth={1.4} />
          {/* Windows & dark wooden door */}
          <rect x={-31} y={4} width={17} height={15} rx={2} fill="#38bdf8" stroke="#7c2d12" strokeWidth={1.2} />
          <line x1={-28} y1={7} x2={-20} y2={15} stroke="#e0f2fe" strokeWidth={1.6} opacity={0.7} />
          <rect x={-7} y={3} width={16} height={22} rx={2} fill="#78350f" stroke="#451a03" strokeWidth={1.2} />
          <circle cx={6} cy={14} r={1.4} fill="#fde047" />
          <rect x={16} y={4} width={17} height={15} rx={2} fill="#38bdf8" stroke="#7c2d12" strokeWidth={1.2} />
          <line x1={19} y1={7} x2={27} y2={15} stroke="#e0f2fe" strokeWidth={1.6} opacity={0.7} />
          {/* Striped red-white awning */}
          <StripedAwning x={-40} y={-9} w={82} h={13} colorA="#ef4444" colorB="#fff7ed" stripes={8} />
          {/* Sloped bold crimson roof */}
          <path d="M -42 -10 L -36 -41 L 38 -41 L 44 -10 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth={1.5} strokeLinejoin="round" />
          <path d="M -34 -37 L 36 -37 L 40 -14 L -38 -14 Z" fill="#ef4444" opacity={0.75} />
          {/* Raised burger parapet roof crest */}
          <rect x={-31} y={-44} width={64} height={9} rx={3} fill="#991b1b" stroke="#7f1d1d" strokeWidth={1.1} />
          {/* Cute burger emblem sign on the left awning edge */}
          <g transform="translate(-16, -24)">
            <circle r={11} fill="#fef3c7" stroke="#991b1b" strokeWidth={2} />
            <ellipse cx={0} cy={-2} rx={6.8} ry={3.8} fill="#f59e0b" stroke="#78350f" strokeWidth={0.9} />
            <rect x={-7} y={1} width={14} height={2.5} rx={1} fill="#78350f" />
            <line x1={-7} y1={0.6} x2={7} y2={0.6} stroke="#4ade80" strokeWidth={1.8} />
            <rect x={-6.4} y={3.4} width={12.8} height={2.6} rx={1.1} fill="#fbbf24" stroke="#78350f" strokeWidth={0.8} />
          </g>
          {/* Red-white patio umbrella bottom-left */}
          <g transform="translate(-41, 22)">
            <ellipse cx={1} cy={4} rx={11} ry={6} fill="rgba(15,23,42,0.28)" />
            <circle r={10} fill="#ffffff" stroke="#7f1d1d" strokeWidth={1.1} />
            <path d="M 0 0 L 0 -10 A 10 10 0 0 1 8.7 -5 Z" fill="#ef4444" />
            <path d="M 0 0 L 8.7 5 A 10 10 0 0 1 0 10 Z" fill="#ef4444" />
            <path d="M 0 0 L -8.7 5 A 10 10 0 0 1 -8.7 -5 Z" fill="#ef4444" />
            <circle r={1.8} fill="#fef08a" />
          </g>
          {/* Small menu board & display crate bottom-right */}
          <rect x={24} y={24} width={14} height={9} rx={2} fill="#f59e0b" stroke="#78350f" strokeWidth={1} />
          <MiniTree x={-50} y={-28} r={8.5} />
          <MiniTree x={50} y={-24} r={8} tone="lime" />
          <BushCluster x={44} y={31} scale={0.9} />
        </g>
      );

    /* 2. Tiệm Sốt Cay (Bottom-mid-left) — Curved golden-yellow & red domed kiosk */
    case 'sauce':
      return (
        <g>
          <PlazaBase w={w} h={h} grass="#58c72d" />
          <ellipse cx={0} cy={22} rx={32} ry={16} fill="#cbd5e1" stroke="#64748b" strokeWidth={0.9} />
          {/* Drop shadow */}
          <ellipse cx={2} cy={4} rx={33} ry={32} fill="rgba(15,23,42,0.28)" />
          {/* Round warm cream wall */}
          <path d="M -29 -6 L -29 24 Q 0 38 29 24 L 29 -6 Z" fill="#fef3c7" stroke="#92400e" strokeWidth={1.4} />
          {/* Arched door & warm window */}
          <path d="M -9 30 V 14 Q 0 7 9 14 V 30 Z" fill="#991b1b" stroke="#450a0a" strokeWidth={1.2} />
          <rect x={-23} y={12} width={10} height={11} rx={2} fill="#fbbf24" stroke="#92400e" strokeWidth={1.1} />
          <rect x={13} y={12} width={10} height={11} rx={2} fill="#fbbf24" stroke="#92400e" strokeWidth={1.1} />
          {/* Striped red-yellow curved awning */}
          <StripedAwning x={-30} y={-2} w={60} h={12} colorA="#dc2626" colorB="#facc15" stripes={6} />
          {/* Rounded golden dome roof */}
          <ellipse cx={0} cy={-16} rx={33} ry={28} fill="#eab308" stroke="#92400e" strokeWidth={1.5} />
          <ellipse cx={0} cy={-19} rx={28} ry={22} fill="#facc15" />
          <path d="M -24 -25 Q 0 -38 24 -25" fill="none" stroke="#fef08a" strokeWidth={3.5} strokeLinecap="round" opacity={0.85} />
          {/* Red front crest/shield */}
          <path d="M -18 -2 Q 0 -16 18 -2 L 15 6 Q 0 -2 -15 6 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth={1.2} />
          {/* Corner trees & red bollard */}
          <MiniTree x={-30} y={32} r={6.5} />
          <MiniTree x={30} y={32} r={6.5} tone="lime" />
          <circle cx={-26} cy={-38} r={5.5} fill="#ef4444" stroke="#7f1d1d" strokeWidth={1} />
          <BushCluster x={27} y={-37} scale={0.75} />
        </g>
      );

    /* 3. Sắc Màu & Bút (Bottom-mid-right) — 3D upright rainbow book/crayon slab building */
    case 'color':
      return (
        <g>
          <PlazaBase w={w} h={h} grass="#58c72d" />
          {/* Pale stone base pad */}
          <rect x={-48} y={-34} width={96} height={74} rx={8} fill="#f1f5f9" stroke="#94a3b8" strokeWidth={1.1} />
          {/* Drop shadow */}
          <rect x={-44} y={-32} width={88} height={68} rx={6} fill="rgba(15,23,42,0.22)" />
          {/* 7 upright 3D rainbow slabs matching the iconic reference building */}
          {[
            { top: '#fca5a5', front: '#ef4444', side: '#b91c1c', dy: -2 },
            { top: '#fdba74', front: '#f97316', side: '#c2410c', dy: -6 },
            { top: '#fef08a', front: '#facc15', side: '#ca8a04', dy: -10 },
            { top: '#86efac', front: '#22c55e', side: '#15803d', dy: -4 },
            { top: '#7dd3fc', front: '#0ea5e9', side: '#0369a1', dy: -12 },
            { top: '#93c5fd', front: '#3b82f6', side: '#1d4ed8', dy: -7 },
            { top: '#d8b4fe', front: '#a855f7', side: '#7e22ce', dy: -3 },
          ].map((col, idx) => {
            const x0 = -45 + idx * 12.6;
            const bw = 10.6;
            const yTop = -31 + col.dy;
            const yBot = 33;
            return (
              <g key={col.front}>
                {/* Right shaded spine side */}
                <path
                  d={`M ${x0 + bw} ${yTop} L ${x0 + bw + 3.2} ${yTop + 4} V ${yBot - 2} L ${x0 + bw} ${yBot} Z`}
                  fill={col.side}
                  stroke="#0f172a"
                  strokeWidth={0.8}
                />
                {/* Front tall book/crayon face */}
                <rect x={x0} y={yTop + 8} width={bw} height={yBot - yTop - 8} rx={1.6} fill={col.front} stroke="#0f172a" strokeWidth={1} />
                {/* Book top sunlit bevel */}
                <path
                  d={`M ${x0} ${yTop + 8} L ${x0 + 2.6} ${yTop} L ${x0 + bw + 2.6} ${yTop} L ${x0 + bw} ${yTop + 8} Z`}
                  fill={col.top}
                  stroke="#0f172a"
                  strokeWidth={0.9}
                />
                {/* Crisp white book spine notch */}
                <rect x={x0 + 2} y={yTop + 14} width={bw - 4} height={4.5} rx={1} fill="#ffffff" opacity={0.48} />
                <rect x={x0 + 2} y={yBot - 11} width={bw - 4} height={4} rx={1} fill="#ffffff" opacity={0.35} />
              </g>
            );
          })}
          {/* Tiny signboard easel bottom-right */}
          <rect x={36} y={24} width={14} height={12} rx={2} fill="#fef3c7" stroke="#78350f" strokeWidth={1.1} />
          <rect x={38} y={26} width={10} height={6} rx={1} fill="#f97316" />
          <MiniTree x={-51} y={28} r={7.5} />
          <MiniTree x={51} y={-28} r={7.5} tone="lime" />
          <BushCluster x={-48} y={-38} scale={0.78} />
        </g>
      );

    /* 4. Siêu Thị Điện Máy (Bottom-right) — Cobalt-blue electronics store with monitor on roof */
    case 'tech':
      return (
        <g>
          <PlazaBase w={w} h={h} grass="#58c72d" />
          {/* Sidewalk front plaza */}
          <rect x={-36} y={18} width={72} height={hh - 28} rx={4} fill="#cbd5e1" stroke="#64748b" strokeWidth={0.9} />
          {/* Drop shadow */}
          <rect x={-31} y={-36} width={66} height={68} rx={6} fill="rgba(15,23,42,0.28)" />
          {/* Main cobalt store body */}
          <rect x={-34} y={-24} width={68} height={58} rx={4} fill="#2563eb" stroke="#1e3a8a" strokeWidth={1.5} />
          {/* Upper sleek parapet roof */}
          <rect x={-37} y={-40} width={74} height={22} rx={5} fill="#3b82f6" stroke="#1e3a8a" strokeWidth={1.4} />
          <rect x={-33} y={-36} width={66} height={14} rx={3} fill="#1d4ed8" />
          {/* Glowing monitor billboard rising on top-right */}
          <g transform="translate(15, -36)">
            <rect x={-16} y={-15} width={32} height={21} rx={3} fill="#0f172a" stroke="#e0f2fe" strokeWidth={1.4} />
            <rect x={-13} y={-12} width={26} height={15} rx={1.5} fill="#38bdf8" />
            <path d="M -11 -10 L -1 -10 L -9 1 Z" fill="#e0f2fe" opacity={0.6} />
            <rect x={-4} y={6} width={8} height={4} fill="#1e293b" />
          </g>
          {/* Bright signage strip */}
          <rect x={-26} y={-14} width={52} height={9} rx={2.5} fill="#e0f2fe" stroke="#1e3a8a" strokeWidth={1} />
          <rect x={-18} y={-11.5} width={36} height={4} rx={1} fill="#0284c7" />
          {/* Storefront glass windows & double door */}
          <rect x={-28} y={2} width={17} height={18} rx={2} fill="#7dd3fc" stroke="#1e3a8a" strokeWidth={1.2} />
          <rect x={-8} y={4} width={16} height={29} rx={2} fill="#1e293b" stroke="#e0f2fe" strokeWidth={1.1} />
          <line x1={0} y1={4} x2={0} y2={33} stroke="#60a5fa" strokeWidth={1.2} />
          <rect x={11} y={2} width={17} height={18} rx={2} fill="#7dd3fc" stroke="#1e3a8a" strokeWidth={1.2} />
          {/* Right side digital display board */}
          <rect x={30} y={20} width={9} height={15} rx={1.5} fill="#0f172a" stroke="#38bdf8" strokeWidth={1.1} />
          <rect x={32} y={22} width={5} height={7} fill="#38bdf8" />
          <MiniTree x={-35} y={32} r={6.8} />
          <BushCluster x={30} y={-44} scale={0.72} />
        </g>
      );

    /* 5. Vườn Rau Củ (Mid-lower-left) — Sunlit green farm plot with wooden fence & produce */
    case 'veggie':
      return (
        <g>
          <PlazaBase w={w} h={h} grass="#73db2d" curb="#e2e8f0" />
          {/* Rich soil crop beds */}
          <rect x={-42} y={-34} width={84} height={68} rx={7} fill="#65a30d" stroke="#3f6212" strokeWidth={1.3} />
          <rect x={-36} y={-27} width={72} height={11} rx={4} fill="#4d7c0f" />
          <rect x={-36} y={-10} width={72} height={11} rx={4} fill="#4d7c0f" />
          <rect x={-36} y={7} width={72} height={11} rx={4} fill="#4d7c0f" />
          <rect x={-36} y={22} width={72} height={8} rx={4} fill="#4d7c0f" />
          {/* Crops: leafy cabbages, orange pumpkins, red tomatoes, golden corn */}
          {[
            { x: -26, y: -22, c: '#22c55e', s: '#15803d' },
            { x: -8, y: -22, c: '#4ade80', s: '#166534' },
            { x: 14, y: -22, c: '#f97316', s: '#9a3412' },
            { x: 28, y: -22, c: '#22c55e', s: '#15803d' },
            { x: -22, y: -5, c: '#f97316', s: '#9a3412' },
            { x: 0, y: -5, c: '#ef4444', s: '#991b1b' },
            { x: 22, y: -5, c: '#facc15', s: '#a16207' },
            { x: -26, y: 12, c: '#4ade80', s: '#166534' },
            { x: -4, y: 12, c: '#fb923c', s: '#9a3412' },
            { x: 18, y: 12, c: '#ef4444', s: '#991b1b' },
            { x: -16, y: 26, c: '#f97316', s: '#9a3412' },
            { x: 12, y: 26, c: '#4ade80', s: '#15803d' },
          ].map((v, i) => (
            <g key={i}>
              <circle cx={v.x} cy={v.y} r={5.4} fill={v.c} stroke={v.s} strokeWidth={1.1} />
              <circle cx={v.x - 1.5} cy={v.y - 1.6} r={1.6} fill="#ffffff" opacity={0.45} />
            </g>
          ))}
          {/* Rustic brown wooden picket fence around the farm */}
          <rect x={-46} y={-37} width={92} height={74} rx={6} fill="none" stroke="#b45309" strokeWidth={3.2} />
          <rect x={-46} y={-37} width={92} height={74} rx={6} fill="none" stroke="#fde68a" strokeWidth={0.9} strokeDasharray="3 5" />
          {/* Corner lush trees */}
          <MiniTree x={-50} y={-34} r={8.5} />
          <MiniTree x={50} y={-30} r={8} tone="lime" />
          <MiniTree x={-49} y={28} r={7.5} tone="lime" />
          <MiniTree x={49} y={28} r={8.5} />
        </g>
      );

    /* 6. Tiệm Nước & Hồ (Mid-lower-center) — Bright cyan-blue shop with navy-yellow awning */
    case 'pool':
      return (
        <g>
          <PlazaBase w={w} h={h} grass="#58c72d" />
          <rect x={-32} y={14} width={64} height={hh - 24} rx={4} fill="#cbd5e1" stroke="#64748b" strokeWidth={0.9} />
          {/* Drop shadow */}
          <rect x={-29} y={-28} width={60} height={54} rx={5} fill="rgba(15,23,42,0.26)" />
          {/* White lower walls */}
          <rect x={-31} y={0} width={62} height={24} rx={2.5} fill="#e0f2fe" stroke="#0369a1" strokeWidth={1.4} />
          {/* Bright sky-blue doorway & window */}
          <rect x={-25} y={7} width={14} height={12} rx={2} fill="#0284c7" stroke="#0c4a6e" strokeWidth={1.1} />
          <rect x={-7} y={5} width={14} height={19} rx={2} fill="#0369a1" stroke="#0c4a6e" strokeWidth={1.1} />
          <rect x={11} y={7} width={14} height={12} rx={2} fill="#0284c7" stroke="#0c4a6e" strokeWidth={1.1} />
          {/* Navy & yellow striped awning */}
          <StripedAwning x={-33} y={-4} w={66} h={10} colorA="#1d4ed8" colorB="#facc15" stripes={7} />
          {/* Bright cyan flat roof */}
          <rect x={-34} y={-34} width={68} height={32} rx={5} fill="#0ea5e9" stroke="#0369a1" strokeWidth={1.5} />
          <rect x={-28} y={-28} width={56} height={20} rx={3} fill="#38bdf8" stroke="#bae6fd" strokeWidth={1.1} />
          {/* Water ripple highlight on roof */}
          <path d="M -20 -18 Q -6 -25 8 -18 T 22 -18" fill="none" stroke="#e0f2fe" strokeWidth={2.2} strokeLinecap="round" opacity={0.85} />
          <MiniTree x={-31} y={24} r={6} />
          <BushCluster x={29} y={25} scale={0.75} />
        </g>
      );

    /* 7. Nhà Máy Bánh (Mid-lower-right) — Indigo-purple factory with 3 yellow conveyor roof strips */
    case 'factory':
      return (
        <g>
          <PlazaBase w={w} h={h} grass="#58c72d" />
          {/* Concrete industrial yard */}
          <rect x={-52} y={-62} width={104} height={124} rx={8} fill="#cbd5e1" stroke="#64748b" strokeWidth={1.1} />
          {/* Drop shadow */}
          <rect x={-47} y={-56} width={96} height={106} rx={7} fill="rgba(15,23,42,0.26)" />
          {/* Left wing base with 3 signature yellow pitched conveyor strips */}
          <rect x={-48} y={-54} width={48} height={98} rx={4} fill="#94a3b8" stroke="#1e293b" strokeWidth={1.4} />
          {[-42, -26, -10].map((lx, i) => (
            <g key={lx}>
              <rect x={lx} y={-44 + i * 6} width={12} height={82 - i * 6} rx={2.5} fill="#facc15" stroke="#854d0e" strokeWidth={1.2} />
              <rect x={lx + 2} y={-42 + i * 6} width={4} height={78 - i * 6} rx={1} fill="#fef08a" opacity={0.7} />
            </g>
          ))}
          {/* Right main purple industrial hall */}
          <rect x={0} y={-58} width={48} height={104} rx={5} fill="#6366f1" stroke="#1e1b4b" strokeWidth={1.6} />
          <rect x={5} y={-52} width={38} height={90} rx={3.5} fill="#818cf8" />
          {/* Roof ducts & skylights */}
          <rect x={9} y={-46} width={30} height={18} rx={3} fill="#4f46e5" stroke="#1e1b4b" strokeWidth={1.1} />
          <circle cx={24} cy={-12} r={11} fill="#e0e7ff" stroke="#312e81" strokeWidth={1.4} />
          <circle cx={24} cy={-12} r={5} fill="#6366f1" />
          <rect x={10} y={14} width={28} height={18} rx={3} fill="#4338ca" stroke="#1e1b4b" strokeWidth={1.1} />
          {/* Blue & orange cargo drums along bottom loading dock */}
          <circle cx={-36} cy={52} r={5.5} fill="#2563eb" stroke="#1e3a8a" strokeWidth={1.1} />
          <circle cx={-23} cy={53} r={5} fill="#f97316" stroke="#7c2d12" strokeWidth={1.1} />
          <circle cx={28} cy={52} r={5.5} fill="#2563eb" stroke="#1e3a8a" strokeWidth={1.1} />
          <rect x={-12} y={48} width={24} height={9} rx={2} fill="#eab308" stroke="#78350f" strokeWidth={1} />
          <MiniTree x={-52} y={-50} r={8.5} />
          <MiniTree x={-52} y={40} r={7.5} tone="lime" />
          <MiniTree x={52} y={-48} r={8} tone="lime" />
        </g>
      );

    /* 8. Tiệm Gà Rán (Mid-lower-far-right) — Sunny yellow-roof diner with orange-white awning */
    case 'chicken':
      return (
        <g>
          <PlazaBase w={w} h={h} grass="#58c72d" />
          <rect x={-35} y={18} width={70} height={hh - 28} rx={4} fill="#cbd5e1" stroke="#64748b" strokeWidth={0.9} />
          {/* Shadow */}
          <rect x={-31} y={-44} width={66} height={74} rx={6} fill="rgba(15,23,42,0.28)" />
          {/* Cream wooden wall */}
          <rect x={-33} y={-6} width={66} height={36} rx={3} fill="#fef3c7" stroke="#92400e" strokeWidth={1.4} />
          {/* Counter window & doorway */}
          <rect x={-26} y={7} width={17} height={15} rx={2} fill="#38bdf8" stroke="#78350f" strokeWidth={1.2} />
          <rect x={-5} y={6} width={14} height={24} rx={2} fill="#b45309" stroke="#451a03" strokeWidth={1.2} />
          <rect x={14} y={7} width={14} height={15} rx={2} fill="#38bdf8" stroke="#78350f" strokeWidth={1.2} />
          {/* Orange & white striped awning */}
          <StripedAwning x={-36} y={-7} w={72} h={12} colorA="#f97316" colorB="#ffffff" stripes={7} />
          {/* Bright golden yellow flat roof */}
          <rect x={-36} y={-48} width={72} height={42} rx={6} fill="#facc15" stroke="#a16207" strokeWidth={1.6} />
          <rect x={-30} y={-42} width={60} height={30} rx={4} fill="#fde047" />
          {/* Corner roof vent */}
          <rect x={16} y={-40} width={11} height={10} rx={2} fill="#eab308" stroke="#854d0e" strokeWidth={1} />
          {/* Front outdoor table & greenery */}
          <circle cx={-20} cy={38} r={6} fill="#fb923c" stroke="#7c2d12" strokeWidth={1} />
          <MiniTree x={33} y={36} r={7.2} />
          <MiniTree x={-34} y={-50} r={6.5} tone="lime" />
        </g>
      );

    /* 9. Thủy Cung Cá Voi (Mid-upper-left) — Iconic blue-purple dome building with glossy globe cap */
    case 'whale':
      return (
        <g>
          <PlazaBase w={w} h={h} grass="#58c72d" />
          {/* Round white stone courtyard */}
          <ellipse cx={0} cy={6} rx={49} ry={58} fill="#e2e8f0" stroke="#94a3b8" strokeWidth={1.2} />
          {/* Shadow */}
          <ellipse cx={3} cy={14} rx={45} ry={48} fill="rgba(15,23,42,0.3)" />
          {/* Main circular royal-blue & violet body */}
          <ellipse cx={0} cy={14} rx={43} ry={34} fill="#4f46e5" stroke="#1e1b4b" strokeWidth={1.6} />
          <path d="M -43 10 Q 0 54 43 10 L 43 -10 Q 0 32 -43 -10 Z" fill="#2563eb" stroke="#1e1b4b" strokeWidth={1.4} />
          {/* Glowing curved cyan aquarium front display */}
          <rect x={-26} y={14} width={52} height={18} rx={9} fill="#0ea5e9" stroke="#e0f2fe" strokeWidth={1.4} />
          {/* Tiny glowing whale emblem inside window */}
          <ellipse cx={-2} cy={23} rx={8} ry={4.5} fill="#e0f2fe" />
          <path d="M 5 23 L 11 19 V 27 Z" fill="#e0f2fe" />
          {/* Purple domed roof deck */}
          <ellipse cx={0} cy={-12} rx={42} ry={32} fill="#6366f1" stroke="#1e1b4b" strokeWidth={1.6} />
          <ellipse cx={0} cy={-16} rx={36} ry={25} fill="#818cf8" />
          {/* Glossy sky-blue whale dome sphere perched on top */}
          <circle cx={0} cy={-38} r={24} fill="#0284c7" stroke="#0c4a6e" strokeWidth={1.6} />
          <circle cx={-3} cy={-41} r={19} fill="#38bdf8" />
          <path d="M -14 -48 Q -4 -58 9 -52" fill="none" stroke="#e0f2fe" strokeWidth={4} strokeLinecap="round" opacity={0.85} />
          {/* Tiny cute white tail fin curve */}
          <path d="M -2 -34 Q 8 -40 12 -46" fill="none" stroke="#e0f2fe" strokeWidth={2.5} strokeLinecap="round" opacity={0.9} />
          {/* Surrounding lush park trees */}
          <MiniTree x={-44} y={-50} r={9.5} />
          <MiniTree x={44} y={-48} r={9.5} tone="lime" />
          <MiniTree x={-46} y={50} r={9} tone="lime" />
          <MiniTree x={46} y={48} r={9.5} />
        </g>
      );

    /* 10. Công Viên Kem (Mid-upper-center) — Fenced green park with rainbow arch & blue fountain */
    case 'park':
      return (
        <g>
          <PlazaBase w={w} h={h} grass="#55d428" />
          {/* Central winding stone path */}
          <path d="M 0 -52 V 56" stroke="#e2e8f0" strokeWidth={14} strokeLinecap="round" opacity={0.55} />
          {/* Sparkling blue pond beneath the rainbow */}
          <ellipse cx={0} cy={14} rx={24} ry={14} fill="#0ea5e9" stroke="#0369a1" strokeWidth={1.4} />
          <ellipse cx={-3} cy={12} rx={17} ry={8} fill="#38bdf8" />
          {/* Iconic rainbow archway */}
          <path d="M -22 20 A 22 20 0 0 1 22 20" fill="none" stroke="#ef4444" strokeWidth={4.5} />
          <path d="M -17.5 20 A 17.5 15.5 0 0 1 17.5 20" fill="none" stroke="#facc15" strokeWidth={4} />
          <path d="M -13 20 A 13 11 0 0 1 13 20" fill="none" stroke="#3b82f6" strokeWidth={3.8} />
          {/* Glowing blue globe/fountain sculpture in upper-center */}
          <g transform="translate(0, -28)">
            <ellipse cx={0} cy={12} rx={15} ry={7} fill="#f97316" stroke="#9a3412" strokeWidth={1.1} />
            <rect x={-5} y={-2} width={10} height={13} rx={2} fill="#e2e8f0" stroke="#475569" strokeWidth={1} />
            <circle cx={0} cy={-10} r={12} fill="#0ea5e9" stroke="#0c4a6e" strokeWidth={1.5} />
            <circle cx={-3} cy={-13} r={6} fill="#7dd3fc" />
            <circle cx={-4} cy={-15} r={2.5} fill="#ffffff" opacity={0.8} />
          </g>
          {/* White wooden picket fence enclosing the front yard */}
          <rect x={-35} y={-62} width={70} height={124} rx={8} fill="none" stroke="#f8fafc" strokeWidth={2.6} />
          <rect x={-35} y={-62} width={70} height={124} rx={8} fill="none" stroke="#94a3b8" strokeWidth={1} strokeDasharray="3 5" />
          {/* Lush corner trees */}
          <MiniTree x={-29} y={-50} r={9} />
          <MiniTree x={29} y={-48} r={8.5} tone="lime" />
          <MiniTree x={-29} y={40} r={8.5} tone="lime" />
          <MiniTree x={29} y={40} r={9} />
        </g>
      );

    /* 11. Tiệm Mỹ Phẩm (Upper-mid-center) — Pink & violet boutique with purple-white awning */
    case 'beauty':
      return (
        <g>
          <PlazaBase w={w} h={h} grass="#58c72d" />
          {/* Drop shadow */}
          <rect x={-30} y={-24} width={62} height={48} rx={5} fill="rgba(15,23,42,0.28)" />
          {/* Pink lower wall */}
          <rect x={-31} y={0} width={62} height={22} rx={2.5} fill="#fce7f3" stroke="#9d174d" strokeWidth={1.3} />
          <rect x={-24} y={6} width={14} height={11} rx={2} fill="#38bdf8" stroke="#9d174d" strokeWidth={1} />
          <rect x={-6} y={5} width={12} height={17} rx={2} fill="#be185d" stroke="#500724" strokeWidth={1} />
          <rect x={10} y={6} width={14} height={11} rx={2} fill="#38bdf8" stroke="#9d174d" strokeWidth={1} />
          {/* Purple & white striped awning */}
          <StripedAwning x={-33} y={-5} w={66} h={10} colorA="#9333ea" colorB="#ffffff" stripes={7} />
          {/* Vibrant bubblegum-pink flat roof */}
          <rect x={-34} y={-30} width={68} height={26} rx={5} fill="#f472b6" stroke="#9d174d" strokeWidth={1.5} />
          <rect x={-28} y={-24} width={56} height={14} rx={3} fill="#f9a8d4" />
          <MiniTree x={-31} y={24} r={6} tone="lime" />
          <BushCluster x={29} y={25} scale={0.75} />
        </g>
      );

    /* 12. Tiệm Sách & Quà (Center-upper) — Cozy orange & yellow mini shop */
    case 'bookshop':
      return (
        <g>
          <PlazaBase w={w} h={h} grass="#58c72d" />
          {/* Shadow */}
          <rect x={-29} y={-26} width={60} height={50} rx={5} fill="rgba(15,23,42,0.28)" />
          {/* Warm cream wall */}
          <rect x={-31} y={2} width={62} height={22} rx={2.5} fill="#ffedd5" stroke="#9a3412" strokeWidth={1.3} />
          {/* Door & warm display windows */}
          <rect x={-24} y={8} width={14} height={11} rx={2} fill="#fb923c" stroke="#7c2d12" strokeWidth={1} />
          <rect x={-6} y={6} width={12} height={18} rx={2} fill="#9a3412" stroke="#431407" strokeWidth={1} />
          <rect x={10} y={8} width={14} height={11} rx={2} fill="#38bdf8" stroke="#7c2d12" strokeWidth={1} />
          {/* Striped orange & royal-blue awning */}
          <StripedAwning x={-33} y={-3} w={66} h={10} colorA="#ea580c" colorB="#3b82f6" stripes={7} />
          {/* Sunny orange flat roof */}
          <rect x={-34} y={-30} width={68} height={28} rx={5} fill="#f59e0b" stroke="#9a3412" strokeWidth={1.5} />
          <rect x={-28} y={-24} width={56} height={16} rx={3} fill="#fbbf24" />
          {/* Gift boxes perched on curb */}
          <rect x={-24} y={24} width={8} height={7} rx={1.5} fill="#f43f5e" stroke="#881337" strokeWidth={0.9} />
          <rect x={16} y={24} width={8} height={7} rx={1.5} fill="#38bdf8" stroke="#0c4a6e" strokeWidth={0.9} />
          <BushCluster x={-30} y={-30} scale={0.68} />
          <BushCluster x={30} y={-30} scale={0.68} />
        </g>
      );

    /* 13. Động Pha Lê (Narrow strip beside School) — Sleek vertical royal-blue glass strip */
    case 'crystal':
      return (
        <g>
          <PlazaBase w={w} h={h} grass="#58c72d" curb="#e2e8f0" />
          {/* Narrow 3D cobalt & glass vertical building */}
          <rect x={-13} y={-58} width={26} height={116} rx={5} fill="#1d4ed8" stroke="#0f172a" strokeWidth={1.4} />
          <rect x={-10} y={-54} width={20} height={108} rx={3.5} fill="#3b82f6" />
          {/* Shiny glass skylight strips */}
          {[-44, -22, 0, 22, 40].map((sy, i) => (
            <rect
              key={sy}
              x={-8}
              y={sy}
              width={16}
              height={12}
              rx={2}
              fill={i % 2 === 0 ? '#7dd3fc' : '#a5b4fc'}
              stroke="#1e3a8a"
              strokeWidth={1}
            />
          ))}
          {/* Subtle top specular glass gleam */}
          <line x1={-6} y1={-50} x2={-6} y2={48} stroke="#e0f2fe" strokeWidth={2} opacity={0.5} />
        </g>
      );

    /* 14. Siêu Thị Vàng (Mid-upper-far-right) — Lush green roof terrace market with yellow-white awning */
    case 'mall':
      return (
        <g>
          <PlazaBase w={w} h={h} grass="#58c72d" />
          <rect x={-36} y={24} width={72} height={hh - 34} rx={4} fill="#cbd5e1" stroke="#64748b" strokeWidth={0.9} />
          {/* Drop shadow */}
          <rect x={-32} y={-56} width={68} height={92} rx={7} fill="rgba(15,23,42,0.28)" />
          {/* Lower sky-blue shopfront */}
          <rect x={-34} y={0} width={68} height={36} rx={3} fill="#e0f2fe" stroke="#0369a1" strokeWidth={1.4} />
          <rect x={-26} y={10} width={15} height={17} rx={2} fill="#38bdf8" stroke="#0369a1" strokeWidth={1.1} />
          <rect x={-7} y={9} width={14} height={27} rx={2} fill="#0284c7" stroke="#0c4a6e" strokeWidth={1.1} />
          <rect x={11} y={10} width={15} height={17} rx={2} fill="#38bdf8" stroke="#0369a1" strokeWidth={1.1} />
          {/* Iconic sunny yellow & white striped awning */}
          <StripedAwning x={-37} y={-4} w={74} h={13} colorA="#eab308" colorB="#ffffff" stripes={7} />
          {/* Emerald green rooftop garden terrace */}
          <rect x={-37} y={-60} width={74} height={58} rx={7} fill="#16a34a" stroke="#14532d" strokeWidth={1.6} />
          <rect x={-31} y={-54} width={62} height={46} rx={5} fill="#4ade80" />
          <rect x={-25} y={-48} width={50} height={34} rx={4} fill="#86efac" opacity={0.5} />
          {/* Tiny market cart/scooter detail on front curb */}
          <rect x={-20} y={40} width={22} height={9} rx={3} fill="#3b82f6" stroke="#1e3a8a" strokeWidth={1.1} />
          <circle cx={-15} cy={50} r={2.8} fill="#1e293b" />
          <circle cx={-3} cy={50} r={2.8} fill="#1e293b" />
          <MiniTree x={33} y={44} r={7.5} />
          <MiniTree x={-34} y={-60} r={7} tone="lime" />
          <MiniTree x={34} y={-58} r={7} />
        </g>
      );

    /* 15. Tiệm Trà Hồng (Upper-mid-left) — Cute pink shop with bright pink-white striped awning */
    case 'tea':
      return (
        <g>
          <PlazaBase w={w} h={h} grass="#58c72d" />
          <rect x={-44} y={18} width={88} height={hh - 30} rx={4} fill="#cbd5e1" stroke="#64748b" strokeWidth={0.9} />
          {/* Drop shadow */}
          <rect x={-42} y={-34} width={86} height={64} rx={6} fill="rgba(15,23,42,0.28)" />
          {/* Pale pastel lower wall */}
          <rect x={-44} y={-2} width={88} height={32} rx={3} fill="#ffe4e6" stroke="#9d174d" strokeWidth={1.4} />
          {/* Navy-blue framed windows & double doorway */}
          <rect x={-35} y={7} width={20} height={15} rx={2} fill="#1e3a8a" stroke="#0f172a" strokeWidth={1.1} />
          <rect x={-9} y={5} width={18} height={25} rx={2} fill="#1e293b" stroke="#0f172a" strokeWidth={1.1} />
          <rect x={15} y={7} width={20} height={15} rx={2} fill="#1e3a8a" stroke="#0f172a" strokeWidth={1.1} />
          {/* Iconic pink & white striped awning */}
          <StripedAwning x={-47} y={-6} w={94} h={13} colorA="#ec4899" colorB="#ffffff" stripes={8} />
          {/* Vibrant bubblegum pink flat roof */}
          <rect x={-46} y={-38} width={92} height={34} rx={6} fill="#f472b6" stroke="#9d174d" strokeWidth={1.6} />
          <rect x={-38} y={-31} width={76} height={20} rx={4} fill="#fb7185" opacity={0.75} />
          {/* Corner trees & tiny potted pink stool */}
          <MiniTree x={-50} y={24} r={8} />
          <MiniTree x={50} y={24} r={7.5} tone="lime" />
          <MiniTree x={-50} y={-34} r={7.5} tone="lime" />
          <circle cx={40} cy={38} r={4.5} fill="#fb923c" stroke="#9a3412" strokeWidth={1} />
        </g>
      );

    /* 16. Quán Cà Phê Đá (Top-left) — Cozy cottage cafe with fenced yard & orange delivery van */
    case 'cafe':
      return (
        <g>
          <PlazaBase w={w} h={h} grass="#58c72d" />
          {/* Cream fenced driveway court */}
          <rect x={-46} y={-36} width={92} height={72} rx={6} fill="#e2e8f0" stroke="#94a3b8" strokeWidth={1.1} />
          <rect x={-46} y={-36} width={92} height={72} rx={6} fill="none" stroke="#f8fafc" strokeWidth={2} strokeDasharray="6 4" />
          {/* Cozy cafe building upper center */}
          <rect x={-26} y={-34} width={58} height={34} rx={4} fill="#fef3c7" stroke="#78350f" strokeWidth={1.3} />
          <rect x={-16} y={-14} width={12} height={14} rx={1.5} fill="#78350f" />
          <rect x={4} y={-12} width={16} height={10} rx={1.5} fill="#38bdf8" stroke="#78350f" strokeWidth={1} />
          <StripedAwning x={-29} y={-20} w={64} h={10} colorA="#ea580c" colorB="#ffffff" stripes={6} />
          <rect x={-29} y={-36} width={64} height={17} rx={4} fill="#f59e0b" stroke="#9a3412" strokeWidth={1.3} />
          {/* Adorable orange delivery van parked in the lower driveway */}
          <g transform="translate(8, 22)">
            <ellipse cx={0} cy={7} rx={20} ry={5} fill="rgba(15,23,42,0.26)" />
            <rect x={-18} y={-6} width={27} height={12} rx={2.5} fill="#f97316" stroke="#7c2d12" strokeWidth={1.2} />
            <path d="M 9 -4 L 16 -4 Q 19 -4 19 0 V 6 H 9 Z" fill="#fb923c" stroke="#7c2d12" strokeWidth={1.2} />
            <rect x={11} y={-2.5} width={6} height={5} rx={1} fill="#bae6fd" stroke="#0c4a6e" strokeWidth={0.8} />
            <circle cx={-10} cy={7} r={3.6} fill="#1e293b" stroke="#e2e8f0" strokeWidth={0.9} />
            <circle cx={12} cy={7} r={3.6} fill="#1e293b" stroke="#e2e8f0" strokeWidth={0.9} />
          </g>
          {/* Side garden trees */}
          <MiniTree x={-48} y={-22} r={8.5} />
          <MiniTree x={48} y={-24} r={8} tone="lime" />
          <MiniTree x={-46} y={24} r={8} tone="lime" />
        </g>
      );

    /* 17. Tiệm Bánh Ngọt (Top-mid-left) — Warm golden-orange pitched-roof bakery */
    case 'bakery':
      return (
        <g>
          <PlazaBase w={w} h={h} grass="#58c72d" />
          {/* Shadow */}
          <rect x={-30} y={-24} width={62} height={48} rx={5} fill="rgba(15,23,42,0.28)" />
          {/* Warm wooden wall */}
          <rect x={-31} y={2} width={62} height={22} rx={2.5} fill="#ffedd5" stroke="#9a3412" strokeWidth={1.4} />
          <rect x={-23} y={7} width={14} height={11} rx={2} fill="#fbbf24" stroke="#78350f" strokeWidth={1} />
          <rect x={-5} y={6} width={12} height={18} rx={2} fill="#92400e" stroke="#451a03" strokeWidth={1} />
          <rect x={11} y={7} width={14} height={11} rx={2} fill="#38bdf8" stroke="#78350f" strokeWidth={1} />
          {/* Pitched golden-orange roof */}
          <path d="M -35 3 L -29 -28 L 29 -28 L 35 3 Z" fill="#f97316" stroke="#9a3412" strokeWidth={1.5} strokeLinejoin="round" />
          <rect x={-28} y={-24} width={56} height={12} rx={3} fill="#fb923c" opacity={0.85} />
          <line x1={-31} y1={-11} x2={31} y2={-11} stroke="#fde68a" strokeWidth={1.6} opacity={0.8} />
          {/* Side green bushes */}
          <MiniTree x={-31} y={22} r={6.5} />
          <MiniTree x={31} y={-24} r={6} tone="lime" />
        </g>
      );

    /* 18. Xưởng Giấy Cuộn (Upper-mid-right) — Bright sky-blue & white factory storefront */
    case 'paper':
      return (
        <g>
          <PlazaBase w={w} h={h} grass="#58c72d" />
          <rect x={-48} y={14} width={96} height={hh - 24} rx={4} fill="#cbd5e1" stroke="#64748b" strokeWidth={0.9} />
          {/* Shadow */}
          <rect x={-46} y={-30} width={94} height={58} rx={6} fill="rgba(15,23,42,0.26)" />
          {/* Crisp white facade */}
          <rect x={-47} y={-2} width={94} height={30} rx={3} fill="#f8fafc" stroke="#0369a1" strokeWidth={1.4} />
          {/* Yellow loading bay door & dark windows */}
          <rect x={-38} y={6} width={22} height={16} rx={2} fill="#0f172a" stroke="#38bdf8" strokeWidth={1.2} />
          <rect x={-10} y={5} width={20} height={22} rx={2} fill="#facc15" stroke="#854d0e" strokeWidth={1.2} />
          <rect x={16} y={6} width={22} height={16} rx={2} fill="#0f172a" stroke="#38bdf8" strokeWidth={1.2} />
          {/* Bright sky-blue overhanging flat roof */}
          <rect x={-50} y={-32} width={100} height={32} rx={5} fill="#38bdf8" stroke="#0369a1" strokeWidth={1.6} />
          <rect x={-43} y={-26} width={86} height={20} rx={3} fill="#bae6fd" />
          {/* Teal pine tree & side shrubs */}
          <MiniTree x={49} y={22} r={7.8} tone="teal" />
          <MiniTree x={-50} y={-22} r={7.5} />
        </g>
      );

    /* 19. Tiệm Băng Kính (Top-mid-right) — Crisp white & cobalt blue icy storefront */
    case 'ice':
      return (
        <g>
          <PlazaBase w={w} h={h} grass="#58c72d" />
          <rect x={-48} y={14} width={96} height={hh - 24} rx={4} fill="#cbd5e1" stroke="#64748b" strokeWidth={0.9} />
          {/* Shadow */}
          <rect x={-45} y={-32} width={92} height={60} rx={6} fill="rgba(15,23,42,0.26)" />
          {/* Crisp white building wall */}
          <rect x={-46} y={0} width={92} height={28} rx={3} fill="#f8fafc" stroke="#1e3a8a" strokeWidth={1.4} />
          {/* Cobalt framed windows & entrance */}
          <rect x={-37} y={7} width={20} height={14} rx={2} fill="#0ea5e9" stroke="#1e3a8a" strokeWidth={1.1} />
          <rect x={-10} y={5} width={20} height={23} rx={2} fill="#1d4ed8" stroke="#0f172a" strokeWidth={1.2} />
          <rect x={17} y={7} width={20} height={14} rx={2} fill="#0ea5e9" stroke="#1e3a8a" strokeWidth={1.1} />
          {/* Bold cobalt blue fascia rim & ice-white roof */}
          <rect x={-49} y={-34} width={98} height={36} rx={5} fill="#2563eb" stroke="#1e3a8a" strokeWidth={1.6} />
          <rect x={-42} y={-27} width={84} height={22} rx={3} fill="#e0f2fe" />
          {/* Tiny ice crystal / AC unit accent */}
          <rect x={22} y={-20} width={14} height={10} rx={2} fill="#ffffff" stroke="#0284c7" strokeWidth={1} />
          <MiniTree x={-50} y={24} r={7.5} />
          <MiniTree x={50} y={-22} r={7.5} tone="lime" />
        </g>
      );

    /* 20. Kho Văn Phòng (Tall right column) — Multi-story vertical steel & glass tower */
    case 'office':
    default:
      return (
        <g>
          <PlazaBase w={w} h={h} grass="#58c72d" />
          {/* Tall slate-blue/silver concrete perimeter courtyard */}
          <rect x={-38} y={-106} width={76} height={212} rx={7} fill="#94a3b8" stroke="#1e293b" strokeWidth={1.5} />
          {/* Left steel & glass vertical facade */}
          <rect x={-35} y={-102} width={22} height={204} rx={3} fill="#334155" stroke="#0f172a" strokeWidth={1.2} />
          {[-90, -68, -46, -24, -2, 20, 42, 64, 82].map((wy) => (
            <rect key={wy} x={-31} y={wy} width={14} height={14} rx={1.5} fill="#7dd3fc" stroke="#1e3a8a" strokeWidth={0.9} opacity={0.88} />
          ))}
          {/* Right stacked white concrete office/warehouse decks */}
          <rect x={-11} y={-102} width={45} height={204} rx={3} fill="#e2e8f0" stroke="#1e293b" strokeWidth={1.3} />
          {[-96, -64, -32, 0, 32, 64].map((fy, i) => (
            <g key={fy}>
              <rect
                x={-8}
                y={fy}
                width={39}
                height={26}
                rx={2.5}
                fill={i % 2 === 0 ? '#f8fafc' : '#dbeafe'}
                stroke="#475569"
                strokeWidth={1.1}
              />
              {/* Cargo shelves & colorful office blocks inside each floor */}
              <rect x={-4} y={fy + 5} width={13} height={15} rx={1.5} fill={i % 2 === 0 ? '#3b82f6' : '#f59e0b'} stroke="#1e293b" strokeWidth={0.8} />
              <rect x={12} y={fy + 6} width={15} height={13} rx={1.5} fill={i % 3 === 0 ? '#f97316' : '#0ea5e9'} stroke="#1e293b" strokeWidth={0.8} />
              <line x1={-10} y1={fy + 28} x2={33} y2={fy + 28} stroke="#64748b" strokeWidth={1.4} />
            </g>
          ))}
          {/* Corner greenery along the tower sidewalk */}
          <MiniTree x={-36} y={-104} r={6.5} />
          <MiniTree x={36} y={-102} r={6.5} tone="lime" />
          <MiniTree x={-36} y={102} r={6.5} tone="lime" />
          <MiniTree x={36} y={100} r={6.5} />
        </g>
      );
  }
}

export function ShopIslandArt({
  blueprint,
  shop,
  isTiebreakerShop,
  isInteractive,
  isHovered,
}: ShopIslandArtProps) {
  const w = blueprint.islandW ?? 108;
  const h = blueprint.islandH ?? 90;
  const hw = w / 2;
  const hh = h / 2;

  // Uniform crate size across all shops
  const crateSize = 20;
  const getCratePositions = (): { x: number; y: number }[] => {
    if (shop.crates <= 0) return [];
    if (w <= 56) {
      return shop.crates >= 3
        ? [
            { x: -2, y: -32 },
            { x: 2, y: -4 },
            { x: -2, y: 22 },
          ]
        : shop.crates === 2
          ? [
              { x: -2, y: -24 },
              { x: 2, y: 6 },
            ]
          : [{ x: 0, y: -10 }];
    }
    if (blueprint.theme === 'office') {
      return shop.crates >= 3
        ? [
            { x: 10, y: -34 },
            { x: 12, y: -2 },
            { x: 10, y: 28 },
          ]
        : shop.crates === 2
          ? [
              { x: 10, y: -26 },
              { x: 11, y: 12 },
            ]
          : [{ x: 11, y: -8 }];
    }
    if (blueprint.theme === 'factory') {
      return shop.crates >= 3
        ? [
            { x: -16, y: -12 },
            { x: 16, y: -20 },
            { x: 18, y: 6 },
          ]
        : shop.crates === 2
          ? [
              { x: 18, y: -26 },
              { x: 18, y: -2 },
            ]
          : [{ x: 18, y: -16 }];
    }
    if (blueprint.theme === 'mall') {
      return shop.crates >= 3
        ? [
            { x: -11, y: -24 },
            { x: 11, y: -22 },
            { x: 0, y: -42 },
          ]
        : shop.crates === 2
          ? [
              { x: -11, y: -32 },
              { x: 11, y: -28 },
            ]
          : [{ x: 0, y: -32 }];
    }
    if (blueprint.theme === 'chicken') {
      return shop.crates >= 3
        ? [
            { x: -10, y: -22 },
            { x: 10, y: -20 },
            { x: 0, y: -36 },
          ]
        : shop.crates === 2
          ? [
              { x: -10, y: -28 },
              { x: 10, y: -24 },
            ]
          : [{ x: 0, y: -26 }];
    }
    if (blueprint.theme === 'whale') {
      return shop.crates >= 1
        ? [
            { x: 0, y: -24 },
            ...(shop.crates >= 2 ? [{ x: -14, y: -10 }] : []),
            ...(shop.crates >= 3 ? [{ x: 14, y: -10 }] : []),
          ]
        : [];
    }
    if (blueprint.theme === 'park') {
      return shop.crates >= 1
        ? [
            { x: 0, y: -2 },
            ...(shop.crates >= 2 ? [{ x: -12, y: -22 }] : []),
            ...(shop.crates >= 3 ? [{ x: 12, y: -22 }] : []),
          ]
        : [];
    }
    if (blueprint.theme === 'cafe') {
      return shop.crates >= 1
        ? [
            { x: 0, y: -29 },
            ...(shop.crates >= 2 ? [{ x: -18, y: -24 }] : []),
            ...(shop.crates >= 3 ? [{ x: 18, y: -24 }] : []),
          ]
        : [];
    }
    // Standard roof placement for remaining shops
    return shop.crates >= 3
      ? [
          { x: -12, y: -16 },
          { x: 11, y: -14 },
          { x: -1, y: -30 },
        ]
      : shop.crates === 2
        ? [
            { x: -12, y: -18 },
            { x: 12, y: -22 },
          ]
        : [{ x: 1, y: -18 }];
  };
  const cratePositions = getCratePositions();

  return (
    <g>
      {/* Crisp grounded board drop shadow */}
      <rect
        x={-hw - 3}
        y={-hh + 2.5}
        width={w + 6}
        height={h + 4}
        rx={19}
        fill="#090d14"
        opacity={0.42}
      />
      {/* Clean outer interactive / tiebreaker / shield frame */}
      <rect
        x={-hw - 3}
        y={-hh - 3}
        width={w + 6}
        height={h + 6}
        rx={18}
        fill={isTiebreakerShop ? '#fef08a' : '#f8fafc'}
        stroke={
          isHovered || isInteractive
            ? '#facc15'
            : shop.destroyed
              ? '#0f172a'
              : shop.protectedOnce
                ? '#0284c7'
                : '#111827'
        }
        strokeWidth={isHovered || isInteractive ? 4.4 : 2.3}
      />

      {/* Base themed miniature building island */}
      {shop.destroyed ? (
        <g>
          <rect x={-hw + 2} y={-hh + 2} width={w - 4} height={h - 4} rx={14} fill="#334155" stroke="#0f172a" strokeWidth={1.6} />
          <circle cx={0} cy={0} r={Math.min(hw, hh) - 10} fill="#1e293b" stroke="#0f172a" strokeWidth={2} />
          <line x1={-20} y1={-20} x2={20} y2={20} stroke="#ef4444" strokeWidth={7} strokeLinecap="round" />
          <line x1={20} y1={-20} x2={-20} y2={20} stroke="#ef4444" strokeWidth={7} strokeLinecap="round" />
        </g>
      ) : (
        renderThemeDetail(blueprint.theme, w, h)
      )}

      {/* Bold glossy 3D Orange Supply Crate Blocks perched right on the shop roof! */}
      {!shop.destroyed && cratePositions.map((pt, i) => (
        <OrangeCrateBlock key={i} x={pt.x} y={pt.y} size={crateSize} />
      ))}

      {/* Bottom crisp compact Shop name ribbon */}
      <g transform={`translate(0, ${hh - 5})`}>
        <rect
          x={-Math.min(hw - 3, 46)}
          y={-7.5}
          width={Math.min(w - 6, 92)}
          height={15}
          rx={5}
          fill={shop.destroyed ? '#0f172a' : 'rgba(15,23,42,0.92)'}
          stroke={shop.destroyed ? '#ef4444' : '#ffffff'}
          strokeWidth={1.2}
        />
        <text
          y={0.6}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={w <= 56 ? 5.8 : w <= 92 ? 7.1 : 7.9}
          fontWeight={800}
          fill={shop.destroyed ? '#fca5a5' : '#fef08a'}
          letterSpacing={0.15}
        >
          {blueprint.shortName}
        </text>
      </g>

      {/* Iconic crisp crate count badge (×1 / ×2 / ×3 / HẾT) */}
      {!shop.destroyed && (
        <g transform={`translate(${hw - 8}, ${-hh + 8})`}>
          <circle
            r={11.2}
            fill={shop.crates > 0 ? '#fff7ed' : '#e2e8f0'}
            stroke={shop.crates > 0 ? '#c2410c' : '#475569'}
            strokeWidth={2.2}
          />
          <circle r={12.6} fill="none" stroke="#ffffff" strokeWidth={1.2} />
          <text
            y={0.8}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={shop.crates > 0 ? 9.6 : 6.1}
            fontWeight={900}
            fill={shop.crates > 0 ? '#9a3412' : '#334155'}
          >
            {shop.crates > 0 ? `×${shop.crates}` : 'HẾT'}
          </text>
        </g>
      )}

      {/* Shield dome badge */}
      {!shop.destroyed && shop.protectedOnce && (
        <g transform={`translate(${-hw + 11}, ${-hh + 11})`}>
          <circle r={10} fill="#0ea5e9" stroke="#ffffff" strokeWidth={2.2} />
          <path d="M 0 -4.8 L 3.8 -2.8 V 1 C 3.8 3.4 2 4.8 0 5.8 C -2 4.8 -3.8 3.4 -3.8 1 V -2.8 Z" fill="#ffffff" />
        </g>
      )}
    </g>
  );
}
