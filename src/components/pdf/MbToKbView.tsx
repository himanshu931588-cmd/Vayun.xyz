import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  Upload,
  Download,
  RefreshCw,
  Check,
  FileDown,
  Trash2,
  Sliders,
  Sparkles,
  ArrowLeftRight
} from 'lucide-react';
import {
  compressImageToTargetKb,
  formatFileBytes,
  OutputImageFormat,
  DimensionPreset,
  ImageCompressionResult
} from '../../utils/kbCompressor';
import { convertImagesToPdf } from '../../utils/pdfEngines';
import { ToolId } from '../../types';

interface MbToKbViewProps {
  onBack: () => void;
  onNavigateToTool?: (id: ToolId) => void;
  theme?: 'dark' | 'light';
}

interface BatchItem {
  id: string;
  file: File;
  previewUrl: string;
  result?: ImageCompressionResult;
  isProcessing: boolean;
  error?: string;
}

const TARGET_PRESETS = [
  { kb: 10, label: '10 KB', hint: 'Signature' },
  { kb: 20, label: '20 KB', hint: 'Small ID' },
  { kb: 50, label: '50 KB', hint: 'Passport / Form' },
  { kb: 100, label: '100 KB', hint: 'Document Scan' },
  { kb: 200, label: '200 KB', hint: 'Portal Max' },
  { kb: 500, label: '500 KB', hint: 'Web Ready' }
];

