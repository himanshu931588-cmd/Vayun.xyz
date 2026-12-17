import React from 'react';
import logoImg from '../../assets/logo.png';

interface VayunLogoProps {
  size?: number | string;
  className?: string;
  variant?: 'squircle' | 'raw';
  alt?: string;
}

export const VayunLogo: React.FC<VayunLogoProps> = ({
  size = 30,
  className = '',
  variant = 'squircle',
  alt = 'vayun.xyz_'
}) => {
  const dimension = typeof size === 'number' ? `${size}px` : size;

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 overflow-hidden bg-white ${
        variant === 'squircle'
          ? 'rounded-[24%] shadow-sm border border-[#CBD5E1] dark:border-white/20'
          : ''
      } ${className}`}
      style={{ width: dimension, height: dimension }}
    >
      <img
        src={logoImg}
        alt={alt}
        className="w-full h-full object-cover scale-[1.18] select-none pointer-events-none"
        loading="eager"
      />
    </div>
  );
};

export default VayunLogo;
