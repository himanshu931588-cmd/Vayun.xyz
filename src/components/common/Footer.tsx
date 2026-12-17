import React from 'react';
import { ToolId } from '../../types';
import { BrandLockup } from './BrandLockup';
import {
  Camera,
  FileText,
  Terminal,
  ArrowLeftRight,
  Coffee,
  LifeBuoy,
  Bot,
  Download,
} from 'lucide-react';

interface FooterProps {
  onSelectTool: (id: ToolId) => void;
  onOpenSecurityAuditor?: () => void;
  onOpenShortcuts?: () => void;
  onOpenOwnerConsole?: () => void;
  onOpenSupport?: () => void;
  onOpenExtension?: () => void;
  onOpenHelpdesk?: () => void;
  onOpenChatbot?: () => void;
  theme?: 'dark' | 'light';
}

export const Footer: React.FC<FooterProps> = ({
  onSelectTool,
  onOpenSecurityAuditor,
  onOpenShortcuts,
  onOpenOwnerConsole,
  onOpenSupport,
  onOpenExtension,
  onOpenHelpdesk,
  onOpenChatbot,
  theme = 'dark',
}) => {
  const isLight = theme === 'light';
  const headingClass = `font-mono text-xs uppercase tracking-wider mb-3 flex items-center gap-1.5 font-semibold ${
    isLight ? 'text-[#0F172A]' : 'text-[#F4F7FA]'
  }`;
  const linkClass = `text-[13px] transition-colors duration-150 flex items-center gap-1.5 ${
    isLight ? 'text-[#475569] hover:text-[#0284C7]' : 'text-[#9AA4B2] hover:text-[#1CC8FF]'
  }`;
  const accentLinkClass = `text-[13px] transition-colors duration-150 flex items-center gap-1.5 font-medium ${
    isLight ? 'text-[#0284C7] hover:text-[#0369A1]' : 'text-[#1CC8FF] hover:text-[#6EE7FF]'
  }`;

  return (
    <footer
      className={`mt-10 sm:mt-16 border-t text-xs transition-colors ${
        isLight
          ? 'bg-[#FFFFFF] border-[#E2E8F0] text-[#475569]'
          : 'bg-[#0B0D12] border-[#222838] text-[#9AA4B2]'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-6 sm:gap-8">
          <div className="col-span-2 sm:col-span-3 md:col-span-2 space-y-3">
            <BrandLockup theme={theme} large />
            <p className={`text-[13px] leading-relaxed max-w-sm ${isLight ? 'text-[#64748B]' : 'text-[#9AA4B2]'}`}>
              100% offline privacy utility suite for Indian students, developers, and corporate teams. Everything executes locally in browser RAM — zero uploads, zero login, zero ads.
            </p>

            {/* Quick Action Buttons */}
            <div className="pt-1 flex flex-wrap items-center gap-2">
              {onOpenSupport && (
                <button
                  onClick={onOpenSupport}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-mono transition-colors duration-150 ${
                    isLight
                      ? 'border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#1CC8FF] text-[#0F172A]'
                      : 'border-[#222838] bg-[#131722] hover:border-[#1CC8FF]/60 text-[#F4F7FA]'
                  }`}
                >
                  <Coffee className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                  <span>Buy Me a Coffee</span>
                </button>
              )}

              {onOpenExtension && (
                <button
                  onClick={onOpenExtension}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-mono transition-colors duration-150 ${
                    isLight
                      ? 'border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#1CC8FF] text-[#0F172A]'
                      : 'border-[#222838] bg-[#131722] hover:border-[#1CC8FF]/60 text-[#F4F7FA]'
                  }`}
                >
                  <Download className="w-3.5 h-3.5 shrink-0 text-[#1CC8FF]" />
                  <span>Install App</span>
                </button>
              )}

              {onOpenHelpdesk && (
                <button
                  onClick={onOpenHelpdesk}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-mono transition-colors duration-150 ${
                    isLight
                      ? 'border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#1CC8FF] text-[#0F172A]'
                      : 'border-[#222838] bg-[#131722] hover:border-[#1CC8FF]/60 text-[#F4F7FA]'
                  }`}
                >
                  <LifeBuoy className="w-3.5 h-3.5 shrink-0 opacity-75" />
                  <span>FAQ</span>
                </button>
              )}
            </div>
          </div>

          {/* Computer Vision & Desktop Studio */}
          <div>
            <h4 className={headingClass}>
              <Camera className="w-3.5 h-3.5 text-[#1CC8FF] shrink-0" />
              Vision & Desktop
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <button onClick={() => onSelectTool('vayun-skydive')} className={accentLinkClass}>
                  Skydive (Win / macOS)
                </button>
              </li>
              <li>
                <button onClick={() => onSelectTool('cv-scanner')} className={linkClass}>
                  Document Scanner
                </button>
              </li>
              <li>
                <button onClick={() => onSelectTool('cv-ocr')} className={linkClass}>
                  Offline OCR (EN/HI)
                </button>
              </li>
              <li>
                <button onClick={() => onSelectTool('cv-face-crop')} className={linkClass}>
                  Face-Crop Photo
                </button>
              </li>
              <li>
                <button onClick={() => onSelectTool('cv-redactor')} className={linkClass}>
                  Sensitive-Info Redactor
                </button>
              </li>
              <li>
                <button onClick={() => onSelectTool('cv-posture')} className={linkClass}>
                  Webcam Posture Coach
                </button>
              </li>
            </ul>
          </div>

          {/* PDF & Exam Toolkit */}
          <div>
            <h4 className={headingClass}>
              <FileText className="w-3.5 h-3.5 text-[#1CC8FF] shrink-0" />
              PDF & Exams
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <button onClick={() => onSelectTool('mb-to-kb')} className={accentLinkClass}>
                  Exam Photo & MB→KB
                </button>
              </li>
              <li>
                <button onClick={() => onSelectTool('compress-pdf')} className={linkClass}>
                  Compress PDF
                </button>
              </li>
              <li>
                <button onClick={() => onSelectTool('merge-pdf')} className={linkClass}>
                  Merge PDF
                </button>
              </li>
              <li>
                <button onClick={() => onSelectTool('split-pdf')} className={linkClass}>
                  Split PDF
                </button>
              </li>
              <li>
                <button onClick={() => onSelectTool('image-to-pdf')} className={linkClass}>
                  Notes-to-PDF
                </button>
              </li>
              <li>
                <button onClick={() => onSelectTool('resume-builder')} className={linkClass}>
                  Resume Builder
                </button>
              </li>
            </ul>
          </div>

          {/* Dev & Office Utility */}
          <div>
            <h4 className={headingClass}>
              <Terminal className="w-3.5 h-3.5 text-[#1CC8FF] shrink-0" />
              Dev & Data
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <button onClick={() => onSelectTool('dev-formatter')} className={linkClass}>
                  JSON / SQL / XML
                </button>
              </li>
              <li>
                <button onClick={() => onSelectTool('dev-diff')} className={linkClass}>
                  Diff Checker
                </button>
              </li>
              <li>
                <button onClick={() => onSelectTool('dev-regex')} className={linkClass}>
                  Indian Regex Tester
                </button>
              </li>
              <li>
                <button onClick={() => onSelectTool('clean-csv')} className={linkClass}>
                  CSV / Excel Cleaner
                </button>
              </li>
              <li>
                <button onClick={() => onSelectTool('table-converter')} className={linkClass}>
                  Table Converter
                </button>
              </li>
              <li>
                <button onClick={() => onSelectTool('invoice-maker')} className={linkClass}>
                  GST Invoice Maker
                </button>
              </li>
            </ul>
          </div>

          {/* Vayun Convert Hub */}
          <div>
            <h4 className={headingClass}>
              <ArrowLeftRight className="w-3.5 h-3.5 text-[#1CC8FF] shrink-0" />
              More Suites
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <button onClick={() => onSelectTool('vayun-convert')} className={accentLinkClass}>
                  Convert Hub (13)
                </button>
              </li>
              <li>
                <button onClick={() => onSelectTool('data-analytics')} className={linkClass}>
                  Data Insights & PPT
                </button>
              </li>
              <li>
                <button onClick={() => onSelectTool('vayun-flow')} className={linkClass}>
                  Vayun Flow
                </button>
              </li>
              <li>
                <button onClick={() => onSelectTool('jwt-decoder')} className={linkClass}>
                  JWT Decoder
                </button>
              </li>
              <li>
                <button onClick={() => onSelectTool('unix-timestamp')} className={linkClass}>
                  Unix to IST / UTC
                </button>
              </li>
              <li>
                <button onClick={() => onSelectTool('number-to-words-inr')} className={linkClass}>
                  INR Lakh / Crore
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div
          className={`mt-8 sm:mt-10 pt-5 border-t flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-center sm:text-left ${
            isLight ? 'border-[#E2E8F0] text-[#64748B]' : 'border-[#222838] text-[#9AA4B2]'
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-[#E51A24]" />
            <span>© {new Date().getFullYear()} vayun.xyz_ • 100% Local / Offline in RAM</span>
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-x-4 gap-y-2">
            {onOpenChatbot && (
              <button
                onClick={onOpenChatbot}
                className="hover:underline flex items-center gap-1 hover:text-[#1CC8FF]"
              >
                <Bot className="w-3 h-3 opacity-75 shrink-0" />
                <span>Ask Vayun AI</span>
              </button>
            )}
            {onOpenSecurityAuditor && (
              <button onClick={onOpenSecurityAuditor} className="hover:underline hover:text-[#1CC8FF]">
                RAM Security Audit
              </button>
            )}
            {onOpenShortcuts && (
              <button onClick={onOpenShortcuts} className="hover:underline hover:text-[#1CC8FF]">
                Shortcuts (?)
              </button>
            )}
            {onOpenOwnerConsole && (
              <button onClick={onOpenOwnerConsole} className="hover:underline opacity-70 hover:opacity-100">
                Owner Logs
              </button>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
};
