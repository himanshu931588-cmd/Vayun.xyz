import React from 'react';
import { ArrowLeft } from 'lucide-react';

interface SplitWorkspaceProps {
  title: string;
  subtitle: string;
  badge: string;
  onBack: () => void;
  theme?: 'dark' | 'light';
  presets?: React.ReactNode;
  leftPane: React.ReactNode;
  rightPane: React.ReactNode;
  headerRight?: React.ReactNode;
}

export const SplitWorkspace: React.FC<SplitWorkspaceProps> = ({
  title,
  subtitle,
  badge,
  onBack,
  theme = 'dark',
  presets,
  leftPane,
  rightPane,
  headerRight
}) => {
  const isLight = theme === 'light';

  return (
    <div className="max-w-7xl mx-auto px-3.5 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-5 animate-fade-in">
      {/* Top Breadcrumb & Title */}
      <div
        className={`pb-4 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          isLight ? 'border-[#E2E8F0]' : 'border-[#222838]'
        }`}
      >
        <div className="flex items-start sm:items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className={`p-2 rounded-xl border transition-all duration-150 shrink-0 ${
              isLight
                ? 'bg-white border-[#CBD5E1] text-[#0F172A] hover:border-[#0284C7]'
                : 'bg-[#131722] border-[#222838] text-[#F4F7FA] hover:border-[#1CC8FF]'
            }`}
            title="Back to Bento Home"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className={`font-display text-xl sm:text-2xl font-bold tracking-tight ${isLight ? 'text-[#0F172A]' : 'text-[#F4F7FA]'}`}>
                {title}
              </h1>
              <span
                className={`px-2.5 py-0.5 rounded-md text-[11px] font-mono font-semibold uppercase tracking-wider border ${
                  isLight
                    ? 'bg-[#0284C7]/10 border-[#0284C7]/35 text-[#0369A1]'
                    : 'bg-[#1CC8FF]/10 border-[#1CC8FF]/30 text-[#1CC8FF]'
                }`}
              >
                {badge}
              </span>
            </div>
            <p className={`text-sm mt-1 ${isLight ? 'text-[#64748B]' : 'text-[#9AA4B2]'}`}>
              {subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {headerRight}
          <span
            className={`px-2.5 py-1 rounded-lg border text-[10px] font-mono flex items-center gap-1.5 ${
              isLight
                ? 'bg-white border-[#E2E8F0] text-[#475569]'
                : 'bg-[#131722] border-[#222838] text-[#9AA4B2]'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#E51A24]" />
            <span>100% LOCAL • ZERO UPLOAD</span>
          </span>
        </div>
      </div>

      {/* Optional Preset Strip */}
      {presets && <div>{presets}</div>}

      {/* Consistent 2-Column Split-Pane Standard */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 items-stretch">
        <div
          className={`p-4 sm:p-5 rounded-2xl border flex flex-col justify-between space-y-4 ${
            isLight
              ? 'bg-white border-[#E2E8F0] shadow-xs'
              : 'bg-[#131722] border-[#222838]'
          }`}
        >
          {leftPane}
        </div>

        <div
          className={`p-4 sm:p-5 rounded-2xl border flex flex-col justify-between space-y-4 ${
            isLight
              ? 'bg-white border-[#E2E8F0] shadow-xs'
              : 'bg-[#131722] border-[#222838]'
          }`}
        >
          {rightPane}
        </div>
      </div>
    </div>
  );
};
