import React, { useState } from 'react';
import {
  Upload,
  Search,
  X,
  ScanLine,
  FileSearch,
  UserSquare2,
  EyeOff,
  Camera,
  ImageDown,
  FileArchive,
  Layers,
  Scissors,
  FilePlus2,
  FileText,
  Braces,
  GitCompare,
  Regex,
  TableProperties,
  ArrowLeftRight,
  Network,
  ShieldCheck,
  Flame,
  Scale,
  Receipt,
  BrainCircuit,
  Minimize2,
  Sparkles,
  Presentation,
  Monitor,
  ArrowUpRight
} from 'lucide-react';
import { ToolId } from '../../types';
import { TOOLS } from '../../utils/toolsData';
import { BlenderCyberStage } from './BlenderCyberStage';
import { VayunLogo } from '../common/VayunLogo';

interface HomeViewProps {
  onSelectTool: (id: ToolId) => void;
  onSmartDropFile?: (file: File) => void;
  selectedCategory: string;
  onSelectCategory: (cat: any) => void;
  onOpenApiSettings?: () => void;
  onOpenSupport?: () => void;
  onOpenExtension?: () => void;
  onOpenHelpdesk?: () => void;
  theme?: 'dark' | 'light';
}

type BentoFilter = 'all' | 'vision' | 'pdf' | 'dev';

function renderBentoIcon(iconName: string, className = 'w-4 h-4') {
  switch (iconName) {
    case 'ScanLine': return <ScanLine className={className} />;
    case 'FileSearch': return <FileSearch className={className} />;
    case 'UserSquare2': return <UserSquare2 className={className} />;
    case 'EyeOff': return <EyeOff className={className} />;
    case 'Camera': return <Camera className={className} />;
    case 'ImageDown': return <ImageDown className={className} />;
    case 'FileArchive': return <FileArchive className={className} />;
    case 'Layers': return <Layers className={className} />;
    case 'Scissors': return <Scissors className={className} />;
    case 'FilePlus2': return <FilePlus2 className={className} />;
    case 'FileText': return <FileText className={className} />;
    case 'Braces': return <Braces className={className} />;
    case 'GitCompare': return <GitCompare className={className} />;
    case 'Regex': return <Regex className={className} />;
    case 'TableProperties': return <TableProperties className={className} />;
    case 'ArrowLeftRight': return <ArrowLeftRight className={className} />;
    case 'Network': return <Network className={className} />;
    case 'ShieldCheck': return <ShieldCheck className={className} />;
    case 'Flame': return <Flame className={className} />;
    case 'Scale': return <Scale className={className} />;
    case 'Receipt': return <Receipt className={className} />;
    case 'BrainCircuit': return <BrainCircuit className={className} />;
    case 'Minimize2': return <Minimize2 className={className} />;
    case 'Presentation': return <Presentation className={className} />;
    case 'Monitor': return <Monitor className={className} />;
    default: return <Sparkles className={className} />;
  }
}

function getBentoBucket(category: string): BentoFilter {
  if (category === 'vision') return 'vision';
  if (category === 'pdf') return 'pdf';
  return 'dev';
}

function getQuickTag(tool: (typeof TOOLS)[number]): string {
  if (tool.badge) return tool.badge;
  if (tool.category === 'convert') return 'Convert';
  if (tool.category === 'developer') return 'Code';
  if (tool.category === 'pdf') return 'PDF';
  if (tool.category === 'ai') return 'AI';
  if (tool.category === 'billing') return 'Billing';
  if (tool.category === 'tabular') return 'CSV';
  return 'Local';
}

const PRIORITY_ORDER: ToolId[] = [
  'vayun-skydive',
  'mb-to-kb',
  'cv-scanner',
  'cv-ocr',
  'cv-face-crop',
  'cv-redactor',
  'cv-posture',
  'compress-pdf',
  'merge-pdf',
  'split-pdf',
  'image-to-pdf',
  'resume-builder',
  'dev-formatter',
  'dev-diff',
  'dev-regex',
  'clean-csv',
  'vayun-convert',
  'vayun-flow'
];

