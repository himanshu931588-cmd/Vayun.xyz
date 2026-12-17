import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Play,
  Square,
  Monitor,
  Cpu,
  Download,
  RefreshCw,
  Terminal,
  Volume2,
  VolumeX,
  Pencil,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Zap,
  Sparkles,
  Copy,
  Laptop,
  Send
} from 'lucide-react';
import { SplitWorkspace } from '../common/SplitWorkspace';
import { notifyToast } from '../common/Toast';

interface SkydiveAgentViewProps {
  onBack: () => void;
  theme?: 'dark' | 'light';
}

interface CatalogModel {
  id: string;
  name: string;
  provider: string;
  size: string;
  ram: string;
  capability: string;
  description: string;
  pullCommand: string;
}

interface InstalledModel {
  id: string;
  name: string;
  runtime: string;
  endpoint: string;
}

interface SkydiveStep {
  id: string;
  type: string;
  title: string;
  params: Record<string, any>;
  overlay?: { label: string; x: number; y: number; w: number; h: number };
  status?: 'pending' | 'running' | 'done' | 'error';
  durationMs?: number;
  output?: string;
}

interface DiscoveryPayload {
  platform: string;
  osLabel: string;
  arch: string;
  hostname: string;
  runtimes: {
    builtin: { online: boolean; label: string };
    ollama: { online: boolean; port: number; count: number };
    lmstudio: { online: boolean; port: number; count: number };
    llamacpp: { online: boolean; port: number; count: number };
    jan: { online: boolean; port: number; count: number };
  };
  installedModels: InstalledModel[];
  catalog: CatalogModel[];
}

const QUICK_PROMPTS = [
  'Capture screen and list running windows',
  'Open Calculator',
  'Open Notepad',
  'Open Chrome to https://github.com',
  'Create Desktop note with today priorities',
  'Read system clipboard'
];

