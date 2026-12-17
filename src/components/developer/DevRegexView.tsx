import React, { useState, useMemo } from 'react';
import { Copy } from 'lucide-react';
import { SplitWorkspace } from '../common/SplitWorkspace';
import { notifyToast } from '../common/Toast';

interface DevRegexViewProps {
  onBack: () => void;
  theme?: 'dark' | 'light';
}

const INDIAN_PRESETS = [
  {
    id: 'pan',
    label: 'PAN Card',
    pattern: '[A-Z]{5}[0-9]{4}[A-Z]',
    sample: 'Valid: ABCDE1234F, BNZAA2318J\nInvalid: 12345ABCDE'
  },
  {
    id: 'aadhaar',
    label: 'Aadhaar (12-digit)',
    pattern: '\\b[2-9]{1}[0-9]{3}\\s?[0-9]{4}\\s?[0-9]{4}\\b',
    sample: 'Aadhaar: 4821 9034 1122 and 234567890123\nSkip: 0123 4567 8901'
  },
  {
    id: 'mobile',
    label: 'Indian Mobile (+91)',
    pattern: '(?:\\+91[\\s-]?)?[6-9]\\d{9}\\b',
    sample: 'Call +91 9876543210 or 8800112233\nLandline: 011-2345678'
  },
  {
    id: 'gstin',
    label: 'GSTIN',
    pattern: '\\d{2}[A-Z]{5}\\d{4}[A-Z]{1}[A-Z\\d]{1}Z[A-Z\\d]{1}',
    sample: 'Company GST: 29ABCDE1234F1Z5 and 07BNZAA2318J2ZA'
  },
  {
    id: 'ifsc',
    label: 'IFSC Code',
    pattern: '[A-Z]{4}0[A-Z0-9]{6}',
    sample: 'Bank IFSC: SBIN0001234, HDFC0004321, ICIC0000192'
  },
  {
    id: 'upi',
    label: 'UPI ID',
    pattern: '[a-zA-Z0-9.\\-_]{2,256}@[a-zA-Z]{2,64}',
    sample: 'Pay to: himanshu@okicici or startup.pay@ybl'
  }
];

