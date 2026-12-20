import { ZODIAC_MAP } from '../data/zodiacs';
import { BaseZodiacSign, PlayerState } from '../types/game';

interface ZodiacPawnProps {
  player: PlayerState;
  scale?: number;
  isCurrentTurn?: boolean;
  isHopping?: boolean;
  isTargetable?: boolean;
  isSelected?: boolean;
  hasShield?: boolean;
}

interface PaletteSpec {
  hair: string;
  hairShade: string;
  outfit: string;
  outfitShade: string;
  accent: string;
  shoe: string;
}

const BASE_SIGN_STYLE: Record<BaseZodiacSign, PaletteSpec> = {
  bach_duong: { hair: '#ef4444', hairShade: '#991b1b', outfit: '#fee2e2', outfitShade: '#fca5a5', accent: '#fbbf24', shoe: '#b91c1c' },
  kim_nguu: { hair: '#713f12', hairShade: '#422006', outfit: '#16a34a', outfitShade: '#166534', accent: '#bef264', shoe: '#78350f' },
  song_tu: { hair: '#f59e0b', hairShade: '#b45309', outfit: '#fef3c7', outfitShade: '#fcd34d', accent: '#38bdf8', shoe: '#d97706' },
  cu_giai: { hair: '#0891b2', hairShade: '#155e75', outfit: '#cffafe', outfitShade: '#67e8f9', accent: '#f472b6', shoe: '#0e7490' },
  su_tu: { hair: '#f97316', hairShade: '#c2410c', outfit: '#ffedd5', outfitShade: '#fdba74', accent: '#facc15', shoe: '#9a3412' },
  xu_nu: { hair: '#059669', hairShade: '#065f46', outfit: '#ecfdf5', outfitShade: '#6ee7b7', accent: '#f9a8d4', shoe: '#047857' },
  thien_binh: { hair: '#ec4899', hairShade: '#9d174d', outfit: '#fdf2f8', outfitShade: '#f9a8d4', accent: '#fde047', shoe: '#be185d' },
  thien_yet: { hair: '#581c87', hairShade: '#3b0764', outfit: '#6d28d9', outfitShade: '#4c1d95', accent: '#e879f9', shoe: '#1e1b4b' },
  nhan_ma: { hair: '#be123c', hairShade: '#881337', outfit: '#e11d48', outfitShade: '#9f1239', accent: '#fde68a', shoe: '#450a0a' },
  ma_ket: { hair: '#334155', hairShade: '#0f172a', outfit: '#e2e8f0', outfitShade: '#94a3b8', accent: '#38bdf8', shoe: '#1e293b' },
  bao_binh: { hair: '#0284c7', hairShade: '#075985', outfit: '#e0f2fe', outfitShade: '#7dd3fc', accent: '#22d3ee', shoe: '#0369a1' },
  song_ngu: { hair: '#6366f1', hairShade: '#3730a3', outfit: '#e0e7ff', outfitShade: '#a5b4fc', accent: '#f472b6', shoe: '#4338ca' },
};

/**
 * Nhân vật quân cờ 3D-shaded SVG phong cách hoạt hình học đường – cung hoàng đạo vũ trụ.
 * Tọa độ chuẩn: chân đứng tại (0, 0), đỉnh đầu khoảng y = -44.
 */