export const SkydiveAgentView: React.FC<SkydiveAgentViewProps> = ({
  onBack,
  theme = 'dark'
}) => {
  const isLight = theme === 'light';

  const [discovery, setDiscovery] = useState<DiscoveryPayload | null>(null);
  const [isProbing, setIsProbing] = useState(false);
  const [selectedModelId, setSelectedModelId] = useState('vayun-skydive-core');
  const [rightTab, setRightTab] = useState<'screen' | 'models'>('screen');

  // Command + Voice state
  const [command, setCommand] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [voiceSpeak, setVoiceSpeak] = useState(false);
  const [autoPilot, setAutoPilot] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const abortRef = useRef(false);
  const recognitionRef = useRef<any>(null);

  // Plan & Execution log
  const [planSummary, setPlanSummary] = useState('');
  const [steps, setSteps] = useState<SkydiveStep[]>([]);
  const [activeOverlay, setActiveOverlay] = useState<SkydiveStep['overlay'] | null>(null);

  // Screen capture & drawing overlay
  const [screenUrl, setScreenUrl] = useState<string | null>(null);
  const [screenRes, setScreenRes] = useState<string>('');
  const [isCapturing, setIsCapturing] = useState(false);
  const [drawEnabled, setDrawEnabled] = useState(false);
  const drawCanvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);

  // Direct local LLM chat test
  const [modelPrompt, setModelPrompt] = useState('');
  const [modelReply, setModelReply] = useState('');
  const [isChatting, setIsChatting] = useState(false);

  const speakText = (txt: string) => {
    if (!voiceSpeak || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(txt);
      u.rate = 1.15;
      window.speechSynthesis.speak(u);
    } catch {
      // Ignore TTS unavailability
    }
  };

  const probeLocalServer = async () => {
    setIsProbing(true);
    try {
      const res = await fetch('/api/local-models');
      if (res.ok) {
        const data: DiscoveryPayload = await res.json();
        setDiscovery(data);
        if (data.installedModels?.length > 0 && selectedModelId === 'vayun-skydive-core') {
          setSelectedModelId(data.installedModels[0].id);
        }
      }
    } catch {
      notifyToast('Start Vayun local server (npm run dev or npm run backend)', 'crimson');
    } finally {
      setIsProbing(false);
    }
  };

  useEffect(() => {
    probeLocalServer();
  }, []);

  const handleCaptureScreen = async () => {
    setIsCapturing(true);
    try {
      const res = await fetch('/api/skydive/screen');
      const data = await res.json();
      if (data.success && data.screenshot) {
        setScreenUrl(data.screenshot);
        setScreenRes(data.resolution || 'Desktop');
        notifyToast('Live desktop screen captured');
      } else {
        notifyToast(data.error || 'Unable to capture screen', 'crimson');
      }
    } catch {
      notifyToast('Screen capture requires local Node server', 'crimson');
    } finally {
      setIsCapturing(false);
    }
  };

  const executeSingleStep = async (stepIndex: number, stepList: SkydiveStep[]) => {
    const target = stepList[stepIndex];
    if (!target) return null;

    setSteps((prev) =>
      prev.map((s, idx) => (idx === stepIndex ? { ...s, status: 'running' } : s))
    );
    if (target.overlay) {
      setActiveOverlay(target.overlay);
    }

    try {
      const res = await fetch('/api/skydive/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ step: target })
      });
      const data = await res.json();
      if (data.screenshot) {
        setScreenUrl(data.screenshot);
        setScreenRes(data.resolution || 'Desktop');
      }

      const ok = Boolean(data.success && data.ok !== false);
      setSteps((prev) =>
        prev.map((s, idx) =>
          idx === stepIndex
            ? {
                ...s,
                status: ok ? 'done' : 'error',
                durationMs: data.durationMs,
                output: data.output || data.error
              }
            : s
        )
      );
      return data;
    } catch (err: any) {
      setSteps((prev) =>
        prev.map((s, idx) =>
          idx === stepIndex
            ? { ...s, status: 'error', output: err?.message || 'Execution failed' }
            : s
        )
      );
      return null;
    }
  };

  const handleRunCommand = async (overrideText?: string) => {
    const inputCmd = (overrideText ?? command).trim();
    if (!inputCmd) return;
    if (overrideText !== undefined) setCommand(overrideText);

    abortRef.current = false;
    setIsRunning(true);
    setPlanSummary('Planning desktop actions locally...');
    setRightTab('screen');

    try {
      const planRes = await fetch('/api/skydive/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: inputCmd, modelId: selectedModelId })
      });
      const planData = await planRes.json();
      const plannedSteps: SkydiveStep[] = (planData.steps || []).map((s: SkydiveStep) => ({
        ...s,
        status: 'pending'
      }));

      setPlanSummary(`${planData.summary || 'Action plan ready'} [${planData.engine || 'local'}]`);
      setSteps(plannedSteps);
      speakText(planData.summary || 'Executing desktop plan');

      if (autoPilot) {
        for (let i = 0; i < plannedSteps.length; i++) {
          if (abortRef.current) break;
          await executeSingleStep(i, plannedSteps);
        }
      }
    } catch {
      notifyToast('Failed to reach /api/skydive/plan on local server', 'crimson');
    } finally {
      setIsRunning(false);
    }
  };

  const handleToggleVoice = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      notifyToast('Voice recognition unavailable in this browser; type your command instead.', 'crimson');
      return;
    }

    const rec = new SR();
    rec.lang = 'en-IN';
    rec.interimResults = true;
    rec.continuous = false;

    rec.onresult = (event: any) => {
      const transcript = Array.from(event.results)
        .map((r: any) => r[0].transcript)
        .join('');
      setCommand(transcript);
      if (event.results[event.results.length - 1]?.isFinal) {
        setIsListening(false);
        handleRunCommand(transcript);
      }
    };

    rec.onerror = () => {
      setIsListening(false);
      notifyToast('Microphone permission declined or unavailable', 'crimson');
    };

    rec.onend = () => setIsListening(false);
    recognitionRef.current = rec;
    setIsListening(true);
    rec.start();
  };

  const handleTestModelChat = async () => {
    if (!modelPrompt.trim()) return;
    setIsChatting(true);
    try {
      const res = await fetch('/api/local-models/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ modelId: selectedModelId, prompt: modelPrompt })
      });
      const data = await res.json();
      setModelReply(`[${data.engine} / ${data.model}]\n\n${data.reply || data.error || ''}`);
    } catch {
      setModelReply('Unable to reach /api/local-models/chat.');
    } finally {
      setIsChatting(false);
    }
  };

  // Screen Draw Overlay Handlers
  const startDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawEnabled || !drawCanvasRef.current) return;
    const canvas = drawCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    isDrawingRef.current = true;
    ctx.strokeStyle = '#1CC8FF';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const moveDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !drawCanvasRef.current) return;
    const canvas = drawCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const endDraw = () => {
    isDrawingRef.current = false;
  };

  const clearOverlayDraw = () => {
    const c = drawCanvasRef.current;
    if (c) c.getContext('2d')?.clearRect(0, 0, c.width, c.height);
  };

  const downloadCompanion = (targetOs: 'windows' | 'mac') => {
    const models = selectedModelId !== 'vayun-skydive-core'
      ? `${selectedModelId},llama3.2:1b,qwen2.5-coder:7b`
      : 'llama3.2:1b,qwen2.5-coder:7b,deepseek-r1:1.5b';
    window.open(`/api/skydive/installer?os=${targetOs}&models=${encodeURIComponent(models)}`, '_blank');
    notifyToast(`Downloaded ${targetOs === 'windows' ? 'Windows (.bat)' : 'macOS (.command)'} Skydive Companion`);
  };

  const osTag = discovery ? `${discovery.osLabel} (${discovery.arch})` : 'Windows / macOS';
  const ollamaOnline = discovery?.runtimes?.ollama?.online;

  return (
    <SplitWorkspace
      title="Vayun Skydive — Windows & macOS Action Agent"
      subtitle="Turn voice or text into real-time desktop actions, live screen overlays, and local free AI model execution."
      badge={osTag}
      onBack={onBack}
      theme={theme}
      headerRight={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => downloadCompanion('windows')}
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-mono flex items-center gap-1.5 transition-colors ${
              isLight
                ? 'bg-white border-[#CBD5E1] text-[#0F172A] hover:border-[#0284C7]'
                : 'bg-[#131722] border-[#222838] text-[#F4F7FA] hover:border-[#1CC8FF]'
            }`}
          >
            <Download className={`w-3.5 h-3.5 ${isLight ? 'text-[#0284C7]' : 'text-[#1CC8FF]'}`} />
            <span>Windows .bat</span>
          </button>
          <button
            type="button"
            onClick={() => downloadCompanion('mac')}
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-mono flex items-center gap-1.5 transition-colors ${
              isLight
                ? 'bg-white border-[#CBD5E1] text-[#0F172A] hover:border-[#0284C7]'
                : 'bg-[#131722] border-[#222838] text-[#F4F7FA] hover:border-[#1CC8FF]'
            }`}
          >
            <Laptop className={`w-3.5 h-3.5 ${isLight ? 'text-[#0284C7]' : 'text-[#1CC8FF]'}`} />
            <span>macOS .command</span>
          </button>
        </div>
      }
      presets={
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Quick Macros */}
          <div className="flex flex-wrap items-center gap-1.5">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleRunCommand(q)}
                className={`px-2.5 py-1.5 rounded-xl border text-xs font-mono transition-all ${
                  isLight
                    ? 'bg-white border-[#CBD5E1] text-[#334155] hover:border-[#0284C7] hover:text-[#0284C7]'
                    : 'bg-[#131722] border-[#222838] text-[#9AA4B2] hover:border-[#1CC8FF] hover:text-[#1CC8FF]'
                }`}
              >
                {q}
              </button>
            ))}
          </div>

          {/* Local Model Selector Pill */}
          <div className="flex items-center gap-2">
            <select
              value={selectedModelId}
              onChange={(e) => setSelectedModelId(e.target.value)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-mono focus:outline-hidden ${
                isLight
                  ? 'bg-white border-[#CBD5E1] text-[#0F172A]'
                  : 'bg-[#0B0D12] border-[#222838] text-[#1CC8FF]'
              }`}
            >
              <option value="vayun-skydive-core">Vayun Instant Core (Built-in Free)</option>
              {(discovery?.installedModels || []).map((m) => (
                <option key={m.id} value={m.id}>
                  [{m.runtime.toUpperCase()}] {m.name} (Installed)
                </option>
              ))}
              {(discovery?.catalog || [])
                .filter((c) => c.id !== 'vayun-skydive-core' && !(discovery?.installedModels || []).some((im) => im.id === c.id))
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.size} Free)
                  </option>
                ))}
            </select>

            <button
              type="button"
              onClick={probeLocalServer}
              title="Refresh local Ollama / LM Studio / llama.cpp runtimes"
              className={`p-2 rounded-xl border transition-colors ${
                isLight
                  ? 'bg-white border-[#CBD5E1] text-[#475569] hover:border-[#0284C7]'
                  : 'bg-[#131722] border-[#222838] text-[#9AA4B2] hover:border-[#1CC8FF]'
              }`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isProbing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      }
      leftPane={
        <div className="space-y-4 flex flex-col h-full">
          {/* Voice + Text Real-Time Command Box */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className={isLight ? 'text-[#475569]' : 'text-[#9AA4B2]'}>
                Speak or type what you want on {discovery?.osLabel || 'your desktop'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setVoiceSpeak((v) => !v)}
                  title="Toggle voice feedback"
                  className={`px-2 py-1 rounded-lg border text-[11px] flex items-center gap-1 ${
                    voiceSpeak
                      ? isLight
                        ? 'border-[#0284C7] bg-[#0284C7]/10 text-[#0284C7]'
                        : 'border-[#1CC8FF] bg-[#1CC8FF]/15 text-[#1CC8FF]'
                      : isLight
                      ? 'border-[#CBD5E1] text-[#64748B]'
                      : 'border-[#222838] text-[#9AA4B2]'
                  }`}
                >
                  {voiceSpeak ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
                  <span>Voice</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAutoPilot((a) => !a)}
                  className={`px-2 py-1 rounded-lg border text-[11px] font-semibold ${
                    autoPilot
                      ? isLight
                        ? 'border-[#0284C7] bg-[#0284C7]/10 text-[#0284C7]'
                        : 'border-[#1CC8FF] bg-[#1CC8FF]/15 text-[#1CC8FF]'
                      : isLight
                      ? 'border-[#CBD5E1] text-[#64748B]'
                      : 'border-[#222838] text-[#9AA4B2]'
                  }`}
                >
                  {autoPilot ? 'Auto-Run ON' : 'Review First'}
                </button>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleToggleVoice}
                title={isListening ? 'Stop listening' : 'Speak Skydive command'}
                className={`px-3.5 rounded-xl border flex items-center justify-center transition-all shrink-0 ${
                  isListening
                    ? 'bg-[#E51A24] border-[#E51A24] text-white animate-pulse'
                    : isLight
                    ? 'bg-[#F8FAFC] border-[#CBD5E1] text-[#0284C7] hover:border-[#0284C7]'
                    : 'bg-[#0B0D12] border-[#222838] text-[#1CC8FF] hover:border-[#1CC8FF]'
                }`}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>

              <input
                type="text"
                value={command}
                onChange={(e) => setCommand(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleRunCommand();
                }}
                placeholder='e.g. "Open VS Code", "Capture screen", "Open chrome to github.com"'
                className={`flex-1 px-3.5 py-2.5 rounded-xl border text-sm font-mono focus:outline-hidden ${
                  isLight
                    ? 'bg-[#F8FAFC] border-[#CBD5E1] text-[#0F172A] placeholder-[#94A3B8] focus:border-[#0284C7]'
                    : 'bg-[#0B0D12] border-[#222838] text-[#F4F7FA] placeholder-[#64748B] focus:border-[#1CC8FF]'
                }`}
              />

              {isRunning ? (
                <button
                  type="button"
                  onClick={() => {
                    abortRef.current = true;
                    setIsRunning(false);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#E51A24] text-white font-mono text-xs font-semibold flex items-center gap-1.5 shrink-0"
                >
                  <Square className="w-3.5 h-3.5" />
                  <span>Stop</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleRunCommand()}
                  className={`px-4 py-2.5 rounded-xl font-mono text-xs font-semibold flex items-center gap-1.5 shrink-0 ${
                    isLight
                      ? 'bg-[#0284C7] hover:bg-[#0369A1] text-white'
                      : 'bg-[#1CC8FF] hover:bg-[#00B4EE] text-[#0B0D12]'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Go</span>
                </button>
              )}
            </div>
          </div>

          {/* Real-Time Action Stream */}
          <div className="space-y-2 flex-1">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className={isLight ? 'text-[#334155] font-semibold' : 'text-[#F4F7FA] font-semibold'}>
                {planSummary || 'Action Timeline'}
              </span>
              {steps.length > 0 && !autoPilot && (
                <button
                  type="button"
                  onClick={async () => {
                    for (let i = 0; i < steps.length; i++) {
                      await executeSingleStep(i, steps);
                    }
                  }}
                  className={`text-xs font-mono hover:underline ${
                    isLight ? 'text-[#0284C7]' : 'text-[#1CC8FF]'
                  }`}
                >
                  Execute All ({steps.length})
                </button>
              )}
            </div>

            {steps.length > 0 ? (
              <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                {steps.map((step, idx) => (
                  <div
                    key={step.id}
                    className={`p-3 rounded-xl border space-y-1.5 ${
                      isLight ? 'bg-[#F8FAFC] border-[#CBD5E1]' : 'bg-[#0B0D12] border-[#222838]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {step.status === 'done' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        ) : step.status === 'error' ? (
                          <AlertCircle className="w-4 h-4 text-[#E51A24] shrink-0" />
                        ) : step.status === 'running' ? (
                          <RefreshCw className={`w-4 h-4 animate-spin shrink-0 ${isLight ? 'text-[#0284C7]' : 'text-[#1CC8FF]'}`} />
                        ) : (
                          <Terminal className="w-4 h-4 text-[#9AA4B2] shrink-0" />
                        )}
                        <span className={`text-xs font-semibold truncate ${isLight ? 'text-[#0F172A]' : 'text-[#F4F7FA]'}`}>
                          {step.title}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {step.durationMs !== undefined && (
                          <span className="text-[10px] font-mono text-[#9AA4B2]">
                            {step.durationMs}ms
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => executeSingleStep(idx, steps)}
                          className={`p-1 rounded border text-[10px] font-mono ${
                            isLight
                              ? 'bg-white border-[#CBD5E1] text-[#0284C7] hover:border-[#0284C7]'
                              : 'bg-[#131722] border-[#222838] text-[#1CC8FF] hover:border-[#1CC8FF]'
                          }`}
                          title="Run step"
                        >
                          <Play className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    {step.output && (
                      <pre
                        className={`text-[11px] font-mono whitespace-pre-wrap break-all max-h-24 overflow-y-auto p-2 rounded-lg border ${
                          isLight ? 'bg-white border-[#E2E8F0] text-[#334155]' : 'bg-[#131722] border-[#222838] text-[#9AA4B2]'
                        }`}
                      >
                        {step.output}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div
                className={`h-44 rounded-xl border border-dashed flex flex-col items-center justify-center text-center p-5 text-xs font-mono ${
                  isLight ? 'border-[#CBD5E1] bg-[#F8FAFC] text-[#64748B]' : 'border-[#222838] text-[#9AA4B2]'
                }`}
              >
                <Sparkles className={`w-5 h-5 mb-2 ${isLight ? 'text-[#0284C7]' : 'text-[#1CC8FF]'}`} />
                <span>Speak via Mic or click any quick Windows/macOS macro above to act in real time.</span>
              </div>
            )}
          </div>

          {/* Local Runtimes Status Footer */}
          <div
            className={`p-3 rounded-xl border text-[11px] font-mono flex flex-wrap items-center justify-between gap-2 ${
              isLight ? 'bg-[#F8FAFC] border-[#CBD5E1] text-[#334155]' : 'bg-[#0B0D12] border-[#222838] text-[#9AA4B2]'
            }`}
          >
            <div className="flex flex-wrap items-center gap-3">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Local Core
              </span>
              <span className="flex items-center gap-1">
                <span className={`w-2 h-2 rounded-full ${ollamaOnline ? 'bg-emerald-500' : 'bg-amber-400'}`} />
                Ollama :11434 ({discovery?.runtimes?.ollama?.count ?? 0})
              </span>
              <span className="flex items-center gap-1">
                <span className={`w-2 h-2 rounded-full ${discovery?.runtimes?.lmstudio?.online ? 'bg-emerald-500' : 'bg-slate-500'}`} />
                LM Studio :1234
              </span>
            </div>
            <button
              type="button"
              onClick={() => setRightTab((t) => (t === 'screen' ? 'models' : 'screen'))}
              className={`font-semibold hover:underline ${isLight ? 'text-[#0284C7]' : 'text-[#1CC8FF]'}`}
            >
              {rightTab === 'screen' ? 'Browse 13 Free Local Models →' : '← Back to Screen View'}
            </button>
          </div>
        </div>
      }
      rightPane={
        <div className="space-y-3 flex flex-col h-full">
          {/* Right Pane View Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              className={`p-0.5 rounded-xl border flex items-center gap-1 ${
                isLight ? 'bg-[#F8FAFC] border-[#CBD5E1]' : 'bg-[#0B0D12] border-[#222838]'
              }`}
            >
              <button
                type="button"
                onClick={() => setRightTab('screen')}
                className={`px-3 py-1 rounded-lg text-xs font-mono flex items-center gap-1.5 ${
                  rightTab === 'screen'
                    ? isLight
                      ? 'bg-[#0284C7] text-white font-semibold'
                      : 'bg-[#1CC8FF] text-[#0B0D12] font-semibold'
                    : isLight
                    ? 'text-[#475569]'
                    : 'text-[#9AA4B2]'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>Live Screen Overlay</span>
              </button>

              <button
                type="button"
                onClick={() => setRightTab('models')}
                className={`px-3 py-1 rounded-lg text-xs font-mono flex items-center gap-1.5 ${
                  rightTab === 'models'
                    ? isLight
                      ? 'bg-[#0284C7] text-white font-semibold'
                      : 'bg-[#1CC8FF] text-[#0B0D12] font-semibold'
                    : isLight
                    ? 'text-[#475569]'
                    : 'text-[#9AA4B2]'
                }`}
              >
                <Cpu className="w-3.5 h-3.5" />
                <span>Free Local Models (13)</span>
              </button>
            </div>

            {rightTab === 'screen' && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDrawEnabled((d) => !d)}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-mono flex items-center gap-1 ${
                    drawEnabled
                      ? 'bg-[#E51A24] border-[#E51A24] text-white'
                      : isLight
                      ? 'bg-white border-[#CBD5E1] text-[#334155]'
                      : 'bg-[#0B0D12] border-[#222838] text-[#9AA4B2]'
                  }`}
                >
                  <Pencil className="w-3 h-3" />
                  <span>{drawEnabled ? 'Drawing ON' : 'Annotate'}</span>
                </button>

                <button
                  type="button"
                  onClick={clearOverlayDraw}
                  className={`p-1.5 rounded-lg border ${
                    isLight ? 'bg-white border-[#CBD5E1] text-[#64748B]' : 'bg-[#0B0D12] border-[#222838] text-[#9AA4B2]'
                  }`}
                  title="Clear overlay sketch"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={handleCaptureScreen}
                  disabled={isCapturing}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold flex items-center gap-1.5 ${
                    isLight
                      ? 'bg-[#0284C7] hover:bg-[#0369A1] text-white'
                      : 'bg-[#1CC8FF] hover:bg-[#00B4EE] text-[#0B0D12]'
                  }`}
                >
                  <RefreshCw className={`w-3 h-3 ${isCapturing ? 'animate-spin' : ''}`} />
                  <span>{isCapturing ? 'Capturing...' : 'Capture Desktop'}</span>
                </button>
              </div>
            )}
          </div>

          {rightTab === 'screen' ? (
            <div className="space-y-2 flex-1 flex flex-col">
              <div
                className={`relative flex-1 min-h-[280px] rounded-xl border overflow-hidden flex items-center justify-center ${
                  isLight ? 'bg-[#F8FAFC] border-[#CBD5E1]' : 'bg-[#07090D] border-[#222838]'
                }`}
              >
                {screenUrl ? (
                  <img
                    src={screenUrl}
                    alt="Live desktop screen capture"
                    className="w-full h-full object-contain select-none pointer-events-none"
                  />
                ) : (
                  <div className="text-center p-6 space-y-2">
                    <Monitor className={`w-9 h-9 mx-auto ${isLight ? 'text-[#0284C7]' : 'text-[#1CC8FF]'}`} />
                    <div className={`text-xs font-mono ${isLight ? 'text-[#334155]' : 'text-[#F4F7FA]'}`}>
                      Click "Capture Desktop" to stream your {discovery?.osLabel || 'Windows / macOS'} screen
                    </div>
                    <div className="text-[11px] font-mono text-[#9AA4B2]">
                      Skydive renders live bounding boxes & graphic overlays directly over apps.
                    </div>
                  </div>
                )}

                {/* Animated Skydive Bounding Box Overlay */}
                {activeOverlay && (
                  <div
                    className="absolute pointer-events-none border-2 border-[#1CC8FF] bg-[#1CC8FF]/10 rounded-lg shadow-[0_0_20px_rgba(28,200,255,0.35)] transition-all duration-300"
                    style={{
                      left: `${Math.max(4, activeOverlay.x - activeOverlay.w / 2)}%`,
                      top: `${Math.max(4, activeOverlay.y - activeOverlay.h / 2)}%`,
                      width: `${Math.min(90, activeOverlay.w)}%`,
                      height: `${Math.min(86, activeOverlay.h)}%`
                    }}
                  >
                    <span className="absolute -top-6 left-0 px-2 py-0.5 rounded bg-[#1CC8FF] text-[#0B0D12] text-[10px] font-mono font-bold whitespace-nowrap">
                      {activeOverlay.label}
                    </span>
                  </div>
                )}

                {/* Freehand Annotation Canvas Overlay */}
                <canvas
                  ref={drawCanvasRef}
                  width={960}
                  height={540}
                  onPointerDown={startDraw}
                  onPointerMove={moveDraw}
                  onPointerUp={endDraw}
                  onPointerLeave={endDraw}
                  className={`absolute inset-0 w-full h-full ${
                    drawEnabled ? 'cursor-crosshair pointer-events-auto' : 'pointer-events-none'
                  }`}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] font-mono text-[#9AA4B2]">
                <span>{screenRes ? `Stream Frame: ${screenRes}` : 'Overlay Mode Ready'}</span>
                <span>100% Local Loopback • Zero Cloud Screenshots</span>
              </div>
            </div>
          ) : (
            <div className="space-y-3 flex-1 flex flex-col">
              {/* Quick Local Model Inference Tester */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={modelPrompt}
                  onChange={(e) => setModelPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleTestModelChat();
                  }}
                  placeholder={`Ask ${selectedModelId} on local server...`}
                  className={`flex-1 px-3 py-2 rounded-xl border text-xs font-mono focus:outline-hidden ${
                    isLight
                      ? 'bg-[#F8FAFC] border-[#CBD5E1] text-[#0F172A]'
                      : 'bg-[#0B0D12] border-[#222838] text-[#F4F7FA]'
                  }`}
                />
                <button
                  type="button"
                  onClick={handleTestModelChat}
                  disabled={isChatting}
                  className={`px-3.5 py-2 rounded-xl text-xs font-mono font-semibold flex items-center gap-1.5 ${
                    isLight ? 'bg-[#0284C7] text-white' : 'bg-[#1CC8FF] text-[#0B0D12]'
                  }`}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isChatting ? '...' : 'Ask'}</span>
                </button>
              </div>

              {modelReply && (
                <pre
                  className={`p-3 rounded-xl border text-xs font-mono whitespace-pre-wrap max-h-32 overflow-y-auto ${
                    isLight ? 'bg-[#F8FAFC] border-[#CBD5E1] text-[#0F172A]' : 'bg-[#0B0D12] border-[#222838] text-[#1CC8FF]'
                  }`}
                >
                  {modelReply}
                </pre>
              )}

              {/* All 13 Free Local Models List */}
              <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                {(discovery?.catalog || []).map((m) => {
                  const isInstalled =
                    m.id === 'vayun-skydive-core' ||
                    (discovery?.installedModels || []).some((im) => im.id === m.id);
                  const isSelected = selectedModelId === m.id;
                  return (
                    <div
                      key={m.id}
                      className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                        isSelected
                          ? isLight
                            ? 'bg-[#0284C7]/10 border-[#0284C7]'
                            : 'bg-[#1CC8FF]/10 border-[#1CC8FF]'
                          : isLight
                          ? 'bg-[#F8FAFC] border-[#CBD5E1]'
                          : 'bg-[#0B0D12] border-[#222838]'
                      }`}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`text-xs font-semibold ${isLight ? 'text-[#0F172A]' : 'text-[#F4F7FA]'}`}>
                            {m.name}
                          </span>
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-500">
                            {m.size}
                          </span>
                          {isInstalled && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[#1CC8FF]/20 text-[#1CC8FF]">
                              READY
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#9AA4B2]">{m.description}</p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {m.provider === 'ollama' && (
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(m.pullCommand);
                              notifyToast(`Copied: ${m.pullCommand}`);
                            }}
                            className={`px-2 py-1 rounded-lg border text-[10px] font-mono flex items-center gap-1 ${
                              isLight
                                ? 'bg-white border-[#CBD5E1] text-[#334155]'
                                : 'bg-[#131722] border-[#222838] text-[#9AA4B2]'
                            }`}
                          >
                            <Copy className="w-3 h-3" />
                            <span>{m.pullCommand}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedModelId(m.id);
                            notifyToast(`Selected ${m.name}`);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-semibold ${
                            isSelected
                              ? 'bg-emerald-500 text-white'
                              : isLight
                              ? 'bg-[#0284C7] text-white'
                              : 'bg-[#1CC8FF] text-[#0B0D12]'
                          }`}
                        >
                          {isSelected ? 'Active' : 'Use'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      }
    />
  );
};
