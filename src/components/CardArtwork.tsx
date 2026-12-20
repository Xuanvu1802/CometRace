import React from 'react';
import { EquipmentCategory } from '../types/game';

interface CardArtworkProps {
  artKey?: string;
  category?: EquipmentCategory;
  value?: number;
  className?: string;
}

const DIE_PIPS: Record<number, Array<[number, number]>> = {
  1: [[60, 40]],
  2: [
    [49, 29],
    [71, 51],
  ],
  3: [
    [49, 29],
    [60, 40],
    [71, 51],
  ],
  4: [
    [49, 29],
    [71, 29],
    [49, 51],
    [71, 51],
  ],
  5: [
    [49, 29],
    [71, 29],
    [60, 40],
    [49, 51],
    [71, 51],
  ],
  6: [
    [49, 27],
    [71, 27],
    [49, 40],
    [71, 40],
    [49, 53],
    [71, 53],
  ],
};

const BG_BY_CATEGORY: Record<EquipmentCategory, [string, string, string]> = {
  DEFENSE: ['#e0f2fe', '#7dd3fc', '#0284c7'],
  ATTACK: ['#ffe4e6', '#fda4af', '#e11d48'],
  SUPPORT: ['#d1fae5', '#6ee7b7', '#059669'],
};

function renderDieArt(num: number) {
  const palettes: Record<number, [string, string, string]> = {
    1: ['#fef3c7', '#fbbf24', '#b45309'],
    2: ['#e0f2fe', '#38bdf8', '#0369a1'],
    3: ['#dcfce7', '#4ade80', '#15803d'],
    4: ['#f3e8ff', '#c084fc', '#7e22ce'],
    5: ['#ffedd5', '#fb923c', '#c2410c'],
    6: ['#ffe4e6', '#fb7185', '#be123c'],
  };
  const [light, mid, dark] = palettes[num] ?? palettes[1];
  const pips = DIE_PIPS[num] ?? DIE_PIPS[1];

  return (
    <g>
      <rect width="120" height="76" fill={light} />
      <circle cx="60" cy="40" r="34" fill={mid} opacity="0.28" />
      <path d="M18 14l4 8 8 1-6 6 2 8-8-4-7 4 2-8-6-6 8-1z" fill="#facc15" stroke="#1c1917" strokeWidth="1.5" opacity="0.85" />
      <path d="M100 18l3 5 5 1-4 4 1 5-5-3-5 3 1-5-4-4 5-1z" fill="#facc15" stroke="#1c1917" strokeWidth="1.4" opacity="0.85" />
      <path d="M14 58c8-10 20-16 32-18M106 58c-8-10-20-16-32-18" stroke={dark} strokeWidth="2" strokeDasharray="3 3" fill="none" opacity="0.55" />
      {/* Magical aura ring */}
      <ellipse cx="60" cy="64" rx="26" ry="6" fill={dark} opacity="0.22" />
      {/* 3D Die */}
      <rect x="37" y="17" width="46" height="46" rx="10" fill="#ffffff" stroke="#1c1917" strokeWidth="3" />
      <rect x="40" y="20" width="40" height="40" rx="8" fill={light} opacity="0.45" />
      <path d="M40 53 L80 53 Q80 60 73 60 L47 60 Q40 60 40 53Z" fill={mid} opacity="0.32" />
      {pips.map(([cx, cy], idx) => (
        <circle
          key={idx}
          cx={cx}
          cy={cy}
          r={num === 1 ? 6.5 : 4.2}
          fill={num === 1 || num === 6 ? '#dc2626' : dark}
          stroke="#1c1917"
          strokeWidth="1.5"
        />
      ))}
      {/* Magic badge */}
      <circle cx="96" cy="54" r="11" fill={dark} stroke="#1c1917" strokeWidth="2" />
      <text x="96" y="58.5" textAnchor="middle" fontSize="13" fontWeight="900" fill="#ffffff" fontFamily="system-ui, sans-serif">
        {num}
      </text>
      {/* Sparkles */}
      <circle cx="24" cy="40" r="3" fill="#fde047" stroke="#1c1917" strokeWidth="1" />
      <circle cx="104" cy="36" r="2.5" fill="#ffffff" stroke={dark} strokeWidth="1" />
    </g>
  );
}

