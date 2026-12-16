import React from 'react';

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
      className="flex items-center gap-2.5 group text-left select-none focus:outline-hidden"
      title="vayun.xyz_ Home"
    >
      {/* Signature Crimson + Cyan Modular V-Mark Badge */}
      <div className="relative w-7 h-7 rounded-lg bg-[#E51A24] flex items-center justify-center shrink-0 shadow-sm border border-white/15 overflow-hidden">
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
          <path
            d="M4.5 6L11.5 18.5L15.2 12L19.5 6"
            stroke="#1CC8FF"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M11.5 18.5L15 11.5"
            stroke="#FFFFFF"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {!compact && (
        <span
          className={`font-mono font-bold text-[15px] tracking-tight flex items-baseline ${
            isLight ? 'text-[#0B0D12]' : 'text-[#F4F7FA]'
          }`}
        >
          <span>vayun.xyz</span>
          <span className="text-[#1CC8FF] animate-cursor-blink ml-[1px]">_</span>
        </span>
      )}
    </button>
  );
};
