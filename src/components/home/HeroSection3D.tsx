import React, { useRef, useState, useEffect } from 'react';
import {
  ArrowRight,
  ArrowDown,
  Upload,
  Download,
  RefreshCw,
  Check,
  Sparkles
} from 'lucide-react';
import { ToolId } from '../../types';
import { TOOLS } from '../../utils/toolsData';
import { CONVERTERS_REGISTRY } from '../../utils/converters/converterMetadata';
import {
  compressAnyFileToTargetKb,
  formatFileBytes,
  CompressionResult
} from '../../utils/kbCompressor';
import {
  convertDataSize,
  convertNumberToWordsInr,
  convertUnixTimestamp,
  convertHexToRgbHsl
} from '../../utils/converters';

interface HeroSection3DProps {
  theme: 'dark' | 'light';
  onSelectTool: (id: ToolId) => void;
  onOpenApiSettings?: () => void;
  onOpenExtension?: () => void;
  onOpenHelpdesk?: () => void;
  hasApiKey: boolean;
}

const QUICK_KB_TARGETS = [20, 50, 100, 500];

const QUICK_CONVERT_SAMPLES = [
  { label: '5 MB', value: '5 MB', hint: 'Storage' },
  { label: '₹125000', value: '125000', hint: 'INR Words' },
  { label: '1735000000', value: '1735000000', hint: 'Unix → IST' },
  { label: '#10b981', value: '#10b981', hint: 'HEX → RGB' }
];

