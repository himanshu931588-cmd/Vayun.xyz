import React, { useState, useEffect, useCallback } from 'react';
import { Upload, Download, RotateCw, FileDown, Sparkles } from 'lucide-react';
import { SplitWorkspace } from '../common/SplitWorkspace';
import { BeforeAfterSlider } from '../common/BeforeAfterSlider';
import { notifyToast } from '../common/Toast';
import { formatFileBytes } from '../../utils/kbCompressor';
import { convertImagesToPdf } from '../../utils/pdfEngines';

interface CvScannerViewProps {
  onBack: () => void;
  theme?: 'dark' | 'light';
  initialFile?: File | null;
}

type ScanMode = 'magic' | 'bw' | 'grayscale' | 'original';

export const CvScannerView: React.FC<CvScannerViewProps> = ({
  onBack,
  theme = 'dark',
  initialFile
}) => {
  const isLight = theme === 'light';
  const [sourceFile, setSourceFile] = useState<File | null>(initialFile || null);
  const [beforeUrl, setBeforeUrl] = useState<string>('');
  const [afterUrl, setAfterUrl] = useState<string>('');
  const [afterBlob, setAfterBlob] = useState<Blob | null>(null);
  const [mode, setMode] = useState<ScanMode>('magic');
  const [contrast, setContrast] = useState<number>(35);
  const [brightness, setBrightness] = useState<number>(12);
  const [rotation, setRotation] = useState<number>(0);
  const [dims, setDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (initialFile) setSourceFile(initialFile);
  }, [initialFile]);

  const processScan = useCallback(async () => {
    if (!sourceFile) return;
    setIsProcessing(true);
    const objUrl = URL.createObjectURL(sourceFile);
    setBeforeUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return objUrl;
    });

    try {
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load image'));
        img.src = objUrl;
      });

      const rot90 = rotation % 180 !== 0;
      const maxEdge = 1800;
      const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
      const drawW = Math.round(img.width * scale);
      const drawH = Math.round(img.height * scale);
      const canvasW = rot90 ? drawH : drawW;
      const canvasH = rot90 ? drawW : drawH;

      const canvas = document.createElement('canvas');
      canvas.width = canvasW;
      canvas.height = canvasH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.translate(canvasW / 2, canvasH / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();

      if (mode !== 'original') {
        const imgData = ctx.getImageData(0, 0, canvasW, canvasH);
        const data = imgData.data;
        const factor = (259 * (contrast + 255)) / (255 * (259 - contrast));

        for (let i = 0; i < data.length; i += 4) {
          let r = factor * (data[i] - 128) + 128 + brightness;
          let g = factor * (data[i + 1] - 128) + 128 + brightness;
          let b = factor * (data[i + 2] - 128) + 128 + brightness;

          if (mode === 'grayscale') {
            const l = 0.299 * r + 0.587 * g + 0.114 * b;
            r = g = b = l;
          } else if (mode === 'bw') {
            const l = 0.299 * r + 0.587 * g + 0.114 * b;
            const bw = l > 142 ? 255 : l < 92 ? 12 : Math.min(255, Math.max(0, (l - 92) * 5));
            r = g = b = bw;
          } else if (mode === 'magic') {
            // Boost highlights toward paper-white while keeping ink saturated
            const l = 0.299 * r + 0.587 * g + 0.114 * b;
            if (l > 165) {
              r = Math.min(255, r + 35);
              g = Math.min(255, g + 35);
              b = Math.min(255, b + 35);
            }
          }

          data[i] = Math.min(255, Math.max(0, r));
          data[i + 1] = Math.min(255, Math.max(0, g));
          data[i + 2] = Math.min(255, Math.max(0, b));
        }
        ctx.putImageData(imgData, 0, 0);
      }

      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', 0.9));
      if (blob) {
        const outUrl = URL.createObjectURL(blob);
        setAfterUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return outUrl;
        });
        setAfterBlob(blob);
        setDims({ w: canvasW, h: canvasH });
      }
    } finally {
      setIsProcessing(false);
    }
  }, [sourceFile, mode, contrast, brightness, rotation]);

  useEffect(() => {
    processScan();
  }, [processScan]);

  const handleDownloadPdf = async () => {
    if (!afterBlob || !sourceFile) return;
    const scanFile = new File([afterBlob], 'scan.jpg', { type: 'image/jpeg' });
    const pdfBytes = await convertImagesToPdf([scanFile], 'portrait', 16);
    const copy = new Uint8Array(pdfBytes.length);
    copy.set(pdfBytes);
    const blob = new Blob([copy.buffer], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${sourceFile.name.replace(/\.[^.]+$/, '')}_scanned.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notifyToast('Scanned PDF downloaded locally');
  };

  const handleLoadSampleNote = async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 640;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#B8B09E';
    ctx.fillRect(0, 0, 900, 640);
    ctx.fillStyle = '#332F28';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.fillText('Lecture Notes — OS Deadlocks', 70, 110);
    ctx.font = '24px monospace';
    ctx.fillText('1. Mutual Exclusion', 70, 190);
    ctx.fillText('2. Hold and Wait', 70, 245);
    ctx.fillText('3. No Preemption', 70, 300);
    ctx.fillText('4. Circular Wait', 70, 355);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.9));
    if (blob) {
      setSourceFile(new File([blob], 'sample-note-photo.jpg', { type: 'image/jpeg' }));
    }
  };

  return (
    <SplitWorkspace
      title="Document & Note Scanner"
      subtitle="Enhance dull whiteboard, notebook, or paper photos into crisp scans completely offline."
      badge="Computer Vision"
      onBack={onBack}
      theme={theme}
      presets={
        <div className="flex flex-wrap items-center gap-2">
          {([
            { id: 'magic', label: 'Magic Color Scan' },
            { id: 'bw', label: 'B&W Crisp Ink' },
            { id: 'grayscale', label: 'Grayscale' },
            { id: 'original', label: 'Original' }
          ] as { id: ScanMode; label: string }[]).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setMode(p.id)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-mono transition-all ${
                mode === p.id
                  ? isLight
                    ? 'bg-[#0284C7]/12 border-[#0284C7] text-[#0284C7] font-semibold'
                    : 'bg-[#1CC8FF]/15 border-[#1CC8FF] text-[#1CC8FF] font-semibold'
                  : isLight
                  ? 'bg-white border-[#CBD5E1] text-[#475569] hover:border-[#0284C7]'
                  : 'bg-[#131722] border-[#222838] text-[#9AA4B2] hover:border-[#1CC8FF]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      }
      leftPane={
        <div className="space-y-4">
          <label
            className={`border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
              isLight
                ? 'border-[#CBD5E1] hover:border-[#1CC8FF] bg-[#F8FAFC]'
                : 'border-[#222838] hover:border-[#1CC8FF] bg-[#0B0D12]'
            }`}
          >
            <Upload className="w-6 h-6 mb-2 text-[#1CC8FF]" />
            <span className="text-xs font-semibold">
              {sourceFile ? sourceFile.name : 'Drop note, whiteboard, or receipt photo'}
            </span>
            <span className="text-[11px] font-mono text-[#9AA4B2] mt-1">
              JPG, PNG, WebP • Processed in local RAM
            </span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) setSourceFile(f);
              }}
              className="hidden"
            />
          </label>

          {!sourceFile && (
            <button
              type="button"
              onClick={handleLoadSampleNote}
              className="text-xs font-mono text-[#1CC8FF] hover:underline flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Load sample dim notebook photo</span>
            </button>
          )}

          <div className="space-y-3 pt-2">
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-[#9AA4B2]">Contrast Boost</span>
                <span className="text-[#1CC8FF]">{contrast}%</span>
              </div>
              <input
                type="range"
                min={-20}
                max={85}
                value={contrast}
                onChange={(e) => setContrast(parseInt(e.target.value, 10))}
                className="w-full accent-[#1CC8FF] cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-[#9AA4B2]">Paper Exposure</span>
                <span className="text-[#1CC8FF]">{brightness > 0 ? `+${brightness}` : brightness}</span>
              </div>
              <input
                type="range"
                min={-40}
                max={60}
                value={brightness}
                onChange={(e) => setBrightness(parseInt(e.target.value, 10))}
                className="w-full accent-[#1CC8FF] cursor-pointer"
              />
            </div>

            <button
              type="button"
              onClick={() => setRotation((r) => (r + 90) % 360)}
              className={`px-3 py-2 rounded-xl border text-xs font-mono flex items-center gap-2 transition-all ${
                isLight
                  ? 'bg-[#F8FAFC] border-[#E2E8F0] hover:border-[#1CC8FF]'
                  : 'bg-[#0B0D12] border-[#222838] hover:border-[#1CC8FF]'
              }`}
            >
              <RotateCw className="w-3.5 h-3.5 text-[#1CC8FF]" />
              <span>Rotate 90° ({rotation}°)</span>
            </button>
          </div>
        </div>
      }
      rightPane={
        <div className="space-y-4">
          {beforeUrl && afterUrl ? (
            <>
              <BeforeAfterSlider
                beforeUrl={beforeUrl}
                afterUrl={afterUrl}
                beforeLabel="Original"
                afterLabel="Scanned"
                theme={theme}
              />

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <span className="text-[#9AA4B2]">
                  {dims.w}×{dims.h} px • {afterBlob ? formatFileBytes(afterBlob.size) : ''}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    className={`px-3 py-2 rounded-xl border text-xs font-mono flex items-center gap-1.5 transition-all ${
                      isLight
                        ? 'bg-[#F8FAFC] border-[#E2E8F0] hover:border-[#1CC8FF]'
                        : 'bg-[#0B0D12] border-[#222838] hover:border-[#1CC8FF]'
                    }`}
                  >
                    <FileDown className="w-3.5 h-3.5 text-[#1CC8FF]" />
                    <span>Save PDF</span>
                  </button>

                  <a
                    href={afterUrl}
                    download={`${sourceFile?.name.replace(/\.[^.]+$/, '') || 'scan'}_enhanced.jpg`}
                    onClick={() => notifyToast('Enhanced scan downloaded')}
                    className="px-4 py-2 rounded-xl bg-[#1CC8FF] hover:bg-[#00B4EE] text-[#0B0D12] font-semibold text-xs font-mono flex items-center gap-1.5 transition-all"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Scan</span>
                  </a>
                </div>
              </div>
            </>
          ) : (
            <div className={`h-64 sm:h-80 rounded-xl border border-dashed flex flex-col items-center justify-center text-xs font-mono text-center p-6 ${
              isLight ? 'border-[#CBD5E1] bg-[#F8FAFC] text-[#64748B]' : 'border-[#222838] text-[#9AA4B2]'
            }`}>
              {isProcessing ? 'Processing locally...' : 'Upload an image on the left to see real-time Before / After scan preview.'}
            </div>
          )}
        </div>
      }
    />
  );
};
