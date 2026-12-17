import React, { useState, useEffect } from 'react';
import { Copy, Download, Sparkles, Minimize2, Maximize2 } from 'lucide-react';
import { SplitWorkspace } from '../common/SplitWorkspace';
import { notifyToast } from '../common/Toast';

interface DevFormatterViewProps {
  onBack: () => void;
  theme?: 'dark' | 'light';
  initialText?: string;
}

type FormatLang = 'json' | 'sql' | 'xml';

const SAMPLES: Record<FormatLang, string> = {
  json: '{"service":"vayun-offline","tier":"student","limits":{"maxKb":50,"zeroUpload":true},"exams":["UPSC","SSC","JEE","GATE"]}',
  sql: 'select u.id, u.full_name, e.exam_code, count(d.id) as docs from students u inner join exams e on e.student_id = u.id left join documents d on d.exam_id = e.id where u.active = 1 group by u.id, u.full_name, e.exam_code order by docs desc limit 25;',
  xml: '<application><candidate name="Priya Sharma" exam="UPSC_CSE"/><photo maxKb="300" minKb="20" format="JPG"/><signature maxKb="300" minKb="20"/></application>'
};

function formatSql(sql: string, minify: boolean): string {
  const clean = sql.replace(/\s+/g, ' ').trim();
  if (minify) return clean;

  const keywords = [
    'SELECT', 'FROM', 'WHERE', 'INNER JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'FULL JOIN',
    'JOIN', 'ON', 'GROUP BY', 'ORDER BY', 'HAVING', 'LIMIT', 'OFFSET', 'INSERT INTO',
    'VALUES', 'UPDATE', 'SET', 'DELETE FROM', 'AND', 'OR'
  ];

  let out = clean;
  for (const kw of keywords) {
    const rx = new RegExp(`\\b${kw}\\b`, 'gi');
    out = out.replace(rx, (m) => `\n${m.toUpperCase()}`);
  }
  return out
    .replace(/\nSELECT/gi, 'SELECT')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => (/^(AND|OR|ON)\b/.test(line) ? `  ${line}` : line))
    .join('\n');
}

