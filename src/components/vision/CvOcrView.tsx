import React, { useState, useEffect } from 'react';
import { Upload, Copy, Download, Sparkles, RefreshCw } from 'lucide-react';
import { SplitWorkspace } from '../common/SplitWorkspace';
import { notifyToast } from '../common/Toast';

interface CvOcrViewProps {
  onBack: () => void;
  theme?: 'dark' | 'light';
  initialFile?: File | null;
}

export const CvOcrView: React.FC<CvOcrViewProps> = ({
  onBack,
  theme = 'dark',
  initialFile
}) => {
  const isLight = theme === 'light';
  const [sourceFile, setSourceFile] = useState<File | null>(initialFile || null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [language, setLanguage] = useState<'en' | 'hi'>('en');
  const [extractedText, setExtractedText] = useState<string>('');
  const [isScanning, setIsScanning] = useState(false);
  const [detectorStatus, setDetectorStatus] = useState<string>('Ready');

  useEffect(() => {
    if (initialFile) setSourceFile(initialFile);
  }, [initialFile]);

  const runLocalOcr = async (file: File) => {
    setIsScanning(true);
    setDetectorStatus('Preprocessing high-contrast bitmap in RAM...');
    const url = URL.createObjectURL(file);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return url;
    });

    try {
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Image decode failed'));
        img.src = url;
      });

      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        // Contrast threshold for cleaner text detection
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const d = imgData.data;
        for (let i = 0; i < d.length; i += 4) {
          const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          const boost = gray > 145 ? 255 : gray < 95 ? 0 : gray;
          d[i] = d[i + 1] = d[i + 2] = boost;
        }
        ctx.putImageData(imgData, 0, 0);
      }

      const TextDetectorCtor = (window as any).TextDetector;
      if (TextDetectorCtor) {
        setDetectorStatus('Running native browser TextDetector...');
        const detector = new TextDetectorCtor();
        const bitmap = await createImageBitmap(canvas);
        const blocks = await detector.detect(bitmap);
        if (blocks && blocks.length > 0) {
          const text = blocks.map((b: any) => b.rawValue).join('\n');
          setExtractedText(text);
          setDetectorStatus(`Detected ${blocks.length} text block(s) 100% locally`);
          return;
        }
      }

      setDetectorStatus('Preprocessed cleanly • Browser TextDetector flag unavailable');
      setExtractedText(
        `[Image preprocessed locally: ${file.name} (${img.width}×${img.height}px)]\n\n` +
          `Tip: Your browser does not expose the native TextDetector API yet.\n` +
          `• In Chrome/Edge, enable chrome://flags/#enable-experimental-web-platform-features for instant hardware OCR.\n` +
          `• Or paste / transcribe lines here to extract Indian phone numbers, emails, PAN, or dates automatically below.`
      );
    } catch {
      setDetectorStatus('Unable to read image');
    } finally {
      setIsScanning(false);
    }
  };

  useEffect(() => {
    if (sourceFile) runLocalOcr(sourceFile);
  }, [sourceFile]);

  const detectedPhones = extractedText.match(/(?:\+91[\s-]?)?[6-9]\d{9}/g) || [];
  const detectedEmails = extractedText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-z]{2,}/gi) || [];
  const detectedPan = extractedText.match(/\b[A-Z]{5}[0-9]{4}[A-Z]\b/g) || [];

  const handleCopy = () => {
    if (!extractedText) return;
    navigator.clipboard.writeText(extractedText);
    notifyToast('OCR text copied to clipboard');
  };

  const handleDownload = () => {
    if (!extractedText) return;
    const blob = new Blob([extractedText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vayun_ocr_output.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notifyToast('OCR text downloaded (.txt)');
  };

  return (
    <SplitWorkspace
      title="Offline OCR (EN / HI)"
      subtitle="Extract text & structured entities (Phone, Email, PAN) from screenshots or notes locally."
      badge="Computer Vision"
      onBack={onBack}
      theme={theme}
      presets={
        <div className="flex flex-wrap items-center gap-2">
          {(['en', 'hi'] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => setLanguage(lang)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-mono transition-all ${
                language === lang
                  ? isLight
                    ? 'bg-[#0284C7]/12 border-[#0284C7] text-[#0284C7] font-semibold'
                    : 'bg-[#1CC8FF]/15 border-[#1CC8FF] text-[#1CC8FF] font-semibold'
                  : isLight
                  ? 'bg-white border-[#CBD5E1] text-[#475569]'
                  : 'bg-[#131722] border-[#222838] text-[#9AA4B2]'
              }`}
            >
              {lang === 'en' ? 'English (EN)' : 'Hindi / Devanagari (HI)'}
            </button>
          ))}
          <button
            type="button"
            onClick={() =>
              setExtractedText(
                language === 'hi'
                  ? 'नाम: आरव शर्मा\nफ़ोन: +91 9876543210\nईमेल: aarav@startup.in\nPAN: ABCDE1234F'
                  : 'Applicant: Priya Patel\nPhone: +91 9820112233\nEmail: priya@vayun.xyz\nPAN: BNZAA2318J\nCity: Bengaluru'
              )
            }
            className={`px-3 py-1.5 rounded-xl border text-xs font-mono flex items-center gap-1.5 ${
              isLight
                ? 'bg-white border-[#CBD5E1] text-[#0284C7] hover:border-[#0284C7]'
                : 'border-[#222838] text-[#1CC8FF] hover:border-[#1CC8FF]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Load Sample Text</span>
          </button>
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
              {sourceFile ? sourceFile.name : 'Upload screenshot, bill, or handwritten note'}
            </span>
            <span className="text-[11px] font-mono text-[#9AA4B2] mt-1">
              {detectorStatus}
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

          {previewUrl && (
            <div className={`rounded-xl border overflow-hidden h-56 flex items-center justify-center ${
              isLight ? 'border-[#CBD5E1] bg-[#F8FAFC]' : 'border-[#222838] bg-[#0B0D12]'
            }`}>
              <img src={previewUrl} alt="OCR source" className="max-h-full max-w-full object-contain" />
            </div>
          )}

          {(detectedPhones.length > 0 || detectedEmails.length > 0 || detectedPan.length > 0) && (
            <div className={`p-3 rounded-xl border space-y-1.5 text-xs font-mono ${
              isLight ? 'bg-[#F8FAFC] border-[#E2E8F0]' : 'bg-[#0B0D12] border-[#222838]'
            }`}>
              <div className="text-[10px] uppercase text-[#1CC8FF] font-semibold">Auto-Extracted Entities</div>
              {detectedPhones.length > 0 && <div>Phone: {detectedPhones.join(', ')}</div>}
              {detectedEmails.length > 0 && <div>Email: {detectedEmails.join(', ')}</div>}
              {detectedPan.length > 0 && <div>PAN: {detectedPan.join(', ')}</div>}
            </div>
          )}
        </div>
      }
      rightPane={
        <div className="space-y-3 flex flex-col h-full">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-[#9AA4B2]">
              {isScanning ? (
                <span className="flex items-center gap-1.5 text-[#1CC8FF]">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  Scanning...
                </span>
              ) : (
                `${extractedText.length} chars • ${extractedText ? extractedText.trim().split(/\s+/).length : 0} words`
              )}
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownload}
                disabled={!extractedText}
                className={`px-3 py-1.5 rounded-lg border text-xs font-mono flex items-center gap-1.5 disabled:opacity-40 ${
                  isLight
                    ? 'bg-white border-[#CBD5E1] text-[#0F172A] hover:border-[#0284C7]'
                    : 'border-[#222838] hover:border-[#1CC8FF]'
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>.TXT</span>
              </button>
              <button
                type="button"
                onClick={handleCopy}
                disabled={!extractedText}
                className="px-3.5 py-1.5 rounded-lg bg-[#1CC8FF] hover:bg-[#00B4EE] text-[#0B0D12] font-semibold text-xs font-mono flex items-center gap-1.5 disabled:opacity-40"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </button>
            </div>
          </div>

          <textarea
            value={extractedText}
            onChange={(e) => setExtractedText(e.target.value)}
            placeholder="Extracted text appears here (editable)..."
            rows={12}
            className={`w-full flex-1 min-h-[240px] p-3 rounded-xl border font-mono text-xs leading-relaxed focus:outline-hidden focus:border-[#1CC8FF] ${
              isLight ? 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0B0D12]' : 'bg-[#0B0D12] border-[#222838] text-[#F4F7FA]'
            }`}
          />
        </div>
      }
    />
  );
};
