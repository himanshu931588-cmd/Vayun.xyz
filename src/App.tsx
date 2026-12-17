import React, { useState, useEffect } from 'react';
import { Menu, Search } from 'lucide-react';
import { Sidebar } from './components/common/Sidebar';
import { BrandLockup } from './components/common/BrandLockup';
import { ToastContainer, notifyToast } from './components/common/Toast';
import { Footer } from './components/common/Footer';
import { CommandPalette } from './components/common/CommandPalette';
import { SecurityAuditorModal } from './components/common/SecurityAuditorModal';
import { KeyboardShortcutsModal } from './components/common/KeyboardShortcutsModal';
import { ApiSettingsModal } from './components/common/ApiSettingsModal';
import { OwnerConsoleModal } from './components/common/OwnerConsoleModal';
import { SupportModal } from './components/common/SupportModal';
import { InstallModal } from './components/common/InstallModal';
import { HelpdeskModal } from './components/common/HelpdeskModal';
import { VayunChatbot } from './components/ai/VayunChatbot';
import { HomeView } from './components/home/HomeView';

// Computer Vision Studio
import { CvScannerView } from './components/vision/CvScannerView';
import { CvOcrView } from './components/vision/CvOcrView';
import { CvFaceCropView } from './components/vision/CvFaceCropView';
import { CvRedactorView } from './components/vision/CvRedactorView';
import { CvPostureView } from './components/vision/CvPostureView';

// Dev & Office Utility
import { DevFormatterView } from './components/developer/DevFormatterView';
import { DevDiffView } from './components/developer/DevDiffView';
import { DevRegexView } from './components/developer/DevRegexView';
import { SkydiveAgentView } from './components/ai/SkydiveAgentView';

// Developer Flow & Viva Suite (Flagship)
import { VayunFlowView } from './components/flow/VayunFlowView';
import { VayunVivaView } from './components/viva/VayunVivaView';
import { VayunBreakView } from './components/break/VayunBreakView';
import { ChaosWindTunnelView } from './components/break/ChaosWindTunnelView';
import { VayunSpecView } from './components/spec/VayunSpecView';
import { InkGardenAsciiView } from './components/ascii/InkGardenAsciiView';
import { AiSmellsRadarView } from './components/developer/AiSmellsRadarView';
import { VivaDefenseBadgeView } from './components/developer/VivaDefenseBadgeView';

// Vayun Convert Hub & Converters (PRD)
import { VayunConvertHubView } from './components/convert/VayunConvertHubView';
import { ConverterTemplate } from './components/convert/ConverterTemplate';

// Classic PDF Suite & Resume
import { MergePdfView } from './components/pdf/MergePdfView';
import { SplitPdfView } from './components/pdf/SplitPdfView';
import { CompressPdfView } from './components/pdf/CompressPdfView';
import { MbToKbView } from './components/pdf/MbToKbView';
import { ImageToPdfView } from './components/pdf/ImageToPdfView';
import { ResumeBuilderView } from './components/resume/ResumeBuilderView';

// AI & Token Tools
import { ThreadRescuerView } from './components/ai/ThreadRescuerView';
import { TokenSlimmerView } from './components/ai/TokenSlimmerView';
import { PromptSanitizerView } from './components/ai/PromptSanitizerView';
import { SecretDetonatorView } from './components/ai/SecretDetonatorView';
import { LocalWebGpuBrainView } from './components/ai/LocalWebGpuBrainView';

// Invoicing & Micro-Transactions
import { InvoiceMakerView } from './components/invoice/InvoiceMakerView';
import { PayLinkView } from './components/invoice/PayLinkView';
import { ReceiptMatcherView } from './components/invoice/ReceiptMatcherView';

// Tabular Tools
import { CleanCsvView } from './components/tabular/CleanCsvView';
import { PreserveZerosView } from './components/tabular/PreserveZerosView';
import { TableConverterView } from './components/tabular/TableConverterView';
import { DataAnalyticsView } from './components/analytics/DataAnalyticsView';

import { ToolCategory, ToolId, InvoiceData, InvoiceItem } from './types';
import { decodePayLink } from './utils/invoiceStorage';

