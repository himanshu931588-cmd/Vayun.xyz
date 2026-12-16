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
  ArrowUpRight
} from 'lucide-react';
import { ToolId } from '../../types';
import { TOOLS } from '../../utils/toolsData';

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

function renderBentoIcon(iconName: string, className = 'w-4.5 h-4.5') {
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

// Primary high-impact tools featured on the Bento Home grid first
const PRIORITY_ORDER: ToolId[] = [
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
  'vayun-flow',
  'invoice-maker'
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
      // Keep the All Tools bento crisp (show the 18 prioritized core cards when not searching, or all when searching)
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
    <div className="max-w-7xl mx-auto px-3.5 sm:px-6 py-5 sm:py-8 space-y-6 sm:space-y-7 animate-fade-in">
      {/* Compact, Zero-Clutter Hero Bar + Universal File Drop Box */}
      <section
        className={`rounded-2xl border p-5 sm:p-7 transition-colors ${
          isLight
            ? 'bg-white/95 border-[#E2E8F0] shadow-xs'
            : 'bg-[#131722]/95 border-[#222838]'
        }`}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-center">
          {/* Left Pitch */}
          <div className="lg:col-span-7 space-y-3">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full border border-[#222838] bg-[#0B0D12]/60 dark:bg-[#0B0D12] text-[10px] font-mono uppercase tracking-wider text-[#9AA4B2]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#E51A24] animate-pulse" />
              <span>100% Offline • Zero Login • Runs in Local RAM</span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-[2.15rem] font-bold tracking-tight leading-tight text-[#0B0D12] dark:text-[#F4F7FA]">
              Private tools that never leave your machine.
            </h1>

            <p className={`text-xs sm:text-sm leading-relaxed max-w-xl ${
              isLight ? 'text-[#475569]' : 'text-[#9AA4B2]'
            }`}>
              Computer Vision, Indian Exam photo & KB resizers, PDF utilities, and Dev formatters built for speed—like Linear meets Raycast, right on localhost.
            </p>
          </div>

          {/* Right Universal Drag & Drop Box */}
          <div className="lg:col-span-5">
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
              className={`border-2 border-dashed rounded-xl p-5 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-150 ${
                isDragging
                  ? 'border-[#1CC8FF] bg-[#1CC8FF]/10 scale-[1.01]'
                  : isLight
                  ? 'border-[#CBD5E1] hover:border-[#1CC8FF] bg-[#F8FAFC]'
                  : 'border-[#222838] hover:border-[#1CC8FF] bg-[#0B0D12]'
              }`}
            >
              <Upload className="w-5 h-5 mb-2 text-[#1CC8FF]" />
              <span className="text-xs font-semibold text-[#0B0D12] dark:text-[#F4F7FA]">
                Drop any PDF, Photo, CSV, or JSON
              </span>
              <span className="text-[11px] font-mono text-[#9AA4B2] mt-1">
                Auto-opens the right offline tool immediately
              </span>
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
        </div>
      </section>

      {/* Filter Tabs + Inline Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          className={`p-1 rounded-xl border flex items-center gap-1 overflow-x-auto no-scrollbar ${
            isLight ? 'bg-white border-[#E2E8F0]' : 'bg-[#131722] border-[#222838]'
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
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all duration-150 ${
                  active
                    ? 'bg-[#1CC8FF] text-[#0B0D12] font-semibold shadow-xs'
                    : isLight
                    ? 'text-[#475569] hover:text-[#0B0D12]'
                    : 'text-[#9AA4B2] hover:text-[#F4F7FA]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-[#9AA4B2] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter tools (UPSC, OCR, Diff)..."
            className={`w-full pl-9 pr-8 py-2 rounded-xl border text-base sm:text-xs font-mono focus:outline-hidden focus:border-[#1CC8FF] ${
              isLight
                ? 'bg-white border-[#E2E8F0] text-[#0B0D12] placeholder-[#94A3B8]'
                : 'bg-[#131722] border-[#222838] text-[#F4F7FA] placeholder-[#64748B]'
            }`}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#9AA4B2] hover:text-[#F4F7FA]"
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
                  ? 'bg-white border-[#E2E8F0] hover:border-[#1CC8FF] hover:shadow-[0_0_24px_rgba(28,200,255,0.14)]'
                  : 'bg-[#131722] border-[#222838] hover:border-[#1CC8FF] hover:shadow-[0_0_24px_rgba(28,200,255,0.12)]'
              }`}
            >
              <div className="space-y-3 w-full">
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`p-2 rounded-xl border transition-colors ${
                      isLight
                        ? 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0B0D12] group-hover:border-[#1CC8FF] group-hover:text-[#0284C7]'
                        : 'bg-[#0B0D12] border-[#222838] text-[#1CC8FF] group-hover:border-[#1CC8FF]'
                    }`}
                  >
                    {renderBentoIcon(tool.icon)}
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded-md border text-[10px] font-mono font-semibold uppercase tracking-wider ${
                      isLight
                        ? 'bg-[#F8FAFC] border-[#E2E8F0] text-[#475569]'
                        : 'bg-[#0B0D12] border-[#222838] text-[#9AA4B2]'
                    }`}
                  >
                    {getQuickTag(tool)}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm sm:text-[15px] font-semibold tracking-tight text-[#0B0D12] dark:text-[#F4F7FA] group-hover:text-[#1CC8FF] transition-colors flex items-center justify-between">
                    <span>{tool.name}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-[#1CC8FF]" />
                  </h3>
                  <p className={`text-xs mt-1 line-clamp-1 ${isLight ? 'text-[#64748B]' : 'text-[#9AA4B2]'}`}>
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
            isLight ? 'bg-white border-[#E2E8F0]' : 'bg-[#131722] border-[#222838]'
          }`}
        >
          <p className="text-xs font-mono text-[#9AA4B2]">
            No tools matched "{searchQuery}".
          </p>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="mt-3 px-3 py-1.5 rounded-lg bg-[#1CC8FF] text-[#0B0D12] text-xs font-mono font-semibold"
          >
            Reset Filter
          </button>
        </div>
      )}
    </div>
  );
};
