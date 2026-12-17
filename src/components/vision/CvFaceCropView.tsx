import React, { useState, useEffect, useCallback } from 'react';
import { Upload, Download, Sparkles } from 'lucide-react';
import { SplitWorkspace } from '../common/SplitWorkspace';
import { notifyToast } from '../common/Toast';
import { formatFileBytes } from '../../utils/kbCompressor';

interface CvFaceCropViewProps {
  onBack: () => void;
  theme?: 'dark' | 'light';
  initialFile?: File | null;
}

const CROP_PRESETS = [
  { id: 'passport', label: 'Passport 35×45mm', w: 413, h: 531 },
  { id: 'upsc', label: 'UPSC / SSC Photo', w: 350, h: 450 },
  { id: 'square', label: '1:1 Square', w: 500, h: 500 },
  { id: 'signature', label: 'Exam Signature', w: 420, h: 160 }
];

export const CvFaceCropView: React.FC<CvFaceCropViewProps> = ({
  onBack,
  theme = 'dark',
  initialFile
}) => {
  const isLight = theme === 'light';
  const [sourceFile, setSourceFile] = useState<File | null>(initialFile || null);
  const [presetId, setPresetId] = useState<string>('passport');
  const [zoom, setZoom] = useState<number>(1.0);
  const [offsetX, setOffsetX] = useState<number>(0);
  const [offsetY, setOffsetY] = useState<number>(0);
  const [outputUrl, setOutputUrl] = useState<string>('');
  const [outputSize, setOutputSize] = useState<number>(0);
  const [faceStatus, setFaceStatus] = useState<string>('Adjust zoom & framing');

  useEffect(() => {
    if (initialFile) setSourceFile(initialFile);
  }, [initialFile]);

  const activePreset = CROP_PRESETS.find((p) => p.id === presetId) || CROP_PRESETS[0];

  const autoDetectFace = useCallback(async (img: HTMLImageElement) => {
    const FaceDetectorCtor = (window as any).FaceDetector;
    if (!FaceDetectorCtor) {
      setFaceStatus('Centered framing • Use sliders for fine tuning');
      return;
    }
    try {
      const detector = new FaceDetectorCtor({ fastMode: true, maxDetectedFaces: 1 });
      const faces = await detector.detect(img);
      if (faces && faces.length > 0) {
        const box = faces[0].boundingBox;
        const cx = (box.x + box.width / 2) / img.width - 0.5;
        const cy = (box.y + box.height / 2) / img.height - 0.5;
        setOffsetX(Math.round(-cx * 100));
        setOffsetY(Math.round(-cy * 100));
        setFaceStatus('Face auto-detected & centered locally');
      }
    } catch {
      setFaceStatus('Centered framing');
    }
  }, []);

  const renderCrop = useCallback(async () => {
    if (!sourceFile) return;
    const objUrl = URL.createObjectURL(sourceFile);
    try {
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Image load failed'));
        img.src = objUrl;
      });

      const canvas = document.createElement('canvas');
      canvas.width = activePreset.w;
      canvas.height = activePreset.h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const baseScale = Math.max(canvas.width / img.width, canvas.height / img.height);
      const scale = baseScale * zoom;
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const dx = (canvas.width - drawW) / 2 + (offsetX / 100) * canvas.width;
      const dy = (canvas.height - drawH) / 2 + (offsetY / 100) * canvas.height;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, dx, dy, drawW, drawH);

      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', 0.9));
      if (blob) {
        const url = URL.createObjectURL(blob);
        setOutputUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
        setOutputSize(blob.size);
      }
    } finally {
      URL.revokeObjectURL(objUrl);
    }
  }, [sourceFile, activePreset, zoom, offsetX, offsetY]);

  useEffect(() => {
    if (!sourceFile) return;
    const objUrl = URL.createObjectURL(sourceFile);
    const img = new Image();
    img.onload = () => {
      autoDetectFace(img);
      URL.revokeObjectURL(objUrl);
    };
    img.src = objUrl;
  }, [sourceFile, autoDetectFace]);

  useEffect(() => {
    renderCrop();
  }, [renderCrop]);

  const handleLoadSamplePortrait = async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 800;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(0, 0, 800, 800);
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(400, 320, 120, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(400, 740, 260, Math.PI, 0);
    ctx.fill();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.92));
    if (blob) setSourceFile(new File([blob], 'sample-portrait.jpg', { type: 'image/jpeg' }));
  };

  return (
    <SplitWorkspace
      title="Face-Crop Photo Studio"
      subtitle="Frame passport, UPSC, SSC, or square avatar photos cleanly with exact pixel dimensions."
      badge="Computer Vision"
      onBack={onBack}
      theme={theme}
      presets={
        <div className="flex flex-wrap items-center gap-2">
          {CROP_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPresetId(p.id)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-mono transition-all ${
                presetId === p.id
                  ? isLight
                    ? 'bg-[#0284C7]/12 border-[#0284C7] text-[#0284C7] font-semibold'
                    : 'bg-[#1CC8FF]/15 border-[#1CC8FF] text-[#1CC8FF] font-semibold'
                  : isLight
                  ? 'bg-white border-[#CBD5E1] text-[#475569]'
                  : 'bg-[#131722] border-[#222838] text-[#9AA4B2]'
              }`}
            >
              {p.label} ({p.w}×{p.h})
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
              {sourceFile ? sourceFile.name : 'Upload portrait or signature image'}
            </span>
            <span className="text-[11px] font-mono text-[#9AA4B2] mt-1">{faceStatus}</span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  setZoom(1);
                  setOffsetX(0);
                  setOffsetY(0);
                  setSourceFile(f);
                }
              }}
              className="hidden"
            />
          </label>

          {!sourceFile && (
            <button
              type="button"
              onClick={handleLoadSamplePortrait}
              className="text-xs font-mono text-[#1CC8FF] hover:underline flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Load sample portrait silhouette</span>
            </button>
          )}

          <div className="space-y-3 pt-1">
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-[#9AA4B2]">Zoom</span>
                <span className="text-[#1CC8FF]">{zoom.toFixed(2)}×</span>
              </div>
              <input
                type="range"
                min={0.6}
                max={2.4}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(parseFloat(e.target.value))}
                className="w-full accent-[#1CC8FF] cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-[#9AA4B2]">Pan X</span>
                  <span className="text-[#1CC8FF]">{offsetX}%</span>
                </div>
                <input
                  type="range"
                  min={-50}
                  max={50}
                  value={offsetX}
                  onChange={(e) => setOffsetX(parseInt(e.target.value, 10))}
                  className="w-full accent-[#1CC8FF] cursor-pointer"
                />
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-[#9AA4B2]">Pan Y</span>
                  <span className="text-[#1CC8FF]">{offsetY}%</span>
                </div>
                <input
                  type="range"
                  min={-50}
                  max={50}
                  value={offsetY}
                  onChange={(e) => setOffsetY(parseInt(e.target.value, 10))}
                  className="w-full accent-[#1CC8FF] cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>
      }
      rightPane={
        <div className="space-y-4">
          {outputUrl ? (
            <>
              <div
                className={`relative h-64 sm:h-80 rounded-xl border flex items-center justify-center p-4 overflow-hidden ${
                  isLight ? 'bg-[#F8FAFC] border-[#E2E8F0]' : 'bg-[#0B0D12] border-[#222838]'
                }`}
              >
                <img
                  src={outputUrl}
                  alt="Cropped result"
                  className="max-h-full max-w-full object-contain rounded shadow-lg border border-[#1CC8FF]/40"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <span className="text-[#9AA4B2]">
                  {activePreset.w}×{activePreset.h} px • {formatFileBytes(outputSize)}
                </span>
                <a
                  href={outputUrl}
                  download={`${presetId}_${activePreset.w}x${activePreset.h}.jpg`}
                  onClick={() => notifyToast('Cropped photo downloaded')}
                  className="px-4 py-2 rounded-xl bg-[#1CC8FF] hover:bg-[#00B4EE] text-[#0B0D12] font-semibold text-xs font-mono flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Photo</span>
                </a>
              </div>
            </>
          ) : (
            <div className={`h-64 sm:h-80 rounded-xl border border-dashed flex items-center justify-center text-xs font-mono text-center p-6 ${
              isLight ? 'border-[#CBD5E1] bg-[#F8FAFC] text-[#64748B]' : 'border-[#222838] text-[#9AA4B2]'
            }`}>
              Upload a portrait photo on the left to preview live {activePreset.w}×{activePreset.h} crop.
            </div>
          )}
        </div>
      }
    />
  );
};