export const CardArtwork: React.FC<CardArtworkProps> = ({
  artKey,
  category = 'SUPPORT',
  value,
  className = 'w-full h-full',
}) => {
  const [c1, c2, c3] = BG_BY_CATEGORY[category];

  const renderIllustration = () => {
    if (artKey?.startsWith('um_ba_la_')) {
      const n = Number(artKey.replace('um_ba_la_', '')) || value || 1;
      return renderDieArt(Math.min(6, Math.max(1, n)));
    }

    switch (artKey) {
      case 'tea_lac_quan':
        return (
          <g>
            <rect width="120" height="76" fill="#e0f2fe" />
            <circle cx="60" cy="38" r="32" fill="#bae6fd" />
            <path d="M0 58 Q30 48 60 58 T120 58 V76 H0Z" fill="#7dd3fc" />
            {/* Radiant sunbeam behind cup */}
            <circle cx="60" cy="34" r="20" fill="#fef08a" opacity="0.65" />
            {/* Steam */}
            <path d="M50 22 C46 16 54 12 50 7" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" fill="none" />
            <path d="M60 20 C56 14 64 10 60 5" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" fill="none" />
            <path d="M70 22 C66 16 74 12 70 7" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" fill="none" />
            {/* Saucer */}
            <ellipse cx="60" cy="60" rx="28" ry="6" fill="#ffffff" stroke="#1c1917" strokeWidth="2.5" />
            {/* Cup handle */}
            <path d="M79 34 C91 34 91 50 77 50" fill="none" stroke="#38bdf8" strokeWidth="6" strokeLinecap="round" />
            <path d="M79 34 C91 34 91 50 77 50" fill="none" stroke="#1c1917" strokeWidth="2.5" strokeLinecap="round" />
            {/* Cup body */}
            <path d="M38 28 H82 L76 55 Q60 61 44 55 Z" fill="#fef9c3" stroke="#1c1917" strokeWidth="2.5" />
            {/* Tea surface */}
            <ellipse cx="60" cy="28" rx="22" ry="5" fill="#92400e" stroke="#1c1917" strokeWidth="2" />
            <ellipse cx="60" cy="28" rx="16" ry="3" fill="#d97706" />
            {/* Cute happy face */}
            <circle cx="52" cy="43" r="2.2" fill="#1c1917" />
            <circle cx="68" cy="43" r="2.2" fill="#1c1917" />
            <path d="M55 47 Q60 52 65 47" stroke="#1c1917" strokeWidth="2" fill="none" strokeLinecap="round" />
            <circle cx="46" cy="46" r="2.5" fill="#fda4af" opacity="0.8" />
            <circle cx="74" cy="46" r="2.5" fill="#fda4af" opacity="0.8" />
            {/* Shield sparkle */}
            <path d="M22 18l3 6 6 1-4 4 1 6-6-3-6 3 1-6-4-4 6-1z" fill="#38bdf8" stroke="#1c1917" strokeWidth="1.5" />
            <circle cx="96" cy="24" r="4" fill="#fde047" stroke="#1c1917" strokeWidth="1.5" />
          </g>
        );

      case 'sao_cung_duoc':
        return (
          <g>
            <rect width="120" height="76" fill="#e0f2fe" />
            <path d="M0 0 L120 0 L120 76 L0 76 Z" fill="#dbeafe" />
            <circle cx="60" cy="38" r="29" fill="#93c5fd" opacity="0.5" />
            {/* Tilted cancelled card */}
            <g transform="rotate(-12 60 38)">
              <rect x="40" y="12" width="40" height="52" rx="6" fill="#fef2f2" stroke="#1c1917" strokeWidth="2.5" />
              <rect x="45" y="17" width="30" height="20" rx="3" fill="#fca5a5" stroke="#1c1917" strokeWidth="1.5" />
              <line x1="46" y1="45" x2="74" y2="45" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="46" y1="52" x2="66" y2="52" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />
            </g>
            {/* Big blue-red cancel sign */}
            <circle cx="60" cy="38" r="22" fill="none" stroke="#dc2626" strokeWidth="7" />
            <circle cx="60" cy="38" r="22" fill="none" stroke="#1c1917" strokeWidth="2" />
            <line x1="44" y1="22" x2="76" y2="54" stroke="#dc2626" strokeWidth="7" strokeLinecap="round" />
            <line x1="44" y1="22" x2="76" y2="54" stroke="#1c1917" strokeWidth="1.8" strokeLinecap="round" />
            {/* Chill shrug bubbles */}
            <circle cx="24" cy="24" r="5" fill="#ffffff" stroke="#0284c7" strokeWidth="2" />
            <circle cx="96" cy="54" r="6" fill="#ffffff" stroke="#0284c7" strokeWidth="2" />
            <text x="96" y="26" textAnchor="middle" fontSize="14" fontWeight="900" fill="#0369a1">?</text>
          </g>
        );

      case 'an_mieng_tra_mieng':
        return (
          <g>
            <rect width="120" height="76" fill="#e0f2fe" />
            <rect x="0" y="0" width="60" height="76" fill="#fef3c7" opacity="0.45" />
            <rect x="60" y="0" width="60" height="76" fill="#bae6fd" opacity="0.55" />
            {/* Mirror shield center */}
            <path d="M60 10 L82 20 V42 C82 55 72 64 60 68 C48 64 38 55 38 42 V20 Z" fill="#38bdf8" stroke="#1c1917" strokeWidth="2.8" />
            <path d="M60 15 L77 23 V41 C77 51 69 59 60 62 Z" fill="#e0f2fe" opacity="0.8" />
            {/* Incoming arrow */}
            <path d="M10 30 H44" stroke="#dc2626" strokeWidth="5" strokeLinecap="round" />
            <path d="M36 22 L47 30 L36 38 Z" fill="#dc2626" stroke="#1c1917" strokeWidth="1.8" />
            {/* Reflected arrow */}
            <path d="M76 46 H110" stroke="#0284c7" strokeWidth="5" strokeLinecap="round" />
            <path d="M84 38 L73 46 L84 54 Z" fill="#facc15" stroke="#1c1917" strokeWidth="1.8" />
            {/* Top bounce arc */}
            <path d="M22 20 Q60 0 98 20" stroke="#f59e0b" strokeWidth="3" strokeDasharray="4 3" fill="none" />
            <path d="M102 13 L100 23 L91 20 Z" fill="#f59e0b" />
            <circle cx="60" cy="39" r="5" fill="#fde047" stroke="#1c1917" strokeWidth="2" />
          </g>
        );

      case 've_xe_bus':
        return (
          <g>
            <rect width="120" height="76" fill="#e0f2fe" />
            <rect x="0" y="55" width="120" height="21" fill="#475569" />
            <line x1="0" y1="65" x2="120" y2="65" stroke="#facc15" strokeWidth="2.5" strokeDasharray="10 7" />
            {/* Bus */}
            <rect x="14" y="18" width="76" height="39" rx="7" fill="#38bdf8" stroke="#1c1917" strokeWidth="2.8" />
            <rect x="14" y="42" width="76" height="15" rx="3" fill="#0284c7" stroke="#1c1917" strokeWidth="2" />
            {/* Windows */}
            <rect x="21" y="24" width="15" height="14" rx="2.5" fill="#fef9c3" stroke="#1c1917" strokeWidth="1.8" />
            <rect x="40" y="24" width="15" height="14" rx="2.5" fill="#fef9c3" stroke="#1c1917" strokeWidth="1.8" />
            <rect x="59" y="24" width="25" height="16" rx="2.5" fill="#e0f2fe" stroke="#1c1917" strokeWidth="1.8" />
            {/* Headlight & Wheels */}
            <circle cx="88" cy="49" r="3.5" fill="#fde047" stroke="#1c1917" strokeWidth="1.5" />
            <circle cx="30" cy="57" r="7.5" fill="#1e293b" stroke="#1c1917" strokeWidth="2" />
            <circle cx="30" cy="57" r="3" fill="#cbd5e1" />
            <circle cx="74" cy="57" r="7.5" fill="#1e293b" stroke="#1c1917" strokeWidth="2" />
            <circle cx="74" cy="57" r="3" fill="#cbd5e1" />
            {/* Ticket overlapping */}
            <g transform="rotate(10 96 28)">
              <rect x="81" y="12" width="32" height="20" rx="3" fill="#fde047" stroke="#1c1917" strokeWidth="2" />
              <line x1="91" y1="12" x2="91" y2="32" stroke="#b45309" strokeWidth="1.5" strokeDasharray="2 2" />
              <text x="102" y="25" textAnchor="middle" fontSize="8" fontWeight="900" fill="#1c1917">BUS</text>
            </g>
          </g>
        );

      case 'lat_tay':
        return (
          <g>
            <rect width="120" height="76" fill="#fff1f2" />
            <circle cx="60" cy="38" r="32" fill="#fecdd3" />
            {/* Card stack */}
            <rect x="26" y="20" width="34" height="46" rx="5" fill="#334155" stroke="#1c1917" strokeWidth="2.3" />
            <rect x="29" y="17" width="34" height="46" rx="5" fill="#475569" stroke="#1c1917" strokeWidth="2.3" />
            {/* Top card flipped revealing golden face */}
            <g transform="rotate(18 66 36)">
              <rect x="52" y="10" width="36" height="50" rx="5" fill="#fef08a" stroke="#1c1917" strokeWidth="2.5" />
              <circle cx="70" cy="30" r="9" fill="#f97316" stroke="#1c1917" strokeWidth="1.8" />
              <text x="70" y="34" textAnchor="middle" fontSize="11" fontWeight="900" fill="#ffffff">★</text>
              <line x1="59" y1="47" x2="81" y2="47" stroke="#1c1917" strokeWidth="2" strokeLinecap="round" />
            </g>
            {/* Magnifying eye */}
            <ellipse cx="35" cy="40" rx="14" ry="9" fill="#ffffff" stroke="#1c1917" strokeWidth="2.5" />
            <circle cx="37" cy="40" r="5" fill="#e11d48" stroke="#1c1917" strokeWidth="1.8" />
            <circle cx="38.5" cy="38.5" r="1.8" fill="#ffffff" />
            {/* Spark rays */}
            <line x1="94" y1="14" x2="104" y2="9" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="98" y1="26" x2="109" y2="25" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        );

      case 'giang_day_thung':
        return (
          <g>
            <rect width="120" height="76" fill="#fef2f2" />
            <rect x="0" y="52" width="120" height="24" fill="#d6d3d1" />
            <line x1="0" y1="52" x2="120" y2="52" stroke="#1c1917" strokeWidth="2" />
            {/* Stakes */}
            <rect x="14" y="36" width="8" height="24" rx="2" fill="#92400e" stroke="#1c1917" strokeWidth="2" />
            <rect x="98" y="36" width="8" height="24" rx="2" fill="#92400e" stroke="#1c1917" strokeWidth="2" />
            {/* Taut tripwire rope */}
            <path d="M22 46 Q60 56 98 46" stroke="#b45309" strokeWidth="4" fill="none" strokeLinecap="round" />
            <path d="M22 46 Q60 56 98 46" stroke="#1c1917" strokeWidth="1.5" strokeDasharray="4 3" fill="none" />
            {/* Falling pawn/character silhouette */}
            <g transform="rotate(32 58 28)">
              <circle cx="58" cy="20" r="10" fill="#fb7185" stroke="#1c1917" strokeWidth="2.5" />
              <path d="M46 31 Q58 27 70 31 L66 49 H50 Z" fill="#f43f5e" stroke="#1c1917" strokeWidth="2.5" />
              <path d="M53 18 L57 22 M57 18 L53 22" stroke="#1c1917" strokeWidth="2" strokeLinecap="round" />
              <path d="M60 18 L64 22 M64 18 L60 22" stroke="#1c1917" strokeWidth="2" strokeLinecap="round" />
            </g>
            {/* Flying torn card */}
            <g transform="rotate(-24 88 20)">
              <rect x="78" y="10" width="22" height="28" rx="3" fill="#fef08a" stroke="#1c1917" strokeWidth="2" />
              <line x1="82" y1="16" x2="96" y2="32" stroke="#dc2626" strokeWidth="3" />
            </g>
            <path d="M24 22 L32 28 M26 30 L34 21" stroke="#dc2626" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        );

      case 'sieu_dao_chich':
        return (
          <g>
            <rect width="120" height="76" fill="#1e1b4b" />
            <circle cx="96" cy="18" r="10" fill="#fde047" />
            <circle cx="24" cy="18" r="2" fill="#ffffff" />
            <circle cx="42" cy="12" r="1.5" fill="#fde047" />
            <circle cx="72" cy="20" r="1.8" fill="#ffffff" />
            {/* Spotlight beam */}
            <polygon points="60,0 24,76 96,76" fill="#312e81" />
            {/* Bandit mask */}
            <path d="M26 32 C38 22 82 22 94 32 C94 45 80 51 68 46 L60 40 L52 46 C40 51 26 45 26 32 Z" fill="#0f172a" stroke="#f43f5e" strokeWidth="2.5" />
            <ellipse cx="45" cy="36" rx="8" ry="5" fill="#ffffff" stroke="#1c1917" strokeWidth="2" />
            <ellipse cx="75" cy="36" rx="8" ry="5" fill="#ffffff" stroke="#1c1917" strokeWidth="2" />
            <circle cx="47" cy="36" r="2.8" fill="#1c1917" />
            <circle cx="73" cy="36" r="2.8" fill="#1c1917" />
            {/* Gloved hand snatching card */}
            <g transform="rotate(-12 60 60)">
              <rect x="44" y="47" width="28" height="24" rx="3" fill="#fde047" stroke="#1c1917" strokeWidth="2.2" />
              <text x="58" y="63" textAnchor="middle" fontSize="11" fontWeight="900" fill="#dc2626">★</text>
            </g>
            <path d="M74 62 C86 58 92 66 84 72 L66 72 C62 66 66 58 74 62 Z" fill="#f8fafc" stroke="#1c1917" strokeWidth="2.2" />
          </g>
        );

      case 'lop_truong_uy_quyen':
        return (
          <g>
            <rect width="120" height="76" fill="#ffe4e6" />
            <rect x="0" y="56" width="120" height="20" fill="#fecdd3" />
            {/* Swap circular arrows */}
            <path d="M36 22 Q60 6 84 22" stroke="#dc2626" strokeWidth="4.5" fill="none" strokeLinecap="round" />
            <path d="M88 15 L89 27 L77 24 Z" fill="#dc2626" stroke="#1c1917" strokeWidth="1.5" />
            <path d="M84 54 Q60 70 36 54" stroke="#2563eb" strokeWidth="4.5" fill="none" strokeLinecap="round" />
            <path d="M32 61 L31 49 L43 52 Z" fill="#2563eb" stroke="#1c1917" strokeWidth="1.5" />
            {/* Left pawn */}
            <circle cx="28" cy="30" r="9" fill="#fb7185" stroke="#1c1917" strokeWidth="2.3" />
            <path d="M18 52 C18 40 38 40 38 52 Z" fill="#e11d48" stroke="#1c1917" strokeWidth="2.3" />
            {/* Right pawn */}
            <circle cx="92" cy="30" r="9" fill="#60a5fa" stroke="#1c1917" strokeWidth="2.3" />
            <path d="M82 52 C82 40 102 40 102 52 Z" fill="#2563eb" stroke="#1c1917" strokeWidth="2.3" />
            {/* Center red armband / crown badge */}
            <rect x="50" y="29" width="20" height="18" rx="4" fill="#facc15" stroke="#1c1917" strokeWidth="2.3" />
            <polygon points="53,41 56,33 60,38 64,33 67,41" fill="#dc2626" stroke="#1c1917" strokeWidth="1.2" />
          </g>
        );

      case 'deo_bam':
        return (
          <g>
            <rect width="120" height="76" fill="#fff1f2" />
            {/* Winding trail */}
            <path d="M12 60 Q40 28 72 48 T108 26" stroke="#fda4af" strokeWidth="10" fill="none" strokeLinecap="round" />
            {/* Footprints */}
            <ellipse cx="22" cy="54" rx="5" ry="3.2" fill="#e11d48" transform="rotate(-35 22 54)" />
            <ellipse cx="36" cy="44" rx="5" ry="3.2" fill="#e11d48" transform="rotate(-22 36 44)" />
            <ellipse cx="52" cy="41" rx="5" ry="3.2" fill="#e11d48" transform="rotate(14 52 41)" />
            <ellipse cx="66" cy="46" rx="5" ry="3.2" fill="#e11d48" transform="rotate(8 66 46)" />
            {/* Target pawn */}
            <circle cx="94" cy="28" r="10" fill="#60a5fa" stroke="#1c1917" strokeWidth="2.5" />
            <path d="M82 54 C82 39 106 39 106 54 Z" fill="#2563eb" stroke="#1c1917" strokeWidth="2.5" />
            {/* Sneaky follower binoculars/eyes */}
            <circle cx="24" cy="26" r="12" fill="#fb7185" stroke="#1c1917" strokeWidth="2.5" />
            <circle cx="20" cy="25" r="3.5" fill="#ffffff" stroke="#1c1917" strokeWidth="1.5" />
            <circle cx="28" cy="25" r="3.5" fill="#ffffff" stroke="#1c1917" strokeWidth="1.5" />
            <circle cx="21.5" cy="25" r="1.6" fill="#1c1917" />
            <circle cx="29.5" cy="25" r="1.6" fill="#1c1917" />
            <path d="M40 26 L78 26" stroke="#dc2626" strokeWidth="2" strokeDasharray="3 3" />
          </g>
        );

      case 'nha_xi_vay_goi':
        return (
          <g>
            <rect width="120" height="76" fill="#fef9c3" />
            <rect x="0" y="54" width="120" height="22" fill="#d9f99d" />
            {/* Funny wavy stink/urgency lines */}
            <path d="M22 46 Q18 36 22 26" stroke="#65a30d" strokeWidth="2.8" fill="none" strokeLinecap="round" />
            <path d="M98 46 Q102 36 98 26" stroke="#65a30d" strokeWidth="2.8" fill="none" strokeLinecap="round" />
            {/* Toilet tank */}
            <rect x="38" y="14" width="44" height="22" rx="4" fill="#f8fafc" stroke="#1c1917" strokeWidth="2.5" />
            <rect x="70" y="19" width="7" height="4" rx="1.5" fill="#94a3b8" stroke="#1c1917" strokeWidth="1.2" />
            {/* Toilet seat & bowl */}
            <ellipse cx="60" cy="40" rx="22" ry="6" fill="#e2e8f0" stroke="#1c1917" strokeWidth="2.5" />
            <path d="M40 42 C40 58 80 58 80 42 Z" fill="#ffffff" stroke="#1c1917" strokeWidth="2.5" />
            <rect x="49" y="53" width="22" height="12" rx="3" fill="#f1f5f9" stroke="#1c1917" strokeWidth="2.5" />
            {/* Toilet paper roll */}
            <rect x="88" y="34" width="16" height="14" rx="3" fill="#ffffff" stroke="#1c1917" strokeWidth="2" />
            <ellipse cx="88" cy="41" rx="3" ry="7" fill="#cbd5e1" stroke="#1c1917" strokeWidth="1.8" />
            {/* Red exclamation */}
            <circle cx="28" cy="20" r="9" fill="#dc2626" stroke="#1c1917" strokeWidth="2" />
            <text x="28" y="25" textAnchor="middle" fontSize="13" fontWeight="900" fill="#ffffff">!</text>
          </g>
        );

      case 'nuoc_hoa_thien_binh':
        return (
          <g>
            <rect width="120" height="76" fill="#fdf4ff" />
            <circle cx="60" cy="40" r="32" fill="#f5d0fe" opacity="0.65" />
            {/* Floating hearts & mist */}
            <path d="M84 22 C84 18 90 18 90 22 C90 26 84 30 84 30 C84 30 78 26 78 22 C78 18 84 18 84 22 Z" fill="#f43f5e" stroke="#1c1917" strokeWidth="1.5" />
            <path d="M32 24 C32 21 37 21 37 24 C37 27 32 30 32 30 C32 30 27 27 27 24 C27 21 32 21 32 24 Z" fill="#ec4899" stroke="#1c1917" strokeWidth="1.3" />
            <circle cx="96" cy="36" r="3" fill="#f472b6" opacity="0.7" />
            <circle cx="104" cy="26" r="4" fill="#fbcfe8" stroke="#db2777" strokeWidth="1.2" />
            <circle cx="76" cy="14" r="2.5" fill="#e879f9" />
            {/* Perfume bottle */}
            <rect x="42" y="28" width="36" height="36" rx="11" fill="#ec4899" stroke="#1c1917" strokeWidth="2.8" />
            <rect x="47" y="34" width="26" height="24" rx="7" fill="#fbcfe8" opacity="0.65" />
            <rect x="52" y="18" width="16" height="10" rx="2" fill="#fde047" stroke="#1c1917" strokeWidth="2.3" />
            <rect x="56" y="12" width="8" height="6" rx="1.5" fill="#f59e0b" stroke="#1c1917" strokeWidth="1.8" />
            {/* Spray nozzle */}
            <path d="M64 15 L78 10 M64 15 L79 18 M64 15 L75 24" stroke="#db2777" strokeWidth="2" strokeLinecap="round" strokeDasharray="2 2" />
            {/* Label */}
            <rect x="48" y="39" width="24" height="14" rx="3" fill="#ffffff" stroke="#1c1917" strokeWidth="1.8" />
            <text x="60" y="49" textAnchor="middle" fontSize="9" fontWeight="900" fill="#be185d">LIBRA</text>
          </g>
        );

      case 'duong_cam':
        return (
          <g>
            <rect width="120" height="76" fill="#fef3c7" />
            <rect x="0" y="54" width="120" height="22" fill="#475569" />
            <line x1="0" y1="65" x2="120" y2="65" stroke="#facc15" strokeWidth="2.5" strokeDasharray="9 6" />
            {/* Barricade legs */}
            <rect x="26" y="46" width="6" height="20" fill="#64748b" stroke="#1c1917" strokeWidth="1.8" />
            <rect x="88" y="46" width="6" height="20" fill="#64748b" stroke="#1c1917" strokeWidth="1.8" />
            {/* Striped barrier */}
            <rect x="18" y="36" width="84" height="14" rx="2.5" fill="#ffffff" stroke="#1c1917" strokeWidth="2.5" />
            <polygon points="24,36 38,36 30,50 18,50 18,46" fill="#dc2626" />
            <polygon points="50,36 64,36 56,50 42,50" fill="#dc2626" />
            <polygon points="76,36 90,36 82,50 68,50" fill="#dc2626" />
            {/* No entry octagon sign */}
            <polygon points="51,8 69,8 80,19 80,35 69,46 51,46 40,35 40,19" fill="#dc2626" stroke="#ffffff" strokeWidth="2.5" />
            <polygon points="51,8 69,8 80,19 80,35 69,46 51,46 40,35 40,19" fill="none" stroke="#1c1917" strokeWidth="2" />
            <rect x="46" y="23" width="28" height="8" rx="2" fill="#ffffff" />
            {/* Side redirect arrow */}
            <path d="M98 14 L110 22 L98 30 Z" fill="#f59e0b" stroke="#1c1917" strokeWidth="1.6" />
          </g>
        );

      case 'qua_giang':
        return (
          <g>
            <rect width="120" height="76" fill="#fff7ed" />
            <circle cx="60" cy="36" r="32" fill="#fed7aa" />
            {/* Big scooter/cart with 2 crates */}
            <rect x="20" y="38" width="58" height="18" rx="5" fill="#ef4444" stroke="#1c1917" strokeWidth="2.5" />
            <circle cx="32" cy="58" r="7" fill="#1e293b" stroke="#1c1917" strokeWidth="2" />
            <circle cx="68" cy="58" r="7" fill="#1e293b" stroke="#1c1917" strokeWidth="2" />
            {/* Two orange crates on cart */}
            <rect x="26" y="20" width="20" height="20" rx="3" fill="#f97316" stroke="#1c1917" strokeWidth="2.2" />
            <line x1="26" y1="30" x2="46" y2="30" stroke="#7c2d12" strokeWidth="1.8" />
            <rect x="50" y="14" width="20" height="20" rx="3" fill="#fb923c" stroke="#1c1917" strokeWidth="2.2" />
            <line x1="50" y1="24" x2="70" y2="24" stroke="#7c2d12" strokeWidth="1.8" />
            {/* Hitchhiker grabbing spare crate */}
            <path d="M74 24 Q90 22 98 34" stroke="#2563eb" strokeWidth="3.5" fill="none" strokeDasharray="3 2" />
            <circle cx="98" cy="40" r="8" fill="#60a5fa" stroke="#1c1917" strokeWidth="2.2" />
            <path d="M88 64 C88 50 108 50 108 64 Z" fill="#2563eb" stroke="#1c1917" strokeWidth="2.2" />
            <text x="98" y="26" textAnchor="middle" fontSize="11" fontWeight="900" fill="#dc2626">+1</text>
          </g>
        );

      case 'toi_gio_hoc':
        return (
          <g>
            <rect width="120" height="76" fill="#fef2f2" />
            <rect x="0" y="54" width="120" height="22" fill="#86efac" />
            {/* School building */}
            <polygon points="60,10 18,32 102,32" fill="#dc2626" stroke="#1c1917" strokeWidth="2.5" />
            <rect x="26" y="32" width="68" height="30" fill="#fef3c7" stroke="#1c1917" strokeWidth="2.5" />
            {/* Door */}
            <rect x="51" y="42" width="18" height="20" rx="2" fill="#92400e" stroke="#1c1917" strokeWidth="2" />
            {/* Windows */}
            <rect x="33" y="38" width="12" height="12" rx="1.5" fill="#7dd3fc" stroke="#1c1917" strokeWidth="1.8" />
            <rect x="75" y="38" width="12" height="12" rx="1.5" fill="#7dd3fc" stroke="#1c1917" strokeWidth="1.8" />
            {/* Clock / Bell */}
            <circle cx="60" cy="24" r="6.5" fill="#fde047" stroke="#1c1917" strokeWidth="2" />
            <line x1="60" y1="24" x2="60" y2="20" stroke="#1c1917" strokeWidth="1.5" />
            <line x1="60" y1="24" x2="63" y2="25" stroke="#1c1917" strokeWidth="1.5" />
            {/* Ring waves */}
            <path d="M14 20 Q10 14 14 8M106 20 Q110 14 106 8" stroke="#dc2626" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            {/* Running student pawns */}
            <circle cx="14" cy="56" r="5" fill="#f43f5e" stroke="#1c1917" strokeWidth="1.8" />
            <circle cx="106" cy="56" r="5" fill="#3b82f6" stroke="#1c1917" strokeWidth="1.8" />
          </g>
        );

      case 'doi_ban_cung_tien':
        return (
          <g>
            <rect width="120" height="76" fill="#fef3c7" />
            {/* Classroom blackboard */}
            <rect x="16" y="10" width="88" height="34" rx="4" fill="#166534" stroke="#92400e" strokeWidth="4" />
            <text x="60" y="31" textAnchor="middle" fontSize="13" fontWeight="900" fill="#fef9c3">A + B</text>
            {/* Two buddies handcuffed/holding hands inside */}
            <circle cx="42" cy="48" r="10" fill="#fb7185" stroke="#1c1917" strokeWidth="2.3" />
            <path d="M29 72 C29 58 55 58 55 72 Z" fill="#e11d48" stroke="#1c1917" strokeWidth="2.3" />
            <circle cx="78" cy="48" r="10" fill="#60a5fa" stroke="#1c1917" strokeWidth="2.3" />
            <path d="M65 72 C65 58 91 58 91 72 Z" fill="#2563eb" stroke="#1c1917" strokeWidth="2.3" />
            {/* Pull rope between them */}
            <path d="M52 59 Q60 66 68 59" stroke="#f59e0b" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            <path d="M60 44 L65 39 L70 44" stroke="#fde047" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          </g>
        );

      case 'dung_lai':
        return (
          <g>
            <rect width="120" height="76" fill="#fee2e2" />
            <circle cx="60" cy="38" r="32" fill="#fca5a5" opacity="0.55" />
            {/* Stop octagon */}
            <polygon points="44,10 76,10 92,26 92,50 76,66 44,66 28,50 28,26" fill="#dc2626" stroke="#ffffff" strokeWidth="3.5" />
            <polygon points="44,10 76,10 92,26 92,50 76,66 44,66 28,50 28,26" fill="none" stroke="#1c1917" strokeWidth="2.5" />
            {/* White palm inside */}
            <rect x="49" y="34" width="22" height="19" rx="7" fill="#ffffff" stroke="#1c1917" strokeWidth="1.8" />
            <rect x="49" y="23" width="5" height="15" rx="2.5" fill="#ffffff" stroke="#1c1917" strokeWidth="1.5" />
            <rect x="55" y="19" width="5" height="18" rx="2.5" fill="#ffffff" stroke="#1c1917" strokeWidth="1.5" />
            <rect x="61" y="20" width="5" height="17" rx="2.5" fill="#ffffff" stroke="#1c1917" strokeWidth="1.5" />
            <rect x="67" y="24" width="4.5" height="14" rx="2.2" fill="#ffffff" stroke="#1c1917" strokeWidth="1.5" />
            <rect x="42" y="36" width="9" height="5" rx="2.5" fill="#ffffff" stroke="#1c1917" strokeWidth="1.5" transform="rotate(-30 46 38)" />
          </g>
        );

      case 'cup_dien':
        return (
          <g>
            <rect width="120" height="76" fill="#1e293b" />
            <circle cx="60" cy="36" r="28" fill="#334155" />
            {/* Lightbulb dark */}
            <circle cx="60" cy="32" r="18" fill="#475569" stroke="#f8fafc" strokeWidth="2.5" />
            <rect x="52" y="49" width="16" height="11" rx="2.5" fill="#94a3b8" stroke="#1c1917" strokeWidth="2" />
            <line x1="52" y1="53" x2="68" y2="53" stroke="#1c1917" strokeWidth="1.8" />
            <line x1="52" y1="57" x2="68" y2="57" stroke="#1c1917" strokeWidth="1.8" />
            {/* Broken lightning bolt */}
            <polygon points="62,15 51,33 59,33 55,47 69,28 60,28" fill="#facc15" stroke="#1c1917" strokeWidth="1.8" />
            {/* Red slash over bulb */}
            <line x1="36" y1="12" x2="84" y2="60" stroke="#ef4444" strokeWidth="5.5" strokeLinecap="round" />
            {/* Sparks */}
            <path d="M22 28 L30 24 M26 38 L34 40 M90 22 L98 18 M92 38 L100 42" stroke="#fde047" strokeWidth="2" strokeLinecap="round" />
          </g>
        );

      case 'tranh_hang':
        return (
          <g>
            <rect width="120" height="76" fill="#ffedd5" />
            <circle cx="60" cy="38" r="30" fill="#fed7aa" />
            {/* Big orange crate tug of war */}
            <rect x="44" y="22" width="32" height="32" rx="4" fill="#f97316" stroke="#1c1917" strokeWidth="2.8" />
            <line x1="44" y1="38" x2="76" y2="38" stroke="#7c2d12" strokeWidth="2.5" />
            <rect x="54" y="22" width="12" height="32" fill="#fb923c" stroke="#7c2d12" strokeWidth="1.5" opacity="0.7" />
            {/* Left red hand pulling */}
            <path d="M8 32 H42" stroke="#dc2626" strokeWidth="8" strokeLinecap="round" />
            <circle cx="40" cy="32" r="6.5" fill="#fb7185" stroke="#1c1917" strokeWidth="2.2" />
            {/* Right blue hand pulling */}
            <path d="M112 44 H78" stroke="#2563eb" strokeWidth="8" strokeLinecap="round" />
            <circle cx="80" cy="44" r="6.5" fill="#60a5fa" stroke="#1c1917" strokeWidth="2.2" />
            {/* Impact bursts */}
            <path d="M56 10 L60 18 L66 10" stroke="#dc2626" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <path d="M56 66 L60 58 L66 66" stroke="#dc2626" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          </g>
        );

      case 'qua_sinh_nhat':
        return (
          <g>
            <rect width="120" height="76" fill="#ecfdf5" />
            <circle cx="60" cy="38" r="32" fill="#a7f3d0" opacity="0.6" />
            {/* Confetti */}
            <rect x="20" y="16" width="6" height="6" fill="#f43f5e" transform="rotate(20 23 19)" />
            <circle cx="98" cy="18" r="3.5" fill="#facc15" stroke="#1c1917" strokeWidth="1" />
            <rect x="94" y="42" width="7" height="5" fill="#38bdf8" transform="rotate(-15 97 44)" />
            <circle cx="24" cy="48" r="3" fill="#a855f7" />
            {/* Gift box */}
            <rect x="36" y="34" width="48" height="32" rx="4" fill="#10b981" stroke="#1c1917" strokeWidth="2.6" />
            <rect x="32" y="25" width="56" height="12" rx="3" fill="#34d399" stroke="#1c1917" strokeWidth="2.6" />
            {/* Ribbon */}
            <rect x="55" y="25" width="10" height="41" fill="#fde047" stroke="#1c1917" strokeWidth="2" />
            {/* Bow */}
            <ellipse cx="49" cy="19" rx="10" ry="6" fill="#f43f5e" stroke="#1c1917" strokeWidth="2.2" transform="rotate(-18 49 19)" />
            <ellipse cx="71" cy="19" rx="10" ry="6" fill="#f43f5e" stroke="#1c1917" strokeWidth="2.2" transform="rotate(18 71 19)" />
            <circle cx="60" cy="22" r="4.5" fill="#fbbf24" stroke="#1c1917" strokeWidth="2" />
            {/* +1 badge */}
            <circle cx="96" cy="56" r="11" fill="#059669" stroke="#1c1917" strokeWidth="2" />
            <text x="96" y="60.5" textAnchor="middle" fontSize="11" fontWeight="900" fill="#ffffff">+1</text>
          </g>
        );

      case 'tet_thieu_nhi':
        return (
          <g>
            <rect width="120" height="76" fill="#f0fdf4" />
            {/* Party pennants */}
            <polygon points="0,0 24,0 12,18" fill="#f43f5e" stroke="#1c1917" strokeWidth="1.5" />
            <polygon points="24,0 48,0 36,18" fill="#facc15" stroke="#1c1917" strokeWidth="1.5" />
            <polygon points="48,0 72,0 60,18" fill="#38bdf8" stroke="#1c1917" strokeWidth="1.5" />
            <polygon points="72,0 96,0 84,18" fill="#4ade80" stroke="#1c1917" strokeWidth="1.5" />
            <polygon points="96,0 120,0 108,18" fill="#a855f7" stroke="#1c1917" strokeWidth="1.5" />
            {/* Three balloons */}
            <line x1="28" y1="44" x2="46" y2="66" stroke="#1c1917" strokeWidth="1.5" />
            <line x1="60" y1="40" x2="60" y2="68" stroke="#1c1917" strokeWidth="1.5" />
            <line x1="92" y1="44" x2="74" y2="66" stroke="#1c1917" strokeWidth="1.5" />
            <ellipse cx="28" cy="36" rx="11" ry="13" fill="#fb7185" stroke="#1c1917" strokeWidth="2.3" />
            <ellipse cx="60" cy="31" rx="12" ry="14" fill="#fbbf24" stroke="#1c1917" strokeWidth="2.3" />
            <ellipse cx="92" cy="36" rx="11" ry="13" fill="#38bdf8" stroke="#1c1917" strokeWidth="2.3" />
            {/* Card fan symbol */}
            <rect x="46" y="49" width="12" height="17" rx="2" fill="#ffffff" stroke="#1c1917" strokeWidth="1.8" transform="rotate(-12 52 57)" />
            <rect x="54" y="48" width="12" height="17" rx="2" fill="#fde047" stroke="#1c1917" strokeWidth="1.8" />
            <rect x="62" y="49" width="12" height="17" rx="2" fill="#34d399" stroke="#1c1917" strokeWidth="1.8" transform="rotate(12 68 57)" />
          </g>
        );

      case 'bai_kiem_tra_a_plus':
        return (
          <g>
            <rect width="120" height="76" fill="#ecfdf5" />
            <circle cx="60" cy="38" r="32" fill="#bbf7d0" opacity="0.65" />
            {/* Exam paper */}
            <g transform="rotate(-6 56 38)">
              <rect x="30" y="10" width="52" height="58" rx="4" fill="#ffffff" stroke="#1c1917" strokeWidth="2.6" />
              <line x1="38" y1="22" x2="74" y2="22" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="38" y1="50" x2="72" y2="50" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="38" y1="58" x2="64" y2="58" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
              <text x="56" y="43" textAnchor="middle" fontSize="24" fontWeight="900" fill="#dc2626" fontFamily="system-ui, sans-serif">
                A+
              </text>
            </g>
            {/* Graduation cap */}
            <g transform="translate(68, 4)">
              <polygon points="20,6 40,14 20,22 0,14" fill="#1e293b" stroke="#1c1917" strokeWidth="2" />
              <rect x="11" y="16" width="18" height="8" rx="2" fill="#334155" stroke="#1c1917" strokeWidth="1.8" />
              <line x1="36" y1="15" x2="36" y2="28" stroke="#facc15" strokeWidth="2.2" />
              <circle cx="36" cy="29" r="2.5" fill="#facc15" />
            </g>
            {/* Sparkles */}
            <path d="M18 24l3 5 5 1-4 4 1 5-5-3-5 3 1-5-4-4 5-1z" fill="#facc15" stroke="#1c1917" strokeWidth="1.3" />
          </g>
        );

      case 've_may_bay':
        return (
          <g>
            <rect width="120" height="76" fill="#e0f2fe" />
            {/* Clouds */}
            <path d="M8 58 Q18 46 30 56 Q40 48 48 58 Z" fill="#ffffff" opacity="0.9" />
            <path d="M72 64 Q82 50 96 60 Q106 52 116 64 Z" fill="#ffffff" opacity="0.9" />
            {/* Dashed flight arc */}
            <path d="M10 60 Q45 20 82 28" stroke="#059669" strokeWidth="3" strokeDasharray="5 4" fill="none" />
            {/* Airplane */}
            <g transform="rotate(-18 64 34)">
              <path d="M24 34 L94 26 Q104 28 96 36 L24 44 Z" fill="#f8fafc" stroke="#1c1917" strokeWidth="2.5" />
              <polygon points="48,30 34,12 46,12 66,29" fill="#10b981" stroke="#1c1917" strokeWidth="2.3" />
              <polygon points="52,40 42,58 53,58 68,38" fill="#059669" stroke="#1c1917" strokeWidth="2.3" />
              <polygon points="24,36 16,23 26,23 36,34" fill="#34d399" stroke="#1c1917" strokeWidth="2" />
              <circle cx="80" cy="33" r="2.2" fill="#0284c7" />
              <circle cx="71" cy="34" r="2.2" fill="#0284c7" />
              <circle cx="62" cy="35" r="2.2" fill="#0284c7" />
            </g>
          </g>
        );

      case 'mua_hang_online':
        return (
          <g>
            <rect width="120" height="76" fill="#ecfdf5" />
            {/* Phone */}
            <rect x="26" y="8" width="44" height="62" rx="7" fill="#1e293b" stroke="#1c1917" strokeWidth="2.5" />
            <rect x="31" y="15" width="34" height="44" rx="3" fill="#e0f2fe" />
            {/* Green BUY button */}
            <rect x="36" y="47" width="24" height="9" rx="3" fill="#10b981" stroke="#1c1917" strokeWidth="1.2" />
            <text x="48" y="53.5" textAnchor="middle" fontSize="6" fontWeight="900" fill="#ffffff">BUY</text>
            {/* Mini shopping cart on screen */}
            <path d="M36 24 H40 L44 37 H58 L61 27 H42" fill="none" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="46" cy="41" r="2.2" fill="#1c1917" />
            <circle cx="56" cy="41" r="2.2" fill="#1c1917" />
            {/* Orange crate flying out of phone! */}
            <path d="M62 32 Q78 16 92 28" stroke="#f97316" strokeWidth="3" strokeDasharray="3 3" fill="none" />
            <rect x="78" y="28" width="28" height="28" rx="4" fill="#f97316" stroke="#1c1917" strokeWidth="2.6" />
            <line x1="78" y1="42" x2="106" y2="42" stroke="#7c2d12" strokeWidth="2.2" />
            <rect x="88" y="28" width="8" height="28" fill="#fdba74" opacity="0.65" />
            <circle cx="96" cy="18" r="6" fill="#fde047" stroke="#1c1917" strokeWidth="1.5" />
            <text x="96" y="21.5" textAnchor="middle" fontSize="8" fontWeight="900" fill="#1c1917">★</text>
          </g>
        );

      case 'xi_ngau_hoan_hao':
        return (
          <g>
            <rect width="120" height="76" fill="#fef3c7" />
            <circle cx="60" cy="38" r="34" fill="#fde68a" />
            {/* Radiant sunbeams */}
            <polygon points="60,38 10,0 32,0" fill="#fef08a" opacity="0.6" />
            <polygon points="60,38 88,0 110,0" fill="#fef08a" opacity="0.6" />
            <polygon points="60,38 120,26 120,48" fill="#fef08a" opacity="0.6" />
            <polygon points="60,38 0,26 0,48" fill="#fef08a" opacity="0.6" />
            {/* Golden cube die */}
            <polygon points="60,12 88,26 88,52 60,66 32,52 32,26" fill="#facc15" stroke="#1c1917" strokeWidth="2.8" strokeLinejoin="round" />
            <polygon points="60,12 88,26 60,40 32,26" fill="#fef08a" stroke="#1c1917" strokeWidth="2" strokeLinejoin="round" />
            <polygon points="60,40 88,26 88,52 60,66" fill="#eab308" stroke="#1c1917" strokeWidth="2" strokeLinejoin="round" />
            {/* '?' glowing symbols */}
            <text x="60" y="31" textAnchor="middle" fontSize="14" fontWeight="900" fill="#b45309">★</text>
            <text x="46" y="49" textAnchor="middle" fontSize="13" fontWeight="900" fill="#1c1917">?</text>
            <text x="74" y="49" textAnchor="middle" fontSize="13" fontWeight="900" fill="#1c1917">6</text>
            {/* Crown on top */}
            <path d="M16 20l3 5 6 1-4 4 1 6-6-3-6 3 1-6-4-4 6-1z" fill="#34d399" stroke="#1c1917" strokeWidth="1.5" />
            <path d="M100 18l3 5 5 1-4 4 1 5-5-3-5 3 1-5-4-4 5-1z" fill="#f43f5e" stroke="#1c1917" strokeWidth="1.4" />
          </g>
        );

      case 'giay_truot_patin':
        return (
          <g>
            <rect width="120" height="76" fill="#ecfdf5" />
            <rect x="0" y="58" width="120" height="18" fill="#6ee7b7" />
            {/* Speed lines */}
            <line x1="8" y1="22" x2="36" y2="22" stroke="#10b981" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="14" y1="34" x2="34" y2="34" stroke="#34d399" strokeWidth="3" strokeLinecap="round" />
            <line x1="6" y1="46" x2="28" y2="46" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
            {/* Roller skate boot */}
            <g transform="rotate(-6 62 36)">
              <path d="M40 16 H66 L68 38 C78 38 92 40 94 48 V54 H38 V20 Z" fill="#10b981" stroke="#1c1917" strokeWidth="2.8" strokeLinejoin="round" />
              <path d="M40 16 H66 L67 24 H40 Z" fill="#fef08a" stroke="#1c1917" strokeWidth="2" />
              <line x1="56" y1="28" x2="66" y2="28" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="56" y1="34" x2="67" y2="34" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
              {/* Chassis */}
              <rect x="40" y="53" width="52" height="5" rx="2" fill="#334155" stroke="#1c1917" strokeWidth="1.8" />
              {/* 4 Wheels */}
              <circle cx="46" cy="60" r="6" fill="#f43f5e" stroke="#1c1917" strokeWidth="2" />
              <circle cx="60" cy="60" r="6" fill="#facc15" stroke="#1c1917" strokeWidth="2" />
              <circle cx="74" cy="60" r="6" fill="#38bdf8" stroke="#1c1917" strokeWidth="2" />
              <circle cx="88" cy="60" r="6" fill="#f43f5e" stroke="#1c1917" strokeWidth="2" />
            </g>
            {/* +2 turbo badge */}
            <circle cx="96" cy="20" r="12" fill="#f59e0b" stroke="#1c1917" strokeWidth="2.2" />
            <text x="96" y="24.5" textAnchor="middle" fontSize="11" fontWeight="900" fill="#1c1917">+2</text>
          </g>
        );

      default:
        return (
          <g>
            <rect width="120" height="76" fill={c1} />
            <circle cx="60" cy="38" r="28" fill={c2} />
            <circle cx="60" cy="38" r="14" fill={c3} stroke="#1c1917" strokeWidth="2.5" />
            <text x="60" y="43" textAnchor="middle" fontSize="14" fontWeight="900" fill="#ffffff">
              ★
            </text>
          </g>
        );
    }
  };

  return (
    <svg viewBox="0 0 120 76" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      {renderIllustration()}
    </svg>
  );
};
