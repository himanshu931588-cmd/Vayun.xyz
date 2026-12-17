import React, { useState } from 'react';
import {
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
  Search,
  Sun,
  Moon,
  Trash2,
  ChevronDown,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  LayoutGrid,
  Monitor,
  X
} from 'lucide-react';
import { ToolId } from '../../types';
import { BrandLockup } from './BrandLockup';

interface SidebarProps {
  currentTool: ToolId;
  onSelectTool: (id: ToolId) => void;
  onOpenCommandPalette: () => void;
  onToggleTheme: () => void;
  onClearTempFiles: () => void;
  theme: 'dark' | 'light';
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

interface SidebarGroup {
  id: string;
  label: string;
  items: { id: ToolId; label: string; icon: React.ComponentType<{ className?: string }> }[];
}

const SIDEBAR_GROUPS: SidebarGroup[] = [
  {
    id: 'vision',
    label: 'Computer Vision Studio',
    items: [
      { id: 'cv-scanner', label: 'Document Scanner', icon: ScanLine },
      { id: 'cv-ocr', label: 'Offline OCR (EN/HI)', icon: FileSearch },
      { id: 'cv-face-crop', label: 'Face-Crop Photo', icon: UserSquare2 },
      { id: 'cv-redactor', label: 'Info Redactor', icon: EyeOff },
      { id: 'cv-posture', label: 'Posture & Gesture', icon: Camera }
    ]
  },
  {
    id: 'pdf',
    label: 'PDF & Exam Toolkit',
    items: [
      { id: 'mb-to-kb', label: 'Exam Resizer / MB→KB', icon: ImageDown },
      { id: 'compress-pdf', label: 'Compress PDF', icon: FileArchive },
      { id: 'merge-pdf', label: 'Merge PDF', icon: Layers },
      { id: 'split-pdf', label: 'Split PDF', icon: Scissors },
      { id: 'image-to-pdf', label: 'Notes-to-PDF', icon: FilePlus2 },
      { id: 'resume-builder', label: 'Resume Builder', icon: FileText }
    ]
  },
  {
    id: 'dev',
    label: 'Dev & Office Utility',
    items: [
      { id: 'dev-formatter', label: 'JSON / SQL / XML', icon: Braces },
      { id: 'dev-diff', label: 'Diff Checker', icon: GitCompare },
      { id: 'dev-regex', label: 'Regex Tester', icon: Regex },
      { id: 'clean-csv', label: 'CSV / Excel Cleaner', icon: TableProperties },
      { id: 'vayun-convert', label: 'All 13 Converters', icon: ArrowLeftRight },
      { id: 'vayun-flow', label: 'Code Flow Studio', icon: Network }
    ]
  }
];

export const Sidebar: React.FC<SidebarProps> = ({
  currentTool,
  onSelectTool,
  onOpenCommandPalette,
  onToggleTheme,
  onClearTempFiles,
  theme,
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile
}) => {
  const isLight = theme === 'light';
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    vision: true,
    pdf: true,
    dev: true
  });

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleNav = (id: ToolId) => {
    onSelectTool(id);
    onCloseMobile();
  };

  const renderContent = (compact: boolean) => (
    <div
      className={`flex flex-col h-full border-r transition-colors ${
        isLight
          ? 'bg-[#FFFFFF] border-[#E2E8F0] text-[#0B0D12]'
          : 'bg-[#0E1118] border-[#222838] text-[#F4F7FA]'
      }`}
    >
      {/* Top Lockup + Collapse Button */}
      <div
        className={`p-3.5 border-b flex items-center justify-between gap-2 ${
          isLight ? 'border-[#E2E8F0]' : 'border-[#222838]'
        }`}
      >
        <BrandLockup
          theme={theme}
          compact={compact}
          onClick={() => handleNav('home')}
        />

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onToggleCollapse}
            title={compact ? 'Expand sidebar' : 'Collapse sidebar'}
            className={`hidden lg:flex p-1.5 rounded-lg transition-colors ${
              isLight
                ? 'text-[#64748B] hover:text-[#0B0D12] hover:bg-[#F1F5F9]'
                : 'text-[#9AA4B2] hover:text-[#F4F7FA] hover:bg-[#131722]'
            }`}
          >
            {compact ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            title="Close menu"
            className={`lg:hidden p-1.5 rounded-lg transition-colors ${
              isLight ? 'text-[#64748B] hover:bg-[#F1F5F9]' : 'text-[#9AA4B2] hover:bg-[#131722]'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* LOCALHOST • OFFLINE Badge */}
      {!compact && (
        <div className="px-3.5 pt-3">
          <div
            title="Zero uploads. Zero login. 100% on your device."
            className={`w-full px-2.5 py-1.5 rounded-lg border flex items-center justify-between text-[10px] font-mono font-semibold tracking-wider cursor-help ${
              isLight
                ? 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0B0D12]'
                : 'bg-[#131722] border-[#222838] text-[#F4F7FA]'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#E51A24] animate-pulse shrink-0" />
              <span>LOCALHOST • OFFLINE</span>
            </span>
            <span className={`font-semibold ${isLight ? 'text-[#0284C7]' : 'text-[#1CC8FF]'}`}>RAM</span>
          </div>
        </div>
      )}

      {/* Quick Search Trigger (Ctrl + K) */}
      <div className="px-3 pt-2.5 pb-2">
        <button
          type="button"
          onClick={() => {
            onOpenCommandPalette();
            onCloseMobile();
          }}
          title="Quick Search (Ctrl + K)"
          className={`w-full px-3 py-2.5 rounded-xl border text-[13px] font-mono flex items-center ${
            compact ? 'justify-center' : 'justify-between'
          } transition-all duration-150 ${
            isLight
              ? 'bg-[#F8FAFC] border-[#E2E8F0] text-[#475569] hover:border-[#1CC8FF]'
              : 'bg-[#131722] border-[#222838] text-[#9AA4B2] hover:border-[#1CC8FF] hover:text-[#F4F7FA]'
          }`}
        >
          <span className="flex items-center gap-2">
            <Search className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-[#0284C7]' : 'text-[#1CC8FF]'}`} />
            {!compact && <span>Quick Search</span>}
          </span>
          {!compact && (
            <kbd
              className={`px-1.5 py-0.5 rounded text-[10px] border ${
                isLight ? 'bg-white border-[#E2E8F0] text-[#64748B]' : 'bg-[#0B0D12] border-[#222838] text-[#9AA4B2]'
              }`}
            >
              Ctrl+K
            </kbd>
          )}
        </button>
      </div>

      {/* Home & Skydive Desktop Agent Buttons */}
      <div className="px-3 pb-1 space-y-1">
        <button
          type="button"
          onClick={() => handleNav('home')}
          className={`w-full px-3 py-2.5 rounded-xl text-[13px] font-medium flex items-center ${
            compact ? 'justify-center' : 'gap-2.5'
          } transition-all duration-150 ${
            currentTool === 'home'
              ? isLight
                ? 'bg-[#0284C7]/12 text-[#0284C7] border border-[#0284C7]/40 font-semibold'
                : 'bg-[#1CC8FF]/12 text-[#1CC8FF] border border-[#1CC8FF]/35 font-semibold'
              : isLight
              ? 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0B0D12]'
              : 'text-[#9AA4B2] hover:bg-[#131722] hover:text-[#F4F7FA]'
          }`}
          title="Bento Home Dashboard"
        >
          <LayoutGrid className="w-4 h-4 shrink-0" />
          {!compact && <span>Bento Home</span>}
        </button>

        <button
          type="button"
          onClick={() => handleNav('vayun-skydive')}
          className={`w-full px-3 py-2.5 rounded-xl text-[13px] font-medium flex items-center ${
            compact ? 'justify-center' : 'justify-between gap-2'
          } transition-all duration-150 ${
            currentTool === 'vayun-skydive'
              ? isLight
                ? 'bg-[#0284C7]/12 text-[#0284C7] border border-[#0284C7]/40 font-semibold'
                : 'bg-[#1CC8FF]/12 text-[#1CC8FF] border border-[#1CC8FF]/35 font-semibold'
              : isLight
              ? 'bg-[#F8FAFC] border border-[#CBD5E1] text-[#0F172A] hover:border-[#0284C7]'
              : 'bg-[#131722] border border-[#222838] text-[#F4F7FA] hover:border-[#1CC8FF]'
          }`}
          title="Vayun Skydive — Windows & macOS Desktop Action Agent"
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <Monitor className={`w-4 h-4 shrink-0 ${isLight ? 'text-[#0284C7]' : 'text-[#1CC8FF]'}`} />
            {!compact && <span className="truncate">Skydive Win/Mac</span>}
          </span>
          {!compact && (
            <span className="px-1.5 py-0.5 rounded bg-[#E51A24] text-white text-[9px] font-mono font-bold shrink-0">
              NEW
            </span>
          )}
        </button>
      </div>

      {/* 3 Collapsible Tool Groups */}
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-3 no-scrollbar">
        {SIDEBAR_GROUPS.map((group) => {
          const isOpen = openGroups[group.id];
          return (
            <div key={group.id} className="space-y-1">
              {!compact && (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className={`w-full px-2 py-1 flex items-center justify-between text-[11px] font-mono uppercase tracking-wider font-semibold transition-colors ${
                    isLight ? 'text-[#64748B] hover:text-[#0B0D12]' : 'text-[#9AA4B2] hover:text-[#F4F7FA]'
                  }`}
                >
                  <span className="truncate">{group.label}</span>
                  {isOpen ? (
                    <ChevronDown className="w-3 h-3 shrink-0" />
                  ) : (
                    <ChevronRight className="w-3 h-3 shrink-0" />
                  )}
                </button>
              )}

              {(compact || isOpen) && (
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = currentTool === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNav(item.id)}
                        title={item.label}
                        className={`w-full px-3 py-2 rounded-xl text-[13px] flex items-center ${
                          compact ? 'justify-center' : 'gap-2.5'
                        } transition-all duration-150 ${
                          active
                            ? isLight
                              ? 'bg-[#0284C7]/12 text-[#0284C7] border border-[#0284C7]/40 font-semibold'
                              : 'bg-[#1CC8FF]/12 text-[#1CC8FF] border border-[#1CC8FF]/35 font-semibold'
                            : isLight
                            ? 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0B0D12]'
                            : 'text-[#9AA4B2] hover:bg-[#131722] hover:text-[#F4F7FA]'
                        }`}
                      >
                        <Icon className={`w-4 h-4 shrink-0 ${active ? (isLight ? 'text-[#0284C7]' : 'text-[#1CC8FF]') : ''}`} />
                        {!compact && <span className="truncate">{item.label}</span>}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom Controls: Theme Toggle + Clear Temp Files */}
      <div
        className={`p-3 border-t space-y-1.5 ${
          isLight ? 'border-[#E2E8F0]' : 'border-[#222838]'
        }`}
      >
        <button
          type="button"
          onClick={onToggleTheme}
          title={isLight ? 'Switch to Obsidian Dark Mode' : 'Switch to Clean Light Mode'}
          className={`w-full px-3 py-2.5 rounded-xl border text-[13px] font-mono flex items-center ${
            compact ? 'justify-center' : 'justify-between'
          } transition-all duration-150 ${
            isLight
              ? 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0B0D12] hover:border-[#1CC8FF]'
              : 'bg-[#131722] border-[#222838] text-[#F4F7FA] hover:border-[#1CC8FF]'
          }`}
        >
          <span className="flex items-center gap-2">
            {isLight ? <Moon className="w-3.5 h-3.5 text-[#0284C7]" /> : <Sun className="w-3.5 h-3.5 text-[#1CC8FF]" />}
            {!compact && <span>{isLight ? 'Dark Mode' : 'Light Mode'}</span>}
          </span>
          {!compact && (
            <span className="text-[10px] text-[#9AA4B2]">{isLight ? 'OFF' : 'ON'}</span>
          )}
        </button>

        <button
          type="button"
          onClick={onClearTempFiles}
          title="Clear local session & cached temp files"
          className={`w-full px-3 py-2.5 rounded-xl border text-[13px] font-mono flex items-center ${
            compact ? 'justify-center' : 'gap-2'
          } transition-all duration-150 ${
            isLight
              ? 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C] hover:border-[#E51A24]'
              : 'bg-[#E51A24]/10 border-[#E51A24]/30 text-[#FF6B73] hover:bg-[#E51A24]/20 hover:border-[#E51A24]'
          }`}
        >
          <Trash2 className="w-3.5 h-3.5 shrink-0" />
          {!compact && <span>Clear Temp Files</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Collapsible Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 h-screen sticky top-0 z-30 transition-all duration-200 ${
          isCollapsed ? 'w-[68px]' : 'w-[240px]'
        }`}
      >
        {renderContent(isCollapsed)}
      </aside>

      {/* Mobile / Tablet Slide-Over Sidebar Drawer */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
          />
          <aside className="relative z-10 w-[260px] max-w-[85vw] h-full shadow-2xl">
            {renderContent(false)}
          </aside>
        </div>
      )}
    </>
  );
};
