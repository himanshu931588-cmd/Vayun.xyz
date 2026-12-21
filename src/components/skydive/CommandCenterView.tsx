import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Play,
  Square,
  Monitor,
  Video,
  VideoOff,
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
  ShieldCheck,
  ShieldAlert,
  MousePointerClick,
  Layers,
  Eye,
  Send,
  Keyboard,
  OctagonAlert,
  Languages
} from 'lucide-react';
import { ApiKeysConfig, DiscoveryPayload, SkydiveStep, UiElementNode } from './types';
import { notifyToast } from '../common/Toast';

interface CommandCenterViewProps {
  theme: 'dark' | 'light';
  discovery: DiscoveryPayload | null;
  selectedModelId: string;
  apiKeys: ApiKeysConfig;
  onOpenKeyModal: () => void;
  killSwitchTriggered: boolean;
  onTriggerKillSwitch: (reason?: string) => void;
  onOpenModelsTab: () => void;
  pendingCommand: string | null;
  onClearPendingCommand: () => void;
}

const QUICK_MACROS = [
  'Open Notepad and type "Namaste from Vayun Skydive"',
  'Open Chrome and search for ISRO latest news',
  'Open Calculator, Notepad, and Paint',
  'Capture screen and save to Desktop',
  'Open Wi-Fi Settings',
  'Open Downloads folder',
  'List running windows',
  'Inspect UI tree buttons'
];