export function App() {
  const [currentTool, setCurrentTool] = useState<ToolId>('home');
  const [selectedCategory, setSelectedCategory] = useState<ToolCategory | 'all'>('all');
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isSecurityAuditorOpen, setIsSecurityAuditorOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isApiSettingsOpen, setIsApiSettingsOpen] = useState(false);
  const [isOwnerConsoleOpen, setIsOwnerConsoleOpen] = useState(false);
  const [isSupportOpen, setIsSupportOpen] = useState(false);
  const [isExtensionOpen, setIsExtensionOpen] = useState(false);
  const [isHelpdeskOpen, setIsHelpdeskOpen] = useState(false);
  const [isChatbotOpen, setIsChatbotOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [savedTokensTotal, setSavedTokensTotal] = useState<number>(() => {
    const saved = localStorage.getItem('vayun_total_tokens_saved');
    return saved ? parseInt(saved, 10) : 48250;
  });

  const [activePayLinkInvoice, setActivePayLinkInvoice] = useState<InvoiceData | null>(null);
  const [importedReceiptItems, setImportedReceiptItems] = useState<InvoiceItem[]>([]);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [droppedFile, setDroppedFile] = useState<File | null>(null);
  const [droppedText, setDroppedText] = useState<string>('');

  useEffect(() => {
    if (theme === 'light') {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    } else {
      document.documentElement.classList.remove('light');
      document.documentElement.classList.add('dark');
    }
  }, [theme]);

  // Check URL hash for direct routing or PayLink on mount
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash;
      if (hash.startsWith('#/p/')) {
        const encoded = hash.replace('#/p/', '');
        const decoded = decodePayLink(encoded);
        if (decoded) {
          setActivePayLinkInvoice(decoded);
          setCurrentTool('paylink-view');
        }
      } else if (hash.startsWith('#')) {
        const rawRoute = hash.slice(1).split('?')[0];
        if (rawRoute === 'convert' || rawRoute === 'vayun-convert') {
          setCurrentTool('vayun-convert');
          setSelectedCategory('convert');
        } else if (
          [
            'json-to-csv', 'csv-to-json', 'json-to-yaml', 'yaml-to-json', 'json-to-xml',
            'base64-converter', 'url-converter', 'jwt-decoder',
            'unix-timestamp', 'number-to-words-inr', 'data-size-converter', 'hex-to-rgb', 'px-to-rem'
          ].includes(rawRoute as any)
        ) {
          setCurrentTool(rawRoute as ToolId);
          setSelectedCategory('convert');
        } else if (
          [
            'vayun-skydive',
            'cv-scanner', 'cv-ocr', 'cv-face-crop', 'cv-redactor', 'cv-posture',
            'dev-formatter', 'dev-diff', 'dev-regex',
            'mb-to-kb', 'compress-pdf', 'merge-pdf', 'split-pdf', 'image-to-pdf', 'resume-builder',
            'clean-csv', 'vayun-flow', 'vayun-viva', 'invoice-maker'
          ].includes(rawRoute as any)
        ) {
          setCurrentTool(rawRoute as ToolId);
        }
      }
    };

    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Listen for native PWA install prompt
  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  const handleInstallPwa = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      try {
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === 'accepted') {
          setDeferredPrompt(null);
        }
      } catch (err) {
        console.warn('PWA install prompt error', err);
      }
    }
  };

  // Global Workstation Hotkeys (⌘K, ?, D, Esc)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isInput = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen(prev => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        setIsChatbotOpen(prev => !prev);
      } else if (e.key === '?' && !isInput) {
        e.preventDefault();
        setIsShortcutsOpen(prev => !prev);
      } else if (e.key.toLowerCase() === 'h' && !isInput && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setIsHelpdeskOpen(prev => !prev);
      } else if (e.key.toLowerCase() === 'd' && !isInput && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setTheme(t => t === 'dark' ? 'light' : 'dark');
      } else if (e.key === 'Escape') {
        setIsCommandPaletteOpen(false);
        setIsSecurityAuditorOpen(false);
        setIsShortcutsOpen(false);
        setIsApiSettingsOpen(false);
        setIsSupportOpen(false);
        setIsExtensionOpen(false);
        setIsHelpdeskOpen(false);
        setIsChatbotOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleRecordTokensSaved = (tokens: number) => {
    setSavedTokensTotal(prev => {
      const updated = prev + tokens;
      localStorage.setItem('vayun_total_tokens_saved', updated.toString());
      return updated;
    });
  };

  const handleSelectTool = (id: ToolId) => {
    setCurrentTool(id);
    if (id !== 'home' && id !== 'paylink-view') {
      try {
        const raw = localStorage.getItem('vayun_recent_tools');
        const prev: ToolId[] = raw ? JSON.parse(raw) : [];
        const updated = [id, ...prev.filter(t => t !== id)].slice(0, 4);
        localStorage.setItem('vayun_recent_tools', JSON.stringify(updated));
      } catch {
        // Ignore storage errors
      }
    }
    if (id === 'home') {
      window.history.pushState(null, '', window.location.pathname);
    } else {
      window.location.hash = '#' + id;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenPayLink = (invoice: InvoiceData) => {
    setActivePayLinkInvoice(invoice);
    setCurrentTool('paylink-view');
  };

  const handleSendReceiptsToInvoice = (items: InvoiceItem[]) => {
    setImportedReceiptItems(items);
    setCurrentTool('invoice-maker');
  };

  const handleSmartDropFile = async (file: File) => {
    const lower = file.name.toLowerCase();
    if (file.type === 'application/pdf' || lower.endsWith('.pdf')) {
      setDroppedFile(file);
      handleSelectTool('compress-pdf');
      notifyToast(`Loaded ${file.name} into Compress PDF`);
    } else if (file.type.startsWith('image/') || /\.(jpe?g|png|webp|bmp|gif|avif|svg)$/i.test(lower)) {
      setDroppedFile(file);
      handleSelectTool('mb-to-kb');
      notifyToast(`Loaded ${file.name} into Exam Resizer / MB → KB`);
    } else if (lower.endsWith('.csv')) {
      handleSelectTool('clean-csv');
      notifyToast(`Opened CSV Cleaner for ${file.name}`);
    } else if (/\.(json|sql|xml|txt)$/i.test(lower)) {
      try {
        const text = await file.text();
        setDroppedText(text);
        handleSelectTool('dev-formatter');
        notifyToast(`Loaded ${file.name} into Formatter`);
      } catch {
        handleSelectTool('dev-formatter');
      }
    } else {
      setDroppedFile(file);
      handleSelectTool('mb-to-kb');
    }
  };

  const handleClearTempFiles = () => {
    try {
      sessionStorage.clear();
      localStorage.removeItem('vayun_recent_tools');
    } catch {
      // Ignore
    }
    setDroppedFile(null);
    setDroppedText('');
    notifyToast('Temporary RAM buffers & caches cleared', 'crimson');
  };

  const isLight = theme === 'light';

  return (
    <div className={`min-h-screen flex font-sans transition-colors ${
      isLight 
        ? 'bg-puzzle-light text-[#0B0D12] selection:bg-[#1CC8FF]/25 selection:text-[#0B0D12]' 
        : 'bg-puzzle-dark text-[#F4F7FA] selection:bg-[#1CC8FF]/25 selection:text-[#F4F7FA]'
    }`}>
      {/* Left Collapsible Sidebar (240px) */}
      <Sidebar
        currentTool={currentTool}
        onSelectTool={handleSelectTool}
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
        onToggleTheme={() => setTheme(t => t === 'dark' ? 'light' : 'dark')}
        onClearTempFiles={handleClearTempFiles}
        theme={theme}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(c => !c)}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Mobile & Tablet Top Bar */}
        <header className={`lg:hidden sticky top-0 z-30 border-b px-3.5 h-14 flex items-center justify-between gap-2 backdrop-blur-md ${
          isLight ? 'bg-white/90 border-[#E2E8F0]' : 'bg-[#0B0D12]/90 border-[#222838]'
        }`}>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              className={`p-2 rounded-xl border ${
                isLight ? 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0B0D12]' : 'bg-[#131722] border-[#222838] text-[#F4F7FA]'
              }`}
              aria-label="Open Navigation"
            >
              <Menu className="w-4 h-4" />
            </button>
            <BrandLockup theme={theme} onClick={() => handleSelectTool('home')} />
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[10px] font-mono ${
                isLight
                  ? 'border-[#CBD5E1] bg-[#F8FAFC] text-[#475569]'
                  : 'border-[#222838] bg-[#131722] text-[#9AA4B2]'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#E51A24]" />
              LOCALHOST
            </span>
            <button
              type="button"
              onClick={() => setIsCommandPaletteOpen(true)}
              className={`p-2 rounded-xl border ${
                isLight ? 'bg-[#F8FAFC] border-[#CBD5E1] text-[#0284C7]' : 'bg-[#131722] border-[#222838] text-[#1CC8FF]'
              }`}
              aria-label="Quick Search"
            >
              <Search className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Main Content Workspace */}
        <main className="flex-1">
          {currentTool === 'home' && (
            <HomeView
              onSelectTool={handleSelectTool}
              onSmartDropFile={handleSmartDropFile}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              onOpenApiSettings={() => setIsApiSettingsOpen(true)}
              onOpenSupport={() => setIsSupportOpen(true)}
              onOpenExtension={() => setIsExtensionOpen(true)}
              onOpenHelpdesk={() => setIsHelpdeskOpen(true)}
              theme={theme}
            />
          )}

          {/* Vayun Skydive Desktop Action Agent */}
          {currentTool === 'vayun-skydive' && (
            <SkydiveAgentView
              onBack={() => handleSelectTool('home')}
              theme={theme}
            />
          )}

          {/* Computer Vision Studio */}
          {currentTool === 'cv-scanner' && (
            <CvScannerView
              onBack={() => handleSelectTool('home')}
              theme={theme}
              initialFile={droppedFile}
            />
          )}
          {currentTool === 'cv-ocr' && (
            <CvOcrView
              onBack={() => handleSelectTool('home')}
              theme={theme}
              initialFile={droppedFile}
            />
          )}
          {currentTool === 'cv-face-crop' && (
            <CvFaceCropView
              onBack={() => handleSelectTool('home')}
              theme={theme}
              initialFile={droppedFile}
            />
          )}
          {currentTool === 'cv-redactor' && (
            <CvRedactorView
              onBack={() => handleSelectTool('home')}
              theme={theme}
              initialFile={droppedFile}
            />
          )}
          {currentTool === 'cv-posture' && (
            <CvPostureView
              onBack={() => handleSelectTool('home')}
              theme={theme}
            />
          )}

          {/* Dev & Office Utility */}
          {currentTool === 'dev-formatter' && (
            <DevFormatterView
              onBack={() => handleSelectTool('home')}
              theme={theme}
              initialText={droppedText}
            />
          )}
          {currentTool === 'dev-diff' && (
            <DevDiffView
              onBack={() => handleSelectTool('home')}
              theme={theme}
            />
          )}
          {currentTool === 'dev-regex' && (
            <DevRegexView
              onBack={() => handleSelectTool('home')}
              theme={theme}
            />
          )}

        {/* Flagship Pillar 0: Developer Flow & Viva Suite */}
        {currentTool === 'vayun-flow' && (
          <VayunFlowView
            onBack={() => handleSelectTool('home')}
            onNavigateToViva={() => handleSelectTool('vayun-viva')}
            onNavigateToRadar={() => handleSelectTool('ai-smells-radar')}
            onOpenApiSettings={() => setIsApiSettingsOpen(true)}
            theme={theme}
          />
        )}

        {currentTool === 'vayun-viva' && (
          <VayunVivaView
            onBack={() => handleSelectTool('home')}
            onNavigateToFlow={() => handleSelectTool('vayun-flow')}
            onNavigateToBadge={() => handleSelectTool('viva-defense-badge')}
            onOpenApiSettings={() => setIsApiSettingsOpen(true)}
            theme={theme}
          />
        )}

        {currentTool === 'vayun-break' && (
          <VayunBreakView
            onBack={() => handleSelectTool('home')}
            onNavigateToFlow={() => handleSelectTool('vayun-flow')}
            theme={theme}
          />
        )}

        {currentTool === 'vayun-spec' && (
          <VayunSpecView
            onBack={() => handleSelectTool('home')}
            onNavigateToFlow={() => handleSelectTool('vayun-flow')}
            theme={theme}
          />
        )}

        {currentTool === 'ascii-art' && (
          <InkGardenAsciiView
            onBack={() => handleSelectTool('home')}
            theme={theme}
          />
        )}

        {currentTool === 'ai-smells-radar' && (
          <AiSmellsRadarView
            onBack={() => handleSelectTool('home')}
            onNavigateToFlow={() => handleSelectTool('vayun-flow')}
            theme={theme}
          />
        )}

        {currentTool === 'viva-defense-badge' && (
          <VivaDefenseBadgeView
            onBack={() => handleSelectTool('home')}
            onNavigateToViva={() => handleSelectTool('vayun-viva')}
            theme={theme}
          />
        )}

        {currentTool === 'chaos-wind-tunnel' && (
          <ChaosWindTunnelView
            onBack={() => handleSelectTool('home')}
            onNavigateToBreak={() => handleSelectTool('vayun-break')}
            theme={theme}
          />
        )}

        {/* Vayun Convert Hub & 12 Converters (PRD) */}
        {currentTool === 'vayun-convert' && (
          <VayunConvertHubView
            onBack={() => handleSelectTool('home')}
            onSelectTool={handleSelectTool}
            theme={theme}
          />
        )}

        {[
          'json-to-csv', 'csv-to-json', 'json-to-yaml', 'yaml-to-json', 'json-to-xml',
          'base64-converter', 'url-converter', 'jwt-decoder',
          'unix-timestamp', 'number-to-words-inr', 'data-size-converter', 'hex-to-rgb', 'px-to-rem'
        ].includes(currentTool) && (
          <ConverterTemplate
            toolId={currentTool}
            theme={theme}
            onBack={() => handleSelectTool('vayun-convert')}
            onNavigateToTool={handleSelectTool}
          />
        )}

        {/* Pillar 1: Core PDF Suite & Resume */}
        {currentTool === 'merge-pdf' && (
          <MergePdfView
            onBack={() => handleSelectTool('home')}
            theme={theme}
          />
        )}

        {currentTool === 'split-pdf' && (
          <SplitPdfView
            onBack={() => handleSelectTool('home')}
            theme={theme}
          />
        )}

        {currentTool === 'compress-pdf' && (
          <CompressPdfView
            onBack={() => handleSelectTool('home')}
            onNavigateToTool={handleSelectTool}
            theme={theme}
            initialFile={droppedFile}
          />
        )}

        {currentTool === 'mb-to-kb' && (
          <MbToKbView
            onBack={() => handleSelectTool('home')}
            onNavigateToTool={handleSelectTool}
            theme={theme}
            initialFile={droppedFile}
          />
        )}

        {currentTool === 'image-to-pdf' && (
          <ImageToPdfView
            onBack={() => handleSelectTool('home')}
            theme={theme}
          />
        )}

        {currentTool === 'resume-builder' && (
          <ResumeBuilderView
            onBack={() => handleSelectTool('home')}
            onNavigateToTool={handleSelectTool}
            theme={theme}
          />
        )}

        {/* Pillar 2: AI & Context */}
        {currentTool === 'thread-rescuer' && (
          <ThreadRescuerView
            onBack={() => handleSelectTool('home')}
            onRecordTokensSaved={handleRecordTokensSaved}
            theme={theme}
          />
        )}

        {currentTool === 'token-slimmer' && (
          <TokenSlimmerView
            onBack={() => handleSelectTool('home')}
            onRecordTokensSaved={handleRecordTokensSaved}
            theme={theme}
          />
        )}

        {currentTool === 'prompt-sanitizer' && (
          <PromptSanitizerView
            onBack={() => handleSelectTool('home')}
            theme={theme}
          />
        )}

        {currentTool === 'secret-detonator' && (
          <SecretDetonatorView
            onBack={() => handleSelectTool('home')}
            theme={theme}
          />
        )}

        {currentTool === 'webgpu-brain' && (
          <LocalWebGpuBrainView
            onBack={() => handleSelectTool('home')}
            onOpenApiSettings={() => setIsApiSettingsOpen(true)}
            theme={theme}
          />
        )}

        {/* Pillar 3: Invoicing */}
        {currentTool === 'invoice-maker' && (
          <InvoiceMakerView
            onBack={() => handleSelectTool('home')}
            onOpenPayLink={handleOpenPayLink}
            onOpenReceiptMatcher={() => handleSelectTool('receipt-matcher')}
            importedItems={importedReceiptItems}
            theme={theme}
          />
        )}

        {currentTool === 'paylink-view' && (
          activePayLinkInvoice ? (
            <PayLinkView
              invoice={activePayLinkInvoice}
              onBack={() => handleSelectTool('invoice-maker')}
              onCreateNewInvoice={() => handleSelectTool('invoice-maker')}
              theme={theme}
            />
          ) : (
            <div className="text-center py-20 text-xs">
              <p className={isLight ? 'text-neutral-500' : 'text-neutral-400'}>No invoice selected.</p>
              <button
                onClick={() => handleSelectTool('invoice-maker')}
                className={`mt-4 px-3 py-1.5 rounded text-xs font-medium ${
                  isLight ? 'bg-black text-white' : 'bg-white text-black'
                }`}
              >
                Go to Invoice Maker
              </button>
            </div>
          )
        )}

        {currentTool === 'receipt-matcher' && (
          <ReceiptMatcherView
            onBack={() => handleSelectTool('invoice-maker')}
            onSendToInvoice={handleSendReceiptsToInvoice}
            theme={theme}
          />
        )}

        {/* Pillar 4: Tabular */}
        {currentTool === 'clean-csv' && (
          <CleanCsvView
            onBack={() => handleSelectTool('home')}
            theme={theme}
          />
        )}

        {currentTool === 'preserve-zeros' && (
          <PreserveZerosView
            onBack={() => handleSelectTool('home')}
            theme={theme}
          />
        )}

        {currentTool === 'table-converter' && (
          <TableConverterView
            onBack={() => handleSelectTool('home')}
            theme={theme}
          />
        )}

        {currentTool === 'data-analytics' && (
          <DataAnalyticsView
            onBack={() => handleSelectTool('home')}
            onOpenApiSettings={() => setIsApiSettingsOpen(true)}
            theme={theme}
          />
        )}
      </main>

      {/* Global Command Palette */}
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onSelectTool={handleSelectTool}
        onOpenOwnerConsole={() => setIsOwnerConsoleOpen(true)}
        onOpenExtension={() => setIsExtensionOpen(true)}
        onOpenHelpdesk={() => setIsHelpdeskOpen(true)}
        onOpenChatbot={() => setIsChatbotOpen(true)}
        theme={theme}
      />

      {/* API Key Settings Modal */}
      <ApiSettingsModal
        isOpen={isApiSettingsOpen}
        onClose={() => setIsApiSettingsOpen(false)}
        theme={theme}
      />

      {/* Security Auditor & Privacy Modal */}
      <SecurityAuditorModal
        isOpen={isSecurityAuditorOpen}
        onClose={() => setIsSecurityAuditorOpen(false)}
        theme={theme}
      />

      {/* Keyboard Shortcuts Cheatsheet Modal */}
      <KeyboardShortcutsModal
        isOpen={isShortcutsOpen}
        onClose={() => setIsShortcutsOpen(false)}
        theme={theme}
      />

      {/* Owner Backend Log Console Modal */}
      <OwnerConsoleModal
        isOpen={isOwnerConsoleOpen}
        onClose={() => setIsOwnerConsoleOpen(false)}
        theme={theme}
      />

      {/* Buy Me a Coffee Support Modal */}
      <SupportModal
        isOpen={isSupportOpen}
        onClose={() => setIsSupportOpen(false)}
        theme={theme}
      />

      {/* Comprehensive Install & Extension Options Modal */}
      <InstallModal
        isOpen={isExtensionOpen}
        onClose={() => setIsExtensionOpen(false)}
        deferredPrompt={deferredPrompt}
        onInstallPwa={handleInstallPwa}
        theme={theme}
      />

      {/* Helpdesk & Knowledge Base Modal */}
      <HelpdeskModal
        isOpen={isHelpdeskOpen}
        onClose={() => setIsHelpdeskOpen(false)}
        onOpenApiSettings={() => setIsApiSettingsOpen(true)}
        onOpenExtension={() => setIsExtensionOpen(true)}
        onOpenSupport={() => setIsSupportOpen(true)}
        theme={theme}
      />

      {/* Vayun AI Chatbot Assistant */}
      <VayunChatbot
        isOpen={isChatbotOpen}
        onToggle={() => setIsChatbotOpen(prev => !prev)}
        onSelectTool={handleSelectTool}
        onOpenApiSettings={() => setIsApiSettingsOpen(true)}
        theme={theme}
      />

      {/* Footer */}
      <Footer
        onSelectTool={handleSelectTool}
        onOpenSecurityAuditor={() => setIsSecurityAuditorOpen(true)}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
        onOpenOwnerConsole={() => setIsOwnerConsoleOpen(true)}
        onOpenSupport={() => setIsSupportOpen(true)}
        onOpenExtension={() => setIsExtensionOpen(true)}
        onOpenHelpdesk={() => setIsHelpdeskOpen(true)}
        onOpenChatbot={() => setIsChatbotOpen(true)}
        theme={theme}
      />
      </div>
      <ToastContainer theme={theme} />
    </div>
  );
}
export default App;