export const DevRegexView: React.FC<DevRegexViewProps> = ({
  onBack,
  theme = 'dark'
}) => {
  const isLight = theme === 'light';
  const [pattern, setPattern] = useState(INDIAN_PRESETS[0].pattern);
  const [flags, setFlags] = useState('g');
  const [testText, setTestText] = useState(INDIAN_PRESETS[0].sample);

  const { matches, error, highlighted } = useMemo(() => {
    if (!pattern) return { matches: [] as string[], error: null, highlighted: testText };
    try {
      const safeFlags = flags.includes('g') ? flags : `${flags}g`;
      const rx = new RegExp(pattern, safeFlags);
      const found: string[] = [];
      const nodes: React.ReactNode[] = [];
      let lastIdx = 0;
      let match: RegExpExecArray | null;
      let guard = 0;

      while ((match = rx.exec(testText)) !== null && guard < 200) {
        guard++;
        if (match[0].length === 0) {
          rx.lastIndex++;
          continue;
        }
        if (match.index > lastIdx) {
          nodes.push(testText.slice(lastIdx, match.index));
        }
        found.push(match[0]);
        nodes.push(
          <mark
            key={`${match.index}-${guard}`}
            className="px-1 rounded bg-[#1CC8FF]/25 text-[#1CC8FF] border border-[#1CC8FF]/40"
          >
            {match[0]}
          </mark>
        );
        lastIdx = match.index + match[0].length;
      }

      if (lastIdx < testText.length) {
        nodes.push(testText.slice(lastIdx));
      }

      return { matches: found, error: null, highlighted: nodes };
    } catch (err: any) {
      return { matches: [], error: err?.message || 'Invalid Regular Expression', highlighted: testText };
    }
  }, [pattern, flags, testText]);

  return (
    <SplitWorkspace
      title="Regex Tester (Indian Presets)"
      subtitle="Test patterns against PAN, Aadhaar, GSTIN, IFSC, UPI ID, and mobile numbers offline."
      badge="Dev Utility"
      onBack={onBack}
      theme={theme}
      presets={
        <div className="flex flex-wrap items-center gap-2">
          {INDIAN_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setPattern(p.pattern);
                setTestText(p.sample);
              }}
              className={`px-3 py-1.5 rounded-xl border text-xs font-mono transition-all ${
                pattern === p.pattern
                  ? isLight
                    ? 'bg-[#0284C7]/12 border-[#0284C7] text-[#0284C7] font-semibold'
                    : 'bg-[#1CC8FF]/15 border-[#1CC8FF] text-[#1CC8FF] font-semibold'
                  : isLight
                  ? 'bg-white border-[#CBD5E1] text-[#475569]'
                  : 'bg-[#131722] border-[#222838] text-[#9AA4B2]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      }
      leftPane={
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <div className="sm:col-span-3 space-y-1">
              <label className="text-[11px] font-mono uppercase text-[#9AA4B2]">Pattern</label>
              <input
                type="text"
                value={pattern}
                onChange={(e) => setPattern(e.target.value)}
                className={`w-full px-3 py-2 rounded-xl border font-mono text-xs focus:outline-hidden focus:border-[#1CC8FF] ${
                  isLight ? 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0B0D12]' : 'bg-[#0B0D12] border-[#222838] text-[#1CC8FF]'
                }`}
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-mono uppercase text-[#9AA4B2]">Flags</label>
              <input
                type="text"
                value={flags}
                onChange={(e) => setFlags(e.target.value.replace(/[^gimsuy]/g, ''))}
                placeholder="g"
                className={`w-full px-3 py-2 rounded-xl border font-mono text-xs focus:outline-hidden focus:border-[#1CC8FF] ${
                  isLight ? 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0B0D12]' : 'bg-[#0B0D12] border-[#222838] text-[#F4F7FA]'
                }`}
              />
            </div>
          </div>

          {error && (
            <div className="p-2.5 rounded-xl border border-[#E51A24]/40 bg-[#E51A24]/10 text-xs font-mono text-[#FF6B73]">
              {error}
            </div>
          )}

          <div className="space-y-1">
            <label className="text-[11px] font-mono uppercase text-[#9AA4B2]">Test String</label>
            <textarea
              value={testText}
              onChange={(e) => setTestText(e.target.value)}
              rows={9}
              className={`w-full p-3 rounded-xl border font-mono text-xs leading-relaxed focus:outline-hidden focus:border-[#1CC8FF] ${
                isLight ? 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0B0D12]' : 'bg-[#0B0D12] border-[#222838] text-[#F4F7FA]'
              }`}
            />
          </div>
        </div>
      }
      rightPane={
        <div className="space-y-3 flex flex-col h-full">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className={`font-semibold ${isLight ? 'text-[#0284C7]' : 'text-[#1CC8FF]'}`}>
              {matches.length} Match{matches.length === 1 ? '' : 'es'} Found
            </span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(`/${pattern}/${flags}`);
                notifyToast('Regex pattern copied');
              }}
              className="px-3.5 py-1.5 rounded-lg bg-[#1CC8FF] hover:bg-[#00B4EE] text-[#0B0D12] font-semibold text-xs font-mono flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copy Regex</span>
            </button>
          </div>

          <div
            className={`p-3 rounded-xl border font-mono text-xs leading-relaxed whitespace-pre-wrap min-h-[160px] ${
              isLight ? 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0B0D12]' : 'bg-[#0B0D12] border-[#222838] text-[#F4F7FA]'
            }`}
          >
            {highlighted}
          </div>

          {matches.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[10px] font-mono uppercase text-[#9AA4B2]">Matched Tokens</div>
              <div className="flex flex-wrap gap-1.5">
                {matches.map((m, idx) => (
                  <span
                    key={idx}
                    className={`px-2 py-0.5 rounded border text-xs font-mono ${
                      isLight
                        ? 'bg-[#0284C7]/10 text-[#0284C7] border-[#0284C7]/30'
                        : 'bg-[#1CC8FF]/15 text-[#1CC8FF] border-[#1CC8FF]/30'
                    }`}
                  >
                    {m}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      }
    />
  );
};
