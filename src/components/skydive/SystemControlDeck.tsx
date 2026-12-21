import React, { useEffect, useRef, useState } from 'react';
import {
  Cpu,
  HardDrive,
  BatteryCharging,
  Wifi,
  Volume2,
  VolumeX,
  Play,
  SkipBack,
  SkipForward,
  AppWindow,
  FolderOpen,
  FileText,
  Clipboard,
  RefreshCw,
  Layers,
  MousePointerClick,
  Terminal,
  Calculator,
  Globe,
  Code2,
  Settings,
  Activity,
  Paintbrush,
  Save,
  Search,
  Maximize2,
  Minimize2,
  X,
  SunMedium
} from 'lucide-react';
import { SystemTelemetry, UiElementNode } from './types';
import { notifyToast } from '../common/Toast';

interface SystemControlDeckProps {
  theme: 'dark' | 'light';
}

interface WindowItem {
  pid?: number;
  app: string;
  title: string;
}

interface FolderItem {
  name: string;
  isDir: boolean;
  sizeBytes: number;
  path?: string;
}

interface InstalledAppItem {
  name: string;
  appId: string;
  kind: string;
}

const APP_SHORTCUTS = [
  { id: 'vscode', label: 'VS Code', icon: Code2 },
  { id: 'chrome', label: 'Chrome', icon: Globe },
  { id: 'edge', label: 'Edge', icon: AppWindow },
  { id: 'terminal', label: 'Terminal', icon: Terminal },
  { id: 'calculator', label: 'Calculator', icon: Calculator },
  { id: 'notepad', label: 'Notepad', icon: FileText },
  { id: 'files', label: 'Files', icon: FolderOpen },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'taskmgr', label: 'Task Mgr', icon: Activity },
  { id: 'paint', label: 'Paint', icon: Paintbrush },
  { id: 'control panel', label: 'Control Panel', icon: Settings },
  { id: 'wifi settings', label: 'Wi-Fi', icon: Wifi }
];

