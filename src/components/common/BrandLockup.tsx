import React from 'react';
import { VayunLogo } from './VayunLogo';

interface BrandLockupProps {
  theme?: 'dark' | 'light';
  compact?: boolean;
  large?: boolean;
  onClick?: () => void;
}

export const BrandLockup: React.FC<BrandLockupProps> = ({
  theme = 'dark',
  compact = false,
  large = false,
  onClick
}) => {
  const isLight = theme === 'light';

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-3 group text-left select-none focus:outline-hidden min-w-0"
      title="vayun.xyz_ Home"
    >
      <div
        className={`rounded-xl transition-all duration-150 shrink-0 ${
          isLight
            ? 'group-hover:shadow-[0_0_14px_rgba(2,132,199,0.3)]'
            : 'group-hover:shadow-[0_0_16px_rgba(28,200,255,0.4)]'
        }`}
      >
        <VayunLogo size={large ? 44 : 34} />
      </div>

      {!compact && (
        <span
          className={`font-display font-bold tracking-tight flex items-baseline truncate ${
            large ? 'text-2xl sm:text-[26px]' : 'text-[19px]'
          } ${isLight ? 'text-[#0F172A]' : 'text-[#F4F7FA]'}`}
        >
          <span>vayun.xyz</span>
          <span
            className={`animate-cursor-blink ml-[1px] font-mono ${
              isLight ? 'text-[#0284C7]' : 'text-[#1CC8FF]'
            }`}
          >
            _
          </span>
        </span>
      )}
    </button>
  );
};
