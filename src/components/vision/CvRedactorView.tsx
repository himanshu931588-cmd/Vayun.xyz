import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Upload, Download, Undo2, Trash2, Sparkles } from 'lucide-react';
import { SplitWorkspace } from '../common/SplitWorkspace';
import { BeforeAfterSlider } from '../common/BeforeAfterSlider';
import { notifyToast } from '../common/Toast';

interface CvRedactorViewProps {
  onBack: () => void;
  theme?: 'dark' | 'light';
  initialFile?: File | null;
}

interface RedactBox {
  x: number;
  y: number;
  w: number;
  h: number;
  style: 'blur' | 'blackout' | 'pixelate';
}

export const CvRedactorView: React.FC<CvRedactorViewProps> = ({
  onBack,
  theme = 'dark',
  initialFile
}) => {
  const isLight = theme === 'light';
  const [sourceFile, setSourceFile] = useState<File | null>(initialFile || null);
  const [beforeUrl, setBeforeUrl] = useState<string>('');
  const [afterUrl, setAfterUrl] = useState<string>('');
  const [style, setStyle] = useState<'blur' | 'blackout' | 'pixelate'>('blur');
  const [boxes, setBoxes] = useState<RedactBox[]>([]);
  const [draftBox, setDraftBox] = useState<RedactBox | null>(null);
  const [imgDims, setImgDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  const editorCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImgRef = useRef<HTMLImageElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (initialFile) setSourceFile(initialFile);
  }, [initialFile]);

  const applyMaskToCtx = (
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    box: RedactBox
  ) => {
    const rx = Math.round(box.x * img.width);
    const ry = Math.round(box.y * img.height);
    const rw = Math.max(4, Math.round(box.w * img.width));
    const rh = Math.max(4, Math.round(box.h * img.height));

    if (box.style === 'blackout') {
      ctx.fillStyle = '#0B0D12';
      ctx.fillRect(rx, ry, rw, rh);
    } else if (box.style === 'blur') {
      ctx.save();
      ctx.beginPath();
      ctx.rect(rx, ry, rw, rh);
      ctx.clip();
      ctx.filter = 'blur(14px)';
      ctx.drawImage(img, 0, 0);
      ctx.restore();
    } else {
      // Pixelate mosaic
      const temp = document.createElement('canvas');
      const px = Math.max(6, Math.round(rw / 14));
      const py = Math.max(4, Math.round(rh / 10));
      temp.width = px;
      temp.height = py;
      const tctx = temp.getContext('2d');
      if (tctx) {
        tctx.drawImage(img, rx, ry, rw, rh, 0, 0, px, py);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(temp, 0, 0, px, py, rx, ry, rw, rh);
        ctx.restore();
      }
    }
  };

  const renderImages = useCallback(async () => {
    const img = loadedImgRef.current;
    if (!img) return;

    // 1. Render interactive editor canvas with crimson bounding highlights
    const ed = editorCanvasRef.current;
    if (ed) {
      ed.width = img.width;
      ed.height = img.height;
      const ectx = ed.getContext('2d');
      if (ectx) {
        ectx.clearRect(0, 0, ed.width, ed.height);
        ectx.drawImage(img, 0, 0);
        const all = draftBox ? [...boxes, draftBox] : boxes;
        all.forEach((b) => {
          applyMaskToCtx(ectx, img, b);
          ectx.strokeStyle = '#E51A24';
          ectx.lineWidth = Math.max(2, Math.round(img.width / 320));
          ectx.setLineDash([8, 5]);
          ectx.strokeRect(
            b.x * img.width,
            b.y * img.height,
            b.w * img.width,
            b.h * img.height
          );
          ectx.setLineDash([]);
        });
      }
    }

    // 2. Render clean metadata-free final output PNG for comparison & download
    const out = document.createElement('canvas');
    out.width = img.width;
    out.height = img.height;
    const octx = out.getContext('2d');
    if (octx) {
      octx.drawImage(img, 0, 0);
      boxes.forEach((b) => applyMaskToCtx(octx, img, b));
      const blob = await new Promise<Blob | null>((r) => out.toBlob(r, 'image/png'));
      if (blob) {
        const url = URL.createObjectURL(blob);
        setAfterUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
      }
    }
  }, [boxes, draftBox]);

  useEffect(() => {
    if (!sourceFile) return;
    const url = URL.createObjectURL(sourceFile);
    setBeforeUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return url;
    });

    const img = new Image();
    img.onload = () => {
      loadedImgRef.current = img;
      setImgDims({ w: img.width, h: img.height });
      setBoxes([]);
      renderImages();
    };
    img.src = url;
  }, [sourceFile]);

  useEffect(() => {
    renderImages();
  }, [renderImages]);

  const getNormCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = editorCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height))
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!loadedImgRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getNormCoords(e);
    dragStartRef.current = pt;
    setDraftBox({ x: pt.x, y: pt.y, w: 0.01, h: 0.01, style });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragStartRef.current) return;
    const pt = getNormCoords(e);
    const x = Math.min(dragStartRef.current.x, pt.x);
    const y = Math.min(dragStartRef.current.y, pt.y);
    const w = Math.abs(pt.x - dragStartRef.current.x);
    const h = Math.abs(pt.y - dragStartRef.current.y);
    setDraftBox({ x, y, w, h, style });
  };

  const handlePointerUp = () => {
    if (draftBox && draftBox.w > 0.015 && draftBox.h > 0.015) {
      setBoxes((prev) => [...prev, draftBox]);
    }
    dragStartRef.current = null;
    setDraftBox(null);
  };

  const handleLoadSampleId = async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 860;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, 860, 540);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, 860, 74);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('SAMPLE ID CARD • MOCK RECORD', 36, 46);
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('NAME:     AARAV K. SHARMA', 48, 160);
    ctx.fillText('PAN NO:   ABCDE1234F', 48, 220);
    ctx.fillText('AADHAAR:  4821 9034 1122', 48, 280);
    ctx.fillText('PHONE:    +91 98765 43210', 48, 340);
    ctx.fillText('DOB:      14/08/2001', 48, 400);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'));
    if (blob) {
      setSourceFile(new File([blob], 'sample-id-card.png', { type: 'image/png' }));
    }
  };

  return (
    <SplitWorkspace
      title="Sensitive-Info Redactor"
      subtitle="Blur or permanently blackout PAN, Aadhaar, phone numbers, and faces before sharing."
      badge="Privacy Mask"
      onBack={onBack}
      theme={theme}
      presets={
        <div className="flex flex-wrap items-center gap-2">
          {([
            { id: 'blur', label: 'PAN / Aadhaar Blur' },
            { id: 'blackout', label: 'Crimson-Safe Blackout' },
            { id: 'pixelate', label: 'Pixelate Mosaic' }
          ] as { id: 'blur' | 'blackout' | 'pixelate'; label: string }[]).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setStyle(m.id)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-mono transition-all ${
                style === m.id
                  ? 'bg-[#E51A24]/15 border-[#E51A24] text-[#FF6B73] font-semibold'
                  : isLight
                  ? 'bg-white border-[#E2E8F0] text-[#475569]'
                  : 'bg-[#131722] border-[#222838] text-[#9AA4B2]'
              }`}
            >
              {m.label}
            </button>
          ))}

          {sourceFile && (
            <>
              <button
                type="button"
                onClick={() => setBoxes((prev) => prev.slice(0, -1))}
                disabled={boxes.length === 0}
                className={`px-3 py-1.5 rounded-xl border text-xs font-mono flex items-center gap-1 disabled:opacity-40 ${
                  isLight ? 'bg-white border-[#CBD5E1] text-[#0F172A]' : 'border-[#222838]'
                }`}
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>Undo</span>
              </button>
              <button
                type="button"
                onClick={() => setBoxes([])}
                disabled={boxes.length === 0}
                className={`px-3 py-1.5 rounded-xl border text-xs font-mono flex items-center gap-1 disabled:opacity-40 ${
                  isLight ? 'bg-white border-[#FECACA] text-[#B91C1C]' : 'border-[#222838] text-[#FF6B73]'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear ({boxes.length})</span>
              </button>
            </>
          )}
        </div>
      }
      leftPane={
        <div className="space-y-4">
          {!sourceFile ? (
            <div className="space-y-3">
              <label
                className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                  isLight
                    ? 'border-[#CBD5E1] hover:border-[#1CC8FF] bg-[#F8FAFC]'
                    : 'border-[#222838] hover:border-[#1CC8FF] bg-[#0B0D12]'
                }`}
              >
                <Upload className="w-7 h-7 mb-2 text-[#E51A24]" />
                <span className="text-xs font-semibold">
                  Upload ID card, invoice, or screenshot to redact
                </span>
                <span className="text-[11px] font-mono text-[#9AA4B2] mt-1">
                  Draw boxes directly over sensitive numbers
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

              <button
                type="button"
                onClick={handleLoadSampleId}
                className="text-xs font-mono text-[#1CC8FF] hover:underline flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Load mock ID card sample</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-[#9AA4B2]">Drag across image to redact</span>
                <label className="text-[#1CC8FF] cursor-pointer hover:underline">
                  Change image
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
              </div>
              <canvas
                ref={editorCanvasRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                className={`w-full max-h-80 object-contain rounded-xl border cursor-crosshair touch-none ${
                  isLight ? 'border-[#CBD5E1] bg-[#F8FAFC]' : 'border-[#222838] bg-[#0B0D12]'
                }`}
              />
            </div>
          )}
        </div>
      }
      rightPane={
        <div className="space-y-4">
          {beforeUrl && afterUrl ? (
            <>
              <BeforeAfterSlider
                beforeUrl={beforeUrl}
                afterUrl={afterUrl}
                beforeLabel="Unredacted"
                afterLabel="Redacted"
                theme={theme}
              />

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <span className="text-[#9AA4B2]">
                  {imgDims.w}×{imgDims.h} px • {boxes.length} mask{boxes.length === 1 ? '' : 's'} baked
                </span>

                <a
                  href={afterUrl}
                  download={`redacted_${sourceFile?.name.replace(/\.[^.]+$/, '') || 'image'}.png`}
                  onClick={() => notifyToast('Redacted PNG downloaded (EXIF stripped)')}
                  className="px-4 py-2 rounded-xl bg-[#1CC8FF] hover:bg-[#00B4EE] text-[#0B0D12] font-semibold text-xs font-mono flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Clean PNG</span>
                </a>
              </div>
            </>
          ) : (
            <div className={`h-64 sm:h-80 rounded-xl border border-dashed flex items-center justify-center text-xs font-mono text-center p-6 ${
              isLight ? 'border-[#CBD5E1] bg-[#F8FAFC] text-[#64748B]' : 'border-[#222838] text-[#9AA4B2]'
            }`}>
              Upload an image and drag over sensitive text to preview flattened redaction.
            </div>
          )}
        </div>
      }
    />
  );
};
