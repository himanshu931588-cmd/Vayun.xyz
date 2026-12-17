import React, { useState, useEffect, useRef } from 'react';
import {
  Upload,
  Download,
  RefreshCw,
  Check,
  FileDown,
  Trash2,
  FileText,
  FileArchive
} from 'lucide-react';
import {
  compressAnyFileToTargetKb,
  createBatchZipBlob,
  formatFileBytes,
  OutputImageFormat,
  DimensionPreset,
  CompressionResult
} from '../../utils/kbCompressor';
import { convertImagesToPdf } from '../../utils/pdfEngines';
import { SplitWorkspace } from '../common/SplitWorkspace';
import { notifyToast } from '../common/Toast';

interface MbToKbViewProps {
  onBack: () => void;
  onNavigateToTool?: (id: any) => void;
  theme?: 'dark' | 'light';
  initialFile?: File | null;
}

interface BatchItem {
  id: string;
  file: File;
  isImage: boolean;
  previewUrl?: string;
  result?: CompressionResult;
  isProcessing: boolean;
  error?: string;
}

const EXAM_PRESETS = [
  { id: 'upsc-photo', label: 'UPSC Photo', kb: 150, dim: 'passport' as DimensionPreset, hint: '20–300 KB' },
  { id: 'ssc-photo', label: 'SSC Photo', kb: 45, dim: 'passport' as DimensionPreset, hint: '20–50 KB' },
  { id: 'ssc-sig', label: 'SSC Signature', kb: 18, dim: 'signature' as DimensionPreset, hint: '10–20 KB' },
  { id: 'jee-photo', label: 'JEE Photo', kb: 100, dim: 'passport' as DimensionPreset, hint: '10–200 KB' },
  { id: 'gate-photo', label: 'GATE Photo', kb: 100, dim: 'passport' as DimensionPreset, hint: '5–200 KB' },
  { id: 'passport', label: 'Passport 35×45', kb: 200, dim: 'passport' as DimensionPreset, hint: '≤ 200 KB' }
];

function isImageFile(file: File): boolean {
  return file.type.startsWith('image/') || /\.(jpe?g|png|webp|bmp|gif|avif|svg)$/i.test(file.name);
}