export const HeroSection3D: React.FC<HeroSection3DProps> = ({
  theme,
  onSelectTool
}) => {
  const isLight = theme === 'light';
  const containerRef = useRef<HTMLDivElement>(null);
  const [mouse, setMouse] = useState({ x: 50, y: 50 });
  const [isHovering, setIsHovering] = useState(false);

  // Interactive Quick Studio state
  const [studioTab, setStudioTab] = useState<'compress' | 'convert'>('compress');
  const [quickTargetKb, setQuickTargetKb] = useState<number>(50);
  const [quickBusy, setQuickBusy] = useState(false);
  const [quickDragging, setQuickDragging] = useState(false);
  const [quickResult, setQuickResult] = useState<CompressionResult | null>(null);
  const [quickError, setQuickError] = useState<string | null>(null);

  // Instant Convert state
  const [quickInput, setQuickInput] = useState('5 MB');
  const [quickOutput, setQuickOutput] = useState('');
  const [quickToolJump, setQuickToolJump] = useState<ToolId>('data-size-converter');

  useEffect(() => {
    return () => {
      if (quickResult?.url) URL.revokeObjectURL(quickResult.url);
    };
  }, [quickResult]);

  useEffect(() => {
    const val = quickInput.trim();
    if (!val) {
      setQuickOutput('');
      return;
    }

    if (val.startsWith('#')) {
      const res = convertHexToRgbHsl(val);
      setQuickOutput(res.error || res.output);
      setQuickToolJump('hex-to-rgb');
    } else if (/^\d+(\.\d+)?\s*(b|kb|mb|gb|tb|kib|mib|gib|bytes?)$/i.test(val)) {
      const res = convertDataSize(val, 'MB');
      if (res.data) {
        setQuickOutput(
          `${res.data.binary.kib.toLocaleString('en-US', { maximumFractionDigits: 2 })} KB (Binary 1024)\n${res.data.decimal.kb.toLocaleString('en-US', { maximumFractionDigits: 2 })} KB (Decimal 1000)\n${res.data.binary.mib.toLocaleString('en-US', { maximumFractionDigits: 4 })} MB`
        );
      } else {
        setQuickOutput(res.error || '');
      }
      setQuickToolJump('data-size-converter');
    } else if (/^\d{9,13}$/.test(val)) {
      const res = convertUnixTimestamp(val);
      setQuickOutput(res.error || res.output);
      setQuickToolJump('unix-timestamp');
    } else if (/^₹?\s*[\d,]+(\.\d+)?$/.test(val)) {
      const cleanNum = val.replace(/[₹,\s]/g, '');
      const res = convertNumberToWordsInr(cleanNum);
      setQuickOutput(res.error || `${res.formattedInr}\n${res.output}`);
      setQuickToolJump('number-to-words-inr');
    } else {
      const res = convertDataSize(val, 'MB');
      setQuickOutput(res.error || res.output);
      setQuickToolJump('data-size-converter');
    }
  }, [quickInput]);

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

  const handleQuickCompress = async (file: File, targetKbOverride?: number) => {
    setQuickBusy(true);
    setQuickError(null);
    const kb = targetKbOverride ?? quickTargetKb;
    try {
      const res = await compressAnyFileToTargetKb(file, {
        targetKb: kb,
        format: 'image/jpeg',
        preset: 'auto'
      });
      setQuickResult(res);
    } catch (err: any) {
      setQuickError(err?.message || 'Unable to compress selected file.');
    } finally {
      setQuickBusy(false);
    }
  };

  // Generates a realistic high-resolution sample image (~1+ MB) in RAM so visitors can test immediately
  const handleRunDemoSample = async () => {
    setQuickBusy(true);
    setQuickError(null);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1600;
      canvas.height = 1000;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const grad = ctx.createLinearGradient(0, 0, 1600, 1000);
        grad.addColorStop(0, '#061A12');
        grad.addColorStop(0.5, '#12432B');
        grad.addColorStop(1, '#FAF7F2');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 1600, 1000);

        // Add textured grain so uncompressed PNG is genuinely large (~1 MB+)
        for (let i = 0; i < 6500; i++) {
          ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(10,38,24,0.18)';
          ctx.fillRect((i * 73) % 1600, (i * 137) % 1000, 14, 14);
        }
        ctx.fillStyle = '#FAF7F2';
        ctx.font = 'bold 54px Georgia, serif';
        ctx.fillText('Vayun.xyz • Sample Document Scan', 120, 480);
        ctx.font = '28px monospace';
        ctx.fillText('Generated 100% locally in browser RAM', 120, 540);
      }
      const sampleBlob: Blob | null = await new Promise((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png')
      );
      if (sampleBlob) {
        const demoFile = new File([sampleBlob], 'sample-document-scan.png', {
          type: 'image/png'
        });
        await handleQuickCompress(demoFile, quickTargetKb);
      }
    } catch {
      setQuickError('Could not generate sample.');
      setQuickBusy(false);
    }
  };

  const converterCount = Object.keys(CONVERTERS_REGISTRY).length;

  const flagshipSuites = [
    {
      id: 'mb-to-kb' as ToolId,
      name: 'MB to KB Compressor',
      tagline: 'Shrink MB photos, PDFs & scans to 20KB–500KB',
      badge: 'Most Popular'
    },
    {
      id: 'compress-pdf' as ToolId,
      name: 'Compress PDF',
      tagline: 'Pack heavy PDF streams & images cleanly',
      badge: 'PDF Suite'
    },
    {
      id: 'vayun-convert' as ToolId,
      name: 'Vayun Convert',
      tagline: `${converterCount} format, JSON, JWT & unit converters`,
      badge: `${converterCount} Tools`
    },
    {
      id: 'resume-builder' as ToolId,
      name: 'Resume & Invoicing',
      tagline: 'ATS executive CVs, GST invoices & PayLinks',
      badge: 'Everyday'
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
          ? 'bg-[#FFFDF9]/95 border-[#E8E1D3] shadow-[0_20px_50px_rgba(10,38,24,0.04)] backdrop-blur-md'
          : 'bg-gradient-to-b from-[#0A2419] via-[#061A12] to-[#04120C] border-[#133A27] shadow-2xl shadow-black/80'
      }`}
    >
      {/* Dynamic Ambient Spotlight that follows cursor */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-500"
        style={{
          background: isHovering
            ? `radial-gradient(750px circle at ${mouse.x}% ${mouse.y}%, ${
                isLight ? 'rgba(16,185,129,0.06)' : 'rgba(110,231,183,0.07)'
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

      <div className="relative z-10 p-4 sm:p-8 lg:p-11 space-y-6 sm:space-y-8">
        {/* Top Status & Verification Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs font-mono">
          <div className={`inline-flex items-center gap-2 px-2.5 sm:px-3 py-1 rounded-full border tracking-wide ${
            isLight
              ? 'bg-[#EFE9DC]/90 border-[#DDD3C1] text-[#0A2618] shadow-xs'
              : 'bg-[#0D2E20]/80 border-[#194E36] text-[#A3C7B5]'
          }`}>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
            <span>100% Free • Zero Uploads • Runs in Browser RAM</span>
          </div>

          <div className={`hidden sm:flex items-center gap-2 text-[11px] ${
            isLight ? 'text-[#3B5445]' : 'text-[#8AA898]'
          }`}>
            <span>No Login Needed</span>
            <span>•</span>
            <span>Instant Results</span>
            <span>•</span>
            <span>{TOOLS.length} Built-in Tools</span>
          </div>
        </div>

        {/* Interactive 2-Column Studio Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          {/* Left Column: Clear Human-Friendly Pitch + Quick CTAs */}
          <div className="lg:col-span-7 space-y-4 sm:space-y-5">
            <h1 className="text-[1.7rem] sm:text-4xl lg:text-[3rem] font-serif tracking-tight leading-[1.13] text-[#0A2618] dark:text-[#FAF7F2]">
              Fast Tools Everyone Can Use —{' '}
              <span className={`italic font-serif ${isLight ? 'text-[#12432B]' : 'text-[#6EE7B7]'}`}>
                Right in Your Browser.
              </span>
            </h1>

            <p className={`text-xs sm:text-base leading-relaxed font-normal max-w-xl ${
              isLight ? 'text-[#2D4A39]' : 'text-[#8AA898]'
            }`}>
              Shrink heavy MB photos and PDFs down to exact KB limits for forms, convert developer formats, build resumes, and create GST invoices—privately on your own device with zero sign-up.
            </p>

            {/* Intent Quick Actions */}
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-3 pt-1">
              <button
                onClick={() => onSelectTool('mb-to-kb')}
                className={`col-span-2 sm:col-span-1 px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-[13px] font-mono font-semibold flex items-center justify-center gap-2 transition-all shadow-md active:scale-95 group ${
                  isLight
                    ? 'bg-[#0A2618] text-[#FAF7F2] hover:bg-[#12432B] border border-[#0A2618]'
                    : 'bg-[#FAF7F2] text-[#061A12] hover:bg-[#EAE4D8] font-bold'
                }`}
              >
                <span>Open MB → KB Studio</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </button>

              <button
                onClick={() => onSelectTool('vayun-flow')}
                className={`px-3 sm:px-4 py-2.5 rounded-xl text-[11px] sm:text-[13px] font-mono font-medium flex items-center justify-center gap-1.5 border transition-all active:scale-95 ${
                  isLight
                    ? 'border-[#E8E1D3] bg-[#FFFDF9] hover:bg-[#F5F0E6] text-[#0A2618] shadow-xs'
                    : 'border-[#123826] bg-[#0A2419] hover:bg-[#0E3223] text-[#FAF7F2]'
                }`}
              >
                <span>Vayun Flow</span>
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

          {/* Right Column: Live Interactive Quick-Try Sandbox (Drop MB File or Convert Immediately) */}
          <div className="lg:col-span-5">
            <div className={`p-4 sm:p-5 rounded-2xl border space-y-3.5 transition-all ${
              isLight
                ? 'bg-[#FAF7F2] border-[#DDD3C1] shadow-sm'
                : 'bg-[#04120C]/90 border-[#194E36] shadow-xl shadow-black/50'
            }`}>
              {/* Studio Switcher Tabs */}
              <div className="flex items-center justify-between gap-2">
                <div className={`p-1 rounded-xl border flex items-center gap-1 flex-1 ${
                  isLight ? 'bg-[#EFE9DC] border-[#DDD3C1]' : 'bg-[#061A12] border-[#123826]'
                }`}>
                  <button
                    type="button"
                    onClick={() => setStudioTab('compress')}
                    className={`flex-1 py-1.5 px-2.5 rounded-lg text-[11px] font-mono font-semibold transition-all ${
                      studioTab === 'compress'
                        ? isLight
                          ? 'bg-[#FFFDF9] text-[#0A2618] shadow-xs'
                          : 'bg-[#0D2E20] text-[#6EE7B7] border border-[#194E36]'
                        : isLight ? 'text-[#3B5445]' : 'text-[#8AA898]'
                    }`}
                  >
                    Quick MB → KB
                  </button>
                  <button
                    type="button"
                    onClick={() => setStudioTab('convert')}
                    className={`flex-1 py-1.5 px-2.5 rounded-lg text-[11px] font-mono font-semibold transition-all ${
                      studioTab === 'convert'
                        ? isLight
                          ? 'bg-[#FFFDF9] text-[#0A2618] shadow-xs'
                          : 'bg-[#0D2E20] text-[#6EE7B7] border border-[#194E36]'
                        : isLight ? 'text-[#3B5445]' : 'text-[#8AA898]'
                    }`}
                  >
                    Instant Convert
                  </button>
                </div>
              </div>

              {studioTab === 'compress' ? (
                <div className="space-y-3">
                  {/* Quick KB Target Pills */}
                  <div className="grid grid-cols-4 gap-1.5">
                    {QUICK_KB_TARGETS.map((kb) => (
                      <button
                        key={kb}
                        type="button"
                        onClick={() => setQuickTargetKb(kb)}
                        className={`py-1.5 rounded-lg border text-[11px] font-mono font-semibold transition-all ${
                          quickTargetKb === kb
                            ? isLight
                              ? 'bg-[#0A2618] text-[#FAF7F2] border-[#0A2618]'
                              : 'bg-[#FAF7F2] text-[#061A12] border-[#FAF7F2]'
                            : isLight
                            ? 'bg-[#FFFDF9] border-[#E8E1D3] text-[#0A2618]'
                            : 'bg-[#0A2419] border-[#123826] text-[#A3C7B5]'
                        }`}
                      >
                        ≤ {kb} KB
                      </button>
                    ))}
                  </div>

                  {/* Interactive Dropzone */}
                  <label
                    onDragOver={(e) => {
                      e.preventDefault();
                      setQuickDragging(true);
                    }}
                    onDragLeave={() => setQuickDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setQuickDragging(false);
                      const f = e.dataTransfer.files?.[0];
                      if (f) handleQuickCompress(f);
                    }}
                    className={`border-2 border-dashed rounded-xl p-5 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                      quickDragging
                        ? 'border-emerald-500 bg-emerald-500/10'
                        : isLight
                        ? 'border-[#DDD3C1] hover:border-[#1E5638] bg-[#FFFDF9]'
                        : 'border-[#194E36] hover:border-[#6EE7B7] bg-[#061A12]'
                    }`}
                  >
                    {quickBusy ? (
                      <div className="flex items-center gap-2 text-xs font-mono text-emerald-500 py-2">
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Compressing to ≤ {quickTargetKb} KB...</span>
                      </div>
                    ) : (
                      <>
                        <Upload className={`w-5 h-5 mb-1.5 ${isLight ? 'text-[#12432B]' : 'text-[#6EE7B7]'}`} />
                        <span className="text-xs font-serif font-bold text-[#0A2618] dark:text-[#FAF7F2]">
                          Drop any Image or PDF here
                        </span>
                        <span className={`text-[11px] font-mono mt-0.5 ${isLight ? 'text-[#3B5445]' : 'text-[#8AA898]'}`}>
                          Instant ≤ {quickTargetKb} KB compression
                        </span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleQuickCompress(f);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                  </label>

                  {/* Live Output Readout or Demo Trigger */}
                  {quickResult ? (
                    <div className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs font-mono ${
                      isLight ? 'bg-[#EFE9DC] border-[#DDD3C1] text-[#0A2618]' : 'bg-[#0D2E20] border-[#194E36] text-[#FAF7F2]'
                    }`}>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          <span>{formatFileBytes(quickResult.originalSize)}</span>
                          <span>→</span>
                          <strong className="text-emerald-600 dark:text-[#6EE7B7]">
                            {formatFileBytes(quickResult.compressedSize)}
                          </strong>
                          <span className="opacity-80">(-{quickResult.savedPercent}%)</span>
                        </div>
                      </div>
                      <a
                        href={quickResult.url}
                        download={quickResult.fileName}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 ${
                          isLight ? 'bg-[#0A2618] text-[#FAF7F2]' : 'bg-[#FAF7F2] text-[#061A12]'
                        }`}
                      >
                        <Download className="w-3 h-3" />
                        <span>Download</span>
                      </a>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between text-[11px] font-mono pt-0.5">
                      <button
                        type="button"
                        onClick={handleRunDemoSample}
                        disabled={quickBusy}
                        className="flex items-center gap-1 text-emerald-700 dark:text-[#6EE7B7] hover:underline font-medium"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>Try live demo sample</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectTool('mb-to-kb')}
                        className={`hover:underline ${isLight ? 'text-[#3B5445]' : 'text-[#8AA898]'}`}
                      >
                        Batch Studio →
                      </button>
                    </div>
                  )}

                  {quickError && (
                    <div className="text-[11px] font-mono text-red-500">{quickError}</div>
                  )}
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_CONVERT_SAMPLES.map((sample) => (
                      <button
                        key={sample.value}
                        type="button"
                        onClick={() => setQuickInput(sample.value)}
                        className={`px-2 py-1 rounded-lg border text-[10px] font-mono transition-all ${
                          quickInput === sample.value
                            ? isLight
                              ? 'bg-[#0A2618] text-[#FAF7F2] border-[#0A2618]'
                              : 'bg-[#FAF7F2] text-[#061A12] border-[#FAF7F2]'
                            : isLight
                            ? 'bg-[#FFFDF9] border-[#E8E1D3] text-[#3B5445]'
                            : 'bg-[#0A2419] border-[#123826] text-[#8AA898]'
                        }`}
                      >
                        {sample.label} <span className="opacity-65">({sample.hint})</span>
                      </button>
                    ))}
                  </div>

                  <input
                    type="text"
                    value={quickInput}
                    onChange={(e) => setQuickInput(e.target.value)}
                    placeholder="Type 5 MB, 125000, #10b981, or unix epoch..."
                    className={`w-full px-3 py-2 rounded-xl border text-base sm:text-xs font-mono focus:outline-hidden ${
                      isLight
                        ? 'bg-[#FFFDF9] border-[#E8E1D3] text-[#0A2618] focus:border-[#1E5638]'
                        : 'bg-[#061A12] border-[#123826] text-[#FAF7F2] focus:border-[#6EE7B7]'
                    }`}
                  />

                  <pre className={`p-3 rounded-xl border text-[11px] font-mono leading-relaxed whitespace-pre-wrap max-h-28 overflow-y-auto ${
                    isLight
                      ? 'bg-[#EFE9DC]/60 border-[#E8E1D3] text-[#0A2618]'
                      : 'bg-[#061A12] border-[#123826] text-[#6EE7B7]'
                  }`}>
                    {quickOutput || 'Converted result appears instantly here...'}
                  </pre>

                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className={isLight ? 'text-[#3B5445]' : 'text-[#8AA898]'}>
                      Auto-detected converter
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectTool(quickToolJump)}
                      className="text-emerald-700 dark:text-[#6EE7B7] font-semibold hover:underline"
                    >
                      Open Full Converter →
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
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
      </div>
    </div>
  );
};
