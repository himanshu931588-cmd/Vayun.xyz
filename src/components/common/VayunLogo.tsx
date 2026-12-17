import React from 'react';
import brandLogoImg from '../../assets/vayun-brand-logo.jpg';

interface VayunLogoProps {
  size?: number | string;
  className?: string;
  variant?: 'emblem' | 'full' | 'squircle' | 'raw';
  alt?: string;
}

export const VayunLogo: React.FC<VayunLogoProps> = ({
  size = 34,
  className = '',
  variant = 'emblem',
  alt = 'vayun.xyz_'
}) => {
  const dimension = typeof size === 'number' ? `${size}px` : size;
  const isFull = variant === 'full';

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 overflow-hidden bg-[#C8101A] ${
        variant === 'raw'
          ? ''
          : 'rounded-xl shadow-[0_0_16px_rgba(229,26,36,0.28)] border border-[#E51A24]/60'
      } ${className}`}
      style={{ width: dimension, height: dimension }}
    >
      <img
        src={brandLogoImg}
        alt={alt}
        className={`w-full h-full object-cover select-none pointer-events-none ${
          isFull ? 'object-center scale-[1.04]' : 'object-[50%_38%] scale-[2.45]'
        }`}
        loading="eager"
      />
    </div>
  );
};

export default VayunLogo;
