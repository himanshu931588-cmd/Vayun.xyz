import React, { useEffect, useRef, useState } from 'react';
import { Box, Layers, Terminal, Cpu, Shield } from 'lucide-react';
import blenderCyberDark from '../../assets/blender-cyber-dark.jpg';
import blenderCyberLight from '../../assets/blender-cyber-light.jpg';
import { VayunLogo } from '../common/VayunLogo';

interface BlenderCyberStageProps {
  theme: 'dark' | 'light';
}

type StageMode = 'hybrid' | 'cycles' | 'wireframe';

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

// Golden ratio icosahedron vertices for crisp 3D Blender-style wireframe core
const PHI = (1 + Math.sqrt(5)) / 2;
const RAW_VERTS: Vec3[] = [
  [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0],
  [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI],
  [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1]
].map(([x, y, z]) => {
  const len = Math.hypot(x, y, z);
  return { x: x / len, y: y / len, z: z / len };
});

const ICO_EDGES: [number, number][] = [
  [0, 1], [0, 5], [0, 7], [0, 10], [0, 11],
  [1, 5], [1, 7], [1, 8], [1, 9],
  [2, 3], [2, 4], [2, 6], [2, 10], [2, 11],
  [3, 4], [3, 6], [3, 8], [3, 9],
  [4, 5], [4, 9], [4, 11],
  [5, 9], [5, 11],
  [6, 7], [6, 8], [6, 10],
  [7, 8], [7, 10],
  [8, 9], [10, 11]
];

// Inner octahedron core
const INNER_VERTS: Vec3[] = [
  { x: 0.55, y: 0, z: 0 },
  { x: -0.55, y: 0, z: 0 },
  { x: 0, y: 0.55, z: 0 },
  { x: 0, y: -0.55, z: 0 },
  { x: 0, y: 0, z: 0.55 },
  { x: 0, y: 0, z: -0.55 }
];

const INNER_EDGES: [number, number][] = [
  [0, 2], [0, 3], [0, 4], [0, 5],
  [1, 2], [1, 3], [1, 4], [1, 5],
  [2, 4], [4, 3], [3, 5], [5, 2]
];

