import React, { useState, useRef, useEffect } from 'react';
import { Camera, CameraOff, RotateCcw } from 'lucide-react';
import { SplitWorkspace } from '../common/SplitWorkspace';
import { notifyToast } from '../common/Toast';

interface CvPostureViewProps {
  onBack: () => void;
  theme?: 'dark' | 'light';
}

export const CvPostureView: React.FC<CvPostureViewProps> = ({
  onBack,
  theme = 'dark'
}) => {
  const isLight = theme === 'light';
  const [isActive, setIsActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [postureStatus, setPostureStatus] = useState<'Optimal' | 'Check Slouch' | 'Idle'>('Idle');
  const [postureScore, setPostureScore] = useState<number>(100);
  const [secondsElapsed, setSecondsElapsed] = useState<number>(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const baselineYRef = useRef<number | null>(null);

  const stopCamera = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setIsActive(false);
    setPostureStatus('Idle');
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  useEffect(() => {
    if (!isActive) return;
    const timer = setInterval(() => setSecondsElapsed((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [isActive]);

  const startCamera = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera API is unavailable in this browser context.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false
      });
      streamRef.current = stream;
      setIsActive(true);
      baselineYRef.current = null;

      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
        analyzeLoop();
      });
    } catch (err: any) {
      setError(err?.message || 'Camera permission declined or no webcam found.');
    }
  };

  const analyzeLoop = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !streamRef.current) return;

    const ctx = canvas.getContext('2d');
    if (ctx && video.readyState >= 2) {
      canvas.width = 320;
      canvas.height = 240;
      ctx.save();
      ctx.translate(320, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, 0, 0, 320, 240);
      ctx.restore();

      // Local luminance-weighted upper silhouette centroid for slouch monitoring
      const data = ctx.getImageData(80, 20, 160, 180).data;
      let weightedY = 0;
      let weightSum = 0;
      for (let y = 0; y < 180; y += 4) {
        for (let x = 0; x < 160; x += 4) {
          const idx = (y * 160 + x) * 4;
          const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
          // Focus on foreground contrast shift
          const w = lum < 175 ? 1 : 0.15;
          weightedY += y * w;
          weightSum += w;
        }
      }
      const centerY = weightSum > 0 ? weightedY / weightSum : 90;
      if (baselineYRef.current === null) {
        baselineYRef.current = centerY;
      }

      const drift = centerY - baselineYRef.current;
      if (drift > 14) {
        setPostureStatus('Check Slouch');
        setPostureScore((s) => Math.max(45, s - 1));
      } else {
        setPostureStatus('Optimal');
        setPostureScore((s) => Math.min(100, s + 1));
      }

      // Draw alignment guide overlay on local preview canvas
      ctx.strokeStyle = drift > 14 ? '#E51A24' : '#1CC8FF';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      const guideY = 20 + (baselineYRef.current ?? 85);
      ctx.beginPath();
      ctx.moveTo(40, guideY);
      ctx.lineTo(280, guideY);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    rafRef.current = requestAnimationFrame(analyzeLoop);
  };

  const handleRecalibrate = () => {
    baselineYRef.current = null;
    setPostureScore(100);
    setSecondsElapsed(0);
    notifyToast('Posture baseline recalibrated');
  };

  const mins = Math.floor(secondsElapsed / 60);
  const secs = String(secondsElapsed % 60).padStart(2, '0');

  return (
    <SplitWorkspace
      title="Webcam Posture & Gesture Coach"
      subtitle="On-device webcam alignment monitor & break timer. Zero video frames ever leave RAM."
      badge="Computer Vision"
      onBack={onBack}
      theme={theme}
      leftPane={
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            {!isActive ? (
              <button
                type="button"
                onClick={startCamera}
                className="px-4 py-2.5 rounded-xl bg-[#1CC8FF] hover:bg-[#00B4EE] text-[#0B0D12] font-semibold text-xs font-mono flex items-center gap-2"
              >
                <Camera className="w-4 h-4" />
                <span>Start Local Webcam Coach</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="px-4 py-2.5 rounded-xl bg-[#E51A24] hover:bg-[#C8161E] text-white font-semibold text-xs font-mono flex items-center gap-2"
                >
                  <CameraOff className="w-4 h-4" />
                  <span>Stop Camera</span>
                </button>
                <button
                  type="button"
                  onClick={handleRecalibrate}
                  className={`px-3.5 py-2.5 rounded-xl border text-xs font-mono flex items-center gap-1.5 ${
                    isLight
                      ? 'bg-[#F8FAFC] border-[#CBD5E1] text-[#0F172A] hover:border-[#0284C7]'
                      : 'border-[#222838] hover:border-[#1CC8FF]'
                  }`}
                >
                  <RotateCcw className={`w-3.5 h-3.5 ${isLight ? 'text-[#0284C7]' : 'text-[#1CC8FF]'}`} />
                  <span>Recalibrate Upright</span>
                </button>
              </>
            )}
          </div>

          {error && (
            <div className="p-3 rounded-xl border border-[#E51A24]/40 bg-[#E51A24]/10 text-xs font-mono text-[#FF6B73]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 text-xs font-mono">
            <div className={`p-3.5 rounded-xl border ${
              isLight ? 'bg-[#F8FAFC] border-[#E2E8F0]' : 'bg-[#0B0D12] border-[#222838]'
            }`}>
              <div className="text-[10px] uppercase text-[#64748B] dark:text-[#9AA4B2]">Posture Status</div>
              <div className={`text-sm font-bold mt-1 ${
                postureStatus === 'Check Slouch'
                  ? 'text-[#E51A24]'
                  : postureStatus === 'Optimal'
                  ? isLight ? 'text-[#0284C7]' : 'text-[#1CC8FF]'
                  : 'text-[#64748B] dark:text-[#9AA4B2]'
              }`}>
                {postureStatus}
              </div>
            </div>

            <div className={`p-3.5 rounded-xl border ${
              isLight ? 'bg-[#F8FAFC] border-[#E2E8F0]' : 'bg-[#0B0D12] border-[#222838]'
            }`}>
              <div className="text-[10px] uppercase text-[#64748B] dark:text-[#9AA4B2]">Session / Score</div>
              <div className={`text-sm font-bold mt-1 ${isLight ? 'text-[#0F172A]' : 'text-[#F4F7FA]'}`}>
                {mins}:{secs} • {postureScore}%
              </div>
            </div>
          </div>

          <p className="text-xs text-[#9AA4B2] leading-relaxed">
            Sit upright when clicking Start or Recalibrate. The cyan baseline tracks vertical shoulder/head drift locally in browser memory.
          </p>
        </div>
      }
      rightPane={
        <div className="space-y-3">
          <video ref={videoRef} playsInline muted className="hidden" />
          <div className={`h-64 sm:h-80 rounded-xl border overflow-hidden flex items-center justify-center ${
            isLight ? 'bg-[#F8FAFC] border-[#E2E8F0]' : 'bg-[#0B0D12] border-[#222838]'
          }`}>
            {isActive ? (
              <canvas ref={canvasRef} className="w-full h-full object-contain" />
            ) : (
              <div className="text-center space-y-2 p-6">
                <Camera className="w-8 h-8 mx-auto text-[#9AA4B2] opacity-50" />
                <div className="text-xs font-mono text-[#9AA4B2]">
                  Camera inactive • Click "Start Local Webcam Coach" on the left
                </div>
              </div>
            )}
          </div>
        </div>
      }
    />
  );
};
