import React, { useEffect, useState } from 'react';
import {
  Cpu,
  Download,
  Copy,
  RefreshCw,
  Send,
  Laptop,
  CheckCircle2,
  Layers,
  Video,
  Eye,
  MousePointerClick,
  ShieldCheck
} from 'lucide-react';
import { ApiKeysConfig, DiscoveryPayload, PullJob } from './types';
import { notifyToast } from '../common/Toast';

interface ModelsAndTechViewProps {
  theme: 'dark' | 'light';
  discovery: DiscoveryPayload | null;
  selectedModelId: string;
  onSelectModel: (id: string) => void;
  onRefreshDiscovery: () => void;
  isProbing: boolean;
  apiKeys: ApiKeysConfig;
  onOpenKeyModal: () => void;
}

type ModelFilter = 'all' | 'indian' | 'vision' | 'code' | 'reasoning' | 'cloud' | 'installed';

export const ModelsAndTechView: React.FC<ModelsAndTechViewProps> = ({
  theme,
  discovery,
  selectedModelId,
  onSelectModel,
  onRefreshDiscovery,
  isProbing,
  apiKeys,
  onOpenKeyModal
}) => {
  const isLight = theme === 'light';
  const [filter, setFilter] = useState<ModelFilter>('all');
  const [pullJobs, setPullJobs] = useState<Record<string, PullJob>>({});
  const [chatPrompt, setChatPrompt] = useState('');
  const [chatReply, setChatReply] = useState('');
  const [isChatting, setIsChatting] = useState(false);

  // Poll active pull jobs
  useEffect(() => {
    const activeIds = Object.values(pullJobs)
      .filter((j) => j.status === 'pulling')
      .map((j) => j.modelId);
    if (activeIds.length === 0) return;

    const timer = setInterval(async () => {
      for (const id of activeIds) {
        try {
          const res = await fetch(`/api/local-models/pull-status?model=${encodeURIComponent(id)}`);
          const data = await res.json();
          if (data.job) {
            setPullJobs((prev) => ({ ...prev, [id]: data.job }));
            if (data.job.status === 'done') {
              notifyToast(`${id} downloaded and ready locally!`);
              onRefreshDiscovery();
            } else if (data.job.status === 'error') {
              notifyToast(data.job.detail || `Pull failed for ${id}`, 'crimson');
            }
          }
        } catch {
          // ignore poll error
        }
      }
    }, 1200);

    return () => clearInterval(timer);
  }, [pullJobs]);

  const handleStartPull = async (modelId: string) => {
    try {
      const res = await fetch('/api/local-models/pull', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ modelId })
      });
      const data = await res.json();
      if (data.success && data.job) {
        setPullJobs((prev) => ({ ...prev, [modelId]: data.job }));
        notifyToast(`Started local Ollama pull for ${modelId}`);
      } else {
        notifyToast(data.error || 'Could not start pull', 'crimson');
      }
    } catch {
      notifyToast('Start local Ollama + Vayun server to pull models', 'crimson');
    }
  };

  const handleTestChat = async () => {
    if (!chatPrompt.trim()) return;
    setIsChatting(true);
    try {
      const res = await fetch('/api/local-models/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ modelId: selectedModelId, prompt: chatPrompt, apiKeys })
      });
      const data = await res.json();
      setChatReply(`[${data.engine} / ${data.model}]\n\n${data.reply || data.error || ''}`);
    } catch {
      setChatReply('Unable to reach /api/local-models/chat.');
    } finally {
      setIsChatting(false);
    }
  };

  const downloadCompanion = (targetOs: 'windows' | 'mac') => {
    const models = selectedModelId !== 'vayun-skydive-core'
      ? `${selectedModelId},llama3.2:1b,qwen2.5:3b,moondream:latest`
      : 'llama3.2:1b,qwen2.5:3b,moondream:latest';
    window.open(`/api/skydive/installer?os=${targetOs}&models=${encodeURIComponent(models)}`, '_blank');
    notifyToast(`Downloaded ${targetOs === 'windows' ? 'Windows .bat' : 'macOS .command'} companion`);
  };

  const installedIds = new Set((discovery?.installedModels || []).map((m) => m.id));
  const catalog = discovery?.catalog || [];
  const filteredModels = catalog.filter((m) => {
    const isInst =
      m.id === 'vayun-skydive-core' ||
      m.id === 'auto-smart' ||
      (m.provider === 'gemini' && Boolean(apiKeys.geminiKey)) ||
      (m.provider === 'openai' && Boolean(apiKeys.openaiKey)) ||
      installedIds.has(m.id);
    if (filter === 'installed') return isInst;
    if (filter === 'indian') return Boolean(m.indianFriendly);
    if (filter === 'cloud') return m.provider === 'gemini' || m.provider === 'openai' || m.provider === 'auto';
    if (filter === 'vision') return m.capability === 'vision';
    if (filter === 'code') return m.capability === 'code';
    if (filter === 'reasoning') return m.capability === 'reasoning';
    return true;
  });

  const cardClass = `rounded-2xl border p-4 ${
    isLight ? 'bg-[#FFFDF7] border-[#DFD2B8] shadow-sm' : 'bg-[#131722]/95 border-[#222838]'
  }`;

  const layers = [
    {
      num: '1',
      title: 'Desktop Shell & Overlay UI',
      tech: 'WPF Click-Through Overlay + Canvas HUD',
      desc: 'Draws highlights, pointers, UI boxes, and freehand annotations over your OS desktop.',
      icon: Layers
    },
    {
      num: '2',
      title: 'Live Screen & Audio Capture',
      tech: 'WebRTC 30fps + Web Audio + OS Frame',
      desc: 'Streams live desktop video and parallel microphone waveform with minimal latency.',
      icon: Video
    },
    {
      num: '3',
      title: 'Multimodal Reasoning Engine',
      tech: '13 Free Local Models + VLMs + Core',
      desc: 'Understands screen frames + English/Hinglish voice using Ollama, LM Studio, Jan, or Built-in Core.',
      icon: Eye
    },
    {
      num: '4',
      title: 'OS Control & Input Injection',
      tech: 'Win UI Automation / macOS AXUI + Mouse Guard',
      desc: 'Reads UI trees, injects clicks/keystrokes, and pauses immediately on user mouse movement.',
      icon: MousePointerClick
    },
    {
      num: '5',
      title: 'Safety & Interrupt Layer',
      tech: 'Fast Local Classifier + 2× Esc Kill-Switch',
      desc: 'Blocks destructive deletion/shutdown actions and stops everything instantly when you double-tap Esc.',
      icon: ShieldCheck
    }
  ];

  return (
    <div className="space-y-4">
      {/* 5-Layer Skydive Architecture Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {layers.map((l) => {
          const Icon = l.icon;
          return (
            <div key={l.num} className={cardClass}>
              <div className="flex items-center justify-between text-xs font-mono">
                <span className={`px-1.5 py-0.5 rounded font-bold ${isLight ? 'bg-sky-100 text-[#0284C7]' : 'bg-[#1CC8FF]/15 text-[#1CC8FF]'}`}>
                  LAYER {l.num}
                </span>
                <Icon className={`w-4 h-4 ${isLight ? 'text-[#0284C7]' : 'text-[#1CC8FF]'}`} />
              </div>
              <div className="mt-2 font-display font-bold text-sm">{l.title}</div>
              <div className={`text-[11px] font-mono mt-0.5 ${isLight ? 'text-emerald-700 font-semibold' : 'text-emerald-400'}`}>{l.tech}</div>
              <p className="text-[11px] text-[#9AA4B2] mt-1 leading-relaxed">{l.desc}</p>
            </div>
          );
        })}
      </div>

      {/* Runtimes & Companion Scripts + Model Chat */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className={`lg:col-span-5 space-y-3 ${cardClass}`}>
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-sm flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[#1CC8FF]" />
              <span>Local Runtimes (₹0 Forever)</span>
            </h3>
            <button
              type="button"
              onClick={onRefreshDiscovery}
              className={`text-xs font-mono flex items-center gap-1 hover:underline ${isLight ? 'text-[#0284C7]' : 'text-[#1CC8FF]'}`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isProbing ? 'animate-spin' : ''}`} />
              <span>Probe Ports</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs font-mono">
            {[
              { label: 'Instant Core', ok: true, sub: 'Built-in (0 MB)' },
              {
                label: 'Ollama :11434',
                ok: discovery?.runtimes?.ollama?.online,
                sub: `${discovery?.runtimes?.ollama?.count ?? 0} models`
              },
              {
                label: 'LM Studio :1234',
                ok: discovery?.runtimes?.lmstudio?.online,
                sub: `${discovery?.runtimes?.lmstudio?.count ?? 0} models`
              },
              {
                label: 'llama.cpp / Jan',
                ok: discovery?.runtimes?.llamacpp?.online || discovery?.runtimes?.jan?.online,
                sub: ':8080 / :1337'
              }
            ].map((rt) => (
              <div
                key={rt.label}
                className={`p-2.5 rounded-xl border ${
                  isLight ? 'bg-[#F4ECDB] border-[#D8C9AB]' : 'bg-[#0B0D12] border-[#222838]'
                }`}
              >
                <div className="flex items-center gap-1.5 font-semibold">
                  <span className={`w-2 h-2 rounded-full ${rt.ok ? 'bg-emerald-500' : 'bg-amber-400'}`} />
                  <span className="truncate">{rt.label}</span>
                </div>
                <div className="text-[10px] text-[#9AA4B2] mt-0.5">{rt.sub}</div>
              </div>
            ))}
          </div>

          {/* Windows / macOS One-Click Companion */}
          <div className="pt-2 border-t border-[#222838]/60 space-y-2">
            <div className="text-xs font-mono text-[#9AA4B2]">
              One-Click Desktop Companion (Installs Ollama + Free Models)
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => downloadCompanion('windows')}
                className={`flex-1 px-3 py-2 rounded-xl border text-xs font-mono flex items-center justify-center gap-1.5 ${
                  isLight ? 'bg-[#F4ECDB] border-[#D8C9AB] hover:border-[#0F766E]' : 'bg-[#0B0D12] border-[#222838] hover:border-[#1CC8FF]'
                }`}
              >
                <Download className="w-3.5 h-3.5 text-[#1CC8FF]" />
                <span>Windows .bat</span>
              </button>
              <button
                type="button"
                onClick={() => downloadCompanion('mac')}
                className={`flex-1 px-3 py-2 rounded-xl border text-xs font-mono flex items-center justify-center gap-1.5 ${
                  isLight ? 'bg-[#F4ECDB] border-[#D8C9AB] hover:border-[#0F766E]' : 'bg-[#0B0D12] border-[#222838] hover:border-[#1CC8FF]'
                }`}
              >
                <Laptop className="w-3.5 h-3.5 text-[#1CC8FF]" />
                <span>macOS .command</span>
              </button>
            </div>
          </div>

          {/* Direct Test Chat */}
          <div className="pt-2 border-t border-[#222838]/60 space-y-2">
            <div className="text-xs font-mono font-semibold text-[#1CC8FF]">
              Test Active Model: {selectedModelId}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={chatPrompt}
                onChange={(e) => setChatPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleTestChat();
                }}
                placeholder="Ask anything in English or Hinglish..."
                className={`flex-1 px-3 py-2 rounded-xl border text-xs font-mono ${
                  isLight ? 'bg-[#F4ECDB] border-[#D8C9AB]' : 'bg-[#0B0D12] border-[#222838]'
                }`}
              />
              <button
                type="button"
                onClick={handleTestChat}
                disabled={isChatting}
                className={`px-3.5 py-2 rounded-xl text-xs font-mono font-semibold flex items-center gap-1 ${
                  isLight ? 'bg-[#0F766E] text-white' : 'bg-[#1CC8FF] text-[#0B0D12]'
                }`}
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isChatting ? '...' : 'Ask'}</span>
              </button>
            </div>
            {chatReply && (
              <pre
                className={`p-3 rounded-xl border text-xs font-mono whitespace-pre-wrap max-h-40 overflow-y-auto ${
                  isLight ? 'bg-[#F4ECDB] border-[#D8C9AB] text-[#231B12]' : 'bg-[#0B0D12] border-[#222838] text-[#F4F7FA]'
                }`}
              >
                {chatReply}
              </pre>
            )}
          </div>
        </div>

        {/* All 13+ Free Models Grid */}
        <div className={`lg:col-span-7 space-y-3 ${cardClass}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display font-bold text-sm">
              AI Engines &amp; Free Local Models ({catalog.length})
            </h3>
            <div className="flex flex-wrap gap-1">
              {(
                [
                  ['all', `All (${catalog.length})`],
                  ['indian', '4GB / Bharat Friendly'],
                  ['cloud', 'Gemini / ChatGPT'],
                  ['vision', 'Vision VLMs'],
                  ['code', 'Coding'],
                  ['reasoning', 'Reasoning'],
                  ['installed', 'Ready Now']
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono ${
                    filter === key
                      ? isLight
                        ? 'bg-[#0284C7] text-white font-semibold'
                        : 'bg-[#1CC8FF] text-[#0B0D12] font-semibold'
                      : isLight
                      ? 'bg-[#F8FAFC] text-[#475569]'
                      : 'bg-[#0B0D12] text-[#9AA4B2]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
            {/* Also list extra custom installed models from Ollama/LM Studio/Jan */}
            {(discovery?.installedModels || [])
              .filter((im) => !catalog.some((c) => c.id === im.id))
              .map((im) => (
                <div
                  key={im.id}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                    selectedModelId === im.id
                      ? 'border-[#1CC8FF] bg-[#1CC8FF]/10'
                      : isLight
                      ? 'bg-[#F8FAFC] border-[#CBD5E1]'
                      : 'bg-[#0B0D12] border-[#222838]'
                  }`}
                >
                  <div>
                    <div className="text-xs font-semibold flex items-center gap-2">
                      <span>{im.name}</span>
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 text-[10px] font-mono">
                        {im.runtime.toUpperCase()} READY
                      </span>
                    </div>
                    <div className="text-[11px] text-[#9AA4B2] font-mono">{im.endpoint}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectModel(im.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-mono font-semibold ${
                      selectedModelId === im.id
                        ? 'bg-emerald-500 text-white'
                        : 'bg-[#1CC8FF] text-[#0B0D12]'
                    }`}
                  >
                    {selectedModelId === im.id ? 'Active' : 'Use'}
                  </button>
                </div>
              ))}

            {filteredModels.map((m) => {
              const isInstalled =
                m.id === 'vayun-skydive-core' ||
                m.id === 'auto-smart' ||
                (m.provider === 'gemini' && Boolean(apiKeys.geminiKey)) ||
                (m.provider === 'openai' && Boolean(apiKeys.openaiKey)) ||
                installedIds.has(m.id);
              const isSelected = selectedModelId === m.id;
              const job = pullJobs[m.id];

              return (
                <div
                  key={m.id}
                  className={`p-3 rounded-xl border space-y-2 ${
                    isSelected
                      ? isLight
                        ? 'bg-[#0284C7]/10 border-[#0284C7]'
                        : 'bg-[#1CC8FF]/10 border-[#1CC8FF]'
                      : isLight
                      ? 'bg-[#F8FAFC] border-[#CBD5E1]'
                      : 'bg-[#0B0D12] border-[#222838]'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-semibold">{m.name}</span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-400">
                          {m.size}
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-slate-500/15 text-[#9AA4B2]">
                          {m.ram}
                        </span>
                        {isInstalled && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[#1CC8FF]/20 text-[#1CC8FF] flex items-center gap-1">
                            <CheckCircle2 className="w-2.5 h-2.5" /> READY
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#9AA4B2]">{m.description}</p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {(m.provider === 'gemini' || m.provider === 'openai') && (
                        <button
                          type="button"
                          onClick={onOpenKeyModal}
                          className={`px-2.5 py-1 rounded-lg border text-[10px] font-mono ${
                            isLight ? 'bg-[#FFFDF7] border-[#D8C9AB] text-[#0369A1]' : 'bg-[#131722] border-[#222838] text-[#1CC8FF]'
                          }`}
                        >
                          {isInstalled ? 'Edit Key' : 'Set Key'}
                        </button>
                      )}
                      {m.provider === 'ollama' && !isInstalled && (
                        <button
                          type="button"
                          onClick={() => handleStartPull(m.id)}
                          disabled={job?.status === 'pulling'}
                          className={`px-2.5 py-1 rounded-lg border text-[10px] font-mono flex items-center gap-1 ${
                            isLight
                              ? 'bg-white border-[#CBD5E1] text-[#0284C7]'
                              : 'bg-[#131722] border-[#222838] text-[#1CC8FF]'
                          }`}
                        >
                          <Download className="w-3 h-3" />
                          <span>{job?.status === 'pulling' ? `${job.percent}%` : 'Pull Free'}</span>
                        </button>
                      )}
                      {m.provider === 'ollama' && (
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(m.pullCommand);
                            notifyToast(`Copied: ${m.pullCommand}`);
                          }}
                          className={`p-1.5 rounded-lg border text-[10px] font-mono ${
                            isLight ? 'bg-[#FFFDF7] border-[#D8C9AB] text-[#231B12]' : 'bg-[#131722] border-[#222838] text-[#9AA4B2]'
                          }`}
                          title={m.pullCommand}
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          onSelectModel(m.id);
                          notifyToast(`Activated ${m.name}`);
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

                  {job && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] font-mono text-[#9AA4B2]">
                        <span>{job.detail}</span>
                        <span>{job.percent}%</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-[#222838] overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            job.status === 'error' ? 'bg-[#E51A24]' : 'bg-[#1CC8FF]'
                          }`}
                          style={{ width: `${job.percent}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
