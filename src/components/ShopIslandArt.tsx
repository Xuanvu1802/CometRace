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
 * Minh họa 3D-block 1 thùng hàng màu cam giống y quân thùng tiếp tế trên bàn cờ thật.
 */
function OrangeCrateBlock({ x, y, size = 18 }: { x: number; y: number; size?: number }) {
  const h = size * 0.72;
  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Soft grounded shadow */}
      <ellipse cx={size * 0.1} cy={h * 0.62} rx={size * 0.62} ry={h * 0.28} fill="rgba(15,23,42,0.34)" />
      {/* Front bright tangerine face */}
      <rect
        x={-size / 2}
        y={-h * 0.16}
        width={size}
        height={h * 0.76}
        rx={2}
        fill="#f97316"
        stroke="#7c2d12"
        strokeWidth={1.2}
      />
      {/* Front subtle glossy bevel highlight */}
      <rect
        x={-size / 2 + 1.8}
        y={-h * 0.16 + 1.8}
        width={size - 3.6}
        height={h * 0.22}
        rx={1}
        fill="#fb923c"
        opacity={0.7}
      />
      {/* Top sunlit golden-orange face */}
      <path
        d={`M ${-size / 2} ${-h * 0.16} L ${-size * 0.24} ${-h * 0.64} L ${size * 0.76} ${-h * 0.64} L ${size / 2} ${-h * 0.16} Z`}
        fill="#fdba74"
        stroke="#7c2d12"
        strokeWidth={1.2}
        strokeLinejoin="round"
      />
      {/* Right deep shaded orange face */}
      <path
        d={`M ${size / 2} ${-h * 0.16} L ${size * 0.76} ${-h * 0.64} L ${size * 0.76} ${h * 0.12} L ${size / 2} ${h * 0.6} Z`}
        fill="#ea580c"
        stroke="#7c2d12"
        strokeWidth={1.2}
        strokeLinejoin="round"
      />
      {/* Crisp top specular streak */}
      <path
        d={`M ${-size * 0.18} ${-h * 0.48} L ${size * 0.56} ${-h * 0.48}`}
        stroke="#fff7ed"
        strokeWidth={1.5}
        strokeLinecap="round"
        opacity={0.85}
      />
    </g>
  );
}

/**
 * Chi tiết vẽ top-down đặc trưng cho từng cửa hàng trong 20 Shop trên bàn cờ thật.
 */