export const HomeView: React.FC<HomeViewProps> = ({
  onSelectTool,
  onSmartDropFile,
  theme = 'dark'
}) => {
  const isLight = theme === 'light';
  const [filter, setFilter] = useState<BentoFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const sortedTools = [...TOOLS].sort((a, b) => {
    const ia = PRIORITY_ORDER.indexOf(a.id);
    const ib = PRIORITY_ORDER.indexOf(b.id);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return 0;
  });

  const cleanQuery = searchQuery.trim().toLowerCase();
  const visibleTools = sortedTools.filter((tool) => {
    const bucket = getBentoBucket(tool.category);
    const matchesTab = cleanQuery ? true : filter === 'all' ? true : bucket === filter;
    if (!matchesTab) return false;
    if (!cleanQuery) {
      return filter === 'all' ? PRIORITY_ORDER.includes(tool.id) : true;
    }
    return (
      tool.name.toLowerCase().includes(cleanQuery) ||
      tool.tagline.toLowerCase().includes(cleanQuery) ||
      tool.description.toLowerCase().includes(cleanQuery) ||
      tool.categoryName.toLowerCase().includes(cleanQuery) ||
      (tool.keywords?.some((k) => k.toLowerCase().includes(cleanQuery)) ?? false)
    );
  });

  const handleUniversalFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    if (onSmartDropFile) {
      onSmartDropFile(file);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-3.5 sm:px-6 py-5 sm:py-7 space-y-6 animate-fade-in">
      {/* Cyber Workstation Hero + Blender 3D Stage + Universal File Drop */}
      <section
        className={`rounded-2xl border p-4 sm:p-6 transition-colors ${
          isLight
            ? 'bg-white border-[#CBD5E1] shadow-sm'
            : 'bg-[#131722]/95 border-[#222838]'
        }`}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
          {/* Left Command Pitch + Quick Drop Box */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-4">
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center gap-3.5">
                <VayunLogo size={64} variant="full" className="rounded-2xl" />

                <div className="space-y-1.5 min-w-0">
                  <div className="font-display font-bold text-2xl sm:text-[28px] tracking-tight leading-none flex items-baseline">
                    <span className={isLight ? 'text-[#0F172A]' : 'text-[#F4F7FA]'}>vayun.xyz</span>
                    <span className={`animate-cursor-blink ml-[1px] font-mono ${isLight ? 'text-[#0284C7]' : 'text-[#1CC8FF]'}`}>_</span>
                  </div>

                  <div
                    className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-full border text-[11px] font-mono uppercase tracking-wider font-semibold ${
                      isLight
                        ? 'border-[#CBD5E1] bg-[#F1F5F9] text-[#334155]'
                        : 'border-[#222838] bg-[#0B0D12] text-[#9AA4B2]'
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#E51A24] animate-pulse" />
                    <span>LOCALHOST • 100% OFFLINE</span>
                  </div>
                </div>
              </div>

              <h1
                className={`font-display text-3xl sm:text-4xl lg:text-[2.6rem] font-bold tracking-tight leading-[1.12] ${
                  isLight ? 'text-[#0F172A]' : 'text-[#F4F7FA]'
                }`}
              >
                Private tools that never{' '}
                <span className={isLight ? 'text-[#0284C7]' : 'text-[#1CC8FF]'}>
                  leave your machine.
                </span>
              </h1>

              <p
                className={`text-sm sm:text-base leading-relaxed max-w-xl ${
                  isLight ? 'text-[#475569]' : 'text-[#9AA4B2]'
                }`}
              >
                Computer Vision, Indian Exam photo & KB resizers, PDF tools, and Dev formatters running locally in RAM—built like a zero-latency cyber workstation.
              </p>
            </div>

            {/* Universal File Auto-Router Drop Zone */}
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handleUniversalFiles(e.dataTransfer.files);
              }}
              className={`border-2 border-dashed rounded-xl px-4 py-4 flex items-center gap-3.5 cursor-pointer transition-all duration-150 ${
                isDragging
                  ? isLight
                    ? 'border-[#0284C7] bg-[#0284C7]/10 scale-[1.01]'
                    : 'border-[#1CC8FF] bg-[#1CC8FF]/10 scale-[1.01]'
                  : isLight
                  ? 'border-[#CBD5E1] hover:border-[#0284C7] bg-[#F8FAFC]'
                  : 'border-[#222838] hover:border-[#1CC8FF] bg-[#0B0D12]'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                  isLight
                    ? 'bg-white border-[#CBD5E1] text-[#0284C7]'
                    : 'bg-[#131722] border-[#222838] text-[#1CC8FF]'
                }`}
              >
                <Upload className="w-4 h-4" />
              </div>

              <div className="min-w-0">
                <div
                  className={`text-sm font-semibold truncate ${
                    isLight ? 'text-[#0F172A]' : 'text-[#F4F7FA]'
                  }`}
                >
                  Drop any PDF, Photo, CSV, or JSON
                </div>
                <div
                  className={`text-xs font-mono mt-0.5 truncate ${
                    isLight ? 'text-[#64748B]' : 'text-[#9AA4B2]'
                  }`}
                >
                  Auto-routes to the right offline tool in RAM
                </div>
              </div>

              <input
                type="file"
                accept=".pdf,image/*,.csv,.json,.sql,.xml,.txt"
                onChange={(e) => {
                  handleUniversalFiles(e.target.files);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </label>
          </div>

          {/* Right Blender 3D Cyber Viewport Stage */}
          <div className="lg:col-span-6">
            <BlenderCyberStage theme={theme} />
          </div>
        </div>
      </section>

      {/* Filter Tabs + Inline Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          className={`p-1 rounded-xl border flex items-center gap-1 overflow-x-auto no-scrollbar ${
            isLight ? 'bg-white border-[#CBD5E1]' : 'bg-[#131722] border-[#222838]'
          }`}
        >
          {([
            { id: 'all', label: 'All Tools' },
            { id: 'vision', label: 'Computer Vision' },
            { id: 'pdf', label: 'PDF & Exams' },
            { id: 'dev', label: 'Dev & Data' }
          ] as { id: BentoFilter; label: string }[]).map((tab) => {
            const active = filter === tab.id && !cleanQuery;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setFilter(tab.id);
                  setSearchQuery('');
                }}
                className={`px-4 py-2 rounded-lg text-[13px] sm:text-sm font-medium whitespace-nowrap transition-all duration-150 ${
                  active
                    ? isLight
                      ? 'bg-[#0284C7] text-white font-semibold shadow-xs'
                      : 'bg-[#1CC8FF] text-[#0B0D12] font-semibold shadow-xs'
                    : isLight
                    ? 'text-[#475569] hover:text-[#0F172A]'
                    : 'text-[#9AA4B2] hover:text-[#F4F7FA]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 ${
              isLight ? 'text-[#64748B]' : 'text-[#9AA4B2]'
            }`}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter tools (UPSC, OCR, Diff)..."
            className={`w-full pl-9 pr-8 py-2.5 rounded-xl border text-base sm:text-sm font-mono focus:outline-hidden ${
              isLight
                ? 'bg-white border-[#CBD5E1] text-[#0F172A] placeholder-[#94A3B8] focus:border-[#0284C7]'
                : 'bg-[#131722] border-[#222838] text-[#F4F7FA] placeholder-[#64748B] focus:border-[#1CC8FF]'
            }`}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className={`absolute right-2.5 top-1/2 -translate-y-1/2 ${
                isLight ? 'text-[#64748B] hover:text-[#0F172A]' : 'text-[#9AA4B2] hover:text-[#F4F7FA]'
              }`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Modular 3-Column Bento Grid */}
      {visibleTools.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
          {visibleTools.map((tool) => (
            <button
              key={tool.id}
              type="button"
              onClick={() => onSelectTool(tool.id)}
              className={`text-left p-4 sm:p-5 rounded-2xl border transition-all duration-150 group flex flex-col justify-between gap-4 hover:-translate-y-0.5 ${
                isLight
                  ? 'bg-white border-[#CBD5E1] hover:border-[#0284C7] hover:shadow-[0_4px_20px_rgba(2,132,199,0.12)]'
                  : 'bg-[#131722] border-[#222838] hover:border-[#1CC8FF] hover:shadow-[0_0_24px_rgba(28,200,255,0.12)]'
              }`}
            >
              <div className="space-y-3 w-full">
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`p-2 rounded-xl border transition-colors ${
                      isLight
                        ? 'bg-[#F8FAFC] border-[#CBD5E1] text-[#0284C7] group-hover:border-[#0284C7] group-hover:bg-[#0284C7]/10'
                        : 'bg-[#0B0D12] border-[#222838] text-[#1CC8FF] group-hover:border-[#1CC8FF]'
                    }`}
                  >
                    {renderBentoIcon(tool.icon)}
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded-md border text-[10px] font-mono font-semibold uppercase tracking-wider ${
                      isLight
                        ? 'bg-[#F8FAFC] border-[#CBD5E1] text-[#334155]'
                        : 'bg-[#0B0D12] border-[#222838] text-[#9AA4B2]'
                    }`}
                  >
                    {getQuickTag(tool)}
                  </span>
                </div>

                <div>
                  <h3
                    className={`font-display text-base sm:text-[17px] font-semibold tracking-tight transition-colors flex items-center justify-between ${
                      isLight
                        ? 'text-[#0F172A] group-hover:text-[#0284C7]'
                        : 'text-[#F4F7FA] group-hover:text-[#1CC8FF]'
                    }`}
                  >
                    <span>{tool.name}</span>
                    <ArrowUpRight
                      className={`w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity ${
                        isLight ? 'text-[#0284C7]' : 'text-[#1CC8FF]'
                      }`}
                    />
                  </h3>
                  <p className={`text-[13px] leading-snug mt-1.5 line-clamp-2 ${isLight ? 'text-[#64748B]' : 'text-[#9AA4B2]'}`}>
                    {tool.tagline}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div
          className={`py-12 px-6 text-center rounded-2xl border ${
            isLight ? 'bg-white border-[#CBD5E1]' : 'bg-[#131722] border-[#222838]'
          }`}
        >
          <p className={`text-xs font-mono ${isLight ? 'text-[#475569]' : 'text-[#9AA4B2]'}`}>
            No tools matched "{searchQuery}".
          </p>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className={`mt-3 px-3 py-1.5 rounded-lg text-xs font-mono font-semibold ${
              isLight ? 'bg-[#0284C7] text-white' : 'bg-[#1CC8FF] text-[#0B0D12]'
            }`}
          >
            Reset Filter
          </button>
        </div>
      )}
    </div>
  );
};