export const CommandCenterView: React.FC<CommandCenterViewProps> = ({
  theme,
  discovery,
  selectedModelId,
  apiKeys,
  onOpenKeyModal,
  killSwitchTriggered,
  onTriggerKillSwitch,
  onOpenModelsTab,
  pendingCommand,
  onClearPendingCommand
}) => {
  const isLight = theme === 'light';

  // Command & Voice
  const [command, setCommand] = useState('');
  const [voiceLang, setVoiceLang] = useState<'en-IN' | 'hi-IN'>('en-IN');
  const [isListening, setIsListening] = useState(false);
  const [handsFreeListen, setHandsFreeListen] = useState(false);
  const handsFreeRef = useRef(false);
  const [voiceSpeak, setVoiceSpeak] = useState(false);
  const [autoPilot, setAutoPilot] = useState(true);
  const [mousePriorityGuard, setMousePriorityGuard] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const abortRef = useRef(false);
  const recognitionRef = useRef<any>(null);
  const cmdInputRef = useRef<HTMLInputElement>(null);
  const cmdHistoryRef = useRef<string[]>([]);
  const historyIdxRef = useRef<number>(-1);

  // Layer 2: WebRTC Video + Parallel Audio Stream
  const [webrtcActive, setWebrtcActive] = useState(false);
  const webrtcStreamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [audioStreamActive, setAudioStreamActive] = useState(false);
  const micStreamRef = useRef<MediaStream | null>(null);
  const audioCanvasRef = useRef<HTMLCanvasElement>(null);
  const audioAnimRef = useRef<number | null>(null);

  // Screen capture + Auto-Watch + UI Tree Overlay
  const [screenUrl, setScreenUrl] = useState<string | null>(null);
  const [screenRes, setScreenRes] = useState<{ w: number; h: number; label: string }>({
    w: 1920,
    h: 1080,
    label: ''
  });
  const [isCapturing, setIsCapturing] = useState(false);
  const [autoWatch, setAutoWatch] = useState(false);
  const [uiWindowName, setUiWindowName] = useState('');
  const [uiElements, setUiElements] = useState<UiElementNode[]>([]);
  const [showUiBoxes, setShowUiBoxes] = useState(true);

  // Overlay & Annotations
  const [activeOverlay, setActiveOverlay] = useState<SkydiveStep['overlay'] | null>(null);
  const [clickRipple, setClickRipple] = useState<{ xPct: number; yPct: number; id: number } | null>(null);
  const [drawEnabled, setDrawEnabled] = useState(false);
  const drawCanvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);

  // Plan & Execution Timeline
  const [planSummary, setPlanSummary] = useState('');
  const [steps, setSteps] = useState<SkydiveStep[]>([]);

  // Remote Input & Multimodal Screen Chat
  const [remoteTypeText, setRemoteTypeText] = useState('');
  const [visionPrompt, setVisionPrompt] = useState('');
  const [visionReply, setVisionReply] = useState('');
  const [isVisionAsking, setIsVisionAsking] = useState(false);

  // Sync kill-switch abort
  useEffect(() => {
    if (killSwitchTriggered) {
      abortRef.current = true;
      setIsRunning(false);
      setAutoWatch(false);
      handsFreeRef.current = false;
      setHandsFreeListen(false);
      recognitionRef.current?.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    }
  }, [killSwitchTriggered]);

  // Focus command input on Ctrl+K custom event
  useEffect(() => {
    const onFocusCmd = () => cmdInputRef.current?.focus();
    window.addEventListener('skydive-focus-command', onFocusCmd);
    return () => window.removeEventListener('skydive-focus-command', onFocusCmd);
  }, []);

  // Execute command passed from Bharat Hub or Control Deck
  useEffect(() => {
    if (pendingCommand) {
      handleRunCommand(pendingCommand);
      onClearPendingCommand();
    }
  }, [pendingCommand]);

  // Auto-Watch OS screen loop (when enabled & WebRTC is off)
  useEffect(() => {
    if (!autoWatch || webrtcActive) return;
    const timer = setInterval(() => {
      captureOsScreen(true);
    }, 2600);
    return () => clearInterval(timer);
  }, [autoWatch, webrtcActive]);

  // Cleanup WebRTC & Audio on unmount
  useEffect(() => {
    return () => {
      webrtcStreamRef.current?.getTracks().forEach((t) => t.stop());
      micStreamRef.current?.getTracks().forEach((t) => t.stop());
      if (audioAnimRef.current) cancelAnimationFrame(audioAnimRef.current);
    };
  }, []);

  const speakText = (txt: string) => {
    if (!voiceSpeak || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(txt);
      u.lang = voiceLang;
      u.rate = 1.1;
      window.speechSynthesis.speak(u);
    } catch {
      // ignore TTS error
    }
  };

  // Grab active frame from WebRTC <video> or OS screenshot
  const getCurrentFrameBase64 = (): string | null => {
    if (webrtcActive && videoRef.current && videoRef.current.videoWidth > 0) {
      const c = document.createElement('canvas');
      c.width = Math.min(1280, videoRef.current.videoWidth);
      c.height = Math.round((videoRef.current.videoHeight / videoRef.current.videoWidth) * c.width);
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, c.width, c.height);
        return c.toDataURL('image/png');
      }
    }
    return screenUrl;
  };

  const toggleWebRtcStream = async () => {
    if (webrtcActive) {
      webrtcStreamRef.current?.getTracks().forEach((t) => t.stop());
      webrtcStreamRef.current = null;
      if (videoRef.current) videoRef.current.srcObject = null;
      setWebrtcActive(false);
      notifyToast('WebRTC Live Video Stream stopped', 'neutral');
      return;
    }

    if (!navigator.mediaDevices?.getDisplayMedia) {
      notifyToast('WebRTC getDisplayMedia unavailable in this browser; using OS Screen Capture.', 'crimson');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 30, max: 60 } },
        audio: false
      });
      webrtcStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setWebrtcActive(true);
      setAutoWatch(false);
      const track = stream.getVideoTracks()[0];
      const settings = track?.getSettings?.();
      if (settings?.width && settings?.height) {
        setScreenRes({ w: settings.width, h: settings.height, label: `${settings.width}x${settings.height} WebRTC 30fps` });
      }
      track?.addEventListener('ended', () => {
        setWebrtcActive(false);
        webrtcStreamRef.current = null;
      });
      notifyToast('WebRTC 30fps Live Screen Stream active!');
    } catch {
      notifyToast('Screen share cancelled; OS Capture remains available.', 'neutral');
    }
  };

  const startParallelAudioWaveform = async () => {
    if (audioStreamActive) {
      micStreamRef.current?.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
      if (audioAnimRef.current) cancelAnimationFrame(audioAnimRef.current);
      setAudioStreamActive(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      setAudioStreamActive(true);

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const draw = () => {
        const canvas = audioCanvasRef.current;
        if (!canvas) return;
        const c = canvas.getContext('2d');
        if (!c) return;
        analyser.getByteFrequencyData(dataArray);
        c.clearRect(0, 0, canvas.width, canvas.height);
        const barW = canvas.width / dataArray.length;
        for (let i = 0; i < dataArray.length; i++) {
          const h = Math.max(2, (dataArray[i] / 255) * canvas.height);
          c.fillStyle = isLight ? '#0284C7' : '#1CC8FF';
          c.fillRect(i * barW, canvas.height - h, Math.max(2, barW - 1.5), h);
        }
        audioAnimRef.current = requestAnimationFrame(draw);
      };
      draw();
      notifyToast('Parallel Web Audio stream active');
    } catch {
      notifyToast('Microphone permission required for audio stream', 'crimson');
    }
  };

  const captureOsScreen = async (silent = false) => {
    if (!silent) setIsCapturing(true);
    try {
      const res = await fetch('/api/skydive/screen');
      const data = await res.json();
      if (data.success && data.screenshot) {
        setScreenUrl(data.screenshot);
        setScreenRes({
          w: data.width || 1920,
          h: data.height || 1080,
          label: data.resolution || 'Desktop Frame'
        });
        if (!silent) notifyToast('Desktop frame captured locally');
      } else if (!silent) {
        notifyToast(data.error || 'Screen capture failed', 'crimson');
      }
    } catch {
      if (!silent) notifyToast('Start local Vayun server (npm run dev) for OS capture', 'crimson');
    } finally {
      if (!silent) setIsCapturing(false);
    }
  };

  const inspectUiTree = async () => {
    try {
      const res = await fetch('/api/skydive/ui-tree');
      const data = await res.json();
      if (data.success && data.uiTree) {
        setUiWindowName(data.uiTree.window || 'Foreground Window');
        setUiElements(data.uiTree.elements || []);
        setShowUiBoxes(true);
        notifyToast(`Mapped ${data.uiTree.elements?.length || 0} UI Automation elements`);
      } else {
        notifyToast(data.error || 'UI tree unavailable', 'crimson');
      }
    } catch {
      notifyToast('UI Automation requires local Windows/macOS server', 'crimson');
    }
  };

  const flashNativeOverlay = async (overlay: SkydiveStep['overlay']) => {
    if (!overlay) return;
    try {
      await fetch('/api/skydive/native-overlay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          x: Math.round((overlay.x / 100) * screenRes.w - 140),
          y: Math.round((overlay.y / 100) * screenRes.h - 70),
          w: 280,
          h: 120,
          label: overlay.label
        })
      });
    } catch {
      // ignore non-critical native overlay error
    }
  };

  const executeSingleStep = async (stepIndex: number, stepList: SkydiveStep[]) => {
    const target = stepList[stepIndex];
    if (!target || abortRef.current) return null;

    if (target.safety?.verdict === 'BLOCKED') {
      setSteps((prev) =>
        prev.map((s, idx) => (idx === stepIndex ? { ...s, status: 'blocked', output: target.safety?.reason } : s))
      );
      return null;
    }

    setSteps((prev) => prev.map((s, idx) => (idx === stepIndex ? { ...s, status: 'running' } : s)));
    if (target.overlay) {
      setActiveOverlay(target.overlay);
    }

    try {
      const payloadStep = {
        ...target,
        params: { ...target.params, mouseGuard: mousePriorityGuard }
      };
      const res = await fetch('/api/skydive/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ step: payloadStep })
      });
      const data = await res.json();

      if (data.pausedByUserMouse) {
        abortRef.current = true;
        setIsRunning(false);
        notifyToast('Paused: User mouse priority detected!', 'crimson');
      }

      if (data.screenshot) {
        setScreenUrl(data.screenshot);
        setScreenRes({
          w: data.width || screenRes.w,
          h: data.height || screenRes.h,
          label: data.resolution || 'Desktop'
        });
      }

      if (data.uiTree) {
        setUiWindowName(data.uiTree.window || '');
        setUiElements(data.uiTree.elements || []);
        setShowUiBoxes(true);
      }

      let ok = Boolean(data.success && data.ok !== false);
      let stepOut = data.output || data.error;

      // Browser-side rescue fallback if local OS launcher fails on an HTTP/HTTPS open_url step
      if (!ok && target.type === 'open_url' && target.params?.url && /^https?:\/\//i.test(String(target.params.url))) {
        const openedWin = window.open(String(target.params.url), '_blank', 'noopener,noreferrer');
        if (openedWin) {
          ok = true;
          stepOut = `Opened ${target.params.url} via browser tab fallback`;
        }
      }

      setSteps((prev) =>
        prev.map((s, idx) =>
          idx === stepIndex
            ? {
                ...s,
                status: data.blocked ? 'blocked' : ok ? 'done' : 'error',
                durationMs: data.durationMs,
                output: stepOut
              }
            : s
        )
      );
      return data;
    } catch (err: any) {
      setSteps((prev) =>
        prev.map((s, idx) =>
          idx === stepIndex ? { ...s, status: 'error', output: err?.message || 'Execution failed' } : s
        )
      );
      return null;
    }
  };

  const handleRunCommand = async (overrideText?: string) => {
    if (isRunning) return;
    const inputCmd = (overrideText ?? command).trim();
    if (!inputCmd) return;
    if (overrideText !== undefined) setCommand(overrideText);

    if (cmdHistoryRef.current[0] !== inputCmd) {
      cmdHistoryRef.current = [inputCmd, ...cmdHistoryRef.current].slice(0, 25);
    }
    historyIdxRef.current = -1;

    abortRef.current = false;
    setIsRunning(true);
    setPlanSummary('Safety check & local planning...');

    // If user moves mouse fast in browser during autopilot, pause if Mouse Guard is ON
    const startMouseListener = () => {
      let moves = 0;
      const onMove = () => {
        moves++;
        if (moves > 18 && mousePriorityGuard) {
          abortRef.current = true;
          setIsRunning(false);
          notifyToast('Agent paused — User mouse movement detected!', 'crimson');
          window.removeEventListener('mousemove', onMove);
        }
      };
      window.addEventListener('mousemove', onMove);
      return () => window.removeEventListener('mousemove', onMove);
    };
    const cleanupMouse = autoPilot && mousePriorityGuard ? startMouseListener() : () => {};

    try {
      const frame = getCurrentFrameBase64();
      const planRes = await fetch('/api/skydive/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          command: inputCmd,
          modelId: selectedModelId,
          imageBase64: frame,
          apiKeys
        })
      });
      const planData = await planRes.json();
      const plannedSteps: SkydiveStep[] = (planData.steps || []).map((s: SkydiveStep) => ({
        ...s,
        status: s.safety?.verdict === 'BLOCKED' ? 'blocked' : 'pending'
      }));

      setPlanSummary(`${planData.summary || 'Action plan ready'} [${planData.engine || 'local'}]`);
      setSteps(plannedSteps);
      speakText(planData.summary || 'Running Skydive actions');

      if (planData.blocked) {
        notifyToast('Safety Layer blocked dangerous action!', 'crimson');
        return;
      }

      if (autoPilot) {
        for (let i = 0; i < plannedSteps.length; i++) {
          if (abortRef.current) break;
          await executeSingleStep(i, plannedSteps);
        }
      }
    } catch {
      notifyToast('Local Skydive backend unavailable (run npm run dev)', 'crimson');
    } finally {
      cleanupMouse();
      setIsRunning(false);
      if (handsFreeRef.current && !abortRef.current) {
        setTimeout(() => {
          if (handsFreeRef.current) startVoiceRecognition();
        }, 650);
      }
    }
  };

  const startVoiceRecognition = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      notifyToast('SpeechRecognition unavailable in this browser; type your command.', 'crimson');
      handsFreeRef.current = false;
      setHandsFreeListen(false);
      return;
    }

    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }

    const rec = new SR();
    rec.lang = voiceLang;
    rec.interimResults = true;
    rec.continuous = false;

    rec.onresult = (event: any) => {
      const transcript = Array.from(event.results)
        .map((r: any) => r[0].transcript)
        .join('');
      setCommand(transcript);
      if (event.results[event.results.length - 1]?.isFinal) {
        setIsListening(false);
        const clean = transcript.trim();
        if (clean) handleRunCommand(clean);
      }
    };

    rec.onerror = (ev: any) => {
      setIsListening(false);
      if (ev?.error === 'not-allowed') {
        handsFreeRef.current = false;
        setHandsFreeListen(false);
        notifyToast('Microphone permission denied', 'crimson');
      } else if (handsFreeRef.current) {
        setTimeout(() => {
          if (handsFreeRef.current) startVoiceRecognition();
        }, 700);
      }
    };
    rec.onend = () => {
      setIsListening(false);
    };
    recognitionRef.current = rec;
    setIsListening(true);
    rec.start();
  };

  const handleToggleVoice = () => {
    if (isListening) {
      handsFreeRef.current = false;
      setHandsFreeListen(false);
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }
    startVoiceRecognition();
  };

  const handleToggleHandsFree = () => {
    const next = !handsFreeListen;
    handsFreeRef.current = next;
    setHandsFreeListen(next);
    if (next) {
      setVoiceSpeak(true);
      notifyToast('Hands-Free Continuous Voice Listen ON');
      if (!isListening) startVoiceRecognition();
    } else {
      recognitionRef.current?.stop();
      setIsListening(false);
      notifyToast('Hands-Free Listen OFF', 'neutral');
    }
  };

  // Click directly on live screen to inject real OS click!
  const handleScreenClick = async (e: React.MouseEvent<HTMLDivElement>) => {
    if (drawEnabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    const realX = Math.round((xPct / 100) * screenRes.w);
    const realY = Math.round((yPct / 100) * screenRes.h);

    setClickRipple({ xPct, yPct, id: Date.now() });
    setTimeout(() => setClickRipple(null), 900);

    try {
      const res = await fetch('/api/skydive/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          step: { type: 'click_xy', params: { x: realX, y: realY } }
        })
      });
      const data = await res.json();
      if (data.ok) {
        notifyToast(`Clicked OS coordinate (${realX}, ${realY})`);
        setTimeout(() => captureOsScreen(true), 350);
      }
    } catch {
      notifyToast('Remote click requires local Node server', 'crimson');
    }
  };

  const sendHotkey = async (hotkey: string) => {
    try {
      const res = await fetch('/api/skydive/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ step: { type: 'press_hotkey', params: { hotkey } } })
      });
      const data = await res.json();
      if (data.ok) notifyToast(data.output || `Sent ${hotkey}`);
    } catch {
      notifyToast('Hotkey requires local server', 'crimson');
    }
  };

  const sendRemoteType = async () => {
    if (!remoteTypeText.trim()) return;
    try {
      const res = await fetch('/api/skydive/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ step: { type: 'type_text', params: { text: remoteTypeText } } })
      });
      const data = await res.json();
      if (data.ok) {
        notifyToast(`Typed into active window`);
        setRemoteTypeText('');
      }
    } catch {
      notifyToast('Remote typing requires local server', 'crimson');
    }
  };

  const handleAskVision = async () => {
    const q = visionPrompt.trim() || 'What is on my screen right now and what should I click next?';
    setIsVisionAsking(true);
    try {
      const frame = getCurrentFrameBase64();
      const res = await fetch('/api/local-models/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          modelId: selectedModelId,
          prompt: q,
          imageBase64: frame,
          apiKeys,
          systemPrompt: 'You are Vayun Skydive Multimodal Assistant. Be concise, practical, and helpful for Indian and global users.'
        })
      });
      const data = await res.json();
      setVisionReply(`[${data.engine} / ${data.model}]\n${data.reply || data.error || ''}`);
    } catch {
      setVisionReply('Unable to reach /api/local-models/chat.');
    } finally {
      setIsVisionAsking(false);
    }
  };

  // Freehand Annotate Canvas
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
    ctx.lineWidth = 3.5;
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

  return (
    <div className="space-y-4">
      {/* Quick Action Macros */}
      <div className="flex flex-wrap items-center gap-1.5">
        {QUICK_MACROS.map((q) => (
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

      {/* Main 2-Column Skydive Cockpit */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* LEFT PANE: Voice + Command + Safety + Action Timeline + Multimodal Chat */}
        <div
          className={`xl:col-span-5 rounded-2xl border p-4 flex flex-col gap-4 ${
            isLight ? 'bg-[#FFFDF7] border-[#DFD2B8] shadow-sm' : 'bg-[#131722]/95 border-[#222838]'
          }`}
        >
          {/* Command Header & Layer Toggles */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setVoiceLang((l) => (l === 'en-IN' ? 'hi-IN' : 'en-IN'))}
                className={`px-2 py-1 rounded-lg border text-[11px] font-mono flex items-center gap-1 ${
                  isLight ? 'border-[#D8C9AB] bg-[#F4ECDB] text-[#4B3E2F]' : 'border-[#222838] bg-[#0B0D12] text-[#9AA4B2]'
                }`}
                title="Switch speech language (English India / Hindi)"
              >
                <Languages className="w-3 h-3 text-[#1CC8FF]" />
                <span>{voiceLang === 'en-IN' ? 'EN-IN / Hinglish' : 'HI-IN (Hindi)'}</span>
              </button>

              <button
                type="button"
                onClick={handleToggleHandsFree}
                className={`px-2 py-1 rounded-lg border text-[11px] font-mono flex items-center gap-1 ${
                  handsFreeListen
                    ? 'border-[#E51A24] bg-[#E51A24]/15 text-[#E51A24] animate-pulse'
                    : isLight
                    ? 'border-[#CBD5E1] text-[#334155]'
                    : 'border-[#222838] text-[#9AA4B2]'
                }`}
                title="Continuously listen for voice commands, execute, and repeat"
              >
                <Mic className="w-3 h-3" />
                <span>{handsFreeListen ? 'Listening Loop ON' : 'Hands-Free'}</span>
              </button>

              <button
                type="button"
                onClick={() => setVoiceSpeak((v) => !v)}
                className={`px-2 py-1 rounded-lg border text-[11px] font-mono flex items-center gap-1 ${
                  voiceSpeak
                    ? 'border-[#1CC8FF] bg-[#1CC8FF]/15 text-[#1CC8FF]'
                    : isLight
                    ? 'border-[#CBD5E1] text-[#64748B]'
                    : 'border-[#222838] text-[#9AA4B2]'
                }`}
              >
                {voiceSpeak ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
                <span>TTS</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMousePriorityGuard((m) => !m)}
                title="Layer 4: Pause agent immediately when user moves mouse"
                className={`px-2 py-1 rounded-lg border text-[11px] font-mono flex items-center gap-1 ${
                  mousePriorityGuard
                    ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-400'
                    : isLight
                    ? 'border-[#CBD5E1] text-[#64748B]'
                    : 'border-[#222838] text-[#9AA4B2]'
                }`}
              >
                <MousePointerClick className="w-3 h-3" />
                <span>Mouse Guard</span>
              </button>

              <button
                type="button"
                onClick={() => setAutoPilot((a) => !a)}
                className={`px-2 py-1 rounded-lg border text-[11px] font-mono font-semibold ${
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

          {/* Parallel Audio Waveform + Command Input */}
          <div className="space-y-2">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleToggleVoice}
                title="Speak command (English / Hinglish / Hindi)"
                className={`px-3 rounded-xl border flex items-center justify-center transition-all shrink-0 ${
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
                ref={cmdInputRef}
                type="text"
                value={command}
                onChange={(e) => setCommand(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleRunCommand();
                  } else if (e.key === 'ArrowUp' && cmdHistoryRef.current.length > 0) {
                    e.preventDefault();
                    const nextIdx = Math.min(cmdHistoryRef.current.length - 1, historyIdxRef.current + 1);
                    historyIdxRef.current = nextIdx;
                    setCommand(cmdHistoryRef.current[nextIdx]);
                  } else if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    if (historyIdxRef.current <= 0) {
                      historyIdxRef.current = -1;
                      setCommand('');
                    } else {
                      historyIdxRef.current -= 1;
                      setCommand(cmdHistoryRef.current[historyIdxRef.current]);
                    }
                  }
                }}
                placeholder='Command any app/window: "Open Notepad and type \"Hello\"", "Minimize Chrome", "Open C drive"'
                className={`flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border text-sm font-mono focus:outline-hidden ${
                  isLight
                    ? 'bg-[#F8FAFC] border-[#CBD5E1] text-[#0F172A] placeholder-[#94A3B8] focus:border-[#0284C7]'
                    : 'bg-[#0B0D12] border-[#222838] text-[#F4F7FA] placeholder-[#64748B] focus:border-[#1CC8FF]'
                }`}
              />

              {isRunning ? (
                <button
                  type="button"
                  onClick={() => onTriggerKillSwitch('Manual Stop clicked')}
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
                  <span>Run</span>
                </button>
              )}
            </div>

            {/* Parallel Web Audio Stream Bar */}
            <div
              className={`px-3 py-1.5 rounded-xl border flex items-center justify-between gap-3 ${
                isLight ? 'bg-[#F4ECDB] border-[#E2D4B7]' : 'bg-[#0B0D12] border-[#222838]'
              }`}
            >
              <button
                type="button"
                onClick={startParallelAudioWaveform}
                className={`text-[11px] font-mono flex items-center gap-1.5 hover:underline shrink-0 ${
                  isLight ? 'text-[#0284C7]' : 'text-[#1CC8FF]'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${audioStreamActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-500'}`} />
                <span>{audioStreamActive ? 'Live Audio Stream ON' : 'Enable Parallel Audio Monitor'}</span>
              </button>
              <canvas ref={audioCanvasRef} width={180} height={22} className="rounded opacity-90" />
            </div>
          </div>

          {/* Action Timeline + Layer 5 Safety Badges */}
          <div className="space-y-2 flex-1">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className={isLight ? 'text-[#334155] font-semibold' : 'text-[#F4F7FA] font-semibold'}>
                {planSummary || 'Action Timeline & Safety Classifier'}
              </span>
              <div className="flex items-center gap-2">
                {steps.length > 0 && !autoPilot && (
                  <button
                    type="button"
                    onClick={async () => {
                      for (let i = 0; i < steps.length; i++) {
                        if (abortRef.current) break;
                        await executeSingleStep(i, steps);
                      }
                    }}
                    className={`text-xs font-mono hover:underline ${isLight ? 'text-[#0284C7]' : 'text-[#1CC8FF]'}`}
                  >
                    Execute All ({steps.length})
                  </button>
                )}
                {steps.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSteps([]);
                      setPlanSummary('');
                      setActiveOverlay(null);
                    }}
                    className="text-[11px] font-mono text-[#9AA4B2] hover:text-[#E51A24]"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {steps.length > 0 ? (
              <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                {steps.map((step, idx) => (
                  <div
                    key={step.id}
                    className={`p-3 rounded-xl border space-y-1.5 ${
                      step.status === 'blocked'
                        ? 'border-[#E51A24]/60 bg-[#E51A24]/10'
                        : isLight
                        ? 'bg-[#F8FAFC] border-[#CBD5E1]'
                        : 'bg-[#0B0D12] border-[#222838]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {step.status === 'done' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        ) : step.status === 'blocked' ? (
                          <ShieldAlert className="w-4 h-4 text-[#E51A24] shrink-0" />
                        ) : step.status === 'error' ? (
                          <AlertCircle className="w-4 h-4 text-[#E51A24] shrink-0" />
                        ) : step.status === 'running' ? (
                          <RefreshCw className="w-4 h-4 animate-spin text-[#1CC8FF] shrink-0" />
                        ) : (
                          <Terminal className="w-4 h-4 text-[#9AA4B2] shrink-0" />
                        )}
                        <span className={`text-xs font-semibold truncate ${isLight ? 'text-[#0F172A]' : 'text-[#F4F7FA]'}`}>
                          {step.title}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {step.safety && (
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold ${
                              step.safety.verdict === 'BLOCKED'
                                ? 'bg-[#E51A24]/20 text-[#E51A24]'
                                : step.safety.verdict === 'CAUTION'
                                ? 'bg-amber-500/20 text-amber-400'
                                : 'bg-emerald-500/15 text-emerald-400'
                            }`}
                          >
                            {step.safety.verdict}
                          </span>
                        )}
                        {step.durationMs !== undefined && (
                          <span className="text-[10px] font-mono text-[#9AA4B2]">{step.durationMs}ms</span>
                        )}
                        {step.safety?.verdict !== 'BLOCKED' && (
                          <button
                            type="button"
                            onClick={() => executeSingleStep(idx, steps)}
                            className={`p-1 rounded border text-[10px] font-mono ${
                              isLight
                                ? 'bg-white border-[#CBD5E1] text-[#0284C7]'
                                : 'bg-[#131722] border-[#222838] text-[#1CC8FF]'
                            }`}
                            title="Run step"
                          >
                            <Play className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>

                    {step.output && (
                      <pre
                        className={`text-[11px] font-mono whitespace-pre-wrap break-all max-h-24 overflow-y-auto p-2 rounded-lg border ${
                          isLight ? 'bg-[#FFFDF7] border-[#E2D4B7] text-[#4B3E2F]' : 'bg-[#131722] border-[#222838] text-[#9AA4B2]'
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
                className={`h-36 rounded-xl border border-dashed flex flex-col items-center justify-center text-center p-4 text-xs font-mono ${
                  isLight ? 'border-[#D8C9AB] bg-[#F4ECDB] text-[#6B5D4A]' : 'border-[#222838] text-[#9AA4B2]'
                }`}
              >
                <Sparkles className="w-5 h-5 mb-1.5 text-[#1CC8FF]" />
                <span>Speak via Mic (English / Hindi) or enter any desktop command above.</span>
                <span className="text-[10px] mt-1 opacity-75">Protected by Safety Classifier + Double-Tap Esc Kill-Switch</span>
              </div>
            )}
          </div>

          {/* Layer 3: Multimodal Screen Q&A */}
          <div
            className={`p-3 rounded-xl border space-y-2 ${
              isLight ? 'bg-[#F4ECDB] border-[#D8C9AB]' : 'bg-[#0B0D12] border-[#222838]'
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className={`flex items-center gap-1.5 font-semibold ${isLight ? 'text-[#0284C7]' : 'text-[#1CC8FF]'}`}>
                <Eye className="w-3.5 h-3.5" />
                <span>
                  Planner:{' '}
                  {selectedModelId === 'auto-smart'
                    ? apiKeys.geminiKey
                      ? 'Gemini 2.5 Flash'
                      : apiKeys.openaiKey
                      ? 'ChatGPT GPT-4o Mini'
                      : 'Local / Instant Core'
                    : selectedModelId}
                </span>
              </span>
              <div className="flex items-center gap-2">
                {!apiKeys.geminiKey && !apiKeys.openaiKey && (
                  <button
                    type="button"
                    onClick={onOpenKeyModal}
                    className={`hover:underline ${isLight ? 'text-emerald-700 font-semibold' : 'text-emerald-400'}`}
                  >
                    + Gemini / ChatGPT Key
                  </button>
                )}
                <button type="button" onClick={onOpenModelsTab} className="hover:underline text-[#9AA4B2]">
                  Models →
                </button>
              </div>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={visionPrompt}
                onChange={(e) => setVisionPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAskVision();
                }}
                placeholder="Ask AI about live screen frame or any question..."
                className={`flex-1 px-3 py-1.5 rounded-lg border text-xs font-mono focus:outline-hidden ${
                  isLight ? 'bg-[#FFFDF7] border-[#D8C9AB] text-[#231B12]' : 'bg-[#131722] border-[#222838] text-[#F4F7FA]'
                }`}
              />
              <button
                type="button"
                onClick={handleAskVision}
                disabled={isVisionAsking}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold flex items-center gap-1 ${
                  isLight ? 'bg-[#0F766E] text-white' : 'bg-[#1CC8FF] text-[#0B0D12]'
                }`}
              >
                <Send className="w-3 h-3" />
                <span>{isVisionAsking ? '...' : 'Ask'}</span>
              </button>
            </div>
            {visionReply && (
              <pre
                className={`p-2.5 rounded-lg border text-[11px] font-mono whitespace-pre-wrap max-h-28 overflow-y-auto ${
                  isLight ? 'bg-[#FFFDF7] border-[#D8C9AB] text-[#231B12]' : 'bg-[#131722] border-[#222838] text-[#F4F7FA]'
                }`}
              >
                {visionReply}
              </pre>
            )}
          </div>
        </div>

        {/* RIGHT PANE: Layer 1 & 2 Live WebRTC / Desktop Stream + Click-to-Control + UI Tree Overlay */}
        <div
          className={`xl:col-span-7 rounded-2xl border p-4 flex flex-col gap-3 ${
            isLight ? 'bg-[#FFFDF7] border-[#DFD2B8] shadow-sm' : 'bg-[#131722]/95 border-[#222838]'
          }`}
        >
          {/* Screen Controls Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={toggleWebRtcStream}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold flex items-center gap-1.5 transition-colors ${
                  webrtcActive
                    ? 'bg-emerald-500 text-white'
                    : isLight
                    ? 'bg-[#0284C7] text-white'
                    : 'bg-[#1CC8FF] text-[#0B0D12]'
                }`}
              >
                {webrtcActive ? <VideoOff className="w-3.5 h-3.5" /> : <Video className="w-3.5 h-3.5" />}
                <span>{webrtcActive ? 'Stop WebRTC 30fps' : 'Start WebRTC Live Stream'}</span>
              </button>

              <button
                type="button"
                onClick={() => captureOsScreen(false)}
                disabled={isCapturing}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-mono flex items-center gap-1.5 ${
                  isLight ? 'bg-[#F4ECDB] border-[#D8C9AB] text-[#231B12]' : 'bg-[#0B0D12] border-[#222838] text-[#F4F7FA]'
                }`}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isCapturing ? 'animate-spin' : ''}`} />
                <span>OS Frame</span>
              </button>

              <button
                type="button"
                onClick={() => setAutoWatch((w) => !w)}
                disabled={webrtcActive}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-mono ${
                  autoWatch && !webrtcActive
                    ? 'border-[#1CC8FF] bg-[#1CC8FF]/15 text-[#1CC8FF]'
                    : isLight
                    ? 'bg-[#F8FAFC] border-[#CBD5E1] text-[#475569]'
                    : 'bg-[#0B0D12] border-[#222838] text-[#9AA4B2]'
                }`}
              >
                {autoWatch && !webrtcActive ? 'Auto-Watch ON' : 'Auto-Watch'}
              </button>

              <button
                type="button"
                onClick={inspectUiTree}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-mono flex items-center gap-1 ${
                  isLight ? 'bg-[#F4ECDB] border-[#D8C9AB] text-[#0369A1]' : 'bg-[#0B0D12] border-[#222838] text-[#1CC8FF]'
                }`}
                title="Layer 4: Read Windows UI Automation / macOS AXUIElement Tree"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>UI Tree</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              {activeOverlay && (
                <button
                  type="button"
                  onClick={() => flashNativeOverlay(activeOverlay)}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-mono ${
                    isLight ? 'bg-[#FFFDF7] border-[#D8C9AB] text-[#231B12]' : 'bg-[#0B0D12] border-[#222838] text-[#1CC8FF]'
                  }`}
                  title="Layer 1: Render transparent click-through highlight on real Windows OS desktop"
                >
                  Flash OS HUD
                </button>
              )}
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
                <span>{drawEnabled ? 'Drawing' : 'Annotate'}</span>
              </button>
              <button
                type="button"
                onClick={() => drawCanvasRef.current?.getContext('2d')?.clearRect(0, 0, 960, 540)}
                className={`p-1.5 rounded-lg border ${
                  isLight ? 'bg-[#FFFDF7] border-[#D8C9AB] text-[#6B5D4A]' : 'bg-[#0B0D12] border-[#222838] text-[#9AA4B2]'
                }`}
                title="Clear annotations"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Interactive Live Screen Stage */}
          <div
            onClick={handleScreenClick}
            className={`relative flex-1 min-h-[340px] rounded-xl border overflow-hidden flex items-center justify-center ${
              drawEnabled ? 'cursor-crosshair' : 'cursor-pointer'
            } ${isLight ? 'bg-[#F4ECDB] border-[#D8C9AB]' : 'bg-[#07090D] border-[#222838]'}`}
            title={drawEnabled ? 'Draw annotations' : 'Click anywhere on screen to inject OS click at that exact coordinate'}
          >
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className={`w-full h-full object-contain select-none pointer-events-none ${webrtcActive ? 'block' : 'hidden'}`}
            />

            {!webrtcActive && screenUrl && (
              <img
                src={screenUrl}
                alt="Live desktop frame"
                className="w-full h-full object-contain select-none pointer-events-none"
              />
            )}

            {!webrtcActive && !screenUrl && (
              <div className="text-center p-6 space-y-2.5 max-w-md">
                <Monitor className="w-10 h-10 mx-auto text-[#1CC8FF]" />
                <div className={`text-sm font-display font-semibold ${isLight ? 'text-[#231B12]' : 'text-[#F4F7FA]'}`}>
                  Live Desktop Vision & Click-to-Control Canvas
                </div>
                <p className="text-xs font-mono text-[#9AA4B2]">
                  Start <strong className="text-[#1CC8FF]">WebRTC Live Stream (30fps)</strong> or click{' '}
                  <strong>OS Frame</strong> to stream your {discovery?.osLabel || 'Windows / macOS'} screen locally. Click anywhere on the feed to control your desktop.
                </p>
              </div>
            )}

            {/* Layer 4: Accessibility UI Element Bounding Boxes */}
            {showUiBoxes &&
              uiElements.slice(0, 14).map((el, i) => {
                const leftPct = Math.max(0, Math.min(95, (el.x / screenRes.w) * 100));
                const topPct = Math.max(0, Math.min(95, (el.y / screenRes.h) * 100));
                const wPct = Math.max(2, Math.min(90, (el.w / screenRes.w) * 100));
                const hPct = Math.max(2, Math.min(40, (el.h / screenRes.h) * 100));
                return (
                  <div
                    key={`${el.name}-${i}`}
                    className="absolute pointer-events-none border border-amber-400/70 bg-amber-400/5 rounded"
                    style={{ left: `${leftPct}%`, top: `${topPct}%`, width: `${wPct}%`, height: `${hPct}%` }}
                  >
                    <span className="absolute -top-4 left-0 px-1 rounded bg-amber-400 text-[#0B0D12] text-[9px] font-mono font-bold truncate max-w-[140px]">
                      {el.type}: {el.name}
                    </span>
                  </div>
                );
              })}

            {/* Layer 1: Active Skydive Target Highlight */}
            {activeOverlay && (
              <div
                className="absolute pointer-events-none border-2 border-[#1CC8FF] bg-[#1CC8FF]/10 rounded-lg shadow-[0_0_24px_rgba(28,200,255,0.4)] transition-all duration-300"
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

            {/* Click Feedback Ripple */}
            {clickRipple && (
              <div
                className="absolute pointer-events-none w-8 h-8 -ml-4 -mt-4 rounded-full border-2 border-[#E51A24] bg-[#E51A24]/30 animate-ping"
                style={{ left: `${clickRipple.xPct}%`, top: `${clickRipple.yPct}%` }}
              />
            )}

            {/* Freehand Overlay Drawing Canvas */}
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

          {/* Layer 4: Remote Input Injection & Hotkey Bar */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 flex-1 min-w-[220px]">
              <Keyboard className="w-4 h-4 text-[#1CC8FF] shrink-0" />
              <input
                type="text"
                value={remoteTypeText}
                onChange={(e) => setRemoteTypeText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') sendRemoteType();
                }}
                placeholder="Inject text into active desktop window..."
                className={`flex-1 px-2.5 py-1.5 rounded-lg border text-xs font-mono focus:outline-hidden ${
                  isLight ? 'bg-[#F4ECDB] border-[#D8C9AB] text-[#231B12]' : 'bg-[#0B0D12] border-[#222838] text-[#F4F7FA]'
                }`}
              />
              <button
                type="button"
                onClick={sendRemoteType}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-semibold ${
                  isLight ? 'bg-[#0F766E] text-white' : 'bg-[#1CC8FF] text-[#0B0D12]'
                }`}
              >
                Type
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {[
                { label: 'Alt+Tab', key: 'alt+tab' },
                { label: 'Win+D', key: 'win+d' },
                { label: 'Snap L', key: 'win+left' },
                { label: 'Snap R', key: 'win+right' },
                { label: 'Ctrl+C', key: 'ctrl+c' },
                { label: 'Ctrl+V', key: 'ctrl+v' },
                { label: 'Enter', key: 'enter' }
              ].map((hk) => (
                <button
                  key={hk.key}
                  type="button"
                  onClick={() => sendHotkey(hk.key)}
                  className={`px-2 py-1 rounded-lg border text-[11px] font-mono ${
                    isLight
                      ? 'bg-[#F4ECDB] border-[#D8C9AB] text-[#4B3E2F] hover:border-[#0F766E]'
                      : 'bg-[#0B0D12] border-[#222838] text-[#9AA4B2] hover:border-[#1CC8FF] hover:text-[#1CC8FF]'
                  }`}
                >
                  {hk.label}
                </button>
              ))}
              {(['up', 'down'] as const).map((dir) => (
                <button
                  key={dir}
                  type="button"
                  onClick={async () => {
                    await fetch('/api/skydive/execute', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ step: { type: 'scroll_wheel', params: { direction: dir, ticks: 4 } } })
                    });
                  }}
                  className={`px-2 py-1 rounded-lg border text-[11px] font-mono ${
                    isLight
                      ? 'bg-[#F4ECDB] border-[#D8C9AB] text-[#4B3E2F] hover:border-[#0F766E]'
                      : 'bg-[#0B0D12] border-[#222838] text-[#9AA4B2] hover:border-[#1CC8FF] hover:text-[#1CC8FF]'
                  }`}
                  title={`Scroll active window ${dir}`}
                >
                  {dir === 'up' ? 'Scroll ↑' : 'Scroll ↓'}
                </button>
              ))}
            </div>
          </div>

          {/* Footer Status */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#9AA4B2]">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>{screenRes.label || 'Click screen to inject OS pointer • Double-Tap Esc to Kill'}</span>
            </span>
            {uiElements.length > 0 && (
              <button
                type="button"
                onClick={() => setShowUiBoxes((b) => !b)}
                className={`hover:underline ${isLight ? 'text-amber-700 font-semibold' : 'text-amber-400'}`}
              >
                {showUiBoxes ? `Hide UI Tree (${uiWindowName})` : `Show UI Tree (${uiElements.length})`}
              </button>
            )}
            <span className="flex items-center gap-1 text-[#E51A24]">
              <OctagonAlert className="w-3.5 h-3.5" />
              <span>2× Esc = Kill-Switch</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
