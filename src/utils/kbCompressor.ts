export type OutputImageFormat = 'image/jpeg' | 'image/webp' | 'image/png';

export type DimensionPreset = 'auto' | 'passport' | 'signature' | 'hd-1200' | 'web-800';

export interface ImageCompressionOptions {
  targetKb: number;
  format: OutputImageFormat;
  preset?: DimensionPreset;
}

export interface ImageCompressionResult {
  blob: Blob;
  url: string;
  originalSize: number;
  compressedSize: number;
  savedPercent: number;
  width: number;
  height: number;
  originalWidth: number;
  originalHeight: number;
  qualityUsed: number;
  targetMet: boolean;
  format: OutputImageFormat;
  fileName: string;
}

export function formatFileBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function loadImageFromFile(file: File): Promise<{ img: HTMLImageElement; revoke: () => void }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, revoke: () => URL.revokeObjectURL(objectUrl) });
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Unable to decode image "${file.name}".`));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  format: OutputImageFormat,
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Canvas encoding returned empty output.'));
          return;
        }
        resolve(blob);
      },
      format,
      format === 'image/png' ? undefined : quality
    );
  });
}

function renderToCanvas(
  img: HTMLImageElement,
  targetW: number,
  targetH: number,
  format: OutputImageFormat
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(targetW));
  canvas.height = Math.max(1, Math.round(targetH));
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // JPEG does not support alpha; fill cream/white matte to avoid black transparency artifacts
  if (format === 'image/jpeg') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function computeInitialDimensions(
  origW: number,
  origH: number,
  preset: DimensionPreset = 'auto'
): { width: number; height: number } {
  let maxEdge = Infinity;
  if (preset === 'passport') maxEdge = 600;
  else if (preset === 'signature') maxEdge = 420;
  else if (preset === 'hd-1200') maxEdge = 1200;
  else if (preset === 'web-800') maxEdge = 800;

  if (!Number.isFinite(maxEdge) || (origW <= maxEdge && origH <= maxEdge)) {
    return { width: origW, height: origH };
  }

  const ratio = Math.min(maxEdge / origW, maxEdge / origH);
  return {
    width: Math.max(1, Math.round(origW * ratio)),
    height: Math.max(1, Math.round(origH * ratio))
  };
}

function buildOutputFilename(originalName: string, sizeBytes: number, format: OutputImageFormat): string {
  const base = originalName.replace(/\.[^.]+$/, '');
  const ext = format === 'image/webp' ? 'webp' : format === 'image/png' ? 'png' : 'jpg';
  const kbLabel = Math.max(1, Math.round(sizeBytes / 1024));
  return `${base}_${kbLabel}kb.${ext}`;
}

/**
 * Compresses an image file (MB -> exact target KB) 100% client-side in browser RAM
 * using binary search over encoder quality and progressive adaptive downscaling.
 */
export async function compressImageToTargetKb(
  file: File,
  options: ImageCompressionOptions
): Promise<ImageCompressionResult> {
  const { img, revoke } = await loadImageFromFile(file);

  try {
    const originalWidth = img.naturalWidth || img.width;
    const originalHeight = img.naturalHeight || img.height;
    // Aim slightly below targetKb * 1000 so result passes both SI (1000) and IEC (1024) upload checks
    const targetBytes = Math.max(1024, Math.floor(options.targetKb * 990));

    const baseDims = computeInitialDimensions(originalWidth, originalHeight, options.preset);
    let currentScale = 1.0;
    let bestBlob: Blob | null = null;
    let bestQuality = 0.85;
    let bestWidth = baseDims.width;
    let bestHeight = baseDims.height;

    const scaleSteps = options.format === 'image/png'
      ? [1.0, 0.85, 0.72, 0.6, 0.48, 0.38, 0.28, 0.2, 0.14]
      : [1.0, 0.82, 0.66, 0.52, 0.4, 0.3, 0.22, 0.15];

    for (const scale of scaleSteps) {
      currentScale = scale;
      const w = Math.max(32, Math.round(baseDims.width * currentScale));
      const h = Math.max(32, Math.round(baseDims.height * currentScale));
      const canvas = renderToCanvas(img, w, h, options.format);

      if (options.format === 'image/png') {
        const blob = await canvasToBlob(canvas, 'image/png', 1);
        bestBlob = blob;
        bestQuality = 1;
        bestWidth = w;
        bestHeight = h;
        if (blob.size <= targetBytes) {
          break;
        }
        continue;
      }

      // Check minimum reasonable quality at this scale first
      const minQualBlob = await canvasToBlob(canvas, options.format, 0.08);
      if (minQualBlob.size > targetBytes) {
        bestBlob = minQualBlob;
        bestQuality = 0.08;
        bestWidth = w;
        bestHeight = h;
        // Still too large at this scale -> step down resolution
        continue;
      }

      // Binary search quality between 0.08 and 0.94 to maximize visual crispness under targetBytes
      let low = 0.08;
      let high = 0.94;
      let candidateBlob = minQualBlob;
      let candidateQuality = 0.08;

      for (let iter = 0; iter < 8; iter++) {
        const mid = (low + high) / 2;
        const probe = await canvasToBlob(canvas, options.format, mid);
        if (probe.size <= targetBytes) {
          candidateBlob = probe;
          candidateQuality = mid;
          low = mid;
        } else {
          high = mid;
        }
      }

      bestBlob = candidateBlob;
      bestQuality = candidateQuality;
      bestWidth = w;
      bestHeight = h;
      break;
    }

    if (!bestBlob) {
      throw new Error('Compression failed to generate output.');
    }

    const compressedSize = bestBlob.size;
    const savedPercent = file.size > 0
      ? Math.max(0, Math.round(((file.size - compressedSize) / file.size) * 100))
      : 0;

    return {
      blob: bestBlob,
      url: URL.createObjectURL(bestBlob),
      originalSize: file.size,
      compressedSize,
      savedPercent,
      width: bestWidth,
      height: bestHeight,
      originalWidth,
      originalHeight,
      qualityUsed: Math.round(bestQuality * 100),
      targetMet: compressedSize <= options.targetKb * 1024,
      format: options.format,
      fileName: buildOutputFilename(file.name, compressedSize, options.format)
    };
  } finally {
    revoke();
  }
}
