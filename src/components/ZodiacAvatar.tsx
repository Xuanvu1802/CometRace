import { ZODIAC_MAP } from '../data/zodiacs';
import { ZodiacId } from '../types/game';

interface ZodiacAvatarProps {
  zodiacId: ZodiacId;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  ringColor?: string;
}

const SIZE_MAP = {
  xs: 'w-7 h-7 text-sm',
  sm: 'w-9 h-9 text-base',
  md: 'w-11 h-11 text-xl',
  lg: 'w-14 h-14 text-2xl',
};

const GENDER_BADGE_MAP = {
  xs: 'w-3.5 h-3.5 text-[8px] -bottom-0.5 -right-0.5',
  sm: 'w-4 h-4 text-[9px] -bottom-0.5 -right-0.5',
  md: 'w-4.5 h-4.5 text-[10px] -bottom-0.5 -right-0.5',
  lg: 'w-5.5 h-5.5 text-[11.5px] -bottom-0.5 -right-0.5',
};

export function ZodiacAvatar({ zodiacId, size = 'md', ringColor }: ZodiacAvatarProps) {
  const z = ZODIAC_MAP[zodiacId];
  const isMale = z.gender === 'MALE';
  const borderColor = ringColor ?? (isMale ? '#0284c7' : '#ec4899');
  return (
    <div
      className={`relative flex items-center justify-center font-bold select-none shrink-0 text-white ${
        isMale ? 'rounded-xl' : 'rounded-full'
      } ${SIZE_MAP[size]}`}
      style={{
        background: `radial-gradient(circle at 30% 25%, ${z.accentColor}, ${z.color} 72%)`,
        border: `2.5px solid ${borderColor}`,
        boxShadow: isMale
          ? '0 2px 0 rgba(12, 74, 110, 0.85), inset 0 0 0 1.5px rgba(56,189,248,0.55)'
          : '0 2px 0 rgba(131, 24, 67, 0.85), inset 0 0 0 1.5px rgba(244,114,182,0.65)',
      }}
      title={`${z.name} (${z.englishName}) — ${z.skillName}`}
      aria-label={z.name}
    >
      {/* Cute ribbon bow on Female avatars for instant distinction */}
      {!isMale && (
        <svg
          viewBox="0 0 20 12"
          className={`pointer-events-none absolute ${
            size === 'xs'
              ? 'w-3.5 h-2 -top-1 -right-0.5'
              : size === 'sm'
                ? 'w-4 h-2.5 -top-1.5 -right-0.5'
                : 'w-5 h-3 -top-1.5 right-0'
          } rotate-[18deg] drop-shadow-sm`}
          aria-hidden="true"
        >
          <path d="M10 6 L2 1.5 L2.5 10.5 Z" fill="#f43f5e" stroke="#161936" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M10 6 L18 1.5 L17.5 10.5 Z" fill="#f43f5e" stroke="#161936" strokeWidth="1.2" strokeLinejoin="round" />
          <circle cx="10" cy="6" r="2.2" fill="#fde047" stroke="#161936" strokeWidth="1" />
        </svg>
      )}
      <span className="drop-shadow-sm leading-none">{z.symbol}</span>
      <span
        className={`absolute rounded-full flex items-center justify-center font-black leading-none border-[1.5px] border-white text-white shadow-sm ${GENDER_BADGE_MAP[size]} ${
          isMale ? 'bg-sky-500' : 'bg-pink-500'
        }`}
        aria-hidden="true"
      >
        {isMale ? '♂' : '♀'}
      </span>
    </div>
  );
}
