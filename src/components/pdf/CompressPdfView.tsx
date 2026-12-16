import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Upload,
  Download,
  FileArchive,
  RefreshCw,
  Minimize2
} from 'lucide-react';
import { compressPdf } from '../../utils/pdfEngines';
import { ToolId } from '../../types';

interface CompressPdfViewProps {
  onBack: () => void;
  onNavigateToTool?: (id: ToolId) => void;
  theme?: 'dark' | 'light';
  initialFile?: File | null;
}

export const CompressPdfView: React.FC<CompressPdfViewProps> = ({
  onBack,
  onNavigateToTool,
  theme = 'dark',
  initialFile
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(initialFile || null);

  useEffect(() => {
    if (initialFile) {
      setSelectedFile(initialFile);
      setResult(null);
    }
  }, [initialFile]);
  const [level, setLevel] = useState<'low' | 'recommended' | 'extreme'>('recommended');
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<{
    url: string;
    originalSize: number;
    compressedSize: number;
    savedPercent: number;
  } | null>(null);
  const isLight = theme === 'light';

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (result?.url) URL.revokeObjectURL(result.url);
    setSelectedFile(file);
    setResult(null);
  };

  const handleCompress = async () => {
    if (!selectedFile) return;
    setIsProcessing(true);

    try {
      if (result?.url) URL.revokeObjectURL(result.url);
      const res = await compressPdf(selectedFile, level);
      const blob = new Blob([res.compressedBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setResult({
        url,
        originalSize: res.originalSize,
        compressedSize: res.compressedSize,
        savedPercent: res.savedPercent
      });
    } catch (err) {
      console.error('Compression error:', err);
      alert('Unable to compress selected PDF.');
    } finally {
      setIsProcessing(false);
    }
  };

  const formatSize = (bytes: number): string => {
    if (bytes >= 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
    return (bytes / 1024).toFixed(1) + ' KB';
  };

  return (
    <div className="max-w-4xl mx-auto px-3.5 sm:px-6 py-5 sm:py-8 space-y-5 sm:space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onBack}
          className={`flex items-center gap-1.5 text-xs font-mono transition-colors ${
            isLight ? 'text-[#3B5445] hover:text-[#0A2618]' : 'text-[#8AA898] hover:text-[#FAF7F2]'
          }`}
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to utilities</span>
        </button>

        <div className="flex items-center gap-2">
          {onNavigateToTool && (
            <button
              type="button"
              onClick={() => onNavigateToTool('mb-to-kb')}
              className={`px-3 py-1.5 rounded-xl border text-xs font-mono flex items-center gap-1.5 transition-all ${
                isLight
                  ? 'border-[#E8E1D3] bg-[#FFFDF9] hover:bg-[#F5F0E6] text-[#0A2618]'
                  : 'border-[#123826] bg-[#0A2419] hover:bg-[#0E3223] text-[#6EE7B7]'
              }`}
            >
              <Minimize2 className="w-3.5 h-3.5" />
              <span>Image MB → KB Compressor</span>
            </button>
          )}
          {selectedFile && (
            <button
              onClick={() => {
                if (result?.url) URL.revokeObjectURL(result.url);
                setSelectedFile(null);
                setResult(null);
              }}
              className={`text-xs font-mono ${isLight ? 'text-[#3B5445] hover:text-[#0A2618]' : 'text-[#8AA898] hover:text-[#FAF7F2]'}`}
            >
              Change document
            </button>
          )}
        </div>
      </div>

      <div className={`space-y-2 pb-4 border-b ${isLight ? 'border-[#E8E1D3]' : 'border-[#123826]'}`}>
        <h1 className="text-2xl sm:text-3xl font-serif font-bold tracking-tight text-[#0A2618] dark:text-[#FAF7F2]">
          Compress PDF
        </h1>
        <p className={`text-xs sm:text-sm max-w-xl leading-relaxed ${isLight ? 'text-[#3B5445]' : 'text-[#8AA898]'}`}>
          Reduce PDF file size by stripping unreferenced metadata, deduplicating fonts, and compressing binary object streams 100% client-side in RAM.
        </p>
      </div>

      {!selectedFile ? (
        <label className={`border-2 border-dashed rounded-2xl p-7 sm:p-12 flex flex-col items-center justify-center cursor-pointer transition-all text-center ${
          isLight
            ? 'border-[#DDD3C1] hover:border-[#1E5638] bg-[#FFFDF9]/80'
            : 'border-[#194E36] hover:border-[#6EE7B7] bg-[#0A2419]/60'
        }`}>
          <Upload className={`w-8 h-8 mb-3 ${isLight ? 'text-[#2D4A39]' : 'text-[#6EE7B7]'}`} />
          <span className="text-sm font-serif font-bold text-[#0A2618] dark:text-[#FAF7F2]">
            Click to upload PDF
          </span>
          <span className={`text-xs font-mono mt-1 ${isLight ? 'text-[#3B5445]' : 'text-[#8AA898]'}`}>
            Select a PDF to compress in browser RAM
          </span>
          <input type="file" accept=".pdf" onChange={handleFileUpload} className="hidden" />
        </label>
      ) : (
        <div className="space-y-5">
          {/* File summary */}
          <div className={`p-4 border rounded-2xl flex items-center justify-between text-xs ${
            isLight ? 'bg-[#FFFDF9] border-[#E8E1D3]' : 'bg-[#0A2419] border-[#123826]'
          }`}>
            <div className="flex items-center gap-2.5 truncate">
              <FileArchive className="w-4 h-4 text-emerald-500 shrink-0" />
              <div className="truncate">
                <span className="font-medium block truncate text-[#0A2618] dark:text-[#FAF7F2]">
                  {selectedFile.name}
                </span>
                <span className={`font-mono text-[11px] ${isLight ? 'text-[#3B5445]' : 'text-[#8AA898]'}`}>
                  Original size: {formatSize(selectedFile.size)}
                </span>
              </div>
            </div>
            <span className={`font-mono text-xs ${isLight ? 'text-[#3B5445]' : 'text-[#8AA898]'}`}>
              Client-side
            </span>
          </div>

          {/* Compression Tiers */}
          <div className={`p-5 border rounded-2xl space-y-4 text-xs ${
            isLight ? 'bg-[#FFFDF9] border-[#E8E1D3]' : 'bg-[#0A2419] border-[#123826]'
          }`}>
            <span className={`font-mono text-[11px] uppercase block ${isLight ? 'text-[#3B5445]' : 'text-[#8AA898]'}`}>
              Compression Level
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => { setLevel('extreme'); setResult(null); }}
                className={`p-3.5 rounded-xl border text-left transition-colors ${
                  level === 'extreme'
                    ? isLight ? 'bg-[#EFE9DC] border-[#0A2618]' : 'bg-[#0D2E20] border-[#6EE7B7]'
                    : isLight ? 'border-[#E8E1D3] hover:border-[#1E5638]' : 'border-[#123826] hover:border-[#194E36]'
                }`}
              >
                <div className="font-semibold text-[#0A2618] dark:text-[#FAF7F2]">Extreme (Low-KB)</div>
                <div className={`text-[11px] mt-0.5 ${isLight ? 'text-[#3B5445]' : 'text-[#8AA898]'}`}>
                  Maximum stream packing & metadata strip
                </div>
              </button>

              <button
                type="button"
                onClick={() => { setLevel('recommended'); setResult(null); }}
                className={`p-3.5 rounded-xl border text-left transition-colors ${
                  level === 'recommended'
                    ? isLight ? 'bg-[#EFE9DC] border-[#0A2618]' : 'bg-[#0D2E20] border-[#6EE7B7]'
                    : isLight ? 'border-[#E8E1D3] hover:border-[#1E5638]' : 'border-[#123826] hover:border-[#194E36]'
                }`}
              >
                <div className="font-semibold text-[#0A2618] dark:text-[#FAF7F2]">Recommended</div>
                <div className={`text-[11px] mt-0.5 ${isLight ? 'text-[#3B5445]' : 'text-[#8AA898]'}`}>
                  Balanced quality and file size
                </div>
              </button>

              <button
                type="button"
                onClick={() => { setLevel('low'); setResult(null); }}
                className={`p-3.5 rounded-xl border text-left transition-colors ${
                  level === 'low'
                    ? isLight ? 'bg-[#EFE9DC] border-[#0A2618]' : 'bg-[#0D2E20] border-[#6EE7B7]'
                    : isLight ? 'border-[#E8E1D3] hover:border-[#1E5638]' : 'border-[#123826] hover:border-[#194E36]'
                }`}
              >
                <div className="font-semibold text-[#0A2618] dark:text-[#FAF7F2]">Low</div>
                <div className={`text-[11px] mt-0.5 ${isLight ? 'text-[#3B5445]' : 'text-[#8AA898]'}`}>
                  High fidelity, strips metadata only
                </div>
              </button>
            </div>

            <button
              onClick={handleCompress}
              disabled={isProcessing}
              className={`px-5 py-2.5 font-mono font-semibold text-xs rounded-xl transition-colors flex items-center gap-2 ${
                isLight
                  ? 'bg-[#0A2618] text-[#FAF7F2] hover:bg-[#12432B]'
                  : 'bg-[#FAF7F2] text-[#061A12] hover:bg-[#EAE4D8]'
              }`}
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Compressing document...</span>
                </>
              ) : (
                <span>Compress PDF</span>
              )}
            </button>
          </div>

          {/* Result Readout */}
          {result && (
            <div className={`p-4 border rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs ${
              isLight ? 'bg-[#FFFDF9] border-[#E8E1D3]' : 'bg-[#0A2419] border-[#123826]'
            }`}>
              <div className="space-y-1 font-mono">
                <div className="flex items-center gap-3">
                  <span className={isLight ? 'text-[#3B5445]' : 'text-[#8AA898]'}>
                    Original: {formatSize(result.originalSize)}
                  </span>
                  <span>→</span>
                  <span className="font-semibold text-emerald-600 dark:text-[#6EE7B7]">
                    Compressed: {formatSize(result.compressedSize)}
                  </span>
                </div>
                <div className={`text-[11px] ${isLight ? 'text-[#3B5445]' : 'text-[#8AA898]'}`}>
                  {result.savedPercent > 0
                    ? `${result.savedPercent}% file size reduction`
                    : 'PDF streams are already densely compressed (use Image MB → KB Compressor for scanned photos before converting to PDF).'}
                </div>
              </div>

              <a
                href={result.url}
                download={`compressed_${selectedFile.name}`}
                className={`px-5 py-2.5 font-mono font-semibold text-xs rounded-xl transition-colors flex items-center gap-1.5 shrink-0 ${
                  isLight
                    ? 'bg-[#0A2618] text-[#FAF7F2] hover:bg-[#12432B]'
                    : 'bg-[#FAF7F2] text-[#061A12] hover:bg-[#EAE4D8]'
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Compressed PDF</span>
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