export const MbToKbView: React.FC<MbToKbViewProps> = ({
  onBack,
  onNavigateToTool,
  theme = 'dark'
}) => {
  const isLight = theme === 'light';
  const [items, setItems] = useState<BatchItem[]>([]);
  const [targetKb, setTargetKb] = useState<number>(50);
  const [format, setFormat] = useState<OutputImageFormat>('image/jpeg');
  const [preset, setPreset] = useState<DimensionPreset>('auto');
  const [isBatchRunning, setIsBatchRunning] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const itemsRef = useRef<BatchItem[]>(items);
  itemsRef.current = items;

  useEffect(() => {
    return () => {
      itemsRef.current.forEach((item) => {
        URL.revokeObjectURL(item.previewUrl);
        if (item.result?.url) URL.revokeObjectURL(item.result.url);
      });
    };
  }, []);

  const addFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const validImages = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (validImages.length === 0) return;

    const newItems: BatchItem[] = validImages.map((file, idx) => ({
      id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      previewUrl: URL.createObjectURL(file),
      isProcessing: false
    }));

    setItems((prev) => [...prev, ...newItems]);
    // Immediately compress newly added files with current settings
    runCompressionForItems(newItems, targetKb, format, preset);
  };

  const runCompressionForItems = async (
    targetList: BatchItem[],
    kb: number,
    fmt: OutputImageFormat,
    dimPreset: DimensionPreset
  ) => {
    if (targetList.length === 0) return;
    setIsBatchRunning(true);
    const ids = new Set(targetList.map((i) => i.id));

    setItems((prev) =>
      prev.map((item) => (ids.has(item.id) ? { ...item, isProcessing: true, error: undefined } : item))
    );

    for (const entry of targetList) {
      try {
        const res = await compressImageToTargetKb(entry.file, {
          targetKb: Math.max(5, kb),
          format: fmt,
          preset: dimPreset
        });

        setItems((prev) =>
          prev.map((item) => {
            if (item.id !== entry.id) return item;
            if (item.result?.url) URL.revokeObjectURL(item.result.url);
            return { ...item, result: res, isProcessing: false };
          })
        );
      } catch (err: any) {
        setItems((prev) =>
          prev.map((item) =>
            item.id === entry.id
              ? { ...item, isProcessing: false, error: err?.message || 'Compression failed' }
              : item
          )
        );
      }
    }

    setIsBatchRunning(false);
  };

  const handleCompressAll = () => {
    runCompressionForItems(items, targetKb, format, preset);
  };

  const handleRemoveItem = (id: string) => {
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
        if (target.result?.url) URL.revokeObjectURL(target.result.url);
      }
      return prev.filter((i) => i.id !== id);
    });
  };

  const handleClearAll = () => {
    items.forEach((item) => {
      URL.revokeObjectURL(item.previewUrl);
      if (item.result?.url) URL.revokeObjectURL(item.result.url);
    });
    setItems([]);
  };

  const handleExportCompressedPdf = async () => {
    const readyFiles = items
      .filter((i) => i.result)
      .map((i) => new File([i.result!.blob], i.result!.fileName, { type: i.result!.format }));

    if (readyFiles.length === 0) return;
    setIsExportingPdf(true);
    try {
      const pdfBytes = await convertImagesToPdf(readyFiles, 'portrait', 20);
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `vayun_lowkb_${Math.round(blob.size / 1024)}kb.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('PDF export error:', err);
    } finally {
      setIsExportingPdf(false);
    }
  };

  const totalOriginal = items.reduce((sum, i) => sum + i.file.size, 0);
  const totalCompressed = items.reduce((sum, i) => sum + (i.result?.compressedSize ?? 0), 0);
  const allDone = items.length > 0 && items.every((i) => Boolean(i.result));
  const totalSavedPct =
    allDone && totalOriginal > 0
      ? Math.max(0, Math.round(((totalOriginal - totalCompressed) / totalOriginal) * 100))
      : 0;

  return (
    <div className="max-w-5xl mx-auto px-3.5 sm:px-6 py-5 sm:py-8 space-y-5 sm:space-y-6 animate-fade-in">
      {/* Top Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onBack}
          className={`flex items-center gap-1.5 text-xs font-mono transition-colors ${
            isLight ? 'text-[#3B5445] hover:text-[#0A2618]' : 'text-[#8AA898] hover:text-[#FAF7F2]'
          }`}
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to workstation</span>
        </button>

        <div className="flex items-center gap-2">
          {onNavigateToTool && (
            <button
              onClick={() => onNavigateToTool('data-size-converter')}
              className={`px-3 py-1.5 rounded-xl border text-xs font-mono flex items-center gap-1.5 transition-all ${
                isLight
                  ? 'border-[#E8E1D3] bg-[#FFFDF9] hover:bg-[#F5F0E6] text-[#0A2618]'
                  : 'border-[#123826] bg-[#0A2419] hover:bg-[#0E3223] text-[#A3C7B5]'
              }`}
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-emerald-500" />
              <span>MB ↔ KB Unit Calculator</span>
            </button>
          )}
          {items.length > 0 && (
            <button
              onClick={handleClearAll}
              className={`px-3 py-1.5 rounded-xl border text-xs font-mono transition-colors ${
                isLight
                  ? 'border-[#E8E1D3] bg-[#FFFDF9] hover:bg-[#F5F0E6] text-[#3B5445]'
                  : 'border-[#123826] bg-[#0A2419] hover:bg-[#0E3223] text-[#8AA898]'
              }`}
            >
              Clear All
            </button>
          )}
        </div>
      </div>

      {/* Header */}
      <div className={`space-y-2 pb-5 border-b ${isLight ? 'border-[#E8E1D3]' : 'border-[#123826]'}`}>
        <div className="flex flex-wrap items-center gap-2.5">
          <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-mono font-semibold uppercase tracking-wider border ${
            isLight ? 'border-[#DDD3C1] bg-[#EFE9DC] text-[#0A2618]' : 'border-[#194E36] bg-[#0D2E20] text-[#6EE7B7]'
          }`}>
            Low-KB Optimizer
          </span>
          <span className={`text-[11px] font-mono ${isLight ? 'text-[#3B5445]' : 'text-[#8AA898]'}`}>
            100% Client-Side RAM • Zero Server Uploads
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-serif font-bold tracking-tight text-[#0A2618] dark:text-[#FAF7F2]">
          MB to KB Compressor
        </h1>
        <p className={`text-xs sm:text-sm max-w-2xl leading-relaxed ${isLight ? 'text-[#3B5445]' : 'text-[#8AA898]'}`}>
          Shrink multi-megabyte photos, ID scans, signatures, and screenshots down to an exact target KB size (e.g. 20 KB, 50 KB, 100 KB) for portals and forms without leaving browser memory.
        </p>
      </div>

      {/* Controls Card: Target KB + Format + Dimension Presets */}
      <div className={`p-5 rounded-2xl border space-y-5 ${
        isLight ? 'bg-[#FFFDF9] border-[#E8E1D3] shadow-xs' : 'bg-[#0A2419] border-[#123826]'
      }`}>
        {/* Target KB Presets & Custom Slider */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className={`text-xs font-mono font-semibold uppercase tracking-wider flex items-center gap-1.5 ${
              isLight ? 'text-[#0A2618]' : 'text-[#FAF7F2]'
            }`}>
              <Sliders className="w-3.5 h-3.5 text-emerald-500" />
              <span>Target File Size Limit (KB)</span>
            </label>

            <div className="flex items-center gap-2">
              <input
                type="number"
                min={5}
                max={5000}
                value={targetKb}
                onChange={(e) => setTargetKb(Math.max(5, Math.min(5000, parseInt(e.target.value, 10) || 50)))}
                className={`w-20 px-2.5 py-1 rounded-lg border text-xs font-mono font-bold text-center focus:outline-hidden ${
                  isLight
                    ? 'bg-[#FAF7F2] border-[#DDD3C1] text-[#0A2618] focus:border-[#1E5638]'
                    : 'bg-[#061A12] border-[#194E36] text-[#FAF7F2] focus:border-[#6EE7B7]'
                }`}
              />
              <span className={`text-xs font-mono font-semibold ${isLight ? 'text-[#3B5445]' : 'text-[#8AA898]'}`}>
                KB ({(targetKb / 1024).toFixed(2)} MB)
              </span>
            </div>
          </div>

          {/* Preset Pills */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {TARGET_PRESETS.map((p) => {
              const active = targetKb === p.kb;
              return (
                <button
                  key={p.kb}
                  type="button"
                  onClick={() => setTargetKb(p.kb)}
                  className={`px-3 py-2 rounded-xl border text-left transition-all active:scale-98 ${
                    active
                      ? isLight
                        ? 'bg-[#0A2618] text-[#FAF7F2] border-[#0A2618] shadow-xs'
                        : 'bg-[#FAF7F2] text-[#061A12] border-[#FAF7F2]'
                      : isLight
                        ? 'bg-[#FAF7F2] border-[#E8E1D3] text-[#0A2618] hover:border-[#1E5638]'
                        : 'bg-[#061A12] border-[#123826] text-[#E8F3ED] hover:border-[#1F593C]'
                  }`}
                >
                  <div className="text-xs font-mono font-bold">{p.label}</div>
                  <div className={`text-[10px] font-mono ${
                    active
                      ? isLight ? 'text-[#A3C7B5]' : 'text-[#2D4A39]'
                      : isLight ? 'text-[#5E7A6B]' : 'text-[#698A7A]'
                  }`}>
                    {p.hint}
                  </div>
                </button>
              );
            })}
          </div>

          <input
            type="range"
            min={5}
            max={1000}
            step={5}
            value={Math.min(1000, targetKb)}
            onChange={(e) => setTargetKb(parseInt(e.target.value, 10))}
            className="w-full accent-emerald-600 cursor-pointer"
          />
        </div>

        {/* Format & Dimension Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#E8E1D3]/60 dark:border-[#123826]">
          <div className="space-y-1.5">
            <span className={`text-[11px] font-mono uppercase font-semibold block ${
              isLight ? 'text-[#3B5445]' : 'text-[#8AA898]'
            }`}>
              Output Format
            </span>
            <div className={`p-1 rounded-xl border grid grid-cols-3 gap-1 ${
              isLight ? 'bg-[#EFE9DC] border-[#DDD3C1]' : 'bg-[#04120C] border-[#123826]'
            }`}>
              {([
                { id: 'image/jpeg', label: 'JPG (Best)' },
                { id: 'image/webp', label: 'WebP (Tiny)' },
                { id: 'image/png', label: 'PNG' }
              ] as { id: OutputImageFormat; label: string }[]).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFormat(opt.id)}
                  className={`py-1.5 px-2 rounded-lg text-xs font-mono transition-all ${
                    format === opt.id
                      ? isLight
                        ? 'bg-[#FFFDF9] text-[#0A2618] font-semibold shadow-xs'
                        : 'bg-[#0D2E20] text-[#FAF7F2] font-semibold border border-[#194E36]'
                      : isLight ? 'text-[#3B5445]' : 'text-[#8AA898]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className={`text-[11px] font-mono uppercase font-semibold block ${
              isLight ? 'text-[#3B5445]' : 'text-[#8AA898]'
            }`}>
              Max Dimension Preset
            </span>
            <select
              value={preset}
              onChange={(e) => setPreset(e.target.value as DimensionPreset)}
              className={`w-full px-3 py-2 rounded-xl border text-xs font-mono focus:outline-hidden ${
                isLight
                  ? 'bg-[#FAF7F2] border-[#E8E1D3] text-[#0A2618] focus:border-[#1E5638]'
                  : 'bg-[#061A12] border-[#123826] text-[#FAF7F2] focus:border-[#226343]'
              }`}
            >
              <option value="auto">Auto (Preserve sharpness, scale only if needed)</option>
              <option value="passport">Passport / ID Photo (Max 600px)</option>
              <option value="signature">Signature Strip (Max 420px)</option>
              <option value="web-800">Web Upload (Max 800px)</option>
              <option value="hd-1200">Document HD (Max 1200px)</option>
            </select>
          </div>
        </div>

        {/* Apply / Recompress Action if files loaded */}
        {items.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className={`text-xs font-mono ${isLight ? 'text-[#3B5445]' : 'text-[#8AA898]'}`}>
              {allDone ? (
                <span>
                  Batch total: <strong>{formatFileBytes(totalOriginal)}</strong> →{' '}
                  <strong className="text-emerald-600 dark:text-emerald-400">
                    {formatFileBytes(totalCompressed)}
                  </strong>{' '}
                  ({totalSavedPct}% reduced)
                </span>
              ) : (
                <span>{items.length} file{items.length > 1 ? 's' : ''} queued</span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCompressAll}
                disabled={isBatchRunning}
                className={`px-4 py-2 rounded-xl text-xs font-mono font-semibold flex items-center gap-1.5 transition-all active:scale-95 ${
                  isLight
                    ? 'bg-[#0A2618] text-[#FAF7F2] hover:bg-[#12432B]'
                    : 'bg-[#FAF7F2] text-[#061A12] hover:bg-[#EAE4D8]'
                }`}
              >
                {isBatchRunning ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Compressing...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Compress to ≤ {targetKb} KB</span>
                  </>
                )}
              </button>

              {allDone && (
                <button
                  type="button"
                  onClick={handleExportCompressedPdf}
                  disabled={isExportingPdf}
                  className={`px-4 py-2 rounded-xl border text-xs font-mono font-medium flex items-center gap-1.5 transition-all active:scale-95 ${
                    isLight
                      ? 'border-[#DDD3C1] bg-[#FAF7F2] hover:bg-[#EFE9DC] text-[#0A2618]'
                      : 'border-[#194E36] bg-[#061A12] hover:bg-[#0D2E20] text-[#6EE7B7]'
                  }`}
                >
                  <FileDown className="w-3.5 h-3.5" />
                  <span>{isExportingPdf ? 'Building PDF...' : 'Save as Low-KB PDF'}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Dropzone */}
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          addFiles(e.dataTransfer.files);
        }}
        className={`border-2 border-dashed rounded-2xl p-6 sm:p-10 flex flex-col items-center justify-center cursor-pointer transition-all text-center ${
          isDragging
            ? 'border-emerald-500 bg-emerald-500/5 scale-[1.01]'
            : isLight
              ? 'border-[#DDD3C1] hover:border-[#1E5638] bg-[#FFFDF9]/80'
              : 'border-[#194E36] hover:border-[#6EE7B7] bg-[#0A2419]/60'
        }`}
      >
        <Upload className={`w-8 h-8 mb-3 ${isLight ? 'text-[#2D4A39]' : 'text-[#6EE7B7]'}`} />
        <span className="text-sm font-serif font-bold text-[#0A2618] dark:text-[#FAF7F2]">
          {items.length > 0 ? 'Add more images to compress' : 'Drop MB images here or click to browse'}
        </span>
        <span className={`text-xs font-mono mt-1 ${isLight ? 'text-[#3B5445]' : 'text-[#8AA898]'}`}>
          Supports JPG, PNG, WebP, BMP • Automatically targets ≤ {targetKb} KB in RAM
        </span>
        <input
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = '';
          }}
          className="hidden"
        />
      </label>

      {/* Results List */}
      {items.length > 0 && (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className={`p-4 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all ${
                isLight ? 'bg-[#FFFDF9] border-[#E8E1D3] shadow-xs' : 'bg-[#0A2419] border-[#123826]'
              }`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <img
                  src={item.result?.url || item.previewUrl}
                  alt={item.file.name}
                  className={`w-14 h-14 rounded-xl object-cover border shrink-0 ${
                    isLight ? 'border-[#E8E1D3]' : 'border-[#123826]'
                  }`}
                />
                <div className="min-w-0 space-y-1">
                  <div className="text-xs sm:text-sm font-serif font-bold truncate text-[#0A2618] dark:text-[#FAF7F2]">
                    {item.file.name}
                  </div>
                  <div className={`text-xs font-mono flex flex-wrap items-center gap-2 ${
                    isLight ? 'text-[#3B5445]' : 'text-[#8AA898]'
                  }`}>
                    <span>{formatFileBytes(item.file.size)}</span>
                    {item.result && (
                      <>
                        <span>→</span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">
                          {formatFileBytes(item.result.compressedSize)}
                        </span>
                        <span className={`px-1.5 py-0.2 rounded text-[10px] font-semibold ${
                          isLight ? 'bg-[#EFE9DC] text-[#0A2618]' : 'bg-[#061A12] text-[#6EE7B7]'
                        }`}>
                          -{item.result.savedPercent}%
                        </span>
                        <span className="text-[11px] opacity-80">
                          {item.result.width}×{item.result.height} • Q{item.result.qualityUsed}
                        </span>
                      </>
                    )}
                    {item.isProcessing && (
                      <span className="text-emerald-500 flex items-center gap-1">
                        <RefreshCw className="w-3 h-3 animate-spin" />
                        Optimizing...
                      </span>
                    )}
                    {item.error && <span className="text-red-500">{item.error}</span>}
                  </div>
                  {item.result && (
                    <div className="text-[10px] font-mono flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                      <Check className="w-3 h-3" />
                      <span>
                        {item.result.targetMet
                          ? `Strictly under ${targetKb} KB target`
                          : `Closest achievable (${formatFileBytes(item.result.compressedSize)}) — try WebP or smaller preset`}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
                {item.result && (
                  <a
                    href={item.result.url}
                    download={item.result.fileName}
                    className={`flex-1 sm:flex-initial justify-center px-3.5 py-2.5 sm:py-2 rounded-xl text-xs font-mono font-semibold flex items-center gap-1.5 transition-all ${
                      isLight
                        ? 'bg-[#0A2618] text-[#FAF7F2] hover:bg-[#12432B]'
                        : 'bg-[#FAF7F2] text-[#061A12] hover:bg-[#EAE4D8]'
                    }`}
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download ({Math.max(1, Math.round(item.result.compressedSize / 1024))} KB)</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => handleRemoveItem(item.id)}
                  className={`p-2 rounded-xl border transition-colors ${
                    isLight
                      ? 'border-[#E8E1D3] hover:bg-[#F5F0E6] text-[#3B5445]'
                      : 'border-[#123826] hover:bg-[#0E3223] text-[#8AA898]'
                  }`}
                  title="Remove item"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
