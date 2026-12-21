import React, { useState } from 'react';
import {
  Sparkles,
  ExternalLink,
  Languages,
  GraduationCap,
  FileText,
  Briefcase,
  Table,
  Send,
  Save,
  Clipboard,
  ShieldCheck,
  Zap
} from 'lucide-react';
import { notifyToast } from '../common/Toast';
import { ApiKeysConfig } from './types';

interface BharatFreeHubViewProps {
  theme: 'dark' | 'light';
  selectedModelId: string;
  apiKeys: ApiKeysConfig;
  onRunInSkydive: (command: string) => void;
}

const DIGITAL_INDIA_PORTALS = [
  { name: 'DigiLocker', desc: 'Aadhaar, Marksheets, DL & Docs', url: 'https://www.digilocker.gov.in', tag: 'Docs' },
  { name: 'UMANG Portal', desc: '1,500+ Central & State Services', url: 'https://web.umang.gov.in', tag: 'Citizen' },
  { name: 'UIDAI Aadhaar', desc: 'Aadhaar Download & PVC Status', url: 'https://uidai.gov.in', tag: 'Identity' },
  { name: 'Income Tax e-Filing', desc: 'ITR, PAN Link & Form 26AS', url: 'https://www.incometax.gov.in', tag: 'Tax' },
  { name: 'EPFO Portal', desc: 'PF Passbook & UAN Services', url: 'https://www.epfindia.gov.in', tag: 'Jobs' },
  { name: 'Parivahan Sewa', desc: 'Driving Licence & RC Status', url: 'https://parivahan.gov.in', tag: 'Transport' },
  { name: 'IRCTC Rail', desc: 'Train Booking & PNR Status', url: 'https://www.irctc.co.in', tag: 'Travel' },
  { name: 'SWAYAM / NPTEL', desc: 'Free IIT/University Courses', url: 'https://swayam.gov.in', tag: 'Study' },
  { name: 'NCERT Textbooks', desc: 'Free Class 1–12 PDF Books', url: 'https://ncert.nic.in', tag: 'Study' },
  { name: 'NTA Exam Portal', desc: 'JEE, NEET, CUET Official Info', url: 'https://www.nta.ac.in', tag: 'Exams' },
  { name: 'BHASHINI AI', desc: 'Indian Language Translation', url: 'https://bhashini.gov.in', tag: 'Bhasha' },
  { name: 'NPCI / UPI', desc: 'Official UPI Guidelines & Help', url: 'https://www.npci.org.in', tag: 'Payments' },
  { name: 'Scholarships NSP', desc: 'Central & State Scholarships', url: 'https://scholarships.gov.in', tag: 'Grants' },
  { name: 'NCS Jobs Portal', desc: 'Govt National Career Service', url: 'https://www.ncs.gov.in', tag: 'Jobs' }
];

const HINGLISH_COMMANDS = [
  'Calculator kholo',
  'Notepad kholo',
  'DigiLocker kholo',
  'IRCTC kholo',
  'Volume 40 karo',
  'Mute karo',
  'Screen capture karo',
  'Battery check karo'
];

