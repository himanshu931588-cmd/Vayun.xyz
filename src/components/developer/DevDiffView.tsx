import React, { useState, useMemo } from 'react';
import { ArrowLeftRight, Copy, Sparkles } from 'lucide-react';
import { SplitWorkspace } from '../common/SplitWorkspace';
import { notifyToast } from '../common/Toast';

interface DevDiffViewProps {
  onBack: () => void;
  theme?: 'dark' | 'light';
}

interface DiffLine {
  type: 'equal' | 'add' | 'remove';
  text: string;
  leftLine?: number;
  rightLine?: number;
}

function computeLineDiff(aText: string, bText: string): DiffLine[] {
  const a = aText.split('\n');
  const b = bText.split('\n');
  const m = a.length;
  const n = b.length;

  // LCS matrix for accurate line-by-line comparison
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      out.push({ type: 'equal', text: a[i], leftLine: i + 1, rightLine: j + 1 });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push({ type: 'remove', text: a[i], leftLine: i + 1 });
      i++;
    } else {
      out.push({ type: 'add', text: b[j], rightLine: j + 1 });
      j++;
    }
  }
  while (i < m) {
    out.push({ type: 'remove', text: a[i], leftLine: i + 1 });
    i++;
  }
  while (j < n) {
    out.push({ type: 'add', text: b[j], rightLine: j + 1 });
    j++;
  }
  return out;
}

const SAMPLE_LEFT = `{
  "app": "vayun.xyz_",
  "mode": "cloud",
  "maxKb": 500,
  "logging": true
}`;

const SAMPLE_RIGHT = `{
  "app": "vayun.xyz_",
  "mode": "offline-ram",
  "maxKb": 50,
  "zeroUpload": true
}`;

export const DevDiffView: React.FC<DevDiffViewProps> = ({
  onBack,
  theme = 'dark'
}) => {
  const isLight = theme === 'light';
  const [leftText, setLeftText] = useState(SAMPLE_LEFT);
  const [rightText, setRightText] = useState(SAMPLE_RIGHT);

  const diff = useMemo(() => computeLineDiff(leftText, rightText), [leftText, rightText]);
  const addedCount = diff.filter((d) => d.type === 'add').length;
  const removedCount = diff.filter((d) => d.type === 'remove').length;

  const handleCopyDiff = () => {
    const patch = diff
      .map((d) => `${d.type === 'add' ? '+' : d.type === 'remove' ? '-' : ' '} ${d.text}`)
      .join('\n');
    navigator.clipboard.writeText(patch);
    notifyToast('Unified diff copied');
  };

  return (
    <SplitWorkspace
      title="Side-by-Side Diff Checker"
      subtitle="Compare configs, code blocks, or API responses line-by-line completely offline."
      badge="Dev Utility"
      onBack={onBack}
      theme={theme}
      presets={
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <div className="flex items-center gap-2">
            <span className={`px-2.5 py-1 rounded-lg border ${
              isLight ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
            }`}>
              +{addedCount} added
            </span>
            <span className={`px-2.5 py-1 rounded-lg border ${
              isLight ? 'bg-red-50 text-red-700 border-red-200' : 'bg-[#E51A24]/15 text-[#FF6B73] border-[#E51A24]/30'
            }`}>
              -{removedCount} removed
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setLeftText(rightText);
                setRightText(leftText);
              }}
              className={`px-3 py-1.5 rounded-xl border flex items-center gap-1.5 ${
                isLight ? 'bg-white border-[#CBD5E1] text-[#0F172A] hover:border-[#0284C7]' : 'border-[#222838] hover:border-[#1CC8FF]'
              }`}
            >
              <ArrowLeftRight className={`w-3.5 h-3.5 ${isLight ? 'text-[#0284C7]' : 'text-[#1CC8FF]'}`} />
              <span>Swap Inputs</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setLeftText(SAMPLE_LEFT);
                setRightText(SAMPLE_RIGHT);
              }}
              className={`px-3 py-1.5 rounded-xl border flex items-center gap-1.5 ${
                isLight ? 'bg-white border-[#CBD5E1] text-[#0284C7] hover:border-[#0284C7]' : 'border-[#222838] text-[#1CC8FF] hover:border-[#1CC8FF]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Sample</span>
            </button>
          </div>
        </div>
      }
      leftPane={
        <div className="space-y-3">
          <div className="space-y-1.5">
            <label className="text-[11px] font-mono uppercase text-[#FF6B73] font-semibold block">
              Original Text (A)
            </label>
            <textarea
              value={leftText}
              onChange={(e) => setLeftText(e.target.value)}
              rows={7}
              spellCheck={false}
              className={`w-full p-3 rounded-xl border font-mono text-xs leading-relaxed focus:outline-hidden focus:border-[#1CC8FF] ${
                isLight ? 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0B0D12]' : 'bg-[#0B0D12] border-[#222838] text-[#F4F7FA]'
              }`}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-mono uppercase text-[#1CC8FF] font-semibold block">
              Modified Text (B)
            </label>
            <textarea
              value={rightText}
              onChange={(e) => setRightText(e.target.value)}
              rows={7}
              spellCheck={false}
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
            <span className="text-[#9AA4B2]">Color-Coded Diff Output</span>
            <button
              type="button"
              onClick={handleCopyDiff}
              className="px-3.5 py-1.5 rounded-lg bg-[#1CC8FF] hover:bg-[#00B4EE] text-[#0B0D12] font-semibold text-xs font-mono flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copy Diff</span>
            </button>
          </div>

          <div
            className={`flex-1 min-h-[280px] rounded-xl border overflow-auto p-2 font-mono text-xs space-y-0.5 ${
              isLight ? 'bg-[#F8FAFC] border-[#E2E8F0]' : 'bg-[#0B0D12] border-[#222838]'
            }`}
          >
            {diff.map((line, idx) => (
              <div
                key={idx}
                className={`px-2.5 py-1 rounded flex items-start gap-2.5 ${
                  line.type === 'add'
                    ? isLight ? 'bg-emerald-50 text-emerald-800' : 'bg-emerald-500/15 text-emerald-300'
                    : line.type === 'remove'
                    ? isLight ? 'bg-red-50 text-red-700' : 'bg-[#E51A24]/15 text-[#FF6B73]'
                    : isLight
                    ? 'text-[#334155]'
                    : 'text-[#9AA4B2]'
                }`}
              >
                <span className="w-8 shrink-0 text-[10px] opacity-60 select-none text-right">
                  {line.leftLine ?? line.rightLine ?? ''}
                </span>
                <span className="w-3 shrink-0 font-bold select-none">
                  {line.type === 'add' ? '+' : line.type === 'remove' ? '-' : ' '}
                </span>
                <span className="whitespace-pre-wrap break-all">{line.text || ' '}</span>
              </div>
            ))}
          </div>
        </div>
      }
    />
  );
};
