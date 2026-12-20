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
  xs: 'w-3 h-3 text-[7.5px] -bottom-0.5 -right-0.5',
  sm: 'w-3.5 h-3.5 text-[8.5px] -bottom-0.5 -right-0.5',
  md: 'w-4 h-4 text-[9.5px] -bottom-0.5 -right-0.5',
  lg: 'w-5 h-5 text-[11px] bottom-0 right-0',
};

export function ZodiacAvatar({ zodiacId, size = 'md', ringColor }: ZodiacAvatarProps) {
  const z = ZODIAC_MAP[zodiacId];
  const isMale = z.gender === 'MALE';
  return (
    <div
      className={`relative rounded-full flex items-center justify-center font-bold select-none shrink-0 text-white ${SIZE_MAP[size]}`}
      style={{
        background: `radial-gradient(circle at 30% 25%, ${z.accentColor}, ${z.color} 70%)`,
        border: `2.5px solid ${ringColor ?? '#1D2142'}`,
        boxShadow: '0 2px 0 rgba(18, 21, 44, 0.75)',
      }}
      title={`${z.name} (${z.englishName}) — ${z.skillName}`}
      aria-label={z.name}
    >
      <span className="drop-shadow-sm leading-none">{z.symbol}</span>
      <span
        className={`absolute rounded-full flex items-center justify-center font-black leading-none border border-[#12152c] text-white ${GENDER_BADGE_MAP[size]} ${
          isMale ? 'bg-sky-500' : 'bg-pink-500'
        }`}
        aria-hidden="true"
      >
        {isMale ? '♂' : '♀'}
      </span>
    </div>
  );
}