export const BlenderCyberStage: React.FC<BlenderCyberStageProps> = ({ theme }) => {
  const isLight = theme === 'light';
  const [stageMode, setStageMode] = useState<StageMode>('hybrid');
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef({ tx: 0, ty: 0 });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    pointerRef.current = { tx: nx * 0.9, ty: ny * 0.9 };
    setTilt({ rx: -ny * 8, ry: nx * 10 });
  };

  const handlePointerLeave = () => {
    pointerRef.current = { tx: 0, ty: 0 };
    setTilt({ rx: 0, ry: 0 });
  };

  useEffect(() => {
    if (stageMode === 'cycles') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let angleY = 0;
    let angleX = 0.38;

    const renderFrame = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w > 0 && h > 0) {
        if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
          canvas.width = Math.round(w * dpr);
          canvas.height = Math.round(h * dpr);
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        angleY += 0.008 + pointerRef.current.tx * 0.015;
        angleX += (0.38 + pointerRef.current.ty * 0.55 - angleX) * 0.06;

        // Center mesh slightly right in hybrid mode so left area stays legible
        const cx = stageMode === 'hybrid' ? w * 0.68 : w * 0.5;
        const cy = h * 0.5;
        const scale = Math.min(w, h) * (stageMode === 'hybrid' ? 0.34 : 0.38);

        const project = (v: Vec3, rotOffset = 0) => {
          const ay = angleY + rotOffset;
          const cosY = Math.cos(ay);
          const sinY = Math.sin(ay);
          const cosX = Math.cos(angleX);
          const sinX = Math.sin(angleX);

          const x1 = v.x * cosY - v.z * sinY;
          const z1 = v.x * sinY + v.z * cosY;
          const y2 = v.y * cosX - z1 * sinX;
          const z2 = v.y * sinX + z1 * cosX;

          const perspective = 2.6 / (2.6 - z2);
          return {
            sx: cx + x1 * scale * perspective,
            sy: cy + y2 * scale * perspective,
            z: z2
          };
        };

        // Subtle orbital telemetry ring
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(cx, cy, scale * 1.28, scale * 0.38, -0.22, 0, Math.PI * 2);
        ctx.strokeStyle = isLight ? 'rgba(2, 132, 199, 0.32)' : 'rgba(28, 200, 255, 0.35)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 5]);
        ctx.stroke();
        ctx.restore();

        // Outer icosahedron wireframe
        const projOuter = RAW_VERTS.map((v) => project(v));
        ctx.lineWidth = stageMode === 'wireframe' ? 1.35 : 1.05;
        ICO_EDGES.forEach(([a, b]) => {
          const pa = projOuter[a];
          const pb = projOuter[b];
          const alpha = Math.max(0.2, Math.min(0.9, (pa.z + pb.z + 2) * 0.25));
          ctx.beginPath();
          ctx.moveTo(pa.sx, pa.sy);
          ctx.lineTo(pb.sx, pb.sy);
          ctx.strokeStyle = isLight
            ? `rgba(2, 132, 199, ${alpha * (stageMode === 'hybrid' ? 0.55 : 0.85)})`
            : `rgba(28, 200, 255, ${alpha * (stageMode === 'hybrid' ? 0.6 : 0.92)})`;
          ctx.stroke();
        });

        // Inner counter-rotating crimson octahedron
        const projInner = INNER_VERTS.map((v) => project(v, -angleY * 1.6));
        ctx.lineWidth = 1.2;
        INNER_EDGES.forEach(([a, b]) => {
          const pa = projInner[a];
          const pb = projInner[b];
          ctx.beginPath();
          ctx.moveTo(pa.sx, pa.sy);
          ctx.lineTo(pb.sx, pb.sy);
          ctx.strokeStyle = isLight
            ? 'rgba(229, 26, 36, 0.58)'
            : 'rgba(229, 26, 36, 0.72)';
          ctx.stroke();
        });

        // glowing vertex nodes
        projOuter.forEach((p, idx) => {
          const r = idx % 3 === 0 ? 2.6 : 1.8;
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2);
          ctx.fillStyle = idx % 4 === 0 ? '#E51A24' : isLight ? '#0284C7' : '#1CC8FF';
          ctx.fill();
        });
      }
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [stageMode, isLight]);

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative rounded-2xl border overflow-hidden min-h-[250px] sm:min-h-[290px] flex flex-col justify-between select-none transition-colors ${
        isLight
          ? 'bg-[#EDF2F7] border-[#CBD5E1] shadow-sm'
          : 'bg-[#07090D] border-[#222838]'
      }`}
    >
      {/* Blender Cycles 3D Render Layer (with cursor 3D parallax) */}
      {stageMode !== 'wireframe' && (
        <div
          className="absolute inset-0 transition-transform duration-200 ease-out"
          style={{
            transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(1.04)`
          }}
        >
          <img
            src={isLight ? blenderCyberLight : blenderCyberDark}
            alt="Blender 3D Cipher Core Render"
            className={`w-full h-full object-cover ${
              isLight ? 'object-center opacity-95' : 'object-right opacity-95'
            }`}
          />
          <div
            className={`absolute inset-0 ${
              isLight
                ? 'bg-gradient-to-r from-[#F8FAFC]/85 via-[#F8FAFC]/20 to-transparent'
                : 'bg-gradient-to-r from-[#07090D]/90 via-[#07090D]/30 to-transparent'
            }`}
          />
        </div>
      )}

      {/* Subtle Hacker Scanline Overlay (Dark Mode) / Blueprint Grid (Light Mode) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: isLight
            ? 'linear-gradient(to right, rgba(2,132,199,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(2,132,199,0.05) 1px, transparent 1px)'
            : 'repeating-linear-gradient(0deg, rgba(28,200,255,0.03) 0px, rgba(28,200,255,0.03) 1px, transparent 1px, transparent 4px)',
          backgroundSize: isLight ? '28px 28px' : undefined
        }}
      />

      {/* Interactive 3D Canvas Mesh */}
      {stageMode !== 'cycles' && (
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none"
        />
      )}

      {/* Top Blender / Hacker Viewport Bar */}
      <div className="relative z-10 p-3 sm:p-3.5 flex items-center justify-between gap-2">
        <div
          className={`px-2 py-1 rounded-lg border text-[10px] font-mono flex items-center gap-2 backdrop-blur-md ${
            isLight
              ? 'bg-white/85 border-[#CBD5E1] text-[#0F172A]'
              : 'bg-[#0B0D12]/80 border-[#222838] text-[#F4F7FA]'
          }`}
        >
          <VayunLogo size={18} />
          <span className="w-1.5 h-1.5 rounded-full bg-[#E51A24] animate-pulse" />
          <span className="font-semibold">VAYUN // CORE.BLEND</span>
        </div>

        {/* Viewport Shader Switcher */}
        <div
          className={`p-0.5 rounded-lg border flex items-center gap-0.5 backdrop-blur-md ${
            isLight
              ? 'bg-white/90 border-[#CBD5E1]'
              : 'bg-[#0B0D12]/85 border-[#222838]'
          }`}
        >
          {([
            { id: 'hybrid', label: 'HUD', icon: Layers },
            { id: 'cycles', label: '3D', icon: Box },
            { id: 'wireframe', label: 'MESH', icon: Terminal }
          ] as { id: StageMode; label: string; icon: React.ComponentType<{ className?: string }> }[]).map((m) => {
            const Icon = m.icon;
            const active = stageMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setStageMode(m.id)}
                className={`px-2 py-1 rounded-md text-[10px] font-mono font-semibold flex items-center gap-1 transition-all ${
                  active
                    ? isLight
                      ? 'bg-[#0284C7] text-white'
                      : 'bg-[#1CC8FF] text-[#0B0D12]'
                    : isLight
                    ? 'text-[#475569] hover:text-[#0F172A]'
                    : 'text-[#9AA4B2] hover:text-[#F4F7FA]'
                }`}
              >
                <Icon className="w-3 h-3" />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Hacker Telemetry Readout + Blender Axis Gizmo */}
      <div className="relative z-10 p-3 sm:p-3.5 flex items-end justify-between gap-2">
        <div
          className={`px-2.5 py-2 rounded-xl border text-[10px] font-mono space-y-0.5 backdrop-blur-md ${
            isLight
              ? 'bg-white/85 border-[#CBD5E1] text-[#334155]'
              : 'bg-[#0B0D12]/80 border-[#222838] text-[#9AA4B2]'
          }`}
        >
          <div className="flex items-center gap-1.5">
            <Cpu className={`w-3 h-3 ${isLight ? 'text-[#0284C7]' : 'text-[#1CC8FF]'}`} />
            <span className={isLight ? 'text-[#0F172A] font-semibold' : 'text-[#F4F7FA] font-semibold'}>
              EXEC: LOCAL_WASM_RAM
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Shield className="w-3 h-3 text-[#E51A24]" />
            <span>UPLINK: 0.0 KB/S • AIRGAPPED</span>
          </div>
        </div>

        {/* Blender Axis Triad Indicator */}
        <div
          className={`px-2 py-1 rounded-lg border text-[10px] font-mono font-bold flex items-center gap-2 backdrop-blur-md ${
            isLight
              ? 'bg-white/85 border-[#CBD5E1]'
              : 'bg-[#0B0D12]/80 border-[#222838]'
          }`}
        >
          <span className="text-[#E51A24]">X</span>
          <span className="text-emerald-500">Y</span>
          <span className={isLight ? 'text-[#0284C7]' : 'text-[#1CC8FF]'}>Z</span>
        </div>
      </div>
    </div>
  );
};