function renderThemeDetail(theme: string, w: number, h: number) {
  const hw = w / 2;
  const hh = h / 2;
  switch (theme) {
    case 'spice': // Đỏ rực lửa — Tiệm Gia Vị
      return (
        <g>
          <rect x={-hw + 7} y={-hh + 7} width={w - 14} height={h - 14} rx={12} fill="#dc2626" />
          <path d={`M ${-hw + 14} ${-hh + 28} L ${hw - 14} ${-hh + 28} L ${hw - 10} ${hh - 18} L ${-hw + 10} ${hh - 18} Z`} fill="#ef4444" stroke="#991b1b" strokeWidth={1.8} />
          <rect x={-32} y={-hh + 13} width={64} height={16} rx={4} fill="#fef2f2" stroke="#991b1b" strokeWidth={1.2} />
          <circle cx={-34} cy={-4} r={10} fill="#f97316" stroke="#7c2d12" strokeWidth={1.2} />
          <circle cx={0} cy={6} r={9} fill="#fde047" stroke="#854d0e" strokeWidth={1.2} />
          <circle cx={34} cy={-2} r={10} fill="#fb923c" stroke="#7c2d12" strokeWidth={1.2} />
          <circle cx={-26} cy={28} r={9} fill="#b91c1c" stroke="#fef2f2" strokeWidth={1.1} />
          <circle cx={28} cy={28} r={8.5} fill="#ea580c" stroke="#7c2d12" strokeWidth={1.1} />
        </g>
      );
    case 'sauce': // Vàng cam — Tiệm Sốt Cay
      return (
        <g>
          <rect x={-hw + 6} y={-hh + 6} width={w - 12} height={h - 12} rx={15} fill="#facc15" />
          <ellipse cx={0} cy={4} rx={Math.max(12, hw - 13)} ry={hh - 20} fill="#ea580c" stroke="#9a3412" strokeWidth={2} />
          <ellipse cx={0} cy={2} rx={Math.max(8, hw - 21)} ry={hh - 28} fill="#fb923c" />
          <circle cx={-hw * 0.42} cy={-16} r={6} fill="#dc2626" />
          <circle cx={hw * 0.42} cy={-14} r={5.5} fill="#f97316" />
          <circle cx={-hw * 0.46} cy={16} r={5} fill="#ef4444" />
          <circle cx={hw * 0.42} cy={16} r={6} fill="#dc2626" />
        </g>
      );
    case 'color': // Cầu vồng họa cụ — Sắc Màu & Bút
      return (
        <g>
          <rect x={-hw + 6} y={-hh + 6} width={w - 12} height={h - 12} rx={12} fill="#86efac" />
          <rect x={-hw + 10} y={-hh + 11} width={w - 20} height={h - 22} rx={7} fill="#f8fafc" stroke="#334155" strokeWidth={1.5} />
          {['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#a855f7'].map((col, idx) => {
            const innerW = w - 26;
            const slotW = innerW / 6;
            return (
              <rect
                key={col}
                x={-innerW / 2 + idx * slotW + 1.5}
                y={-hh + 17}
                width={slotW - 3}
                height={h - 34}
                rx={3}
                fill={col}
                stroke="rgba(0,0,0,0.22)"
                strokeWidth={1}
              />
            );
          })}
        </g>
      );
    case 'tech': // Xanh dương công nghệ — Điện Máy
      return (
        <g>
          <rect x={-hw + 6} y={-hh + 6} width={w - 12} height={h - 12} rx={12} fill="#1d4ed8" />
          <rect x={-hw + 11} y={-hh + 13} width={w - 22} height={h - 26} rx={7} fill="#38bdf8" stroke="#1e3a8a" strokeWidth={1.8} />
          {/* Top TV & speakers */}
          <rect x={-hw + 16} y={-hh + 22} width={w - 32} height={22} rx={4} fill="#0f172a" stroke="#e0f2fe" strokeWidth={1.2} />
          <rect x={-hw + 21} y={-hh + 26} width={w - 42} height={14} rx={2} fill="#38bdf8" opacity={0.45} />
          {/* Mid consoles & fridge */}
          <rect x={-hw + 16} y={-10} width={(w - 38) * 0.54} height={24} rx={3} fill="#0f172a" stroke="#e0f2fe" strokeWidth={1.1} />
          <rect x={4} y={-14} width={(w - 38) * 0.46} height={34} rx={4} fill="#e2e8f0" stroke="#1e3a8a" strokeWidth={1.1} />
          <circle cx={4 + (w - 38) * 0.23} cy={2} r={5.5} fill="#38bdf8" stroke="#1e3a8a" strokeWidth={1} />
          {/* Bottom gadgets shelf */}
          <rect x={-hw + 16} y={hh - 42} width={w - 32} height={20} rx={4} fill="#1e3a8a" opacity={0.35} />
          <circle cx={-16} cy={hh - 32} r={6} fill="#0f172a" stroke="#bae6fd" strokeWidth={1.1} />
          <circle cx={0} cy={hh - 32} r={6} fill="#0f172a" stroke="#bae6fd" strokeWidth={1.1} />
          <rect x={12} y={hh - 37} width={14} height={10} rx={2} fill="#fef08a" stroke="#1e3a8a" strokeWidth={1} />
        </g>
      );
    case 'veggie': // Xanh lá nông trại — Vườn Rau Củ
      return (
        <g>
          <rect x={-hw + 6} y={-hh + 6} width={w - 12} height={h - 12} rx={14} fill="#15803d" />
          <rect x={-hw + 13} y={-hh + 13} width={w - 26} height={h - 26} rx={8} fill="#84cc16" />
          <path d={`M ${-hw + 18} -22 h ${w - 36} M ${-hw + 18} -6 h ${w - 36} M ${-hw + 18} 10 h ${w - 36} M ${-hw + 18} 26 h ${w - 36}`} stroke="#3f6212" strokeWidth={4} strokeLinecap="round" />
          <circle cx={-30} cy={-26} r={8.5} fill="#4ade80" stroke="#14532d" strokeWidth={1.2} />
          <circle cx={28} cy={-22} r={8} fill="#fb923c" stroke="#9a3412" strokeWidth={1.2} />
          <circle cx={-24} cy={12} r={7.5} fill="#facc15" stroke="#854d0e" strokeWidth={1.2} />
          <circle cx={24} cy={18} r={8} fill="#22c55e" stroke="#14532d" strokeWidth={1.2} />
          <circle cx={-4} cy={28} r={6.5} fill="#f87171" stroke="#7f1d1d" strokeWidth={1.1} />
        </g>
      );
    case 'pool': // Hồ bơi xanh nước — Tiệm Nước & Hồ
      return (
        <g>
          <rect x={-hw + 6} y={-hh + 6} width={w - 12} height={h - 12} rx={14} fill="#fef3c7" stroke="#b45309" strokeWidth={1.5} />
          <rect x={-hw + 12} y={-hh + 12} width={w - 24} height={h - 24} rx={9} fill="#0ea5e9" stroke="#0369a1" strokeWidth={2} />
          <path d={`M ${-hw + 18} -12 Q -8 -22 8 -12 T ${hw - 18} -12`} fill="none" stroke="#e0f2fe" strokeWidth={2.3} strokeLinecap="round" opacity={0.8} />
          <path d={`M ${-hw + 17} 6 Q -9 -4 7 6 T ${hw - 17} 6`} fill="none" stroke="#bae6fd" strokeWidth={2.1} strokeLinecap="round" opacity={0.75} />
          <path d={`M ${-hw + 20} 22 Q -4 14 10 22 T ${hw - 20} 22`} fill="none" stroke="#e0f2fe" strokeWidth={1.9} strokeLinecap="round" opacity={0.65} />
          <circle cx={hw * 0.36} cy={-14} r={7.5} fill="none" stroke="#fb7185" strokeWidth={4} />
        </g>
      );
    case 'factory': // Tím xanh công nghiệp — Nhà Máy Bánh
      return (
        <g>
          <rect x={-hw + 6} y={-hh + 6} width={w - 12} height={h - 12} rx={12} fill="#818cf8" />
          <rect x={-hw + 12} y={-hh + 14} width={w * 0.56} height={h - 28} rx={6} fill="#cbd5e1" stroke="#312e81" strokeWidth={1.7} />
          {/* Two yellow conveyor lanes */}
          <rect x={-hw + 18} y={-hh + 22} width={18} height={h - 48} rx={4} fill="#fef08a" stroke="#a16207" strokeWidth={1.3} />
          <rect x={-hw + 42} y={-hh + 32} width={18} height={h - 58} rx={4} fill="#fde68a" stroke="#a16207" strokeWidth={1.3} />
          {/* Right silo tower */}
          <rect x={hw * 0.14} y={-hh + 15} width={hw * 0.66} height={h - 44} rx={7} fill="#6366f1" stroke="#1e1b4b" strokeWidth={1.6} />
          <circle cx={hw * 0.47} cy={-hh + 40} r={12} fill="#e0e7ff" stroke="#312e81" strokeWidth={1.4} />
          <circle cx={hw * 0.47} cy={4} r={10.5} fill="#a5b4fc" stroke="#1e1b4b" strokeWidth={1.4} />
          <circle cx={hw * 0.47} cy={hh - 46} r={9} fill="#94a3b8" stroke="#1e293b" strokeWidth={1.3} />
        </g>
      );
    case 'chicken': // Vàng nâu — Tiệm Gà Rán
      return (
        <g>
          <rect x={-hw + 6} y={-hh + 6} width={w - 12} height={h - 12} rx={14} fill="#84cc16" />
          <rect x={-hw + 14} y={-hh + 14} width={w - 28} height={h - 28} rx={9} fill="#fde68a" stroke="#78350f" strokeWidth={2} />
          <path d={`M ${-hw + 14} -14 H ${hw - 14}`} stroke="#b45309" strokeWidth={2} strokeDasharray="5 4" />
          <path d={`M ${-hw + 14} 22 H ${hw - 14}`} stroke="#b45309" strokeWidth={2} strokeDasharray="5 4" />
          <circle cx={-26} cy={-32} r={11} fill="#b45309" opacity={0.42} />
          <circle cx={24} cy={-26} r={9} fill="#ea580c" opacity={0.35} />
          <circle cx={-20} cy={4} r={10} fill="#d97706" opacity={0.35} />
          <circle cx={24} cy={38} r={11} fill="#ea580c" opacity={0.38} />
        </g>
      );
    case 'whale': // Xanh đại dương + cá voi — Thủy Cung Cá Voi
      return (
        <g>
          <rect x={-hw + 6} y={-hh + 6} width={w - 12} height={h - 12} rx={18} fill="#7dd3fc" />
          <ellipse cx={0} cy={0} rx={hw - 12} ry={hh - 12} fill="#0284c7" stroke="#0c4a6e" strokeWidth={2} />
          <ellipse cx={0} cy={0} rx={hw - 26} ry={hh - 28} fill="#0369a1" opacity={0.45} />
          {/* Cute large cartoon whale */}
          <ellipse cx={-6} cy={6} rx={36} ry={22} fill="#6366f1" stroke="#1e1b4b" strokeWidth={1.6} />
          <path d="M 26 6 Q 44 -10 52 -16 Q 46 6 52 22 Q 40 16 26 6 Z" fill="#6366f1" stroke="#1e1b4b" strokeWidth={1.4} />
          <circle cx={-26} cy={0} r={3.2} fill="#ffffff" />
          <path d="M -12 -14 Q -18 -30 -10 -38 M -10 -14 Q -4 -30 4 -34" fill="none" stroke="#e0f2fe" strokeWidth={2.8} strokeLinecap="round" />
          {/* Water ripples */}
          <path d="M -42 -48 Q -18 -56 8 -48" fill="none" stroke="#bae6fd" strokeWidth={2.4} strokeLinecap="round" opacity={0.65} />
          <path d="M -36 56 Q 0 66 36 54" fill="none" stroke="#bae6fd" strokeWidth={2.4} strokeLinecap="round" opacity={0.65} />
        </g>
      );
    case 'park': // Công viên xanh cầu vồng — Công Viên Kem
      return (
        <g>
          <rect x={-hw + 6} y={-hh + 6} width={w - 12} height={h - 12} rx={15} fill="#4ade80" stroke="#15803d" strokeWidth={1.6} />
          {/* Upper garden path & fountain */}
          <circle cx={0} cy={-36} r={14} fill="#7dd3fc" stroke="#0369a1" strokeWidth={1.8} />
          <circle cx={0} cy={-36} r={6} fill="#e0f2fe" />
          {/* Rainbow arch */}
          <path d="M -25 22 A 25 21 0 0 1 25 22" fill="none" stroke="#ef4444" strokeWidth={5} />
          <path d="M -19.5 22 A 19.5 16 0 0 1 19.5 22" fill="none" stroke="#facc15" strokeWidth={4.5} />
          <path d="M -14 22 A 14 11 0 0 1 14 22" fill="none" stroke="#3b82f6" strokeWidth={4.5} />
          {/* Corner trees */}
          <circle cx={-hw + 18} cy={-hh + 22} r={9.5} fill="#16a34a" />
          <circle cx={hw - 18} cy={-hh + 24} r={9} fill="#15803d" />
          <circle cx={-hw + 18} cy={hh - 28} r={9} fill="#15803d" />
          <circle cx={hw - 18} cy={hh - 28} r={9.5} fill="#16a34a" />
        </g>
      );
    case 'beauty': // Hồng pastel — Tiệm Mỹ Phẩm
      return (
        <g>
          <rect x={-hw + 6} y={-hh + 6} width={w - 12} height={h - 12} rx={14} fill="#f472b6" />
          <rect x={-hw + 13} y={-hh + 13} width={w - 26} height={h - 26} rx={8} fill="#fce7f3" stroke="#9d174d" strokeWidth={1.5} />
          <circle cx={-16} cy={-6} r={7.5} fill="#fb7185" />
          <circle cx={15} cy={-6} r={7.5} fill="#c084fc" />
          <rect x={-14} y={8} width={28} height={8} rx={4} fill="#db2777" />
        </g>
      );
    case 'bookshop': // Cam ấm & kệ sách — Tiệm Sách & Quà
      return (
        <g>
          <rect x={-hw + 6} y={-hh + 6} width={w - 12} height={h - 12} rx={13} fill="#ea580c" />
          <rect x={-hw + 12} y={-hh + 12} width={w - 24} height={h - 24} rx={7} fill="#ffedd5" stroke="#9a3412" strokeWidth={1.6} />
          {/* Roof awning stripes */}
          <path d={`M ${-hw + 12} ${-hh + 12} H ${hw - 12} V ${-hh + 22} H ${-hw + 12} Z`} fill="#fb923c" />
          {/* Book shelf rows */}
          {[-24, -13, -2, 9, 20].map((bx, i) => (
            <rect
              key={bx}
              x={bx}
              y={-6}
              width={8}
              height={22}
              rx={2}
              fill={['#2563eb', '#16a34a', '#e11d48', '#f59e0b', '#7c3aed'][i]}
              stroke="#451a03"
              strokeWidth={0.9}
            />
          ))}
          <rect x={-hw + 16} y={16} width={w - 32} height={4} rx={2} fill="#78350f" />
          {/* Gift box detail */}
          <rect x={-22} y={-hh + 25} width={12} height={10} rx={2} fill="#f43f5e" stroke="#881337" strokeWidth={0.9} />
          <rect x={10} y={-hh + 25} width={12} height={10} rx={2} fill="#38bdf8" stroke="#0c4a6e" strokeWidth={0.9} />
        </g>
      );
    case 'bistro': // Sân xanh bạc hà — Nhà Hàng Xanh
      return (
        <g>
          <rect x={-hw + 5} y={-hh + 6} width={w - 10} height={h - 12} rx={10} fill="#dc2626" />
          <rect x={-hw + 12} y={-hh + 13} width={w - 24} height={h - 26} rx={6} fill="#dcfce7" stroke="#166534" strokeWidth={1.4} />
          <rect x={-24} y={-20} width={22} height={16} rx={3} fill="#fde68a" stroke="#a16207" strokeWidth={1.1} />
          <rect x={6} y={-20} width={18} height={42} rx={3} fill="#bbf7d0" stroke="#15803d" strokeWidth={1.1} />
          <circle cx={-12} cy={12} r={8} fill="#86efac" stroke="#166534" strokeWidth={1.2} />
        </g>
      );
    case 'crystal': // Đá pha lê xanh tím — Động Pha Lê
      return (
        <g>
          <rect x={-hw + 4} y={-hh + 6} width={w - 8} height={h - 12} rx={10} fill="#1e3a8a" />
          <polygon points="0,-54 13,-24 8,6 -10,6 -14,-24" fill="#6366f1" stroke="#c7d2fe" strokeWidth={1.3} />
          <polygon points="-14,34 -3,2 7,34" fill="#38bdf8" stroke="#e0f2fe" strokeWidth={1.1} opacity={0.9} />
          <polygon points="-2,44 12,-2 15,44" fill="#818cf8" stroke="#e0f2fe" strokeWidth={1.1} opacity={0.9} />
        </g>
      );
    case 'mall': // Tòa tháp tròn vàng rực — Siêu Thị Vàng!
      return (
        <g>
          <rect x={-hw + 5} y={-hh + 6} width={w - 10} height={h - 12} rx={22} fill="#22c55e" />
          {/* Decorative top & bottom plaza beds */}
          <rect x={-hw + 16} y={-hh + 14} width={w - 32} height={14} rx={5} fill="#86efac" stroke="#15803d" strokeWidth={1.2} />
          <rect x={-hw + 16} y={hh - 34} width={w - 32} height={14} rx={5} fill="#86efac" stroke="#15803d" strokeWidth={1.2} />
          <circle cx={0} cy={0} r={Math.min(hw, hh) - 10} fill="#eab308" stroke="#854d0e" strokeWidth={2.2} />
          <circle cx={0} cy={0} r={Math.min(hw, hh) - 20} fill="#facc15" stroke="#a16207" strokeWidth={1.5} />
          <circle cx={0} cy={0} r={Math.min(hw, hh) - 31} fill="#fef08a" stroke="#ca8a04" strokeWidth={1.4} />
          <rect x={-26} y={-2} width={52} height={12} rx={3} fill="#b91c1c" />
        </g>
      );
    case 'tea': // Hồng cam ấm — Tiệm Trà Hồng
      return (
        <g>
          <rect x={-hw + 6} y={-hh + 6} width={w - 12} height={h - 12} rx={13} fill="#fb7185" />
          <rect x={-hw + 14} y={-hh + 13} width={w - 28} height={h - 26} rx={7} fill="#ffe4e6" stroke="#9f1239" strokeWidth={1.4} />
          <circle cx={-16} cy={-4} r={9} fill="#f43f5e" />
          <circle cx={14} cy={4} r={7.5} fill="#fb923c" />
        </g>
      );
    case 'cafe': // Đá xám ấm cúng — Quán Cà Phê Đá
      return (
        <g>
          <rect x={-hw + 6} y={-hh + 6} width={w - 12} height={h - 12} rx={14} fill="#57534e" />
          <rect x={-hw + 13} y={-hh + 13} width={w - 26} height={h - 26} rx={8} fill="#d6d3d1" stroke="#292524" strokeWidth={1.4} />
          <circle cx={-18} cy={-4} r={8.5} fill="#a8a29e" stroke="#44403c" strokeWidth={1.2} />
          <circle cx={18} cy={-4} r={8.5} fill="#a8a29e" stroke="#44403c" strokeWidth={1.2} />
          <circle cx={0} cy={12} r={8.5} fill="#78716c" stroke="#292524" strokeWidth={1.2} />
        </g>
      );
    case 'bakery': // Vàng bánh ngọt — Tiệm Bánh Ngọt
      return (
        <g>
          <rect x={-hw + 6} y={-hh + 6} width={w - 12} height={h - 12} rx={14} fill="#f59e0b" />
          <rect x={-hw + 14} y={-hh + 14} width={w - 28} height={h - 28} rx={8} fill="#fef3c7" stroke="#92400e" strokeWidth={1.5} />
          <ellipse cx={-14} cy={-2} rx={12} ry={8} fill="#d97706" stroke="#78350f" strokeWidth={1.2} />
          <ellipse cx={16} cy={4} rx={11} ry={7.5} fill="#fb923c" stroke="#78350f" strokeWidth={1.2} />
        </g>
      );
    case 'paper': // Xanh trời cuộn giấy trắng — Xưởng Giấy Cuộn
      return (
        <g>
          <rect x={-hw + 5} y={-hh + 6} width={w - 10} height={h - 12} rx={13} fill="#bae6fd" stroke="#0369a1" strokeWidth={1.6} />
          <circle cx={-16} cy={-12} r={11} fill="#ffffff" stroke="#64748b" strokeWidth={1.5} />
          <circle cx={-16} cy={-12} r={4} fill="#94a3b8" />
          <circle cx={16} cy={-10} r={10} fill="#f8fafc" stroke="#64748b" strokeWidth={1.5} />
          <circle cx={16} cy={-10} r={3.5} fill="#94a3b8" />
          <path d="M -22 14 Q 0 28 24 12" fill="none" stroke="#ffffff" strokeWidth={8} strokeLinecap="round" />
        </g>
      );
    case 'ice': // Băng tuyết trong xanh — Tiệm Băng Kính
      return (
        <g>
          <rect x={-hw + 5} y={-hh + 6} width={w - 10} height={h - 12} rx={14} fill="#38bdf8" />
          <circle cx={0} cy={-2} r={Math.min(hw, hh) - 14} fill="#e0f2fe" stroke="#0284c7" strokeWidth={2} />
          <path d="M -18 -8 L 0 -22 L 18 -6 L 10 14 L -14 14 Z" fill="#7dd3fc" stroke="#0369a1" strokeWidth={1.3} />
          <path d="M -8 -2 L 8 -2 M 0 -10 L 0 6" stroke="#ffffff" strokeWidth={2.2} strokeLinecap="round" />
        </g>
      );
    case 'office': // Xám đá đậm — Kho Văn Phòng
    default:
      return (
        <g>
          <rect x={-hw + 6} y={-hh + 6} width={w - 12} height={h - 12} rx={13} fill="#334155" />
          <rect x={-hw + 14} y={-hh + 14} width={w - 28} height={h - 28} rx={7} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.6} />
          {/* Multi-floor office shelving & desk rows filling the tall block */}
          {[-88, -56, -24, 8, 40, 72].map((ry, i) => (
            <g key={ry} transform={`translate(0, ${ry})`}>
              <rect
                x={-hw + 22}
                y={-9}
                width={w - 44}
                height={18}
                rx={3.5}
                fill={i % 2 === 0 ? '#f8fafc' : '#fef08a'}
                stroke={i % 2 === 0 ? '#1e293b' : '#713f12'}
                strokeWidth={1.2}
              />
              <rect x={-hw + 28} y={-4} width={18} height={8} rx={2} fill={i % 2 === 0 ? '#38bdf8' : '#fb923c'} opacity={0.75} />
              <rect x={6} y={-4} width={22} height={8} rx={2} fill={i % 2 === 0 ? '#64748b' : '#ca8a04'} opacity={0.65} />
            </g>
          ))}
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

  // Positions & chunky size for 1–3 visible orange supply crate blocks stacked boldly like the reference board
  const crateSize = w <= 56 ? 20 : shop.crates >= 3 ? 21 : shop.crates === 2 ? 23 : 26;
  const cratePositions =
    w <= 56
      ? shop.crates >= 3
        ? [
            { x: -3, y: -26 },
            { x: 3, y: -4 },
            { x: -2, y: 18 },
          ]
        : shop.crates === 2
          ? [
              { x: -3, y: -20 },
              { x: 3, y: 4 },
            ]
          : shop.crates === 1
            ? [{ x: 0, y: -8 }]
            : []
      : shop.crates >= 3
        ? [
            { x: -13, y: 0 },
            { x: 11, y: 2 },
            { x: -1, y: -19 },
          ]
        : shop.crates === 2
          ? [
              { x: -13, y: -2 },
              { x: 12, y: -13 },
            ]
          : shop.crates === 1
            ? [{ x: 0, y: -7 }]
            : [];

  return (
    <g>
      {/* Pure-vector grounded shadow (razor sharp at any resolution) */}
      <rect
        x={-hw - 6}
        y={-hh - 1.5}
        width={w + 12}
        height={h + 12}
        rx={21}
        fill="#090d14"
        opacity={0.44}
      />
      {/* Thick crisp white die-cut sticker outer halo matching reference board artwork */}
      <rect
        x={-hw - 6}
        y={-hh - 6}
        width={w + 12}
        height={h + 12}
        rx={21}
        fill={isTiebreakerShop ? '#fef08a' : '#ffffff'}
        stroke={
          isHovered || isInteractive
            ? '#facc15'
            : shop.destroyed
              ? '#0f172a'
              : shop.protectedOnce
                ? '#0284c7'
                : '#111827'
        }
        strokeWidth={isHovered || isInteractive ? 4.8 : 2.8}
      />
      {/* Inner crisp cartoon dark trim */}
      <rect
        x={-hw + 0.5}
        y={-hh + 0.5}
        width={w - 1}
        height={h - 1}
        rx={15}
        fill="none"
        stroke="#111827"
        strokeWidth={2.2}
      />

      {/* Base themed island artwork */}
      {shop.destroyed ? (
        <g>
          <rect x={-hw + 4} y={-hh + 4} width={w - 8} height={h - 8} rx={14} fill="#334155" />
          <circle cx={0} cy={0} r={Math.min(hw, hh) - 12} fill="#1e293b" stroke="#0f172a" strokeWidth={2} />
          <line x1={-20} y1={-20} x2={20} y2={20} stroke="#ef4444" strokeWidth={7} strokeLinecap="round" />
          <line x1={20} y1={-20} x2={-20} y2={20} stroke="#ef4444" strokeWidth={7} strokeLinecap="round" />
        </g>
      ) : (
        renderThemeDetail(blueprint.theme, w, h)
      )}

      {/* Subtle glossy corner highlight across the island */}
      {!shop.destroyed && (
        <rect
          x={-hw + 8}
          y={-hh + 7}
          width={w - 16}
          height={Math.min(18, h * 0.22)}
          rx={9}
          fill="#ffffff"
          opacity={0.14}
          pointerEvents="none"
        />
      )}

      {/* Bold glossy 3D Orange Supply Crate Blocks sitting right on the shop! */}
      {!shop.destroyed && cratePositions.map((pt, i) => (
        <OrangeCrateBlock key={i} x={pt.x} y={pt.y} size={crateSize} />
      ))}

      {/* Bottom crisp Shop name ribbon */}
      <g transform={`translate(0, ${hh - 8})`}>
        <rect
          x={-Math.min(hw - 2, 54)}
          y={-8.5}
          width={Math.min(w - 4, 108)}
          height={17}
          rx={5.5}
          fill={shop.destroyed ? '#0f172a' : 'rgba(15,23,42,0.94)'}
          stroke={shop.destroyed ? '#ef4444' : '#ffffff'}
          strokeWidth={1.4}
        />
        <text
          y={0.8}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={w <= 56 ? 6.2 : w <= 92 ? 7.6 : 8.6}
          fontWeight={800}
          fill={shop.destroyed ? '#fca5a5' : '#fef08a'}
          letterSpacing={0.15}
        >
          {blueprint.shortName}
        </text>
      </g>

      {/* Iconic small circular mini crate emblem perched on bottom-left rim */}
      {!shop.destroyed && w > 56 && (
        <g transform={`translate(${-hw + 8}, ${hh - 9})`}>
          <circle r={8.5} fill="#ffffff" stroke="#111827" strokeWidth={1.5} />
          <circle r={6} fill="#cbd5e1" opacity={0.6} />
          <rect x={-3.5} y={-2.5} width={7} height={5} rx={1} fill={shop.crates > 0 ? '#9a3412' : '#475569'} />
          <line x1={-3.5} y1={-0.2} x2={3.5} y2={-0.2} stroke="#fed7aa" strokeWidth={0.9} />
        </g>
      )}

      {/* Iconic crisp crate count badge (×1 / ×2 / ×3 / HẾT) */}
      {!shop.destroyed && (
        <g transform={`translate(${hw - 9}, ${-hh + 9})`}>
          <circle
            r={11.8}
            fill={shop.crates > 0 ? '#fff7ed' : '#e2e8f0'}
            stroke={shop.crates > 0 ? '#c2410c' : '#475569'}
            strokeWidth={2.3}
          />
          <circle r={13.2} fill="none" stroke="#ffffff" strokeWidth={1.3} />
          <text
            y={0.8}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={shop.crates > 0 ? 10 : 6.4}
            fontWeight={900}
            fill={shop.crates > 0 ? '#9a3412' : '#334155'}
          >
            {shop.crates > 0 ? `×${shop.crates}` : 'HẾT'}
          </text>
        </g>
      )}

      {/* Shield dome badge */}
      {!shop.destroyed && shop.protectedOnce && (
        <g transform={`translate(${-hw + 13}, ${-hh + 13})`}>
          <circle r={10.5} fill="#0ea5e9" stroke="#ffffff" strokeWidth={2.4} />
          <path d="M 0 -5 L 4 -3 V 1 C 4 3.5 2 5 0 6 C -2 5 -4 3.5 -4 1 V -3 Z" fill="#ffffff" />
        </g>
      )}
    </g>
  );
}
