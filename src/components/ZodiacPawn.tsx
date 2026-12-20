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
    ? { ...baseSt, accent: '#ec4899' }
    : baseSt;
  const uid = `zp_${player.id.replace(/[^a-zA-Z0-9_]/g, '')}`;
  const malePantsColor = '#1e293b';
  const malePantsShade = '#0f172a';
  const femaleBowColor = '#f43f5e';
  const femaleSkirtColor = baseSt.outfitShade;

  const renderBackFeature = () => {
    // Đuôi tóc / mái sau cho nhân vật Nữ (dài thướt tha phân biệt rõ với tóc ngắn Nam)
    const femaleLongHair = isFemale ? (
      <g>
        {baseSign === 'song_tu' ? (
          <>
            <path d="M -10 -31 Q -21 -29 -19 -14 Q -13 -15 -11 -25 Z" fill={st.hair} stroke="#161936" strokeWidth={1.3} />
            <path d="M 10 -31 Q 21 -29 19 -14 Q 13 -15 11 -25 Z" fill={st.hair} stroke="#161936" strokeWidth={1.3} />
            <circle cx={-11.5} cy={-29} r={2.2} fill={femaleBowColor} stroke="#161936" strokeWidth={0.8} />
            <circle cx={11.5} cy={-29} r={2.2} fill={femaleBowColor} stroke="#161936" strokeWidth={0.8} />
          </>
        ) : baseSign === 'xu_nu' ? (
          <>
            <path d="M -11 -26 Q -15 -12 -10 -5 L -5 -8 Q -8 -18 -7 -26 Z" fill={st.hairShade} stroke="#161936" strokeWidth={1.3} />
            <path d="M 11 -26 Q 15 -12 10 -5 L 5 -8 Q 8 -18 7 -26 Z" fill={st.hairShade} stroke="#161936" strokeWidth={1.3} />
            <circle cx={-8} cy={-7.5} r={1.8} fill="#f472b6" />
            <circle cx={8} cy={-7.5} r={1.8} fill="#f472b6" />
          </>
        ) : baseSign === 'nhan_ma' ? (
          <path d="M 8 -34 Q 19 -33 18 -14 Q 12 -16 10 -24 Z" fill={st.hair} stroke="#161936" strokeWidth={1.3} />
        ) : (
          <path
            d="M -13.2 -29 Q -16.5 -14 -12.5 -7.5 Q -6 -10 -4 -17 L 4 -17 Q 6 -10 12.5 -7.5 Q 16.5 -14 13.2 -29 Z"
            fill={st.hairShade}
            stroke="#161936"
            strokeWidth={1.3}
          />
        )}
      </g>
    ) : null;

    switch (baseSign) {
      case 'su_tu':
        // Bờm sư tử xù sau đầu + áo choàng đỏ vàng
        return (
          <g>
            {femaleLongHair}
            <path d="M -11 -16 L -16 -3 L 0 -1 L 16 -3 L 11 -16 Z" fill="#dc2626" stroke="#161936" strokeWidth={1.5} />
            <circle cx={0} cy={-30} r={isFemale ? 13.8 : 14.8} fill={st.hair} stroke="#161936" strokeWidth={1.6} />
          </g>
        );
      case 'thien_yet':
        // Đuôi thiên yết uốn cong phía sau
        return (
          <g>
            {femaleLongHair}
            <path
              d="M 8 -10 Q 20 -13 19 -25 Q 19 -33 13 -32"
              fill="none"
              stroke="#7c3aed"
              strokeWidth={4.2}
              strokeLinecap="round"
            />
          </g>
        );
      case 'nhan_ma':
        // Cung tên đeo sau lưng (chỉ Nữ có đuôi ngựa dài)
        return (
          <g>
            {femaleLongHair}
            <path d="M -14 -24 Q -22 -14 -14 -3" fill="none" stroke="#92400e" strokeWidth={2.6} />
            <line x1={-14} y1={-24} x2={-14} y2={-3} stroke="#fde68a" strokeWidth={1} />
          </g>
        );
      case 'cu_giai':
        // Áo choàng vỏ sò pastel
        return (
          <g>
            {femaleLongHair}
            <path d="M -11 -16 Q 0 -19 11 -16 L 14 -5 Q 0 -2 -14 -5 Z" fill="#a5f3fc" stroke="#0e7490" strokeWidth={1.4} />
          </g>
        );
      default:
        return femaleLongHair;
    }
  };

  const renderHeadgear = () => {
    // Tóc mái ngắn nhọn nhẹ cho Nam, tóc mái bo tròn + lọn hai bên cho Nữ
    const maleBangs = (
      <path
        d="M -11.6 -30 L -12 -36 Q -9 -42 0 -41.5 Q 9 -42 12 -36 L 11.6 -30 L 8.2 -34.5 L 4.6 -31 L 1 -35 L -3.5 -31 L -7.6 -34.5 Z"
        fill={st.hair}
        stroke="#161936"
        strokeWidth={1.35}
        strokeLinejoin="round"
      />
    );
    const femaleBangs = (
      <g>
        <path
          d="M -12.2 -29.5 Q -12.2 -41.5 0 -41 Q 12.2 -41.5 12.2 -29.5 Q 11.5 -21 9.5 -22 Q 10 -28 8.2 -32 Q 3.5 -35 0 -31.5 Q -3.5 -35 -8.2 -32 Q -10 -28 -9.5 -22 Q -11.5 -21 -12.2 -29.5 Z"
          fill={st.hair}
          stroke="#161936"
          strokeWidth={1.35}
        />
        {/* Nơ tóc nhỏ đặc trưng Nữ */}
        <g transform="translate(8.5, -36.5) rotate(18)">
          <path d="M 0 0 L -4.2 -2.6 L -4.2 2.6 Z" fill={femaleBowColor} stroke="#161936" strokeWidth={0.8} strokeLinejoin="round" />
          <path d="M 0 0 L 4.2 -2.6 L 4.2 2.6 Z" fill={femaleBowColor} stroke="#161936" strokeWidth={0.8} strokeLinejoin="round" />
          <circle cx={0} cy={0} r={1.2} fill="#fde047" stroke="#161936" strokeWidth={0.6} />
        </g>
      </g>
    );
    const hairLayer = isFemale ? femaleBangs : maleBangs;

    switch (baseSign) {
      case 'bach_duong':
        return (
          <g>
            <path d="M -10 -38 Q -17 -45 -10 -46 Q -6 -45 -7 -40" fill="none" stroke="#facc15" strokeWidth={4} strokeLinecap="round" />
            <path d="M 10 -38 Q 17 -45 10 -46 Q 6 -45 7 -40" fill="none" stroke="#facc15" strokeWidth={4} strokeLinecap="round" />
            {hairLayer}
          </g>
        );
      case 'kim_nguu':
        return (
          <g>
            <path d="M -9 -37 Q -15 -43 -11 -45 L -6 -39 Z" fill="#fef3c7" stroke="#78350f" strokeWidth={1.3} />
            <path d="M 9 -37 Q 15 -43 11 -45 L 6 -39 Z" fill="#fef3c7" stroke="#78350f" strokeWidth={1.3} />
            {hairLayer}
            <path d="M 0 -40 Q 5 -47 8 -43 Q 4 -40 0 -40 Z" fill="#4ade80" stroke="#166534" strokeWidth={1} />
          </g>
        );
      case 'song_tu':
        return (
          <g>
            {hairLayer}
            <circle cx={-8} cy={-38} r={3.1} fill="#38bdf8" stroke="#ffffff" strokeWidth={1.1} />
            <circle cx={8} cy={-38} r={3.1} fill="#fbbf24" stroke="#ffffff" strokeWidth={1.1} />
          </g>
        );
      case 'cu_giai':
        return (
          <g>
            {hairLayer}
            <path d="M -8 -39 Q -13 -46 -7 -46 Q -5 -43 -7 -41" fill="#fb7185" stroke="#881337" strokeWidth={1.1} />
            <path d="M 8 -39 Q 13 -46 7 -46 Q 5 -43 7 -41" fill="#fb7185" stroke="#881337" strokeWidth={1.1} />
          </g>
        );
      case 'su_tu':
        return (
          <g>
            {hairLayer}
            <polygon points="-7,-38 -5,-46 0,-41 5,-46 7,-38" fill="#facc15" stroke="#92400e" strokeWidth={1.3} strokeLinejoin="round" />
          </g>
        );
      case 'xu_nu':
        return (
          <g>
            {hairLayer}
            <circle cx={-6} cy={-39} r={2.5} fill="#f9a8d4" stroke="#9d174d" strokeWidth={0.9} />
            <circle cx={0} cy={-40.5} r={2.9} fill="#fef08a" stroke="#ca8a04" strokeWidth={0.9} />
            <circle cx={6} cy={-39} r={2.5} fill="#f9a8d4" stroke="#9d174d" strokeWidth={0.9} />
          </g>
        );
      case 'thien_binh':
        return (
          <g>
            {hairLayer}
            <path d="M -10 -37 L -17 -42 L -13 -35 Z" fill="#fde047" stroke="#b45309" strokeWidth={1} />
            <path d="M 10 -37 L 17 -42 L 13 -35 Z" fill="#fde047" stroke="#b45309" strokeWidth={1} />
          </g>
        );
      case 'thien_yet':
        return (
          <g>
            {hairLayer}
            <polygon points="0,-43 3,-38 0,-35 -3,-38" fill="#e879f9" stroke="#ffffff" strokeWidth={0.9} />
          </g>
        );
      case 'nhan_ma':
        return (
          <g>
            {hairLayer}
            <ellipse cx={-1} cy={-39.5} rx={11} ry={4.1} fill="#881337" stroke="#161936" strokeWidth={1.3} transform="rotate(-10 -1 -39.5)" />
            <path d="M 6 -41.5 Q 15 -49 17 -43 Q 11 -41.5 6 -41.5 Z" fill="#fde047" stroke="#b45309" strokeWidth={0.9} />
          </g>
        );
      case 'ma_ket':
        return (
          <g>
            <path d="M -8 -38 Q -12 -46 -17 -42" fill="none" stroke="#94a3b8" strokeWidth={3.4} strokeLinecap="round" />
            <path d="M 8 -38 Q 12 -46 17 -42" fill="none" stroke="#94a3b8" strokeWidth={3.4} strokeLinecap="round" />
            {hairLayer}
            <circle cx={-4.2} cy={-27.5} r={3.4} fill="none" stroke="#1e293b" strokeWidth={1.2} />
            <circle cx={4.2} cy={-27.5} r={3.4} fill="none" stroke="#1e293b" strokeWidth={1.2} />
            <line x1={-0.8} y1={-27.5} x2={0.8} y2={-27.5} stroke="#1e293b" strokeWidth={1.2} />
          </g>
        );
      case 'bao_binh':
        return (
          <g>
            <ellipse cx={0} cy={-44} rx={9} ry={2.4} fill="none" stroke="#67e8f9" strokeWidth={2} />
            {hairLayer}
            <rect x={-9} y={-37.5} width={8} height={4.4} rx={2} fill="#38bdf8" stroke="#0c4a6e" strokeWidth={1.1} />
            <rect x={1} y={-37.5} width={8} height={4.4} rx={2} fill="#38bdf8" stroke="#0c4a6e" strokeWidth={1.1} />
          </g>
        );
      case 'song_ngu':
        return (
          <g>
            {hairLayer}
            <path d="M -11 -29 L -17 -32 L -14 -24 Z" fill="#a5b4fc" stroke="#3730a3" strokeWidth={1.1} />
            <path d="M 11 -29 L 17 -32 L 14 -24 Z" fill="#a5b4fc" stroke="#3730a3" strokeWidth={1.1} />
            <circle cx={-5} cy={-41.5} r={2.2} fill="#bae6fd" stroke="#ffffff" strokeWidth={0.8} />
            <circle cx={0} cy={-43.5} r={2.8} fill="#e0f2fe" stroke="#ffffff" strokeWidth={0.8} />
            <circle cx={5} cy={-41.5} r={2.2} fill="#bae6fd" stroke="#ffffff" strokeWidth={0.8} />
          </g>
        );
    }
  };

  const renderAccessory = () => {
    if (isFemale) {
      // Nơ ruy-băng nữ sinh nổi bật trước cổ áo
      return (
        <g transform="translate(0, -14.2)">
          <path d="M 0 0 L -4.6 -2.4 L -4.1 2.2 Z" fill={femaleBowColor} stroke="#161936" strokeWidth={0.85} strokeLinejoin="round" />
          <path d="M 0 0 L 4.6 -2.4 L 4.1 2.2 Z" fill={femaleBowColor} stroke="#161936" strokeWidth={0.85} strokeLinejoin="round" />
          <path d="M -1.1 1.2 L -2.8 5 L -0.5 4.2 Z" fill={femaleBowColor} stroke="#161936" strokeWidth={0.65} />
          <path d="M 1.1 1.2 L 2.8 5 L 0.5 4.2 Z" fill={femaleBowColor} stroke="#161936" strokeWidth={0.65} />
          <circle cx={0} cy={0} r={1.3} fill="#fde047" stroke="#161936" strokeWidth={0.7} />
        </g>
      );
    }
    // Cà vạt nam sinh sắc nét
    return (
      <g>
        <polygon points="-2.2,-16.5 2.2,-16.5 1.4,-14 -1.4,-14" fill="#0284c7" stroke="#161936" strokeWidth={0.8} />
        <polygon points="-1.4,-14 1.4,-14 2.3,-9.2 0,-7.5 -2.3,-9.2" fill="#0ea5e9" stroke="#161936" strokeWidth={0.85} />
      </g>
    );
  };

  return (
    <g transform={`scale(${scale})`}>
      <defs>
        <radialGradient id={`${uid}_skin`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#fff3e6" />
          <stop offset="100%" stopColor="#f5c6a5" />
        </radialGradient>
        <linearGradient id={`${uid}_body`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={isFemale ? '#fffafb' : st.outfit} />
          <stop offset="100%" stopColor={isFemale ? '#fce7f3' : st.outfitShade} />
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

        {/* Back features (female long hair, mane, braids, tail, cape) */}
        {renderBackFeature()}

        {/* Legs & Shoes — distinct knee socks + Mary-Janes for Female, trousers + sneakers for Male */}
        {isFemale ? (
          <>
            <rect x={-5.6} y={-6.8} width={3.6} height={5.2} rx={1.5} fill="#ffffff" stroke="#161936" strokeWidth={1} />
            <rect x={2} y={-6.8} width={3.6} height={5.2} rx={1.5} fill="#ffffff" stroke="#161936" strokeWidth={1} />
            <ellipse cx={-3.9} cy={-1.5} rx={3.3} ry={2.1} fill={femaleBowColor} stroke="#161936" strokeWidth={1} />
            <ellipse cx={3.9} cy={-1.5} rx={3.3} ry={2.1} fill={femaleBowColor} stroke="#161936" strokeWidth={1} />
          </>
        ) : (
          <>
            <rect x={-6.8} y={-7.8} width={5.4} height={6.2} rx={1.5} fill={malePantsColor} stroke="#161936" strokeWidth={1.1} />
            <rect x={1.4} y={-7.8} width={5.4} height={6.2} rx={1.5} fill={malePantsColor} stroke="#161936" strokeWidth={1.1} />
            <ellipse cx={-4.1} cy={-1.5} rx={3.9} ry={2.3} fill={st.shoe} stroke="#161936" strokeWidth={1.1} />
            <ellipse cx={4.1} cy={-1.5} rx={3.9} ry={2.3} fill={st.shoe} stroke="#161936" strokeWidth={1.1} />
            <line x1={-7.2} y1={-1.2} x2={-1} y2={-1.2} stroke="#ffffff" strokeWidth={0.9} />
            <line x1={1} y1={-1.2} x2={7.2} y2={-1.2} stroke="#ffffff" strokeWidth={0.9} />
          </>
        )}

        {/* Torso / Distinct School Uniform (Pleated skirt for Female, Structured jacket + belt for Male) */}
        {isFemale ? (
          <>
            {/* White blouse upper */}
            <path
              d="M -8.4 -16.5 L 8.4 -16.5 L 8.2 -10.5 L -8.2 -10.5 Z"
              fill={`url(#${uid}_body)`}
              stroke="#161936"
              strokeWidth={1.5}
              strokeLinejoin="round"
            />
            {/* Flared pleated skirt */}
            <path
              d="M -8.2 -10.8 L 8.2 -10.8 L 13.4 -4.5 Q 0 -2 -13.4 -4.5 Z"
              fill={femaleSkirtColor}
              stroke="#161936"
              strokeWidth={1.5}
              strokeLinejoin="round"
            />
            {/* Pleat crease lines */}
            <line x1={-4.5} y1={-10.5} x2={-6.4} y2={-4.1} stroke="#161936" strokeWidth={0.9} opacity={0.65} />
            <line x1={0} y1={-10.5} x2={0} y2={-3.4} stroke="#161936" strokeWidth={0.9} opacity={0.65} />
            <line x1={4.5} y1={-10.5} x2={6.4} y2={-4.1} stroke="#161936" strokeWidth={0.9} opacity={0.65} />
            {/* Waist ribbon trim */}
            <rect x={-8.4} y={-11.2} width={16.8} height={2} rx={0.9} fill={player.pawnColor} />
            {/* Rounded sailor collar */}
            <path d="M -5.8 -16.5 Q 0 -11 5.8 -16.5" fill="#fbcfe8" stroke="#161936" strokeWidth={1.1} />
          </>
        ) : (
          <>
            {/* Broader structured jacket/shirt */}
            <path
              d="M -9.8 -16.8 L 9.8 -16.8 L 9.4 -6.6 L -9.4 -6.6 Z"
              fill={`url(#${uid}_body)`}
              stroke="#161936"
              strokeWidth={1.6}
              strokeLinejoin="round"
            />
            {/* Belt matching player pawnColor */}
            <rect x={-9.5} y={-8.4} width={19} height={2.3} rx={0.8} fill={malePantsShade} />
            <rect x={-2} y={-8.6} width={4} height={2.7} rx={0.6} fill="#facc15" stroke="#161936" strokeWidth={0.7} />
            {/* Crisp V-neck shirt collar */}
            <path d="M -5.8 -16.8 L 0 -12 L 5.8 -16.8" fill="#ffffff" stroke="#161936" strokeWidth={1.2} />
          </>
        )}
        {renderAccessory()}

        {/* Arms + hands */}
        <path
          d={isFemale ? 'M -8.4 -15 Q -13 -12 -11.8 -7.5' : 'M -9.8 -15.2 Q -14.8 -12 -13.2 -7'}
          fill="none"
          stroke={isFemale ? '#fbcfe8' : st.outfitShade}
          strokeWidth={isFemale ? 3.8 : 4.4}
          strokeLinecap="round"
        />
        <path
          d={isFemale ? 'M 8.4 -15 Q 13 -12 11.8 -7.5' : 'M 9.8 -15.2 Q 14.8 -12 13.2 -7'}
          fill="none"
          stroke={isFemale ? '#fbcfe8' : st.outfitShade}
          strokeWidth={isFemale ? 3.8 : 4.4}
          strokeLinecap="round"
        />
        <circle cx={isFemale ? -11.8 : -13.2} cy={isFemale ? -7.2 : -6.8} r={2.2} fill="#fcd7bd" stroke="#161936" strokeWidth={1} />
        <circle cx={isFemale ? 11.8 : 13.2} cy={isFemale ? -7.2 : -6.8} r={2.2} fill="#fcd7bd" stroke="#161936" strokeWidth={1} />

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

        {/* Rosy cheeks (softer/brighter for Female) */}
        <ellipse cx={-6.5} cy={-24.2} rx={isFemale ? 2.5 : 1.9} ry={isFemale ? 1.4 : 1} fill="#fb7185" opacity={isFemale ? 0.68 : 0.34} />
        <ellipse cx={6.5} cy={-24.2} rx={isFemale ? 2.5 : 1.9} ry={isFemale ? 1.4 : 1} fill="#fb7185" opacity={isFemale ? 0.68 : 0.34} />

        {/* Eyebrows — bold determined for Male, delicate curved for Female */}
        {isFemale ? (
          <>
            <path d="M -6.2 -31 Q -4.1 -32.2 -2.2 -31.1" fill="none" stroke={st.hairShade} strokeWidth={1} strokeLinecap="round" />
            <path d="M 2.2 -31.1 Q 4.1 -32.2 6.2 -31" fill="none" stroke={st.hairShade} strokeWidth={1} strokeLinecap="round" />
          </>
        ) : (
          <>
            <path d="M -6.5 -31.3 L -2.1 -30.5" fill="none" stroke={st.hairShade} strokeWidth={1.65} strokeLinecap="round" />
            <path d="M 6.5 -31.3 L 2.1 -30.5" fill="none" stroke={st.hairShade} strokeWidth={1.65} strokeLinecap="round" />
          </>
        )}

        {/* Expressive Eyes with specular dot (+ delicate eyelashes for Female) */}
        {isFemale && (
          <>
            <path d="M -5.8 -29.2 L -7.6 -30.4 M -5.1 -29.8 L -6.3 -31.2" stroke="#1e1b4b" strokeWidth={1.05} strokeLinecap="round" />
            <path d="M 5.8 -29.2 L 7.6 -30.4 M 5.1 -29.8 L 6.3 -31.2" stroke="#1e1b4b" strokeWidth={1.05} strokeLinecap="round" />
          </>
        )}
        <ellipse cx={-4.1} cy={-27.5} rx={isFemale ? 2 : 1.85} ry={isFemale ? 2.6 : 2.35} fill="#1e1b4b" />
        <circle cx={-4.7} cy={-28.4} r={0.9} fill="#ffffff" />
        <ellipse cx={4.1} cy={-27.5} rx={isFemale ? 2 : 1.85} ry={isFemale ? 2.6 : 2.35} fill="#1e1b4b" />
        <circle cx={3.5} cy={-28.4} r={0.9} fill="#ffffff" />

        {/* Cheerful smile */}
        <path
          d={isFemale ? 'M -2.5 -22.5 Q 0 -20.1 2.5 -22.5' : 'M -2.9 -22.3 Q 0 -20.6 2.9 -22.3'}
          fill="none"
          stroke={isFemale ? '#e11d48' : '#7c2d12'}
          strokeWidth={isFemale ? 1.3 : 1.4}
          strokeLinecap="round"
        />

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
