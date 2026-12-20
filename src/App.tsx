import React, { useEffect, useRef, useState } from 'react';
import {
  Zap,
  SlidersHorizontal,
  Cpu,
  HeartHandshake,
  Sun,
  Moon,
  OctagonAlert,
  RefreshCw,
  ShieldCheck,
  KeyRound,
  X,
  Puzzle,
  Download,
  Copy,
  PanelRightOpen,
  Snowflake
} from 'lucide-react';
import { BrandLockup } from './components/common/BrandLockup';
import { ToastContainer, notifyToast } from './components/common/Toast';
import { CommandCenterView } from './components/skydive/CommandCenterView';
import { SystemControlDeck } from './components/skydive/SystemControlDeck';
import { ModelsAndTechView } from './components/skydive/ModelsAndTechView';
import { BharatFreeHubView } from './components/skydive/BharatFreeHubView';
import { ChristmasLightsGarland, ChristmasSnowCanvas } from './components/skydive/ChristmasThemeOverlay';
import { ApiKeysConfig, DiscoveryPayload, SkydiveTab } from './components/skydive/types';

export function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      return localStorage.getItem('vayun_skydive_theme') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });
  const [activeTab, setActiveTab] = useState<SkydiveTab>('command');
  const [discovery, setDiscovery] = useState<DiscoveryPayload | null>(null);
  const [isProbing, setIsProbing] = useState(false);
  const [selectedModelId, setSelectedModelId] = useState(() => {
    try {
      return localStorage.getItem('vayun_skydive_model') || 'auto-smart';
    } catch {
      return 'auto-smart';
    }
  });
  const [apiKeys, setApiKeys] = useState<ApiKeysConfig>(() => {
    try {
      const saved = localStorage.getItem('vayun_skydive_keys');
      return saved ? JSON.parse(saved) : { geminiKey: '', openaiKey: '' };
    } catch {
      return { geminiKey: '', openaiKey: '' };
    }
  });
  const [isKeyModalOpen, setIsKeyModalOpen] = useState(false);
  const [isExtModalOpen, setIsExtModalOpen] = useState(false);
  const [snowEnabled, setSnowEnabled] = useState(() => {
    try {
      return localStorage.getItem('vayun_skydive_snow') !== '0';
    } catch {
      return true;
    }
  });
  const [killSwitchTriggered, setKillSwitchTriggered] = useState(false);
  const [pendingCommand, setPendingCommand] = useState<string | null>(null);
  const lastEscRef = useRef<number>(0);

  const isLight = theme === 'light';

  useEffect(() => {
    try {
      localStorage.setItem('vayun_skydive_theme', theme);
    } catch {
      // ignore
    }
    if (theme === 'light') {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    } else {
      document.documentElement.classList.remove('light');
      document.documentElement.classList.add('dark');
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem('vayun_skydive_snow', snowEnabled ? '1' : '0');
    } catch {
      // ignore
    }
  }, [snowEnabled]);

  useEffect(() => {
    try {
      localStorage.setItem('vayun_skydive_model', selectedModelId);
    } catch {
      // ignore
    }
  }, [selectedModelId]);

  const probeLocalServer = async () => {
    setIsProbing(true);
    try {
      const res = await fetch('/api/local-models');
      if (res.ok) {
        const data: DiscoveryPayload = await res.json();
        setDiscovery(data);
      }
    } catch {
      // Running in pure static preview without Node backend
    } finally {
      setIsProbing(false);
    }
  };

  useEffect(() => {
    probeLocalServer();
  }, []);

  const triggerKillSwitch = async (reason = 'Double-Tap Esc Kill-Switch activated') => {
    setKillSwitchTriggered(true);
    try {
      await fetch('/api/skydive/kill-switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason })
      });
    } catch {
      // ignore if offline
    }
    notifyToast(`KILL-SWITCH ACTIVE: ${reason}`, 'crimson');
  };

  const resetKillSwitch = async () => {
    setKillSwitchTriggered(false);
    try {
      await fetch('/api/skydive/reset-kill-switch', { method: 'POST' });
    } catch {
      // ignore
    }
    notifyToast('Kill-Switch cleared — Skydive armed');
  };

  // Layer 5: Global Double-Tap Esc Kill-Switch & Ctrl+K Focus Command Bar
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setActiveTab('command');
        setTimeout(() => window.dispatchEvent(new CustomEvent('skydive-focus-command')), 40);
        return;
      }
      if (e.key === 'Escape') {
        const now = Date.now();
        if (now - lastEscRef.current < 480) {
          e.preventDefault();
          triggerKillSwitch('Double-Tap Esc Emergency Stop');
          lastEscRef.current = 0;
        } else {
          lastEscRef.current = now;
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleRunFromBharatHub = (cmd: string) => {
    setPendingCommand(cmd);
    setActiveTab('command');
  };

  const navTabs: { id: SkydiveTab; label: string; icon: React.ComponentType<any> }[] = [
    { id: 'command', label: 'Skydive Cockpit', icon: Zap },
    { id: 'controls', label: 'OS Control Deck', icon: SlidersHorizontal },
    { id: 'models', label: 'Models & 5-Layer Stack', icon: Cpu },
    { id: 'bharat', label: 'Bharat Free Hub (₹0)', icon: HeartHandshake }
  ];

  return (
    <div
      className={`min-h-screen flex flex-col font-sans transition-colors relative ${
        isLight
          ? 'bg-puzzle-light text-[#0B0D12] selection:bg-emerald-500/25'
          : 'bg-puzzle-dark text-[#F4F7FA] selection:bg-emerald-500/25'
      }`}
    >
      <ChristmasSnowCanvas enabled={snowEnabled} theme={theme} />

      {/* Top Skydive Holiday Workstation Header */}
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-md ${
          isLight ? 'bg-white/90 border-emerald-200' : 'bg-[#08120E]/90 border-[#1E3A2F]'
        }`}
      >
        <ChristmasLightsGarland theme={theme} />
        <div className="max-w-[1440px] mx-auto px-3.5 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          {/* Left: Brand + Holiday OS Badge */}
          <div className="flex items-center gap-3">
            <BrandLockup theme={theme} onClick={() => setActiveTab('command')} />
            <div
              className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-mono font-semibold ${
                isLight
                  ? 'border-emerald-400 bg-emerald-50 text-emerald-800'
                  : 'border-amber-400/40 bg-gradient-to-r from-[#E51A24]/15 via-emerald-500/15 to-amber-400/15 text-amber-300'
              }`}
            >
              <span>🎄</span>
              <span>MERRY CHRISTMAS • {discovery?.osLabel?.toUpperCase() || 'LOCALHOST'} • ₹0</span>
            </div>
          </div>

          {/* Center Navigation */}
          <nav className="flex flex-wrap items-center gap-1.5">
            {navTabs.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-mono flex items-center gap-1.5 transition-all ${
                    active
                      ? isLight
                        ? 'bg-gradient-to-r from-[#E51A24] to-emerald-600 text-white font-semibold shadow-sm'
                        : 'bg-gradient-to-r from-[#E51A24] via-rose-600 to-emerald-600 text-white font-semibold shadow-[0_0_18px_rgba(229,26,36,0.35)]'
                      : isLight
                      ? 'text-[#334155] hover:bg-emerald-50'
                      : 'text-[#CBD5E1] hover:text-white hover:bg-[#13221B]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right: Model Switcher + Kill-Switch + Theme */}
          <div className="flex items-center gap-2">
            <select
              value={selectedModelId}
              onChange={(e) => setSelectedModelId(e.target.value)}
              className={`max-w-[190px] px-2.5 py-1.5 rounded-xl border text-xs font-mono focus:outline-hidden ${
                isLight
                  ? 'bg-[#F8FAFC] border-[#CBD5E1] text-[#0F172A]'
                  : 'bg-[#131722] border-[#222838] text-[#1CC8FF]'
              }`}
              title="Select Active Local AI Model"
            >
              <option value="auto-smart">Smart Auto (Gemini / ChatGPT / Local)</option>
              <option value="gemini:gemini-2.5-flash">Google Gemini 2.5 Flash</option>
              <option value="openai:gpt-4o-mini">ChatGPT (GPT-4o Mini)</option>
              <option value="vayun-skydive-core">Instant Core (0 MB)</option>
              {(discovery?.installedModels || []).map((m) => (
                <option key={m.id} value={m.id}>
                  [{m.runtime.toUpperCase()}] {m.name}
                </option>
              ))}
              {(discovery?.catalog || [])
                .filter(
                  (c) =>
                    !['auto-smart', 'gemini:gemini-2.5-flash', 'openai:gpt-4o-mini', 'vayun-skydive-core'].includes(c.id) &&
                    !(discovery?.installedModels || []).some((im) => im.id === c.id)
                )
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.size})
                  </option>
                ))}
            </select>

            <button
              type="button"
              onClick={() => setIsExtModalOpen(true)}
              className={`px-2.5 py-1.5 rounded-xl border text-xs font-mono flex items-center gap-1 ${
                isLight
                  ? 'bg-[#F8FAFC] border-[#CBD5E1] text-[#0F172A] hover:border-[#0284C7]'
                  : 'bg-[#131722] border-[#222838] text-[#F4F7FA] hover:border-[#1CC8FF]'
              }`}
              title="Install Chrome / Edge Side Panel Extension or Pop-Out Dock"
            >
              <Puzzle className="w-3.5 h-3.5 text-[#1CC8FF]" />
              <span className="hidden lg:inline">Extension</span>
            </button>

            <button
              type="button"
              onClick={() => setIsKeyModalOpen(true)}
              className={`px-2.5 py-1.5 rounded-xl border text-xs font-mono flex items-center gap-1 ${
                apiKeys.geminiKey || apiKeys.openaiKey
                  ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-400'
                  : isLight
                  ? 'bg-[#F8FAFC] border-[#CBD5E1] text-[#0284C7]'
                  : 'bg-[#131722] border-[#222838] text-[#1CC8FF]'
              }`}
              title="Connect Free Gemini or ChatGPT API Key"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">
                {apiKeys.geminiKey || apiKeys.openaiKey ? 'AI Key Ready' : 'Gemini / ChatGPT'}
              </span>
            </button>

            {killSwitchTriggered ? (
              <button
                type="button"
                onClick={resetKillSwitch}
                className="px-2.5 py-1.5 rounded-xl bg-emerald-500 text-white text-xs font-mono font-semibold flex items-center gap-1"
                title="Re-arm Skydive after Kill-Switch"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Re-Arm</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => triggerKillSwitch('Header Kill-Switch pressed')}
                className="px-2.5 py-1.5 rounded-xl bg-[#E51A24]/15 border border-[#E51A24]/50 text-[#E51A24] hover:bg-[#E51A24] hover:text-white text-xs font-mono font-semibold flex items-center gap-1 transition-colors"
                title="Instant Kill-Switch (or Double-Tap Esc)"
              >
                <OctagonAlert className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Kill (2×Esc)</span>
              </button>
            )}

            <button
              type="button"
              onClick={probeLocalServer}
              className={`p-2 rounded-xl border ${
                isLight ? 'bg-[#F8FAFC] border-[#CBD5E1] text-[#334155]' : 'bg-[#131722] border-[#222838] text-[#9AA4B2]'
              }`}
              title="Refresh local runtimes"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isProbing ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => setSnowEnabled((s) => !s)}
              className={`p-2 rounded-xl border ${
                snowEnabled
                  ? 'border-[#38BDF8]/60 bg-[#38BDF8]/15 text-[#38BDF8]'
                  : isLight
                  ? 'bg-[#F8FAFC] border-[#CBD5E1] text-[#64748B]'
                  : 'bg-[#131722] border-[#222838] text-[#9AA4B2]'
              }`}
              title={snowEnabled ? 'Pause Snowfall' : 'Enable Snowfall'}
            >
              <Snowflake className={`w-3.5 h-3.5 ${snowEnabled ? 'animate-spin' : ''}`} style={{ animationDuration: '9s' }} />
            </button>

            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              className={`p-2 rounded-xl border ${
                isLight ? 'bg-[#F8FAFC] border-[#CBD5E1] text-[#0F172A]' : 'bg-[#131722] border-[#222838] text-[#F4F7FA]'
              }`}
              title="Toggle Dark / Light Theme"
            >
              {isLight ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Emergency Kill-Switch Alert Banner */}
      {killSwitchTriggered && (
        <div className="bg-[#E51A24] text-white px-4 py-2 text-xs font-mono flex items-center justify-between">
          <span className="flex items-center gap-2 font-semibold">
            <OctagonAlert className="w-4 h-4" />
            <span>EMERGENCY KILL-SWITCH ENGAGED — All agent actions &amp; OS input injection halted.</span>
          </span>
          <button
            type="button"
            onClick={resetKillSwitch}
            className="px-2.5 py-0.5 rounded bg-white text-[#E51A24] font-bold"
          >
            Resume Agent
          </button>
        </div>
      )}

      {/* Main Workspace */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-3.5 sm:px-6 py-4 sm:py-5">
        {activeTab === 'command' && (
          <CommandCenterView
            theme={theme}
            discovery={discovery}
            selectedModelId={selectedModelId}
            apiKeys={apiKeys}
            onOpenKeyModal={() => setIsKeyModalOpen(true)}
            killSwitchTriggered={killSwitchTriggered}
            onTriggerKillSwitch={triggerKillSwitch}
            onOpenModelsTab={() => setActiveTab('models')}
            pendingCommand={pendingCommand}
            onClearPendingCommand={() => setPendingCommand(null)}
          />
        )}

        {activeTab === 'controls' && <SystemControlDeck theme={theme} />}

        {activeTab === 'models' && (
          <ModelsAndTechView
            theme={theme}
            discovery={discovery}
            selectedModelId={selectedModelId}
            onSelectModel={setSelectedModelId}
            onRefreshDiscovery={probeLocalServer}
            isProbing={isProbing}
            apiKeys={apiKeys}
            onOpenKeyModal={() => setIsKeyModalOpen(true)}
          />
        )}

        {activeTab === 'bharat' && (
          <BharatFreeHubView
            theme={theme}
            selectedModelId={selectedModelId}
            apiKeys={apiKeys}
            onRunInSkydive={handleRunFromBharatHub}
          />
        )}
      </main>

      {/* Gemini & ChatGPT API Key Modal (Stored locally on your laptop only) */}
      {isKeyModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className={`w-full max-w-md rounded-2xl border p-5 space-y-4 shadow-2xl ${
              isLight ? 'bg-white border-[#CBD5E1] text-[#0F172A]' : 'bg-[#131722] border-[#222838] text-[#F4F7FA]'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-display font-bold text-base">
                <KeyRound className="w-4 h-4 text-[#1CC8FF]" />
                <span>Connect Gemini or ChatGPT Brain</span>
              </div>
              <button type="button" onClick={() => setIsKeyModalOpen(false)} className="p-1 text-[#9AA4B2] hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#9AA4B2]">
              Optional: Paste a free Google Gemini key (aistudio.google.com) or OpenAI ChatGPT key so Skydive converts complex voice/text tasks into small steps. Keys stay strictly in your laptop&apos;s browser storage.
            </p>
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-mono text-[#1CC8FF] mb-1">Google Gemini API Key (Free Tier Available)</label>
                <input
                  type="password"
                  value={apiKeys.geminiKey}
                  onChange={(e) => setApiKeys((k) => ({ ...k, geminiKey: e.target.value }))}
                  placeholder="AIza..."
                  className={`w-full px-3 py-2 rounded-xl border text-xs font-mono ${
                    isLight ? 'bg-[#F8FAFC] border-[#CBD5E1]' : 'bg-[#0B0D12] border-[#222838]'
                  }`}
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono text-emerald-400 mb-1">OpenAI ChatGPT API Key (Optional)</label>
                <input
                  type="password"
                  value={apiKeys.openaiKey}
                  onChange={(e) => setApiKeys((k) => ({ ...k, openaiKey: e.target.value }))}
                  placeholder="sk-..."
                  className={`w-full px-3 py-2 rounded-xl border text-xs font-mono ${
                    isLight ? 'bg-[#F8FAFC] border-[#CBD5E1]' : 'bg-[#0B0D12] border-[#222838]'
                  }`}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  const empty = { geminiKey: '', openaiKey: '' };
                  setApiKeys(empty);
                  localStorage.removeItem('vayun_skydive_keys');
                  notifyToast('Cleared saved API keys', 'neutral');
                }}
                className="px-3 py-1.5 rounded-xl border border-[#222838] text-xs font-mono text-[#9AA4B2]"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => {
                  localStorage.setItem('vayun_skydive_keys', JSON.stringify(apiKeys));
                  setIsKeyModalOpen(false);
                  notifyToast('Saved AI keys locally on your laptop');
                }}
                className="px-4 py-1.5 rounded-xl bg-[#1CC8FF] text-[#0B0D12] text-xs font-mono font-semibold"
              >
                Save &amp; Use
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Chrome / Edge Side-Panel Extension & Mini-Dock Modal */}
      {isExtModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className={`w-full max-w-lg rounded-2xl border p-5 space-y-4 shadow-2xl ${
              isLight ? 'bg-white border-[#CBD5E1] text-[#0F172A]' : 'bg-[#131722] border-[#222838] text-[#F4F7FA]'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-display font-bold text-base">
                <Puzzle className="w-4 h-4 text-[#1CC8FF]" />
                <span>Use Vayun Skydive as a Browser Extension</span>
              </div>
              <button type="button" onClick={() => setIsExtModalOpen(false)} className="p-1 text-[#9AA4B2] hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#9AA4B2] leading-relaxed">
              Load the built-in <strong>Manifest V3 Side Panel Extension</strong> in Google Chrome or Microsoft Edge to control webpages, inspect DOM elements, use Gemini/ChatGPT/Local models, and trigger laptop tasks from any tab (`Alt+Shift+S`).
            </p>

            <div
              className={`p-3 rounded-xl border space-y-2 text-xs font-mono ${
                isLight ? 'bg-[#F8FAFC] border-[#CBD5E1]' : 'bg-[#0B0D12] border-[#222838]'
              }`}
            >
              <div className="font-bold text-[#1CC8FF]">3-Step Setup (30 Seconds):</div>
              <div>1. Open <span className="text-emerald-400">chrome://extensions</span> (or <span className="text-emerald-400">edge://extensions</span>)</div>
              <div>2. Turn ON <strong>Developer mode</strong> (top right)</div>
              <div>3. Click <strong>Load unpacked</strong> and select the <span className="text-[#1CC8FF]">public/extension</span> folder (or extract the zip below).</div>
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href="/vayun-extension.zip"
                download="vayun-skydive-extension.zip"
                className="flex-1 px-3 py-2 rounded-xl bg-[#1CC8FF] text-[#0B0D12] text-xs font-mono font-bold flex items-center justify-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Extension (.zip)</span>
              </a>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText('c:\\Users\\hp\\Downloads\\StartUp\\public\\extension');
                  notifyToast('Copied extension folder path');
                }}
                className={`px-3 py-2 rounded-xl border text-xs font-mono flex items-center gap-1.5 ${
                  isLight ? 'bg-[#F8FAFC] border-[#CBD5E1]' : 'bg-[#0B0D12] border-[#222838]'
                }`}
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Folder Path</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  window.open(window.location.href, 'vayun_skydive_dock', 'width=430,height=780,left=40,top=40');
                  setIsExtModalOpen(false);
                }}
                className="px-3 py-2 rounded-xl border border-emerald-500/50 bg-emerald-500/10 text-emerald-400 text-xs font-mono font-semibold flex items-center gap-1.5"
              >
                <PanelRightOpen className="w-3.5 h-3.5" />
                <span>Pop-Out Mini Dock</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Minimal Holiday Footer */}
      <footer
        className={`relative z-20 border-t px-4 py-3 text-[11px] font-mono ${
          isLight ? 'border-emerald-200 text-[#334155] bg-white/70' : 'border-[#1E3A2F] text-[#9AA4B2] bg-[#08120E]/70'
        }`}
      >
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2">
          <span>
            🎄 vayun.xyz_ Skydive Holiday Edition • Windows &amp; Chrome AI Controller
          </span>
          <span className={isLight ? 'text-emerald-700 font-semibold' : 'text-amber-400/90'}>
            ❄️ Merry Christmas! 100% Free Forever • Zero Subscription • Built for Bharat
          </span>
        </div>
      </footer>

      <ToastContainer theme={theme} />
    </div>
  );
}

export default App;
