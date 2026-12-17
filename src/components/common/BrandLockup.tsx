import React from 'react';
import { VayunLogo } from './VayunLogo';
import { VayunWordmark } from './VayunWordmark';

interface BrandLockupProps {
  theme?: 'dark' | 'light';
  compact?: boolean;
  onClick?: () => void;
}

export const BrandLockup: React.FC<BrandLockupProps> = ({
  theme = 'dark',
  compact = false,
  onClick
}) => {
  const isLight = theme === 'light';

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-2.5 group text-left select-none focus:outline-hidden min-w-0"
      title="vayun.xyz_ Home"
    >
      <div
        className={`rounded-[26%] p-[1px] transition-all duration-150 shrink-0 ${
          isLight
            ? 'group-hover:shadow-[0_0_12px_rgba(2,132,199,0.28)]'
            : 'group-hover:shadow-[0_0_14px_rgba(28,200,255,0.35)]'
        }`}
      >
        <VayunLogo size={28} />
      </div>

      {!compact && (
        <div className="flex items-center min-w-0 overflow-hidden">
          <VayunWordmark height={18} theme={theme} />
        </div>
      )}
    </button>
  );
};