function formatXml(xml: string, minify: boolean, indentSize: number): string {
  const cleaned = xml.replace(/>\s+</g, '><').trim();
  if (minify) return cleaned;

  const padStr = ' '.repeat(indentSize);
  const tokens = cleaned.replace(/(>)(<)(\/*)/g, '$1\n$2$3').split('\n');
  let indent = 0;
  const lines: string[] = [];

  for (const token of tokens) {
    const trimmed = token.trim();
    if (!trimmed) continue;
    if (/^<\/\w/.test(trimmed)) {
      indent = Math.max(0, indent - 1);
    }
    lines.push(`${padStr.repeat(indent)}${trimmed}`);
    if (/^<[^!?/][^>]*[^/]>$/.test(trimmed) && !/<\/[^>]+>$/.test(trimmed)) {
      indent++;
    }
  }
  return lines.join('\n');
}

export const DevFormatterView: React.FC<DevFormatterViewProps> = ({
  onBack,
  theme = 'dark',
  initialText
}) => {
  const isLight = theme === 'light';
  const [lang, setLang] = useState<FormatLang>('json');
  const [input, setInput] = useState<string>(initialText || SAMPLES.json);
  const [output, setOutput] = useState<string>('');
  const [indent, setIndent] = useState<2 | 4>(2);
  const [isMinified, setIsMinified] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialText) {
      const t = initialText.trim();
      if (t.startsWith('<')) setLang('xml');
      else if (/^(select|insert|update|delete|with)\b/i.test(t)) setLang('sql');
      else setLang('json');
      setInput(initialText);
    }
  }, [initialText]);

  useEffect(() => {
    const trimmed = input.trim();
    if (!trimmed) {
      setOutput('');
      setError(null);
      return;
    }

    setError(null);
    if (lang === 'json') {
      try {
        const parsed = JSON.parse(trimmed);
        setOutput(isMinified ? JSON.stringify(parsed) : JSON.stringify(parsed, null, indent));
      } catch (err: any) {
        setError(`JSON Syntax Error: ${err?.message || 'Invalid JSON'}`);
        setOutput('');
      }
    } else if (lang === 'sql') {
      setOutput(formatSql(trimmed, isMinified));
    } else {
      setOutput(formatXml(trimmed, isMinified, indent));
    }
  }, [input, lang, indent, isMinified]);

  const handleCopy = () => {
    if (!output) return;
    navigator.clipboard.writeText(output);
    notifyToast(`Formatted ${lang.toUpperCase()} copied`);
  };

  const handleDownload = () => {
    if (!output) return;
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vayun_formatted.${lang}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notifyToast(`Downloaded .${lang} file`);
  };

  return (
    <SplitWorkspace
      title="JSON / SQL / XML Formatter"
      subtitle="Validate, beautify, or minify structured payloads and queries in local RAM."
      badge="Dev Utility"
      onBack={onBack}
      theme={theme}
      presets={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {(['json', 'sql', 'xml'] as FormatLang[]).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => {
                  setLang(l);
                  setInput(SAMPLES[l]);
                }}
                className={`px-3 py-1.5 rounded-xl border text-xs font-mono uppercase transition-all ${
                  lang === l
                    ? isLight
                      ? 'bg-[#0284C7]/12 border-[#0284C7] text-[#0284C7] font-semibold'
                      : 'bg-[#1CC8FF]/15 border-[#1CC8FF] text-[#1CC8FF] font-semibold'
                    : isLight
                    ? 'bg-white border-[#CBD5E1] text-[#475569]'
                    : 'bg-[#131722] border-[#222838] text-[#9AA4B2]'
                }`}
              >
                {l} Format
              </button>
            ))}

            <button
              type="button"
              onClick={() => setIsMinified((m) => !m)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-mono flex items-center gap-1.5 transition-all ${
                isMinified
                  ? isLight
                    ? 'bg-[#0284C7] text-white border-[#0284C7] font-semibold'
                    : 'bg-[#1CC8FF] text-[#0B0D12] border-[#1CC8FF] font-semibold'
                  : isLight
                  ? 'bg-white border-[#CBD5E1] text-[#475569] hover:border-[#0284C7]'
                  : 'border-[#222838] text-[#9AA4B2] hover:border-[#1CC8FF]'
              }`}
            >
              {isMinified ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
              <span>{isMinified ? 'Beautify' : 'Minify'}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 text-xs font-mono">
            <span className="text-[#9AA4B2]">Indent:</span>
            {([2, 4] as const).map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => {
                  setIndent(sp);
                  setIsMinified(false);
                }}
                className={`px-2 py-1 rounded-lg border ${
                  indent === sp && !isMinified
                    ? isLight
                      ? 'border-[#0284C7] text-[#0284C7] bg-[#0284C7]/10'
                      : 'border-[#1CC8FF] text-[#1CC8FF]'
                    : isLight
                    ? 'bg-white border-[#CBD5E1] text-[#475569]'
                    : 'border-[#222838] text-[#9AA4B2]'
                }`}
              >
                {sp}sp
              </button>
            ))}
          </div>
        </div>
      }
      leftPane={
        <div className="space-y-3 flex flex-col h-full">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-[#9AA4B2] uppercase">Raw {lang} Input</span>
            <button
              type="button"
              onClick={() => setInput(SAMPLES[lang])}
              className="text-[#1CC8FF] hover:underline flex items-center gap-1"
            >
              <Sparkles className="w-3 h-3" />
              <span>Load Sample</span>
            </button>
          </div>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={14}
            spellCheck={false}
            placeholder={`Paste raw ${lang.toUpperCase()} here...`}
            className={`w-full flex-1 min-h-[260px] p-3 rounded-xl border font-mono text-xs leading-relaxed focus:outline-hidden focus:border-[#1CC8FF] ${
              isLight ? 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0B0D12]' : 'bg-[#0B0D12] border-[#222838] text-[#F4F7FA]'
            }`}
          />
        </div>
      }
      rightPane={
        <div className="space-y-3 flex flex-col h-full">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-[#9AA4B2]">
              {output ? `${output.split('\n').length} lines • ${output.length} chars` : 'Output'}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownload}
                disabled={!output}
                className={`px-3 py-1.5 rounded-lg border text-xs font-mono flex items-center gap-1.5 disabled:opacity-40 ${
                  isLight
                    ? 'bg-white border-[#CBD5E1] text-[#0F172A] hover:border-[#0284C7]'
                    : 'border-[#222838] hover:border-[#1CC8FF]'
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </button>
              <button
                type="button"
                onClick={handleCopy}
                disabled={!output}
                className="px-3.5 py-1.5 rounded-lg bg-[#1CC8FF] hover:bg-[#00B4EE] text-[#0B0D12] font-semibold text-xs font-mono flex items-center gap-1.5 disabled:opacity-40"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </button>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl border border-[#E51A24]/40 bg-[#E51A24]/10 text-xs font-mono text-[#FF6B73]">
              {error}
            </div>
          )}

          <textarea
            readOnly
            value={output}
            rows={14}
            spellCheck={false}
            placeholder="Formatted output appears here..."
            className={`w-full flex-1 min-h-[260px] p-3 rounded-xl border font-mono text-xs leading-relaxed focus:outline-hidden ${
              isLight ? 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0B0D12]' : 'bg-[#0B0D12] border-[#222838] text-[#1CC8FF]'
            }`}
          />
        </div>
      }
    />
  );
};