export const SystemControlDeck: React.FC<SystemControlDeckProps> = ({ theme }) => {
  const isLight = theme === 'light';

  const [telemetry, setTelemetry] = useState<SystemTelemetry | null>(null);
  const [volume, setVolume] = useState(50);
  const [brightness, setBrightness] = useState(75);
  const [windows, setWindows] = useState<WindowItem[]>([]);
  const [uiWindow, setUiWindow] = useState('');
  const [uiElements, setUiElements] = useState<UiElementNode[]>([]);
  const [folderTab, setFolderTab] = useState<'desktop' | 'downloads' | 'documents'>('desktop');
  const [folderItems, setFolderItems] = useState<FolderItem[]>([]);
  const [clipboardText, setClipboardText] = useState('');
  const [noteFilename, setNoteFilename] = useState('skydive_notes.md');
  const [noteContent, setNoteContent] = useState('');
  const [installedApps, setInstalledApps] = useState<InstalledAppItem[]>([]);
  const [topProcesses, setTopProcesses] = useState<{ name: string; pid: number; ramMb: number; hasWindow?: boolean }[]>([]);
  const [appQuery, setAppQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const volTimerRef = useRef<number | null>(null);
  const brightTimerRef = useRef<number | null>(null);

  const runStep = async (type: string, params: Record<string, any> = {}) => {
    const res = await fetch('/api/skydive/execute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ step: { type, params } })
    });
    return res.json();
  };

  const refreshAll = async () => {
    setLoading(true);
    try {
      const [telRes, winRes, dirRes, clipRes, appsRes, procRes] = await Promise.all([
        fetch('/api/skydive/telemetry').then((r) => r.json()).catch(() => null),
        runStep('list_windows').catch(() => null),
        fetch(`/api/skydive/files?folder=${folderTab}`).then((r) => r.json()).catch(() => null),
        runStep('get_clipboard').catch(() => null),
        fetch('/api/skydive/apps').then((r) => r.json()).catch(() => null),
        runStep('top_processes').catch(() => null)
      ]);
      if (telRes?.telemetry) setTelemetry(telRes.telemetry);
      if (winRes?.output) {
        try {
          const parsed = JSON.parse(winRes.output);
          setWindows(Array.isArray(parsed) ? parsed : parsed ? [parsed] : []);
        } catch {
          setWindows([]);
        }
      }
      if (dirRes?.items) setFolderItems(dirRes.items);
      if (clipRes?.output) setClipboardText(clipRes.output);
      if (appsRes?.apps) setInstalledApps(appsRes.apps);
      if (procRes?.processes) setTopProcesses(procRes.processes);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshAll();
  }, [folderTab]);

  const handleSetVolume = (level: number, immediate = false) => {
    setVolume(level);
    if (volTimerRef.current) window.clearTimeout(volTimerRef.current);
    const exec = async () => {
      const res = await runStep('set_volume', { level });
      if (res.ok) notifyToast(`Volume set to ${level}%`);
    };
    if (immediate) exec();
    else volTimerRef.current = window.setTimeout(exec, 200);
  };

  const handleSetBrightness = (level: number, immediate = false) => {
    setBrightness(level);
    if (brightTimerRef.current) window.clearTimeout(brightTimerRef.current);
    const exec = async () => {
      const res = await runStep('set_brightness', { level });
      if (res.ok) notifyToast(res.output || `Brightness ${level}%`);
    };
    if (immediate) exec();
    else brightTimerRef.current = window.setTimeout(exec, 220);
  };

  const handleToggleMute = async (mute: boolean) => {
    const res = await runStep('set_volume', { mute });
    if (res.ok) notifyToast(mute ? 'Audio muted' : 'Audio unmuted');
  };

  const handleInspectUiTree = async () => {
    const res = await fetch('/api/skydive/ui-tree').then((r) => r.json());
    if (res.success && res.uiTree) {
      setUiWindow(res.uiTree.window || 'Active Window');
      setUiElements(res.uiTree.elements || []);
      notifyToast(`Read ${res.uiTree.elements?.length || 0} UI elements`);
    }
  };

  const handleSaveDesktopNote = async () => {
    if (!noteContent.trim()) {
      notifyToast('Write some note text before saving', 'neutral');
      return;
    }
    const res = await runStep('write_desktop_note', { filename: noteFilename, content: noteContent });
    if (res.ok) {
      notifyToast(res.output || 'Saved to Desktop');
      setNoteContent('');
      refreshAll();
    }
  };

  const cardClass = `rounded-2xl border p-4 ${
    isLight ? 'bg-[#FFFDF7] border-[#DFD2B8] shadow-sm' : 'bg-[#131722]/95 border-[#222838]'
  }`;

  return (
    <div className="space-y-4">
      {/* Top Telemetry Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className={cardClass}>
          <div className="flex items-center justify-between text-xs font-mono text-[#9AA4B2]">
            <span>CPU & OS</span>
            <Cpu className="w-4 h-4 text-[#1CC8FF]" />
          </div>
          <div className="mt-2 text-xl font-display font-bold">
            {telemetry?.cpuLoadPercent !== null && telemetry?.cpuLoadPercent !== undefined
              ? `${telemetry.cpuLoadPercent}% Load`
              : `${telemetry?.cpuCores ?? '--'} Cores`}
          </div>
          <div className="text-[11px] font-mono text-[#9AA4B2] truncate mt-0.5">
            {telemetry?.osLabel || 'OS'} • {telemetry?.hostname || 'localhost'}
          </div>
        </div>

        <div className={cardClass}>
          <div className="flex items-center justify-between text-xs font-mono text-[#9AA4B2]">
            <span>RAM Memory</span>
            <Activity className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-xl font-display font-bold">
            {telemetry ? `${telemetry.ram.usedGb} / ${telemetry.ram.totalGb} GB` : '-- GB'}
          </div>
          <div className="text-[11px] font-mono text-[#9AA4B2] mt-0.5">
            {telemetry ? `${telemetry.ram.percent}% utilized` : 'Probing...'}
          </div>
        </div>

        <div className={cardClass}>
          <div className="flex items-center justify-between text-xs font-mono text-[#9AA4B2]">
            <span>Storage</span>
            <HardDrive className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2 text-xl font-display font-bold">
            {telemetry?.disk ? `${telemetry.disk.freeGb} GB Free` : `${telemetry?.uptimeHours ?? '--'}h Uptime`}
          </div>
          <div className="text-[11px] font-mono text-[#9AA4B2] mt-0.5">
            {telemetry?.disk ? `of ${telemetry.disk.totalGb} GB C:` : 'Local Disk'}
          </div>
        </div>

        <div className={cardClass}>
          <div className="flex items-center justify-between text-xs font-mono text-[#9AA4B2]">
            <span>Battery & Wi-Fi</span>
            {telemetry?.battery ? (
              <BatteryCharging className="w-4 h-4 text-emerald-400" />
            ) : (
              <Wifi className="w-4 h-4 text-[#1CC8FF]" />
            )}
          </div>
          <div className="mt-2 text-xl font-display font-bold">
            {telemetry?.battery ? `${telemetry.battery.percent}%` : telemetry?.localIp || 'Connected'}
          </div>
          <div className="text-[11px] font-mono text-[#9AA4B2] truncate mt-0.5">
            {telemetry?.wifiSsid ? `Wi-Fi: ${telemetry.wifiSsid}` : `IP: ${telemetry?.localIp || '127.0.0.1'}`}
          </div>
        </div>
      </div>

      {/* Audio + App Launcher + Windows + UI Tree */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Audio & Apps */}
        <div className={`lg:col-span-5 space-y-4 ${cardClass}`}>
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-sm">Audio, Media & Quick Apps</h3>
            <button
              type="button"
              onClick={refreshAll}
              className="text-xs font-mono text-[#1CC8FF] flex items-center gap-1 hover:underline"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Sync OS</span>
            </button>
          </div>

          {/* Volume Slider + Media */}
          <div
            className={`p-3 rounded-xl border space-y-3 ${
              isLight ? 'bg-[#F4ECDB] border-[#D8C9AB]' : 'bg-[#0B0D12] border-[#222838]'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="flex items-center gap-1.5 font-semibold">
                <Volume2 className="w-4 h-4 text-[#1CC8FF]" />
                <span>System Volume: {volume}%</span>
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleToggleMute(true)}
                  className="px-2 py-0.5 rounded border border-[#E51A24]/40 text-[#E51A24] text-[10px]"
                >
                  Mute
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleMute(false)}
                  className="px-2 py-0.5 rounded border border-emerald-500/40 text-emerald-400 text-[10px]"
                >
                  Unmute
                </button>
              </div>
            </div>

            <input
              type="range"
              min={0}
              max={100}
              value={volume}
              onChange={(e) => handleSetVolume(Number(e.target.value))}
              className="w-full accent-[#1CC8FF]"
            />

            <div className="pt-2 border-t border-[#222838]/40 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="flex items-center gap-1.5 font-semibold">
                  <SunMedium className="w-4 h-4 text-amber-400" />
                  <span>Laptop Brightness: {brightness}%</span>
                </span>
                <div className="flex gap-1">
                  {[25, 50, 75, 100].map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => handleSetBrightness(b, true)}
                      className={`px-1.5 py-0.5 rounded text-[10px] border ${
                        isLight ? 'bg-[#FFFDF7] border-[#D8C9AB]' : 'bg-[#131722] border-[#222838]'
                      }`}
                    >
                      {b}%
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                value={brightness}
                onChange={(e) => handleSetBrightness(Number(e.target.value))}
                className="w-full accent-amber-400"
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-1">
                {[0, 25, 50, 75, 100].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => handleSetVolume(v, true)}
                    className={`px-2 py-1 rounded text-[10px] font-mono border ${
                      isLight ? 'bg-[#FFFDF7] border-[#D8C9AB]' : 'bg-[#131722] border-[#222838]'
                    }`}
                  >
                    {v}%
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => runStep('press_hotkey', { hotkey: 'media_prev' })}
                  className="p-1.5 rounded border border-[#222838] hover:border-[#1CC8FF]"
                  title="Previous Track"
                >
                  <SkipBack className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => runStep('press_hotkey', { hotkey: 'media_play_pause' })}
                  className="p-1.5 rounded border border-[#1CC8FF]/50 text-[#1CC8FF]"
                  title="Play / Pause"
                >
                  <Play className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => runStep('press_hotkey', { hotkey: 'media_next' })}
                  className="p-1.5 rounded border border-[#222838] hover:border-[#1CC8FF]"
                  title="Next Track"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* 1-Click App Launcher + All Installed Computer Apps */}
          <div className="space-y-3">
            <div>
              <div className="text-xs font-mono text-[#9AA4B2] mb-2">Quick System Apps &amp; Settings</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {APP_SHORTCUTS.map((app) => {
                  const Icon = app.icon;
                  return (
                    <button
                      key={app.id}
                      type="button"
                      onClick={async () => {
                        const res = await runStep('launch_app', { app: app.id });
                        if (res.ok) notifyToast(res.output || `Launched ${app.label}`);
                        else notifyToast(res.error || `Failed to launch ${app.label}`, 'crimson');
                      }}
                      className={`p-2 rounded-xl border text-xs font-mono flex items-center gap-2 transition-all ${
                        isLight
                          ? 'bg-[#F8FAFC] border-[#CBD5E1] hover:border-[#0284C7]'
                          : 'bg-[#0B0D12] border-[#222838] hover:border-[#1CC8FF]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 text-[#1CC8FF] shrink-0" />
                      <span className="truncate">{app.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-2 border-t border-[#222838]/50 space-y-2">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-[#9AA4B2]">All Computer Apps ({installedApps.length})</span>
                <div className="relative">
                  <Search className="w-3 h-3 text-[#9AA4B2] absolute left-2 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={appQuery}
                    onChange={(e) => setAppQuery(e.target.value)}
                    placeholder="Filter any app..."
                    className={`pl-6 pr-2 py-1 rounded-lg border text-[11px] font-mono w-36 ${
                      isLight ? 'bg-[#F4ECDB] border-[#D8C9AB]' : 'bg-[#0B0D12] border-[#222838]'
                    }`}
                  />
                </div>
              </div>
              <div className="max-h-36 overflow-y-auto grid grid-cols-2 gap-1.5 pr-1">
                {installedApps
                  .filter((a) => !appQuery.trim() || a.name.toLowerCase().includes(appQuery.trim().toLowerCase()))
                  .slice(0, 30)
                  .map((a) => (
                    <button
                      key={`${a.name}-${a.appId}`}
                      type="button"
                      onClick={async () => {
                        const res = await runStep('launch_app', { app: a.name, appId: a.appId });
                        if (res.ok) notifyToast(`Opened ${a.name}`);
                        else notifyToast(res.error || `Failed to open ${a.name}`, 'crimson');
                      }}
                      className={`px-2.5 py-1.5 rounded-lg border text-left text-[11px] font-mono truncate transition-colors ${
                        isLight
                          ? 'bg-[#F8FAFC] border-[#E2E8F0] hover:border-[#0284C7]'
                          : 'bg-[#0B0D12] border-[#222838] hover:border-[#1CC8FF]'
                      }`}
                      title={`Launch ${a.name}`}
                    >
                      {a.name}
                    </button>
                  ))}
              </div>
            </div>
          </div>
        </div>

        {/* Active Windows & UI Automation Tree */}
        <div className={`lg:col-span-7 space-y-4 ${cardClass}`}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Foreground Windows */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="font-semibold flex items-center gap-1.5">
                  <AppWindow className="w-4 h-4 text-[#1CC8FF]" />
                  <span>Open Windows ({windows.length})</span>
                </span>
                <span className="text-[10px] text-[#9AA4B2]">Click to Focus</span>
              </div>
              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                {windows.map((w, i) => (
                  <div
                    key={`${w.app}-${i}`}
                    className={`p-2 rounded-xl border text-xs font-mono flex items-center justify-between gap-2 ${
                      isLight
                        ? 'bg-[#F4ECDB] border-[#D8C9AB]'
                        : 'bg-[#0B0D12] border-[#222838]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await runStep('window_action', { action: 'focus', target: w.app });
                        if (res.ok) notifyToast(res.output || `Focused ${w.app}`);
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className={`font-semibold truncate hover:underline ${isLight ? 'text-[#0284C7]' : 'text-[#1CC8FF]'}`}>{w.app}</div>
                      <div className="text-[11px] text-[#9AA4B2] truncate">{w.title}</div>
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await runStep('window_action', { action: 'maximize', target: w.app });
                          if (res.ok) notifyToast(`Maximized ${w.app}`);
                        }}
                        className="p-1 rounded border border-[#222838] hover:border-[#1CC8FF]"
                        title="Maximize"
                      >
                        <Maximize2 className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await runStep('window_action', { action: 'minimize', target: w.app });
                          if (res.ok) notifyToast(`Minimized ${w.app}`);
                        }}
                        className="p-1 rounded border border-[#222838] hover:border-amber-400"
                        title="Minimize"
                      >
                        <Minimize2 className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await runStep('window_action', { action: 'close', target: w.app });
                          if (res.ok) {
                            notifyToast(`Closed ${w.app}`);
                            refreshAll();
                          }
                        }}
                        className="p-1 rounded border border-[#222838] hover:border-[#E51A24] text-[#E51A24]"
                        title="Close Window"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
                {windows.length === 0 && (
                  <div className="text-xs font-mono text-[#9AA4B2] p-4 border border-dashed rounded-xl">
                    No active window titles reported yet.
                  </div>
                )}
              </div>
            </div>

            {/* Layer 4: Accessibility UI Element Tree */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="font-semibold flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-amber-400" />
                  <span>Accessibility UI Tree</span>
                </span>
                <button
                  type="button"
                  onClick={handleInspectUiTree}
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                    isLight ? 'bg-amber-100 text-amber-800 hover:bg-amber-200' : 'bg-amber-400/15 text-amber-400 hover:bg-amber-400/25'
                  }`}
                >
                  Scan Focused App
                </button>
              </div>
              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                {uiElements.map((el, i) => (
                  <button
                    key={`${el.name}-${i}`}
                    type="button"
                    onClick={async () => {
                      const cx = Math.round(el.x + el.w / 2);
                      const cy = Math.round(el.y + el.h / 2);
                      const res = await runStep('click_xy', { x: cx, y: cy });
                      if (res.ok) notifyToast(`Clicked "${el.name}" (${cx}, ${cy})`);
                    }}
                    className={`w-full text-left p-2 rounded-xl border text-xs font-mono flex items-center justify-between gap-2 ${
                      isLight
                        ? 'bg-[#F8FAFC] border-[#CBD5E1] hover:border-amber-500'
                        : 'bg-[#0B0D12] border-[#222838] hover:border-amber-400'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate font-semibold">{el.name}</div>
                      <div className="text-[10px] text-[#9AA4B2]">
                        {el.type} • ({el.x},{el.y})
                      </div>
                    </div>
                    <MousePointerClick className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  </button>
                ))}
                {uiElements.length === 0 && (
                  <div className="text-xs font-mono text-[#9AA4B2] p-4 border border-dashed rounded-xl">
                    Click &ldquo;Scan Focused App&rdquo; to inspect real Windows UI Automation / macOS AXUIElement buttons & coordinates.
                  </div>
                )}
              </div>
              {uiWindow && <div className="text-[10px] font-mono text-[#9AA4B2] truncate">Target: {uiWindow}</div>}
            </div>
          </div>

          {/* Files, Clipboard & Desktop Note */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#222838]/60">
            {/* Folder Explorer */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex gap-1">
                  {(['desktop', 'downloads', 'documents'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setFolderTab(f)}
                      className={`px-2 py-1 rounded-lg text-[11px] font-mono capitalize ${
                        folderTab === f
                          ? isLight
                            ? 'bg-[#0F766E] text-white'
                            : 'bg-[#1CC8FF] text-[#0B0D12] font-semibold'
                          : 'text-[#9AA4B2]'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => runStep('open_path', { folder: folderTab })}
                  className={`text-[11px] font-mono hover:underline ${isLight ? 'text-[#0284C7]' : 'text-[#1CC8FF]'}`}
                >
                  Open Folder →
                </button>
              </div>
              <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                {folderItems.slice(0, 20).map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    onClick={async () => {
                      if (!item.path) return;
                      const res = await runStep('open_file', { path: item.path });
                      if (res.ok) notifyToast(`Opened ${item.name}`);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg border text-[11px] font-mono flex items-center justify-between transition-colors ${
                      isLight
                        ? 'bg-[#F4ECDB] border-[#E2D4B7] hover:border-[#0F766E]'
                        : 'bg-[#0B0D12] border-[#222838] hover:border-[#1CC8FF]'
                    }`}
                    title={`Open ${item.name}`}
                  >
                    <span className="truncate flex items-center gap-1.5">
                      {item.isDir ? (
                        <FolderOpen className="w-3.5 h-3.5 shrink-0 text-[#0F766E]" />
                      ) : (
                        <FileText className="w-3.5 h-3.5 shrink-0 text-[#0369A1]" />
                      )}
                      <span className="truncate">{item.name}</span>
                    </span>
                    {!item.isDir && (
                      <span className="text-[10px] text-[#9AA4B2] shrink-0 ml-2">
                        {(item.sizeBytes / 1024).toFixed(0)} KB
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Clipboard & Quick Desktop Note */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="font-semibold flex items-center gap-1.5">
                  <Clipboard className="w-3.5 h-3.5 text-[#1CC8FF]" />
                  <span>OS Clipboard & Desktop Note</span>
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    const r = await runStep('set_clipboard', { text: clipboardText });
                    if (r.ok) notifyToast('Clipboard updated');
                  }}
                  className="text-[10px] text-[#1CC8FF] hover:underline"
                >
                  Sync Clipboard
                </button>
              </div>
              <input
                type="text"
                value={clipboardText}
                onChange={(e) => setClipboardText(e.target.value)}
                placeholder="Live system clipboard..."
                className={`w-full px-2.5 py-1.5 rounded-lg border text-[11px] font-mono ${
                  isLight ? 'bg-[#F4ECDB] border-[#D8C9AB]' : 'bg-[#0B0D12] border-[#222838]'
                }`}
              />
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={noteFilename}
                  onChange={(e) => setNoteFilename(e.target.value)}
                  className={`w-36 px-2 py-1 rounded-lg border text-[11px] font-mono ${
                    isLight ? 'bg-[#F4ECDB] border-[#D8C9AB]' : 'bg-[#0B0D12] border-[#222838]'
                  }`}
                />
                <input
                  type="text"
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  placeholder="Write quick note to Desktop..."
                  className={`flex-1 px-2 py-1 rounded-lg border text-[11px] font-mono ${
                    isLight ? 'bg-[#F4ECDB] border-[#D8C9AB]' : 'bg-[#0B0D12] border-[#222838]'
                  }`}
                />
                <button
                  type="button"
                  onClick={handleSaveDesktopNote}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold flex items-center gap-1 ${
                    isLight ? 'bg-[#0F766E] text-white' : 'bg-[#1CC8FF] text-[#0B0D12]'
                  }`}
                >
                  <Save className="w-3 h-3" />
                  <span>Save</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* Windows Snap + Chrome Control Deck + Top RAM Processes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className={`lg:col-span-6 space-y-3 ${cardClass}`}>
          <h3 className="font-display font-bold text-sm">Windows Multitasking &amp; Chrome Controls</h3>
          <div>
            <div className="text-[11px] font-mono text-[#9AA4B2] mb-1.5">Windows Snap, Virtual Desktops &amp; Security</div>
            <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
              {[
                { label: 'Snap Left', type: 'press_hotkey', params: { hotkey: 'win+left' } },
                { label: 'Snap Right', type: 'press_hotkey', params: { hotkey: 'win+right' } },
                { label: 'Show Desktop', type: 'press_hotkey', params: { hotkey: 'win+d' } },
                { label: 'Task View', type: 'press_hotkey', params: { hotkey: 'win+tab' } },
                { label: 'New Desktop', type: 'press_hotkey', params: { hotkey: 'win+ctrl+d' } },
                { label: 'Snipping Tool', type: 'launch_app', params: { app: 'snipping tool' } },
                { label: 'Lock PC', type: 'lock_screen', params: {} }
              ].map((btn) => (
                <button
                  key={btn.label}
                  type="button"
                  onClick={async () => {
                    const r = await runStep(btn.type, btn.params);
                    if (r.ok) notifyToast(r.output || btn.label);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg border ${
                    isLight
                      ? 'bg-[#F8FAFC] border-[#CBD5E1] hover:border-[#0284C7]'
                      : 'bg-[#0B0D12] border-[#222838] hover:border-[#1CC8FF]'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-[#222838]/50">
            <div className="text-[11px] font-mono text-[#9AA4B2] mb-1.5">Chrome &amp; Browser Actions</div>
            <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
              {[
                { label: 'Incognito Chrome', type: 'chrome_incognito', params: {} },
                { label: 'New Tab', type: 'press_hotkey', params: { hotkey: 'ctrl+t' } },
                { label: 'Reopen Tab', type: 'press_hotkey', params: { hotkey: 'ctrl+shift+t' } },
                { label: 'History', type: 'press_hotkey', params: { hotkey: 'ctrl+h' } },
                { label: 'Downloads', type: 'press_hotkey', params: { hotkey: 'ctrl+j' } },
                { label: 'Reload', type: 'press_hotkey', params: { hotkey: 'f5' } },
                { label: 'Back', type: 'press_hotkey', params: { hotkey: 'alt+left' } },
                { label: 'DevTools', type: 'press_hotkey', params: { hotkey: 'f12' } }
              ].map((btn) => (
                <button
                  key={btn.label}
                  type="button"
                  onClick={async () => {
                    const r = await runStep(btn.type, btn.params);
                    if (r.ok) notifyToast(r.output || btn.label);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg border ${
                    isLight
                      ? 'bg-[#F8FAFC] border-[#CBD5E1] hover:border-[#0284C7]'
                      : 'bg-[#0B0D12] border-[#222838] hover:border-[#1CC8FF]'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className={`lg:col-span-6 space-y-2 ${cardClass}`}>
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-sm">Top Laptop RAM Processes</h3>
            <span className="text-[11px] font-mono text-[#9AA4B2]">Live Memory Usage</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-44 overflow-y-auto pr-1">
            {topProcesses.map((p) => (
              <div
                key={`${p.name}-${p.pid}`}
                className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-mono flex items-center justify-between gap-2 ${
                  isLight ? 'bg-[#F4ECDB] border-[#E2D4B7]' : 'bg-[#0B0D12] border-[#222838]'
                }`}
              >
                <span className="truncate font-semibold">{p.name}</span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className={isLight ? 'text-[#0369A1] font-semibold' : 'text-[#1CC8FF]'}>{p.ramMb} MB</span>
                  {p.hasWindow && (
                    <button
                      type="button"
                      onClick={async () => {
                        const r = await runStep('window_action', { action: 'close', target: p.name });
                        if (r.ok) {
                          notifyToast(`Closed ${p.name}`);
                          refreshAll();
                        }
                      }}
                      className="text-[#E51A24] hover:opacity-80 inline-flex items-center"
                      title={`Gracefully close ${p.name} window`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