const HELPER_TEMPLATES = [
  {
    id: 'letter',
    title: 'Formal Application / Leave / RTI Draft',
    icon: FileText,
    defaultInput: 'Write a polite formal leave application to my college principal for 3 days due to family function.',
    offlineFallback: `Subject: Application for 3 Days Leave\n\nRespected Sir/Madam,\n\nI am writing to respectfully request leave for 3 days due to an urgent family function at home. I assure you that I will complete all pending coursework and assignments promptly upon my return.\n\nThanking you,\n[Your Name]\n[Roll No / Class]`
  },
  {
    id: 'study',
    title: 'Exam & Concept Explainer (Hinglish)',
    icon: GraduationCap,
    defaultInput: 'Explain Binary Search and its time complexity in simple Hinglish for placement interview.',
    offlineFallback: `Binary Search (Simple Hinglish Guide):\n1. Array sorted hona chahiye.\n2. Middle element check karo: agar target chhota hai toh left half mein jao, bada hai toh right half mein.\n3. Har step mein search space aadha ho jata hai, isliye Time Complexity O(log n) hoti hai.\nTip: Interview mein mid = low + (high - low) / 2 likhna overflow se bachata hai!`
  },
  {
    id: 'resume',
    title: 'Resume & Interview Bullet Improver',
    icon: Briefcase,
    defaultInput: 'Improve this resume line for Indian tech placements: Built a website for college notes using React.',
    offlineFallback: `Stronger Resume Bullets:\n• Engineered a responsive student notes platform using React & TypeScript, cutting search time for 200+ peers.\n• Implemented offline-first local storage caching so students can revise notes smoothly even on low-bandwidth campus Wi-Fi.`
  },
  {
    id: 'excel',
    title: 'Excel / GST / Office Formula Helper',
    icon: Table,
    defaultInput: 'Give me an Excel formula to calculate 18% GST on cell B2 and total amount.',
    offlineFallback: `Excel 18% GST Formulas:\n• GST Amount (18%): =B2*0.18\n• Total with GST: =B2*1.18\n• If B2 already includes GST and you want base price: =B2/1.18`
  },
  {
    id: 'upi',
    title: 'UPI / Failed Bank Transaction Complaint',
    icon: ShieldCheck,
    defaultInput: 'Write a bank complaint email for a failed UPI transaction where money was debited.',
    offlineFallback: `Subject: Urgent: Failed UPI Transaction Refund Request (UTR: [Enter UTR])\n\nDear Bank Support Team,\n\nAmount of ₹[Amount] was debited from my account on [Date] via UPI, but the merchant/receiver did not receive it (UPI Ref / UTR: [UTR No]). Please reverse this failed transaction within RBI T+1/T+5 guidelines.\n\nRegards,\n[Your Name] | [Account Last 4 Digits] | [Phone]`
  },
  {
    id: 'invoice',
    title: 'Freelance Quote / Payment Reminder',
    icon: FileText,
    defaultInput: 'Write a polite WhatsApp/email payment reminder for a freelance project invoice in India.',
    offlineFallback: `Hi [Client Name],\n\nHope you are doing well! Sharing a gentle reminder for Invoice #[Number] (₹[Amount]) shared on [Date]. You can clear it via UPI ([your@upi]) or NEFT.\n\nThank you!\n[Your Name]`
  }
];

