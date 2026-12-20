import React from 'react';
import skillArtUrl from '../assets/images/zodiac_skill_card_art_1797658915392.jpg';
import { ZodiacCharacter } from '../types/game';

interface SkillArtworkProps {
  zodiac: ZodiacCharacter;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const BADGE_SIZE: Record<NonNullable<SkillArtworkProps['size']>, string> = {
  sm: 'w-7 h-7 sm:w-8 sm:h-8 text-sm sm:text-base border-[2px]',
  md: 'w-9 h-9 text-lg border-[2.5px]',
  lg: 'w-12 h-12 sm:w-14 sm:h-14 text-2xl sm:text-[28px] border-[3px]',
};

export const SkillArtwork: React.FC<SkillArtworkProps> = ({
  zodiac,
  size = 'md',
  className = 'w-full h-full',
}) => {
  return (
    <div className={`relative overflow-hidden select-none ${className}`}>
      <img
        src={skillArtUrl}
        alt={zodiac.skillName}
        draggable={false}
        className="w-full h-full object-cover object-center pointer-events-none"
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `radial-gradient(circle at center, rgba(18,12,40,0.22) 0%, ${zodiac.color}88 100%)`,
        }}
      />
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div
          className={`rounded-full border-white flex items-center justify-center font-extrabold text-white shadow-[0_3px_12px_rgba(0,0,0,0.55)] ring-2 ring-[#1d2142] leading-none ${BADGE_SIZE[size]}`}
          style={{
            background: `radial-gradient(circle at 30% 25%, ${zodiac.accentColor}, ${zodiac.color} 72%)`,
          }}
          aria-hidden="true"
        >
          <span className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">{zodiac.symbol}</span>
        </div>
      </div>
    </div>
  );
};
