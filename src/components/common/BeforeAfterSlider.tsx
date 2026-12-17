import React, { useState } from 'react';

interface BeforeAfterSliderProps {
  beforeUrl: string;
  afterUrl: string;
  beforeLabel?: string;
  afterLabel?: string;
  theme?: 'dark' | 'light';
}

export const BeforeAfterSlider: React.FC<BeforeAfterSliderProps> = ({
  beforeUrl,
  afterUrl,
  beforeLabel = 'Original',
  afterLabel = 'Processed',
  theme = 'dark'
}) => {
  const [position, setPosition] = useState(50);
  const isLight = theme === 'light';

  return (
    <div className="space-y-2.5">
      <div
        className={`relative w-full h-64 sm:h-80 rounded-xl overflow-hidden border select-none flex items-center justify-center ${
          isLight ? 'bg-[#F8FAFC] border-[#E2E8F0]' : 'bg-[#0B0D12] border-[#222838]'
        }`}
      >
        {/* Processed (After) Full Image */}
        <img
          src={afterUrl}
          alt={afterLabel}
          className="max-h-full max-w-full object-contain pointer-events-none"
        />

        {/* Original (Before) Clipped Overlay */}
        <div
          className="absolute inset-0 flex items-center justify-center overflow-hidden pointer-events-none"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        >
          <img
            src={beforeUrl}
            alt={beforeLabel}
            className="max-h-full max-w-full object-contain"
          />
        </div>

        {/* Divider Line & Handle */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-[#1CC8FF] shadow-[0_0_12px_rgba(28,200,255,0.8)] pointer-events-none"
          style={{ left: `${position}%` }}
        >
          <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-[#1CC8FF] text-[#0B0D12] flex items-center justify-center text-[10px] font-mono font-bold shadow-lg">
            ↔
          </div>
        </div>

        {/* Corner Labels */}
        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-black/75 text-[#F4F7FA] text-[10px] font-mono">
          {beforeLabel}
        </span>
        <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-[#1CC8FF] text-[#0B0D12] text-[10px] font-mono font-bold">
          {afterLabel}
        </span>

        {/* Invisible full-area range slider for effortless drag & touch */}
        <input
          type="range"
          min={0}
          max={100}
          value={position}
          onChange={(e) => setPosition(parseInt(e.target.value, 10))}
          aria-label="Before and after comparison slider"
          className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
        />
      </div>

      <div className={`flex items-center justify-between text-[11px] font-mono ${isLight ? 'text-[#64748B]' : 'text-[#9AA4B2]'}`}>
        <span>Slide to compare {beforeLabel} vs {afterLabel}</span>
        <span className={`font-semibold ${isLight ? 'text-[#0284C7]' : 'text-[#1CC8FF]'}`}>{position}% / {100 - position}%</span>
      </div>
    </div>
  );
};