export const BharatFreeHubView: React.FC<BharatFreeHubViewProps> = ({
  theme,
  selectedModelId,
  apiKeys,
  onRunInSkydive
}) => {
  const isLight = theme === 'light';
  const [activeTemplateId, setActiveTemplateId] = useState(HELPER_TEMPLATES[0].id);
  const [promptInput, setPromptInput] = useState(HELPER_TEMPLATES[0].defaultInput);
  const [outputText, setOutputText] = useState(HELPER_TEMPLATES[0].offlineFallback);
  const [isGenerating, setIsGenerating] = useState(false);

  const openPortalOnDesktop = async (url: string, name: string) => {
    try {
      const res = await fetch('/api/skydive/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ step: { type: 'open_url', params: { url } } })
      });
      const data = await res.json();
      if (data.ok) {
        notifyToast(`Opened ${name} on desktop`);
        return;
      }
    } catch {
      // Fallback to browser tab if backend offline
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const runFreeHelper = async () => {
    if (!promptInput.trim()) return;
    setIsGenerating(true);
    try {
      const res = await fetch('/api/local-models/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          modelId: selectedModelId,
          prompt: promptInput,
          apiKeys,
          systemPrompt: 'You are Vayun Skydive Bharat Helper. Give clear, accurate, practical help for Indian students, workers, and families in simple English or Hinglish.'
        })
      });
      const data = await res.json();
      if (data.engine && data.engine !== 'vayun-skydive-core' && data.reply) {
        setOutputText(data.reply);
      } else {
        const tmpl = HELPER_TEMPLATES.find((t) => t.id === activeTemplateId);
        setOutputText(
          `${tmpl?.offlineFallback || data.reply || ''}\n\n---\n[Instant Local Mode • Pull \`qwen2.5:3b\` or \`llama3.2:1b\` in Free Models for custom generative drafts — ₹0 forever]`
        );
      }
    } catch {
      const tmpl = HELPER_TEMPLATES.find((t) => t.id === activeTemplateId);
      setOutputText(tmpl?.offlineFallback || 'Ready offline.');
    } finally {
      setIsGenerating(false);
    }
  };

  const saveOutputToDesktop = async () => {
    try {
      const res = await fetch('/api/skydive/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          step: {
            type: 'write_desktop_note',
            params: { filename: `vayun_bharat_${activeTemplateId}.md`, content: outputText }
          }
        })
      });
      const data = await res.json();
      if (data.ok) notifyToast(data.output || 'Saved to Desktop');
    } catch {
      navigator.clipboard.writeText(outputText);
      notifyToast('Copied draft to clipboard');
    }
  };

  const cardClass = `rounded-2xl border p-4 ${
    isLight ? 'bg-[#FFFDF7] border-[#DFD2B8] shadow-sm' : 'bg-[#131722]/95 border-[#222838]'
  }`;

  return (
    <div className="space-y-4">
      {/* Zero-Subscription Promise Banner */}
      <div
        className={`rounded-2xl border p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
          isLight
            ? 'bg-gradient-to-r from-[#0284C7]/10 via-white to-emerald-500/10 border-[#CBD5E1]'
            : 'bg-gradient-to-r from-[#1CC8FF]/10 via-[#131722] to-emerald-500/10 border-[#222838]'
        }`}
      >
        <div className="space-y-1.5">
          <div className={`inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold ${isLight ? 'bg-emerald-100 text-emerald-800' : 'bg-emerald-500/15 text-emerald-400'}`}>
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>₹0 FOREVER • NO SUBSCRIPTION • NO LOGIN • RUNS ON YOUR OWN PC</span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold">
            Built for Bharat — Full AI Desktop Power Without ₹1,650/mo Cloud Subscriptions
          </h2>
          <p className="text-xs sm:text-sm text-[#9AA4B2] max-w-3xl">
            Speak in Hinglish or English, launch verified Digital India &amp; student portals in one click, and run free local AI helpers for study, applications, resumes, and office work — completely private.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          {HINGLISH_COMMANDS.slice(0, 4).map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={() => onRunInSkydive(cmd)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-mono flex items-center gap-1.5 ${
                isLight
                  ? 'bg-white border-[#CBD5E1] text-[#0284C7] hover:border-[#0284C7]'
                  : 'bg-[#0B0D12] border-[#222838] text-[#1CC8FF] hover:border-[#1CC8FF]'
              }`}
            >
              <Zap className="w-3 h-3" />
              <span>&ldquo;{cmd}&rdquo;</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Digital India & Student Portals + Hinglish Voice Commands */}
        <div className={`lg:col-span-6 space-y-4 ${cardClass}`}>
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-sm flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#1CC8FF]" />
              <span>1-Click Official India &amp; Student Portals</span>
            </h3>
            <span className="text-[10px] font-mono text-[#9AA4B2]">Verified .gov.in / .ac.in</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {DIGITAL_INDIA_PORTALS.map((p) => (
              <button
                key={p.name}
                type="button"
                onClick={() => openPortalOnDesktop(p.url, p.name)}
                className={`p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-all ${
                  isLight
                    ? 'bg-[#F8FAFC] border-[#CBD5E1] hover:border-[#0284C7]'
                    : 'bg-[#0B0D12] border-[#222838] hover:border-[#1CC8FF]'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold truncate">{p.name}</span>
                    <span className={`px-1.5 py-0.2 rounded text-[9px] font-mono ${isLight ? 'bg-sky-100 text-[#0284C7] font-semibold' : 'bg-[#1CC8FF]/15 text-[#1CC8FF]'}`}>
                      {p.tag}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#9AA4B2] truncate">{p.desc}</div>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-[#9AA4B2] shrink-0" />
              </button>
            ))}
          </div>

          {/* Hinglish Command Launcher */}
          <div className="pt-2 border-t border-[#222838]/60 space-y-2">
            <div className="text-xs font-mono font-semibold flex items-center gap-1.5">
              <Languages className="w-3.5 h-3.5 text-emerald-400" />
              <span>Try Hinglish Voice / Text Commands</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {HINGLISH_COMMANDS.map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => onRunInSkydive(cmd)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono ${
                    isLight
                      ? 'bg-[#F8FAFC] border-[#CBD5E1] text-[#334155] hover:border-[#0284C7]'
                      : 'bg-[#0B0D12] border-[#222838] text-[#9AA4B2] hover:border-[#1CC8FF] hover:text-[#1CC8FF]'
                  }`}
                >
                  {cmd}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Free Everyday Helper Studio */}
        <div className={`lg:col-span-6 space-y-3 flex flex-col ${cardClass}`}>
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-sm">
              Free Everyday Assistant ({selectedModelId})
            </h3>
            <span className={`text-[10px] font-mono ${isLight ? 'text-emerald-700 font-semibold' : 'text-emerald-400'}`}>100% Free Local</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {HELPER_TEMPLATES.map((t) => {
              const Icon = t.icon;
              const active = t.id === activeTemplateId;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setActiveTemplateId(t.id);
                    setPromptInput(t.defaultInput);
                    setOutputText(t.offlineFallback);
                  }}
                  className={`p-2.5 rounded-xl border text-left text-xs flex items-center gap-2 ${
                    active
                      ? isLight
                        ? 'bg-[#0284C7]/10 border-[#0284C7] font-semibold'
                        : 'bg-[#1CC8FF]/15 border-[#1CC8FF] font-semibold'
                      : isLight
                      ? 'bg-[#F8FAFC] border-[#CBD5E1]'
                      : 'bg-[#0B0D12] border-[#222838]'
                  }`}
                >
                  <Icon className="w-4 h-4 text-[#1CC8FF] shrink-0" />
                  <span className="truncate">{t.title}</span>
                </button>
              );
            })}
          </div>

          <div className="flex gap-2">
            <textarea
              rows={2}
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              className={`flex-1 px-3 py-2 rounded-xl border text-xs font-mono resize-none ${
                isLight ? 'bg-[#F4ECDB] border-[#D8C9AB]' : 'bg-[#0B0D12] border-[#222838]'
              }`}
            />
            <button
              type="button"
              onClick={runFreeHelper}
              disabled={isGenerating}
              className={`px-4 rounded-xl text-xs font-mono font-semibold flex items-center gap-1.5 shrink-0 ${
                isLight ? 'bg-[#0F766E] text-white' : 'bg-[#1CC8FF] text-[#0B0D12]'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isGenerating ? '...' : 'Generate'}</span>
            </button>
          </div>

          <textarea
            rows={9}
            value={outputText}
            onChange={(e) => setOutputText(e.target.value)}
            className={`flex-1 w-full p-3 rounded-xl border text-xs font-mono leading-relaxed ${
              isLight ? 'bg-[#F4ECDB] border-[#D8C9AB] text-[#231B12]' : 'bg-[#0B0D12] border-[#222838] text-[#F4F7FA]'
            }`}
          />

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(outputText);
                notifyToast('Copied to clipboard');
              }}
              className={`px-3 py-1.5 rounded-lg border text-xs font-mono flex items-center gap-1.5 ${
                isLight ? 'bg-[#FFFDF7] border-[#D8C9AB]' : 'bg-[#0B0D12] border-[#222838]'
              }`}
            >
              <Clipboard className="w-3.5 h-3.5" />
              <span>Copy</span>
            </button>
            <button
              type="button"
              onClick={saveOutputToDesktop}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold flex items-center gap-1.5 ${
                isLight ? 'bg-[#0F766E] text-white' : 'bg-[#1CC8FF] text-[#0B0D12]'
              }`}
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save to Desktop</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