export function ZodiacPawn({
  player,
  scale = 1,
  isCurrentTurn = false,
  isHopping = false,
  isTargetable = false,
  isSelected = false,
  hasShield = false,
}: ZodiacPawnProps) {
  const zodiac = ZODIAC_MAP[player.zodiacId];
  const baseSign = zodiac.baseSign;
  const isFemale = zodiac.gender === 'FEMALE';
  const baseSt = BASE_SIGN_STYLE[baseSign];
  const st: PaletteSpec = isFemale
    ? { ...baseSt, accent: '#f472b6' }
    : baseSt;
  const uid = `zp_${player.id.replace(/[^a-zA-Z0-9_]/g, '')}`;

  const renderBackFeature = () => {
    switch (baseSign) {
      case 'su_tu':
        // Bờm sư tử xù sau đầu + áo choàng đỏ vàng
        return (
          <g>
            <path d="M -11 -16 L -16 -3 L 0 -1 L 16 -3 L 11 -16 Z" fill="#dc2626" stroke="#161936" strokeWidth={1.5} />
            <circle cx={0} cy={-30} r={14.5} fill={st.hair} stroke="#161936" strokeWidth={1.6} />
          </g>
        );
      case 'thien_yet':
        // Đuôi thiên yết uốn cong phía sau
        return (
          <path
            d="M 8 -10 Q 20 -13 19 -25 Q 19 -33 13 -32"
            fill="none"
            stroke="#7c3aed"
            strokeWidth={4.2}
            strokeLinecap="round"
          />
        );
      case 'nhan_ma':
        // Cung tên đeo sau lưng + đuôi ngựa năng động
        return (
          <g>
            <path d="M -14 -24 Q -22 -14 -14 -3" fill="none" stroke="#92400e" strokeWidth={2.6} />
            <line x1={-14} y1={-24} x2={-14} y2={-3} stroke="#fde68a" strokeWidth={1} />
            <path d="M 8 -34 Q 18 -33 17 -20 Q 12 -22 10 -26 Z" fill={st.hair} stroke="#161936" strokeWidth={1.4} />
          </g>
        );
      case 'xu_nu':
        // Tóc dài tết bím sau vai
        return (
          <g>
            <path d="M -11 -26 Q -14 -12 -10 -7 L -5 -9 Q -8 -18 -7 -26 Z" fill={st.hairShade} stroke="#161936" strokeWidth={1.3} />
            <path d="M 11 -26 Q 14 -12 10 -7 L 5 -9 Q 8 -18 7 -26 Z" fill={st.hairShade} stroke="#161936" strokeWidth={1.3} />
          </g>
        );
      case 'song_tu':
        // Tóc hai chùm twin-tail
        return (
          <g>
            <path d="M -10 -31 Q -20 -30 -18 -18 Q -13 -19 -11 -26 Z" fill={st.hair} stroke="#161936" strokeWidth={1.4} />
            <path d="M 10 -31 Q 20 -30 18 -18 Q 13 -19 11 -26 Z" fill={st.hair} stroke="#161936" strokeWidth={1.4} />
          </g>
        );
      case 'cu_giai':
        // Áo choàng vỏ sò pastel
        return (
          <path d="M -11 -16 Q 0 -19 11 -16 L 14 -5 Q 0 -2 -14 -5 Z" fill="#a5f3fc" stroke="#0e7490" strokeWidth={1.4} />
        );
      case 'song_ngu':
        // Tóc sóng bồng bềnh + vây nhỏ bên hông
        return (
          <g>
            <path d="M -12 -30 Q -18 -20 -13 -9 Q -7 -13 -8 -24 Z" fill={st.hair} stroke="#161936" strokeWidth={1.3} />
            <path d="M 12 -30 Q 18 -20 13 -9 Q 7 -13 8 -24 Z" fill={st.hair} stroke="#161936" strokeWidth={1.3} />
          </g>
        );
      default:
        return null;
    }
  };

  const renderHeadgear = () => {
    switch (baseSign) {
      case 'bach_duong':
        // Sừng cừu vàng xoắn + tóc lửa nhọn
        return (
          <g>
            <path d="M -10 -38 Q -17 -45 -10 -46 Q -6 -45 -7 -40" fill="none" stroke="#facc15" strokeWidth={4} strokeLinecap="round" />
            <path d="M 10 -38 Q 17 -45 10 -46 Q 6 -45 7 -40" fill="none" stroke="#facc15" strokeWidth={4} strokeLinecap="round" />
            <path d="M -11 -32 Q -10 -42 0 -41 Q 10 -42 11 -32 Q 6 -36 0 -33 Q -6 -36 -11 -32 Z" fill={st.hair} stroke="#161936" strokeWidth={1.4} />
          </g>
        );
      case 'kim_nguu':
        // Sừng bò sữa ngắn + lá non
        return (
          <g>
            <path d="M -9 -37 Q -15 -43 -11 -45 L -6 -39 Z" fill="#fef3c7" stroke="#78350f" strokeWidth={1.3} />
            <path d="M 9 -37 Q 15 -43 11 -45 L 6 -39 Z" fill="#fef3c7" stroke="#78350f" strokeWidth={1.3} />
            <path d="M -12 -30 Q -12 -41 0 -40 Q 12 -41 12 -30 Q 6 -34 -2 -32 Q -7 -34 -12 -30 Z" fill={st.hair} stroke="#161936" strokeWidth={1.4} />
            <path d="M 0 -40 Q 5 -47 8 -43 Q 4 -40 0 -40 Z" fill="#4ade80" stroke="#166534" strokeWidth={1} />
          </g>
        );
      case 'song_tu':
        // Tóc mái + 2 kẹp sao đôi lấp lánh
        return (
          <g>
            <path d="M -11 -30 Q -11 -41 0 -40 Q 11 -41 11 -30 Q 4 -34 0 -31 Q -5 -34 -11 -30 Z" fill={st.hair} stroke="#161936" strokeWidth={1.4} />
            <circle cx={-8} cy={-38} r={3.2} fill="#38bdf8" stroke="#ffffff" strokeWidth={1.1} />
            <circle cx={8} cy={-38} r={3.2} fill="#fbbf24" stroke="#ffffff" strokeWidth={1.1} />
          </g>
        );
      case 'cu_giai':
        // Băng đô càng cua dễ thương
        return (
          <g>
            <path d="M -12 -30 Q -10 -41 0 -40 Q 10 -41 12 -30 Q 5 -34 0 -32 Q -5 -34 -12 -30 Z" fill={st.hair} stroke="#161936" strokeWidth={1.4} />
            <path d="M -8 -39 Q -13 -46 -7 -46 Q -5 -43 -7 -41" fill="#fb7185" stroke="#881337" strokeWidth={1.1} />
            <path d="M 8 -39 Q 13 -46 7 -46 Q 5 -43 7 -41" fill="#fb7185" stroke="#881337" strokeWidth={1.1} />
          </g>
        );
      case 'su_tu':
        // Vương miện hoàng gia nhỏ trên bờm
        return (
          <g>
            <path d="M -11 -30 Q -6 -36 0 -32 Q 6 -36 11 -30" fill={st.hair} stroke="#161936" strokeWidth={1.4} />
            <polygon points="-7,-38 -5,-46 0,-41 5,-46 7,-38" fill="#facc15" stroke="#92400e" strokeWidth={1.3} strokeLinejoin="round" />
          </g>
        );
      case 'xu_nu':
        // Vòng nguyệt quế hoa hồng pastel
        return (
          <g>
            <path d="M -11 -30 Q -11 -41 0 -40 Q 11 -41 11 -30 Q 5 -35 0 -32 Q -5 -35 -11 -30 Z" fill={st.hair} stroke="#161936" strokeWidth={1.4} />
            <circle cx={-6} cy={-38} r={2.6} fill="#f9a8d4" stroke="#9d174d" strokeWidth={0.9} />
            <circle cx={0} cy={-40} r={3} fill="#fef08a" stroke="#ca8a04" strokeWidth={0.9} />
            <circle cx={6} cy={-38} r={2.6} fill="#f9a8d4" stroke="#9d174d" strokeWidth={0.9} />
          </g>
        );
      case 'thien_binh':
        // Băng đô cánh vàng thiên thần cân bằng
        return (
          <g>
            <path d="M -11 -30 Q -10 -41 0 -40 Q 10 -41 11 -30 Q 6 -35 -2 -32 Q -7 -34 -11 -30 Z" fill={st.hair} stroke="#161936" strokeWidth={1.4} />
            <path d="M -10 -37 L -17 -42 L -13 -35 Z" fill="#fde047" stroke="#b45309" strokeWidth={1} />
            <path d="M 10 -37 L 17 -42 L 13 -35 Z" fill="#fde047" stroke="#b45309" strokeWidth={1} />
          </g>
        );
      case 'thien_yet':
        // Tóc mái sắc + ấn huy tím phát sáng
        return (
          <g>
            <path d="M -12 -29 L -11 -40 L -4 -42 L 0 -38 L 4 -42 L 11 -40 L 12 -29 L 6 -33 L 0 -29 L -6 -33 Z" fill={st.hair} stroke="#161936" strokeWidth={1.4} />
            <polygon points="0,-43 3,-38 0,-35 -3,-38" fill="#e879f9" stroke="#ffffff" strokeWidth={0.9} />
          </g>
        );
      case 'nhan_ma':
        // Mũ nồi cung thủ có lông vũ
        return (
          <g>
            <path d="M -11 -30 Q -10 -40 0 -39 Q 10 -40 11 -30 Q 6 -34 0 -32 Q -6 -34 -11 -30 Z" fill={st.hair} stroke="#161936" strokeWidth={1.4} />
            <ellipse cx={-1} cy={-39} rx={11} ry={4.2} fill="#881337" stroke="#161936" strokeWidth={1.3} transform="rotate(-10 -1 -39)" />
            <path d="M 6 -41 Q 15 -49 17 -43 Q 11 -41 6 -41 Z" fill="#fde047" stroke="#b45309" strokeWidth={0.9} />
          </g>
        );
      case 'ma_ket':
        // Sừng dê núi cong + kính cận học đường
        return (
          <g>
            <path d="M -8 -38 Q -12 -46 -17 -42" fill="none" stroke="#94a3b8" strokeWidth={3.4} strokeLinecap="round" />
            <path d="M 8 -38 Q 12 -46 17 -42" fill="none" stroke="#94a3b8" strokeWidth={3.4} strokeLinecap="round" />
            <path d="M -11 -31 Q -11 -41 0 -40 Q 11 -41 11 -31 Q 4 -35 -1 -32 Q -7 -34 -11 -31 Z" fill={st.hair} stroke="#161936" strokeWidth={1.4} />
            <circle cx={-4.2} cy={-27.5} r={3.4} fill="none" stroke="#1e293b" strokeWidth={1.2} />
            <circle cx={4.2} cy={-27.5} r={3.4} fill="none" stroke="#1e293b" strokeWidth={1.2} />
            <line x1={-0.8} y1={-27.5} x2={0.8} y2={-27.5} stroke="#1e293b" strokeWidth={1.2} />
          </g>
        );
      case 'bao_binh':
        // Kính phi công vũ trụ + vòng nước phát sáng
        return (
          <g>
            <ellipse cx={0} cy={-44} rx={9} ry={2.4} fill="none" stroke="#67e8f9" strokeWidth={2} />
            <path d="M -11 -30 Q -12 -41 0 -40 Q 12 -41 11 -30 Q 6 -34 0 -32 Q -6 -34 -11 -30 Z" fill={st.hair} stroke="#161936" strokeWidth={1.4} />
            <rect x={-9} y={-37} width={8} height={4.6} rx={2} fill="#38bdf8" stroke="#0c4a6e" strokeWidth={1.1} />
            <rect x={1} y={-37} width={8} height={4.6} rx={2} fill="#38bdf8" stroke="#0c4a6e" strokeWidth={1.1} />
          </g>
        );
      case 'song_ngu':
        // Tai vây cá nhỏ + vương miện bong bóng
        return (
          <g>
            <path d="M -11 -30 Q -10 -41 0 -40 Q 10 -41 11 -30 Q 5 -34 0 -32 Q -5 -34 -11 -30 Z" fill={st.hair} stroke="#161936" strokeWidth={1.4} />
            <path d="M -11 -29 L -17 -32 L -14 -24 Z" fill="#a5b4fc" stroke="#3730a3" strokeWidth={1.1} />
            <path d="M 11 -29 L 17 -32 L 14 -24 Z" fill="#a5b4fc" stroke="#3730a3" strokeWidth={1.1} />
            <circle cx={-5} cy={-41} r={2.2} fill="#bae6fd" stroke="#ffffff" strokeWidth={0.8} />
            <circle cx={0} cy={-43} r={2.8} fill="#e0f2fe" stroke="#ffffff" strokeWidth={0.8} />
            <circle cx={5} cy={-41} r={2.2} fill="#bae6fd" stroke="#ffffff" strokeWidth={0.8} />
          </g>
        );
    }
  };

  const renderAccessory = () => {
    switch (baseSign) {
      case 'bach_duong':
        return <path d="M -7 -17 Q 0 -13 7 -17 L 9 -11 Q 4 -10 2 -14 L -6 -13 Z" fill="#fbbf24" stroke="#92400e" strokeWidth={0.9} />;
      case 'su_tu':
        return <circle cx={0} cy={-12} r={2.8} fill="#facc15" stroke="#92400e" strokeWidth={0.9} />;
      case 'kim_nguu':
        return <rect x={-4.5} y={-13} width={9} height={6} rx={1.5} fill="#86efac" stroke="#166534" strokeWidth={0.9} />;
      default:
        // Cà vạt / nơ đồng phục học đường
        return <polygon points="0,-16 -3,-11 0,-8 3,-11" fill={st.accent} stroke="#161936" strokeWidth={0.9} />;
    }
  };

  return (
    <g transform={`scale(${scale})`}>
      <defs>
        <radialGradient id={`${uid}_skin`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#fff3e6" />
          <stop offset="100%" stopColor="#f5c6a5" />
        </radialGradient>
        <linearGradient id={`${uid}_body`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={st.outfit} />
          <stop offset="100%" stopColor={st.outfitShade} />
        </linearGradient>
        <radialGradient id={`${uid}_ring`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={player.pawnColor} stopOpacity="0.9" />
          <stop offset="100%" stopColor={player.pawnColor} stopOpacity="0.2" />
        </radialGradient>
      </defs>

      {/* Active Turn / Target / Selected base ring */}
      {(isCurrentTurn || isTargetable || isSelected) && (
        <ellipse
          cx={0}
          cy={1}
          rx={isSelected ? 22 : isCurrentTurn ? 20 : 18}
          ry={isSelected ? 9 : 8}
          fill={isSelected ? 'rgba(74,222,128,0.35)' : isTargetable ? 'rgba(56,189,248,0.28)' : 'rgba(250,204,21,0.28)'}
          stroke={isSelected ? '#4ade80' : isTargetable ? '#38bdf8' : '#facc15'}
          strokeWidth={isSelected ? 3.4 : 2.6}
          className={isSelected ? '' : 'animate-target-pulse'}
        />
      )}

      {/* Grounded 3D drop shadow */}
      <ellipse cx={0} cy={1.5} rx={12.5} ry={4.8} fill="#0b0e1e" opacity={0.48} />

      {/* Character body wrapper (idle breath or hopping step) */}
      <g className={isHopping ? 'animate-pawn-hop' : isCurrentTurn ? 'animate-pawn-idle' : undefined}>
        {/* Colored pedestal base rim matching player's chosen pawnColor */}
        <ellipse cx={0} cy={0} rx={10.5} ry={3.8} fill={player.pawnColor} stroke="#ffffff" strokeWidth={1.5} />

        {/* Back features (mane, braids, tail, bow, cape) */}
        {renderBackFeature()}

        {/* Legs & Shoes */}
        <rect x={-5.8} y={-7.5} width={4.2} height={6} rx={1.8} fill="#f8fafc" stroke="#161936" strokeWidth={1.1} />
        <rect x={1.6} y={-7.5} width={4.2} height={6} rx={1.8} fill="#f8fafc" stroke="#161936" strokeWidth={1.1} />
        <ellipse cx={-3.9} cy={-1.5} rx={3.6} ry={2.2} fill={st.shoe} stroke="#161936" strokeWidth={1.1} />
        <ellipse cx={3.9} cy={-1.5} rx={3.6} ry={2.2} fill={st.shoe} stroke="#161936" strokeWidth={1.1} />

        {/* Torso / School Uniform */}
        <path
          d="M -9 -16.5 L 9 -16.5 L 11 -5.5 Q 0 -3 -11 -5.5 Z"
          fill={`url(#${uid}_body)`}
          stroke="#161936"
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
        {/* Uniform waist trim in player pawnColor */}
        <rect x={-10} y={-7.8} width={20} height={2.4} rx={1} fill={player.pawnColor} />
        {/* School collar / accessory */}
        <path d="M -5.5 -16.5 L 0 -12.5 L 5.5 -16.5" fill="none" stroke="#161936" strokeWidth={1.2} />
        {renderAccessory()}

        {/* Arms + hands */}
        <path
          d="M -9 -15 Q -14 -12 -12.5 -7"
          fill="none"
          stroke={st.outfitShade}
          strokeWidth={4.2}
          strokeLinecap="round"
        />
        <path
          d="M 9 -15 Q 14 -12 12.5 -7"
          fill="none"
          stroke={st.outfitShade}
          strokeWidth={4.2}
          strokeLinecap="round"
        />
        <circle cx={-12.5} cy={-6.8} r={2.3} fill="#fcd7bd" stroke="#161936" strokeWidth={1} />
        <circle cx={12.5} cy={-6.8} r={2.3} fill="#fcd7bd" stroke="#161936" strokeWidth={1} />

        {/* Neck */}
        <rect x={-2.6} y={-19.5} width={5.2} height={4} fill="#f5c6a5" />

        {/* Chibi 3D Head */}
        <circle
          cx={0}
          cy={-28.5}
          r={11.8}
          fill={`url(#${uid}_skin)`}
          stroke="#161936"
          strokeWidth={1.7}
        />

        {/* Hairline / Headgear / Unique Horns / Crown / Wings */}
        {renderHeadgear()}

        {/* Rosy cheeks */}
        <ellipse cx={-6.5} cy={-24.2} rx={2.2} ry={1.2} fill="#fb7185" opacity={0.5} />
        <ellipse cx={6.5} cy={-24.2} rx={2.2} ry={1.2} fill="#fb7185" opacity={0.5} />

        {/* Expressive Eyes with specular white dot */}
        <ellipse cx={-4.1} cy={-27.5} rx={1.9} ry={2.5} fill="#1e1b4b" />
        <circle cx={-4.7} cy={-28.4} r={0.85} fill="#ffffff" />
        <ellipse cx={4.1} cy={-27.5} rx={1.9} ry={2.5} fill="#1e1b4b" />
        <circle cx={3.5} cy={-28.4} r={0.85} fill="#ffffff" />

        {/* Cheerful smile */}
        <path d="M -2.6 -22.5 Q 0 -20.2 2.6 -22.5" fill="none" stroke="#9f1239" strokeWidth={1.3} strokeLinecap="round" />

        {/* Subtle shield dome aura around character */}
        {hasShield && (
          <ellipse
            cx={0}
            cy={-20}
            rx={19}
            ry={24}
            fill="rgba(56,189,248,0.12)"
            stroke="#38bdf8"
            strokeWidth={2}
            strokeDasharray="5 3"
          />
        )}
      </g>
    </g>
  );
}
