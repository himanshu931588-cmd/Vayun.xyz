import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, 
  X, 
  ArrowRight, 
  CornerDownLeft,
  ShieldAlert,
  Layers,
  Scissors,
  FileArchive,
  Image as ImageIcon,
  FileText,
  BrainCircuit, 
  Minimize2, 
  ShieldCheck, 
  Receipt, 
  Link, 
  Sparkles, 
  Table, 
  FileSpreadsheet, 
  FileCode2,
  Network,
  Flame,
  Scale,
  Puzzle,
  LifeBuoy,
  Bot,
  Radar,
  Award,
  Wind,
  KeyRound,
  Cpu,
  Download,
  Presentation,
  ArrowLeftRight,
  Clock,
  Palette,
  Sliders,
  Key,
  ScanLine,
  FileSearch,
  UserSquare2,
  EyeOff,
  Camera,
  ImageDown,
  Braces,
  GitCompare,
  Regex,
  TableProperties,
  FilePlus2
} from 'lucide-react';
import { TOOLS } from '../../utils/toolsData';
import { ToolId } from '../../types';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTool: (id: ToolId) => void;
  onOpenOwnerConsole?: () => void;
  onOpenExtension?: () => void;
  onOpenHelpdesk?: () => void;
  onOpenChatbot?: () => void;
  theme?: 'dark' | 'light';
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  onSelectTool,
  onOpenOwnerConsole,
  onOpenExtension,
  onOpenHelpdesk,
  onOpenChatbot,
  theme = 'dark'
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const isLight = theme === 'light';

  const getToolIcon = (iconName: string) => {
    const props = { className: `w-3.5 h-3.5 shrink-0 stroke-[1.75] ${isLight ? 'text-[#0284C7]' : 'text-[#1CC8FF]'}` };
    switch (iconName) {
      case 'ScanLine': return <ScanLine {...props} />;
      case 'FileSearch': return <FileSearch {...props} />;
      case 'UserSquare2': return <UserSquare2 {...props} />;
      case 'EyeOff': return <EyeOff {...props} />;
      case 'Camera': return <Camera {...props} />;
      case 'ImageDown': return <ImageDown {...props} />;
      case 'Braces': return <Braces {...props} />;
      case 'GitCompare': return <GitCompare {...props} />;
      case 'Regex': return <Regex {...props} />;
      case 'TableProperties': return <TableProperties {...props} />;
      case 'FilePlus2': return <FilePlus2 {...props} />;
      case 'Network': return <Network {...props} />;
      case 'ShieldCheck': return <ShieldCheck {...props} />;
      case 'Flame': return <Flame {...props} />;
      case 'Scale': return <Scale {...props} />;
      case 'Layers': return <Layers {...props} />;
      case 'Scissors': return <Scissors {...props} />;
      case 'FileArchive': return <FileArchive {...props} />;
      case 'Image': return <ImageIcon {...props} />;
      case 'FileText': return <FileText {...props} />;
      case 'BrainCircuit': return <BrainCircuit {...props} />;
      case 'Minimize2': return <Minimize2 {...props} />;
      case 'Receipt': return <Receipt {...props} />;
      case 'Link': return <Link {...props} />;
      case 'Sparkles': return <Sparkles {...props} />;
      case 'Table': return <Table {...props} />;
      case 'FileSpreadsheet': return <FileSpreadsheet {...props} />;
      case 'FileCode2': return <FileCode2 {...props} />;
      case 'Radar': return <Radar {...props} />;
      case 'Award': return <Award {...props} />;
      case 'Wind': return <Wind {...props} />;
      case 'KeyRound': return <KeyRound {...props} />;
      case 'Presentation': return <Presentation {...props} />;
      case 'Cpu': return <Cpu {...props} />;
      case 'ArrowLeftRight': return <ArrowLeftRight {...props} />;
      case 'Clock': return <Clock {...props} />;
      case 'Palette': return <Palette {...props} />;
      case 'Sliders': return <Sliders {...props} />;
      case 'Key': return <Key {...props} />;
      default: return <FileText {...props} />;
    }
  };

  const cleanQuery = query.trim().toLowerCase();
  const filtered = TOOLS.filter(t => 
    !cleanQuery ||
    t.name.toLowerCase().includes(cleanQuery) ||
    t.tagline.toLowerCase().includes(cleanQuery) ||
    t.categoryName.toLowerCase().includes(cleanQuery) ||
    t.description.toLowerCase().includes(cleanQuery) ||
    t.seoSlug.toLowerCase().includes(cleanQuery) ||
    (t.keywords && t.keywords.some(k => k.toLowerCase().includes(cleanQuery)))
  );

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(prev => (prev + 1) % Math.max(1, filtered.length));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(prev => (prev - 1 + filtered.length) % Math.max(1, filtered.length));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filtered[selectedIndex]) {
          onSelectTool(filtered[selectedIndex].id);
          onClose();
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, filtered, selectedIndex, onSelectTool, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Palette Container */}
      <div className={`relative w-full max-w-xl rounded-2xl border shadow-2xl overflow-hidden transition-all z-10 ${
        isLight ? 'bg-white border-[#E2E8F0]' : 'bg-[#131722] border-[#222838]'
      }`}>
        {/* Search Input Bar */}
        <div className={`flex items-center px-4 border-b ${
          isLight ? 'border-[#E2E8F0] bg-[#F8FAFC]' : 'border-[#222838] bg-[#0B0D12]'
        }`}>
          <Search className="w-4 h-4 mr-3 shrink-0 text-[#1CC8FF]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Type a tool (UPSC, OCR, Redactor, Diff, Regex, Formatter)..."
            className={`w-full py-3.5 text-xs bg-transparent focus:outline-hidden ${
              isLight ? 'text-[#0B0D12] placeholder-[#94A3B8]' : 'text-[#F4F7FA] placeholder-[#64748B]'
            }`}
          />
          <button 
            onClick={onClose}
            className={`p-1 rounded text-xs transition-colors ${
              isLight ? 'text-neutral-400 hover:text-black' : 'text-neutral-500 hover:text-white'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {onOpenChatbot && (!cleanQuery || cleanQuery.includes('bot') || cleanQuery.includes('ai') || cleanQuery.includes('vayun') || cleanQuery.includes('chat') || cleanQuery.includes('ask') || cleanQuery.includes('copilot')) && (
            <div
              onClick={() => {
                onOpenChatbot();
                onClose();
              }}
              className={`flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer transition-colors text-xs border mb-2 ${
                isLight
                  ? 'border-purple-200 bg-purple-50 text-purple-900 hover:bg-purple-100'
                  : 'border-purple-500/30 bg-purple-500/10 text-purple-300 hover:bg-purple-500/20'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Bot className={`w-4 h-4 shrink-0 ${isLight ? 'text-purple-600' : 'text-purple-400'}`} />
                <div>
                  <div className={`font-semibold flex items-center gap-1.5 font-mono ${isLight ? 'text-[#0F172A]' : 'text-white'}`}>
                    <span>Ask Vayun AI Copilot</span>
                    <span className={`text-[9px] px-1 rounded font-bold ${isLight ? 'bg-purple-200 text-purple-800' : 'bg-purple-500/30 text-purple-300'}`}>ASSISTANT</span>
                  </div>
                  <div className={`text-[10px] font-mono ${isLight ? 'text-[#475569]' : 'text-neutral-400'}`}>Chat about all workstation tools, code debugging & PDF tasks (⌘J)</div>
                </div>
              </div>
              <CornerDownLeft className={`w-3.5 h-3.5 opacity-60 ${isLight ? 'text-purple-600' : 'text-purple-400'}`} />
            </div>
          )}

          {onOpenHelpdesk && (!cleanQuery || cleanQuery.includes('help') || cleanQuery.includes('desk') || cleanQuery.includes('faq') || cleanQuery.includes('support') || cleanQuery.includes('trouble') || cleanQuery.includes('guide')) && (
            <div
              onClick={() => {
                onOpenHelpdesk();
                onClose();
              }}
              className={`flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer transition-colors text-xs border mb-2 ${
                isLight
                  ? 'border-sky-200 bg-sky-50 text-sky-900 hover:bg-sky-100'
                  : 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <LifeBuoy className={`w-4 h-4 shrink-0 ${isLight ? 'text-[#0284C7]' : 'text-cyan-400'}`} />
                <div>
                  <div className={`font-semibold flex items-center gap-1.5 font-mono ${isLight ? 'text-[#0F172A]' : 'text-white'}`}>
                    <span>Helpdesk & Knowledge Base</span>
                    <span className={`text-[9px] px-1 rounded font-bold ${isLight ? 'bg-sky-200 text-sky-800' : 'bg-cyan-500/30 text-cyan-300'}`}>SUPPORT</span>
                  </div>
                  <div className={`text-[10px] font-mono ${isLight ? 'text-[#475569]' : 'text-neutral-400'}`}>Search FAQs, troubleshooting guides & runtime diagnostics</div>
                </div>
              </div>
              <CornerDownLeft className={`w-3.5 h-3.5 opacity-60 ${isLight ? 'text-[#0284C7]' : 'text-cyan-400'}`} />
            </div>
          )}

          {onOpenExtension && (!cleanQuery || cleanQuery.includes('install') || cleanQuery.includes('download') || cleanQuery.includes('pwa') || cleanQuery.includes('app') || cleanQuery.includes('desktop') || cleanQuery.includes('ext') || cleanQuery.includes('chrome') || cleanQuery.includes('edge') || cleanQuery.includes('brave') || cleanQuery.includes('plugin') || cleanQuery.includes('browser') || cleanQuery.includes('cli') || cleanQuery.includes('offline')) && (
            <div
              onClick={() => {
                onOpenExtension();
                onClose();
              }}
              className={`flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer transition-colors text-xs border mb-2 ${
                isLight
                  ? 'border-blue-200 bg-blue-50 text-blue-900 hover:bg-blue-100'
                  : 'border-blue-500/30 bg-blue-500/10 text-blue-300 hover:bg-blue-500/20'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Download className={`w-4 h-4 shrink-0 ${isLight ? 'text-blue-600' : 'text-blue-400'}`} />
                <div>
                  <div className={`font-semibold flex items-center gap-1.5 font-mono ${isLight ? 'text-[#0F172A]' : 'text-white'}`}>
                    <span>Install Vayun Workstation</span>
                    <span className={`text-[9px] px-1 rounded font-bold ${isLight ? 'bg-blue-200 text-blue-800' : 'bg-blue-500/30 text-blue-300'}`}>PWA • EXT • CLI</span>
                  </div>
                  <div className={`text-[10px] font-mono ${isLight ? 'text-[#475569]' : 'text-neutral-400'}`}>Desktop app, Chrome/Edge extension, NPX terminal CLI & offline bundle</div>
                </div>
              </div>
              <CornerDownLeft className={`w-3.5 h-3.5 opacity-60 ${isLight ? 'text-blue-600' : 'text-blue-400'}`} />
            </div>
          )}

          {onOpenOwnerConsole && (cleanQuery.includes('owner') || cleanQuery.includes('log') || cleanQuery.includes('admin') || cleanQuery.includes('user')) && (
            <div
              onClick={() => {
                onOpenOwnerConsole();
                onClose();
              }}
              className={`flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer transition-colors text-xs border mb-2 ${
                isLight
                  ? 'border-red-200 bg-red-50 text-red-900 hover:bg-red-100'
                  : 'border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <ShieldAlert className={`w-4 h-4 shrink-0 ${isLight ? 'text-[#E51A24]' : 'text-red-400'}`} />
                <div>
                  <div className={`font-semibold flex items-center gap-1.5 font-mono ${isLight ? 'text-[#0F172A]' : 'text-white'}`}>
                    <span>Owner Backend Log Console</span>
                    <span className={`text-[9px] px-1 rounded font-bold ${isLight ? 'bg-red-200 text-red-800' : 'bg-red-500/30 text-red-300'}`}>OWNER</span>
                  </div>
                  <div className={`text-[10px] font-mono ${isLight ? 'text-[#475569]' : 'text-neutral-400'}`}>View backend/logs/owner_auth.log & user registry</div>
                </div>
              </div>
              <CornerDownLeft className={`w-3.5 h-3.5 opacity-60 ${isLight ? 'text-[#E51A24]' : 'text-red-400'}`} />
            </div>
          )}

          {filtered.length === 0 ? (
            <div className={`py-8 text-center text-xs ${isLight ? 'text-neutral-400' : 'text-neutral-500'}`}>
              No tools found matching "{query}"
            </div>
          ) : (
            filtered.map((tool, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={tool.id}
                  onClick={() => {
                    onSelectTool(tool.id);
                    onClose();
                  }}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer transition-colors text-xs ${
                    isSelected
                      ? isLight ? 'bg-[#1CC8FF]/15 text-[#0B0D12]' : 'bg-[#1CC8FF]/15 text-[#F4F7FA]'
                      : isLight ? 'text-[#475569] hover:bg-[#F8FAFC]' : 'text-[#9AA4B2] hover:bg-[#0B0D12]/60'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`p-1.5 rounded-lg border shrink-0 ${
                      isLight ? 'border-[#E2E8F0] bg-[#F8FAFC]' : 'border-[#222838] bg-[#0B0D12]'
                    }`}>
                      {getToolIcon(tool.icon)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`font-medium truncate ${
                          isSelected 
                            ? isLight ? 'text-[#0B0D12]' : 'text-[#F4F7FA]'
                            : isLight ? 'text-[#0B0D12]' : 'text-[#F4F7FA]'
                        }`}>
                          {tool.name}
                        </span>
                        <span className={`text-[9px] font-mono uppercase px-1.5 py-0.2 rounded ${
                          isLight ? 'bg-[#F1F5F9] text-[#475569]' : 'bg-[#0B0D12] text-[#1CC8FF]'
                        }`}>
                          {tool.categoryName}
                        </span>
                      </div>
                      <div className={`text-[11px] truncate mt-0.5 ${
                        isLight ? 'text-[#64748B]' : 'text-[#9AA4B2]'
                      }`}>
                        {tool.tagline}
                      </div>
                    </div>
                  </div>

                  {isSelected && (
                    <div className="flex items-center gap-1.5 shrink-0 pl-3">
                      <span className={`text-[10px] font-mono ${isLight ? 'text-neutral-400' : 'text-neutral-500'}`}>
                        Jump
                      </span>
                      <CornerDownLeft className="w-3.5 h-3.5 opacity-60" />
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer Hints */}
        <div className={`px-4 py-2 border-t text-[11px] font-mono flex items-center justify-between ${
          isLight ? 'bg-[#FAF7F2] border-[#E8E1D3] text-[#3B5445]' : 'bg-[#04120C] border-[#123826] text-[#8AA898]'
        }`}>
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Select</span>
            <span>ESC Close</span>
          </div>
          <div className="text-[10px]">
            RAM Local Workstation
          </div>
        </div>
      </div>
    </div>
  );
};
