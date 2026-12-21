import React, { useEffect, useRef } from 'react';

interface ChristmasSnowProps {
  enabled: boolean;
  theme: 'dark' | 'light';
}

export const ChristmasSnowCanvas: React.FC<ChristmasSnowProps> = ({ enabled, theme }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!enabled) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const count = 48;
    const flakes = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 1.2 + Math.random() * 2.6,
      vy: 0.45 + Math.random() * 1.05,
      vx: (Math.random() - 0.5) * 0.45,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.25 + Math.random() * 0.5
    }));

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const f of flakes) {
        f.phase += 0.015;
        f.y += f.vy;
        f.x += f.vx + Math.sin(f.phase) * 0.3;

        if (f.y > canvas.height + 6) {
          f.y = -6;
          f.x = Math.random() * canvas.width;
        }
        if (f.x > canvas.width + 6) f.x = -6;
        if (f.x < -6) f.x = canvas.width + 6;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle =
          theme === 'light'
            ? `rgba(14, 116, 144, ${f.alpha * 0.55})`
            : `rgba(240, 249, 255, ${f.alpha})`;
        ctx.fill();
      }
      animId = requestAnimationFrame(render);
    };

    render();
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [enabled, theme]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-30"
      aria-hidden="true"
    />
  );
};

const BULB_COLORS = [
  { fill: '#E51A24', glow: 'rgba(229, 26, 36, 0.75)' },
  { fill: '#10B981', glow: 'rgba(16, 185, 129, 0.75)' },
  { fill: '#FBBF24', glow: 'rgba(251, 191, 36, 0.8)' },
  { fill: '#38BDF8', glow: 'rgba(56, 189, 248, 0.75)' }
];

export const ChristmasLightsGarland: React.FC<{ theme?: 'dark' | 'light' }> = ({ theme = 'dark' }) => {
  const bulbs = Array.from({ length: 24 }, (_, i) => ({
    idx: i,
    color: BULB_COLORS[i % BULB_COLORS.length],
    odd: i % 2 === 1
  }));

  return (
    <div
      className={`w-full overflow-hidden select-none pointer-events-none relative h-4 border-b ${
        theme === 'light' ? 'border-[#DFD2B8]/70' : 'border-[#1E3A2F]/50'
      }`}
      aria-hidden="true"
    >
      <div
        className={`absolute inset-x-0 top-0 h-[2px] ${
          theme === 'light' ? 'bg-emerald-800/40' : 'bg-emerald-500/35'
        }`}
      />
      <div className="max-w-[1440px] mx-auto px-3 flex items-start justify-between">
        {bulbs.map((b) => (
          <div key={b.idx} className="flex flex-col items-center">
            <div className="w-[2px] h-1 bg-emerald-700/70" />
            <span
              className={`w-2 h-2.5 rounded-full ${b.odd ? 'xmas-twinkle-odd' : 'xmas-twinkle-even'}`}
              style={{
                backgroundColor: b.color.fill,
                boxShadow: `0 0 8px ${b.color.glow}`
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
};