export const MbToKbView: React.FC<MbToKbViewProps> = ({
  onBack,
  theme = 'dark',
  initialFile
}) => {
  const isLight = theme === 'light';
  const [items, setItems] = useState<BatchItem[]>([]);
  const [activeExamId, setActiveExamId] = useState<string>('ssc-photo');
  const [targetKb, setTargetKb] = useState<number>(45);
  const [format, setFormat] = useState<OutputImageFormat>('image/jpeg');
  const [preset, setPreset] = useState<DimensionPreset>('passport');
  const [isBatchRunning, setIsBatchRunning] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingZip, setIsExportingZip] = useState(false);

  const itemsRef = useRef<BatchItem[]>(items);
  itemsRef.current = items;

  useEffect(() => {
    return () => {
      itemsRef.current.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
        if (item.result?.url) URL.revokeObjectURL(item.result.url);
      });
    };
  }, []);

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
        const res = await compressAnyFileToTargetKb(entry.file, {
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

  const addFiles = (files: File[]) => {
    if (files.length === 0) return;
    const newItems: BatchItem[] = files.map((file, idx) => {
      const imgFlag = isImageFile(file);
      return {
        id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        isImage: imgFlag,
        previewUrl: imgFlag ? URL.createObjectURL(file) : undefined,
        isProcessing: false
      };
    });

    setItems((prev) => [...prev, ...newItems]);
    runCompressionForItems(newItems, targetKb, format, preset);
  };

  useEffect(() => {
    if (initialFile) {
      addFiles([initialFile]);
    }
  }, [initialFile]);

  const applyExamPreset = (p: (typeof EXAM_PRESETS)[number]) => {
    setActiveExamId(p.id);
    setTargetKb(p.kb);
    setPreset(p.dim);
    if (items.length > 0) {
      runCompressionForItems(items, p.kb, format, p.dim);
    }
  };

  const handleExportPdf = async () => {
    const readyImgs = items
      .filter((i) => i.result?.kind === 'image')
      .map((i) => new File([i.result!.blob], i.result!.fileName, { type: i.result!.mimeType }));
    if (readyImgs.length === 0) return;
    setIsExportingPdf(true);
    try {
      const bytes = await convertImagesToPdf(readyImgs, 'portrait', 16);
      const copy = new Uint8Array(bytes.length);
      copy.set(bytes);
      const blob = new Blob([copy.buffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `vayun_exam_lowkb_${Math.round(blob.size / 1024)}kb.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      notifyToast('Low-KB PDF exported');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleDownloadZip = async () => {
    const ready = items.filter((i) => i.result).map((i) => i.result!);
    if (ready.length === 0) return;
    setIsExportingZip(true);
    try {
      const zipBlob = await createBatchZipBlob(
        ready.map((r) => ({ fileName: r.fileName, blob: r.blob }))
      );
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `vayun_compressed_${ready.length}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      notifyToast('Batch ZIP downloaded');
    } finally {
      setIsExportingZip(false);
    }
  };

  const primaryItem = items[items.length - 1];
  const allDone = items.length > 0 && items.every((i) => Boolean(i.result));
  const hasReadyImages = items.some((i) => i.result?.kind === 'image');

  return (
    <SplitWorkspace
      title="Exam Photo & Signature Resizer / MB → KB"
      subtitle="Compress multi-MB photos, signatures, and PDFs to exact UPSC, SSC, JEE, GATE & Passport KB limits."
      badge="PDF & Exam Toolkit"
      onBack={onBack}
      theme={theme}
      presets={
        <div className="flex flex-wrap items-center gap-2">
          {EXAM_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyExamPreset(p)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-mono transition-all ${
                activeExamId === p.id
                  ? isLight
                    ? 'bg-[#0284C7]/12 border-[#0284C7] text-[#0284C7] font-semibold'
                    : 'bg-[#1CC8FF]/15 border-[#1CC8FF] text-[#1CC8FF] font-semibold'
                  : isLight
                  ? 'bg-white border-[#CBD5E1] text-[#475569] hover:border-[#0284C7]'
                  : 'bg-[#131722] border-[#222838] text-[#9AA4B2] hover:border-[#1CC8FF]'
              }`}
            >
              {p.label} <span className="opacity-70">({p.hint})</span>
            </button>
          ))}
        </div>
      }
      leftPane={
        <div className="space-y-4">
          <label
            className={`border-2 border-dashed rounded-xl p-7 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
              isLight
                ? 'border-[#CBD5E1] hover:border-[#1CC8FF] bg-[#F8FAFC]'
                : 'border-[#222838] hover:border-[#1CC8FF] bg-[#0B0D12]'
            }`}
          >
            <Upload className="w-7 h-7 mb-2 text-[#1CC8FF]" />
            <span className="text-xs font-semibold">
              {items.length > 0 ? 'Drop more MB photos, PDFs, or files' : 'Drop MB Photo, Signature, PDF, or JSON'}
            </span>
            <span className="text-[11px] font-mono text-[#9AA4B2] mt-1">
              Target ≤ {targetKb} KB • Processed in RAM
            </span>
            <input
              type="file"
              accept="image/*,.pdf,.json,.csv,.txt,*/*"
              multiple
              onChange={(e) => {
                if (e.target.files) addFiles(Array.from(e.target.files));
                e.target.value = '';
              }}
              className="hidden"
            />
          </label>

          {/* Target KB Controls */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-[#9AA4B2]">Target Size Limit (KB)</span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={5}
                  max={10240}
                  value={targetKb}
                  onChange={(e) => setTargetKb(Math.max(5, parseInt(e.target.value, 10) || 50))}
                  className={`w-20 px-2 py-1 rounded-lg border text-center font-bold focus:outline-hidden focus:border-[#1CC8FF] ${
                    isLight ? 'bg-[#F8FAFC] border-[#E2E8F0]' : 'bg-[#0B0D12] border-[#222838] text-[#1CC8FF]'
                  }`}
                />
                <span className="text-[#9AA4B2]">KB</span>
              </div>
            </div>
            <input
              type="range"
              min={5}
              max={1000}
              step={5}
              value={Math.min(1000, targetKb)}
              onChange={(e) => setTargetKb(parseInt(e.target.value, 10))}
              className="w-full accent-[#1CC8FF] cursor-pointer"
            />
          </div>

          {/* Output Format */}
          <div className="grid grid-cols-3 gap-2">
            {([
              { id: 'image/jpeg', label: 'JPG' },
              { id: 'image/webp', label: 'WebP' },
              { id: 'image/png', label: 'PNG' }
            ] as { id: OutputImageFormat; label: string }[]).map((fmt) => (
              <button
                key={fmt.id}
                type="button"
                onClick={() => setFormat(fmt.id)}
                className={`py-2 rounded-xl border text-xs font-mono transition-all ${
                  format === fmt.id
                    ? isLight
                      ? 'bg-[#0284C7]/12 border-[#0284C7] text-[#0284C7] font-semibold'
                      : 'bg-[#1CC8FF]/15 border-[#1CC8FF] text-[#1CC8FF] font-semibold'
                    : isLight
                    ? 'bg-[#F8FAFC] border-[#CBD5E1] text-[#475569]'
                    : 'bg-[#0B0D12] border-[#222838] text-[#9AA4B2]'
                }`}
              >
                {fmt.label}
              </button>
            ))}
          </div>

          {items.length > 0 && (
            <button
              type="button"
              onClick={() => runCompressionForItems(items, targetKb, format, preset)}
              disabled={isBatchRunning}
              className="w-full py-2.5 rounded-xl bg-[#1CC8FF] hover:bg-[#00B4EE] text-[#0B0D12] font-semibold text-xs font-mono flex items-center justify-center gap-2 transition-all"
            >
              {isBatchRunning ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : null}
              <span>{isBatchRunning ? 'Compressing...' : `Re-compress All to ≤ ${targetKb} KB`}</span>
            </button>
          )}
        </div>
      }
      rightPane={
        <div className="space-y-4">
          {/* Live KB & Pixel Meter */}
          {primaryItem?.result && (
            <div className={`p-3.5 rounded-xl border space-y-2 ${
              isLight ? 'bg-[#F8FAFC] border-[#E2E8F0]' : 'bg-[#0B0D12] border-[#222838]'
            }`}>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <span className={isLight ? 'text-[#475569]' : 'text-[#9AA4B2]'}>
                  {formatFileBytes(primaryItem.file.size)} →{' '}
                  <strong className={isLight ? 'text-[#0284C7]' : 'text-[#1CC8FF]'}>
                    {formatFileBytes(primaryItem.result.compressedSize)}
                  </strong>
                </span>
                <span className={`px-2 py-0.5 rounded font-semibold ${
                  isLight ? 'bg-[#0284C7]/12 text-[#0284C7]' : 'bg-[#1CC8FF]/15 text-[#1CC8FF]'
                }`}>
                  -{primaryItem.result.savedPercent}% saved
                </span>
              </div>
              {primaryItem.result.width && (
                <div className="text-[11px] font-mono text-[#9AA4B2] flex items-center justify-between">
                  <span>Dimensions: {primaryItem.result.width}×{primaryItem.result.height} px</span>
                  <span className="text-[#1CC8FF] flex items-center gap-1">
                    <Check className="w-3 h-3" />
                    {primaryItem.result.targetMet ? `Under ${targetKb} KB` : 'Min achievable'}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Output List */}
          {items.length > 0 ? (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {items.map((item) => (
                <div
                  key={item.id}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                    isLight ? 'bg-[#F8FAFC] border-[#E2E8F0]' : 'bg-[#0B0D12] border-[#222838]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {item.isImage && (item.result?.url || item.previewUrl) ? (
                      <img
                        src={item.result?.url || item.previewUrl}
                        alt={item.file.name}
                        className={`w-11 h-11 rounded-lg object-cover border shrink-0 ${
                          isLight ? 'border-[#CBD5E1]' : 'border-[#222838]'
                        }`}
                      />
                    ) : (
                      <div className={`w-11 h-11 rounded-lg border flex items-center justify-center shrink-0 ${
                        isLight ? 'border-[#CBD5E1] text-[#0284C7]' : 'border-[#222838] text-[#1CC8FF]'
                      }`}>
                        <FileText className="w-5 h-5" />
                      </div>
                    )}

                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{item.file.name}</div>
                      <div className="text-[11px] font-mono text-[#9AA4B2]">
                        {item.result
                          ? `${formatFileBytes(item.result.compressedSize)} • ${item.result.formatLabel}`
                          : item.error || 'Processing...'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {item.result && (
                      <a
                        href={item.result.url}
                        download={item.result.fileName}
                        onClick={() => notifyToast(`Downloaded ${item.result!.fileName}`)}
                        className="px-3 py-1.5 rounded-lg bg-[#1CC8FF] hover:bg-[#00B4EE] text-[#0B0D12] font-semibold text-[11px] font-mono flex items-center gap-1"
                      >
                        <Download className="w-3 h-3" />
                        <span>Download</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
                      className={`p-1.5 rounded-lg border hover:text-[#E51A24] ${
                        isLight ? 'border-[#CBD5E1] text-[#64748B]' : 'border-[#222838] text-[#9AA4B2]'
                      }`}
                      title="Remove"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className={`h-56 rounded-xl border border-dashed flex items-center justify-center text-xs font-mono text-center p-6 ${
              isLight ? 'border-[#CBD5E1] bg-[#F8FAFC] text-[#64748B]' : 'border-[#222838] text-[#9AA4B2]'
            }`}>
              Select an exam preset & drop files on the left for instant KB compression preview.
            </div>
          )}

          {/* Batch Export Actions */}
          {allDone && (
            <div className="flex flex-wrap gap-2 pt-1">
              {hasReadyImages && (
                <button
                  type="button"
                  onClick={handleExportPdf}
                  disabled={isExportingPdf}
                  className={`px-3 py-2 rounded-xl border text-xs font-mono flex items-center gap-1.5 ${
                    isLight
                      ? 'bg-white border-[#CBD5E1] text-[#0F172A] hover:border-[#0284C7]'
                      : 'border-[#222838] hover:border-[#1CC8FF]'
                  }`}
                >
                  <FileDown className={`w-3.5 h-3.5 ${isLight ? 'text-[#0284C7]' : 'text-[#1CC8FF]'}`} />
                  <span>{isExportingPdf ? 'Building...' : 'Export Low-KB PDF'}</span>
                </button>
              )}
              {items.length > 1 && (
                <button
                  type="button"
                  onClick={handleDownloadZip}
                  disabled={isExportingZip}
                  className={`px-3 py-2 rounded-xl border text-xs font-mono flex items-center gap-1.5 ${
                    isLight
                      ? 'bg-white border-[#CBD5E1] text-[#0F172A] hover:border-[#0284C7]'
                      : 'border-[#222838] hover:border-[#1CC8FF]'
                  }`}
                >
                  <FileArchive className={`w-3.5 h-3.5 ${isLight ? 'text-[#0284C7]' : 'text-[#1CC8FF]'}`} />
                  <span>{isExportingZip ? 'Zipping...' : 'Download All (.zip)'}</span>
                </button>
              )}
            </div>
          )}
        </div>
      }
    />
  );
};
