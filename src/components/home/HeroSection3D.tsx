import React, { useRef, useState } from 'react';
import { 
  ArrowRight, 
  ArrowDown
} from 'lucide-react';
import { ToolId } from '../../types';
import { TOOLS } from '../../utils/toolsData';
import { CONVERTERS_REGISTRY } from '../../utils/converters/converterMetadata';

interface HeroSection3DProps {
  theme: 'dark' | 'light';
  onSelectTool: (id: ToolId) => void;
  onOpenApiSettings?: () => void;
  onOpenExtension?: () => void;
  onOpenHelpdesk?: () => void;
  hasApiKey: boolean;
}

export const HeroSection3D: React.FC<HeroSection3DProps> = ({
  theme,
  onSelectTool
}) => {
  const isLight = theme === 'light';
  const containerRef = useRef<HTMLDivElement>(null);
  const [mouse, setMouse] = useState({ x: 50, y: 50 });
  const [isHovering, setIsHovering] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setMouse({ x, y });
  };

  const handleScrollToTools = () => {
    const el = document.getElementById('tools-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const converterCount = Object.keys(CONVERTERS_REGISTRY).length;

  const flagshipSuites = [
    {
      id: 'mb-to-kb' as ToolId,
      name: 'MB to KB Compressor',
      tagline: 'Shrink MB files, PDFs & scans to 20KB–500KB',
      badge: 'Low-KB'
    },
    {
      id: 'compress-pdf' as ToolId,
      name: 'Compress PDF',
      tagline: 'Pack PDF streams & images cleanly',
      badge: 'PDF Suite'
    },
    {
      id: 'vayun-convert' as ToolId,
      name: 'Vayun Convert',
      tagline: `${converterCount} client-side format & unit converters`,
      badge: `${converterCount} Tools`
    },
    {
      id: 'vayun-flow' as ToolId,
      name: 'Developer Flow',
      tagline: 'AST call graphs & viva defense',
      badge: 'Flagship'
    }
  ];

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => {
        setIsHovering(false);
        setMouse({ x: 50, y: 50 });
      }}
      className={`relative rounded-2xl sm:rounded-3xl border overflow-hidden transition-all duration-300 ${
        isLight
          ? 'bg-[#FFFDF9]/95 border-[#E8E1D3] shadow-[0_20px_50px_rgba(10,38,24,0.03)] backdrop-blur-md'
          : 'bg-gradient-to-b from-[#0A2419] via-[#061A12] to-[#04120C] border-[#133A27] shadow-2xl shadow-black/80'
      }`}
    >
      {/* Dynamic Ambient Spotlight that follows cursor */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-500"
        style={{
          background: isHovering
            ? `radial-gradient(750px circle at ${mouse.x}% ${mouse.y}%, ${
                isLight ? 'rgba(16,185,129,0.06)' : 'rgba(110,231,183,0.06)'
              }, transparent 80%)`
            : `radial-gradient(600px circle at 50% 50%, ${
                isLight ? 'rgba(16,185,129,0.03)' : 'rgba(110,231,183,0.03)'
              }, transparent 80%)`,
          opacity: 1
        }}
      />

      {/* Subtle Matrix Grid */}
      <div 
        className={`pointer-events-none absolute inset-0 ${isLight ? 'opacity-0' : 'opacity-[0.03]'}`}
        style={{
          backgroundImage: `linear-gradient(${isLight ? '#0A2618' : '#6EE7B7'} 1px, transparent 1px), linear-gradient(90deg, ${isLight ? '#0A2618' : '#6EE7B7'} 1px, transparent 1px)`,
          backgroundSize: '36px 36px'
        }}
      />

      {/* Hero Content: Balanced, Authoritative, Minimal */}
      <div className="relative z-10 p-4 sm:p-10 lg:p-12 space-y-5 sm:space-y-8">
        
        {/* Top Status & Verification Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs font-mono">
          <div className={`inline-flex items-center gap-2 px-2.5 sm:px-3 py-1 rounded-full border tracking-wide ${
            isLight 
              ? 'bg-[#EFE9DC]/90 border-[#DDD3C1] text-[#0A2618] shadow-xs' 
              : 'bg-[#0D2E20]/80 border-[#194E36] text-[#A3C7B5]'
          }`}>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
            <span>Active Workstation • In-Browser RAM</span>
          </div>

          <div className={`hidden sm:flex items-center gap-2 text-[11px] ${
            isLight ? 'text-[#3B5445]' : 'text-[#8AA898]'
          }`}>
            <span>Telemetry: Zero</span>
            <span>•</span>
            <span>Local Compute</span>
            <span>•</span>
            <span>No Accounts Required</span>
          </div>
        </div>

        {/* Main Headline & Description */}
        <div className="space-y-2.5 sm:space-y-4 max-w-3xl">
          <h1 className="text-[1.65rem] sm:text-5xl lg:text-[3.25rem] font-serif tracking-tight leading-[1.15] text-[#0A2618] dark:text-[#FAF7F2]">
            The Autonomous Developer Workstation <br className="hidden sm:inline" />
            <span className={`italic font-serif ${isLight ? 'text-[#12432B]' : 'text-[#6EE7B7]'}`}>
              for High-Velocity Teams.
            </span>
          </h1>

          <p className={`text-xs sm:text-base leading-relaxed font-normal max-w-2xl ${
            isLight ? 'text-[#2D4A39]' : 'text-[#8AA898]'
          }`}>
            Audit code architectures, convert developer formats, shrink MB files to KB, and slash LLM tokens in memory—with zero remote data leakage.
          </p>
        </div>

        {/* 4 Interactive Featured Suite Tiles */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 pt-1">
          {flagshipSuites.map((suite) => (
            <div
              key={suite.id}
              onClick={() => onSelectTool(suite.id)}
              className={`p-3 sm:p-4 rounded-xl sm:rounded-2xl border transition-all duration-200 cursor-pointer group flex flex-col justify-between ${
                isLight 
                  ? 'bg-white/80 border-[#E8E1D3] hover:border-[#1E5638] hover:bg-white hover:shadow-md hover:-translate-y-0.5' 
                  : 'bg-[#0A2419]/80 border-[#123826] hover:border-[#1F593C] hover:bg-[#0D2E20] hover:shadow-lg hover:-translate-y-0.5'
              }`}
            >
              <div className="space-y-1 sm:space-y-1.5">
                <div className="flex items-center justify-between gap-1">
                  <span className={`text-[9px] sm:text-[10px] font-mono font-semibold uppercase tracking-wider px-1.5 sm:px-2 py-0.5 rounded border truncate ${
                    isLight ? 'border-[#E8E1D3] bg-[#F5F0E6] text-[#2D4A39]' : 'border-[#123826] bg-[#061A12] text-[#8AA898]'
                  }`}>
                    {suite.badge}
                  </span>
                  <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all text-emerald-600 dark:text-emerald-400 shrink-0" />
                </div>
                <h3 className={`text-xs sm:text-sm font-serif font-bold tracking-tight pt-0.5 sm:pt-1 leading-snug ${
                  isLight ? 'text-[#0A2618] group-hover:text-[#12432B]' : 'text-[#FAF7F2] group-hover:text-[#6EE7B7]'
                }`}>
                  {suite.name}
                </h3>
                <p className={`text-[10px] sm:text-xs font-mono line-clamp-2 sm:line-clamp-1 ${
                  isLight ? 'text-[#3B5445]' : 'text-[#8AA898]'
                }`}>
                  {suite.tagline}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Clean, Focused Action Controls */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-3 pt-1">
          <button
            onClick={() => onSelectTool('mb-to-kb')}
            className={`col-span-2 sm:col-span-1 px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-[13px] font-mono font-semibold flex items-center justify-center gap-2 transition-all shadow-md active:scale-95 group ${
              isLight 
                ? 'bg-[#0A2618] text-[#FAF7F2] hover:bg-[#12432B] shadow-[#0A2618]/20 hover:shadow-lg hover:shadow-[#0A2618]/30 border border-[#0A2618]' 
                : 'bg-[#FAF7F2] text-[#061A12] hover:bg-[#EAE4D8] hover:shadow-lg hover:shadow-white/10 font-bold'
            }`}
          >
            <span>MB to KB Compressor</span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
          </button>

          <button
            onClick={() => onSelectTool('compress-pdf')}
            className={`px-3 sm:px-4 py-2.5 rounded-xl text-[11px] sm:text-[13px] font-mono font-medium flex items-center justify-center gap-1.5 border transition-all active:scale-95 ${
              isLight 
                ? 'border-[#E8E1D3] bg-[#FFFDF9] hover:bg-[#F5F0E6] text-[#0A2618] shadow-xs hover:border-[#DDD3C1]' 
                : 'border-[#123826] bg-[#0A2419] hover:bg-[#0E3223] text-[#FAF7F2]'
            }`}
          >
            <span>Compress PDF</span>
          </button>

          <button
            onClick={handleScrollToTools}
            className={`px-3 sm:px-4 py-2.5 rounded-xl text-[11px] sm:text-[13px] font-mono font-medium flex items-center justify-center gap-1.5 border sm:border-transparent transition-all select-none ${
              isLight 
                ? 'border-[#E8E1D3] text-[#2D4A39] hover:text-[#0A2618] hover:bg-[#EFE9DC]/70' 
                : 'border-[#123826] text-[#8AA898] hover:text-[#FAF7F2] hover:bg-[#0A2419]'
            }`}
          >
            <span>All {TOOLS.length} Tools</span>
            <ArrowDown className="w-3.5 h-3.5 opacity-70" />
          </button>
        </div>
      </div>
    </div>
  );
};
