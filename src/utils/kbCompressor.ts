import {
  PDFDocument,
  PDFName,
  PDFNumber,
  PDFRawStream
} from 'pdf-lib';

export type OutputImageFormat = 'image/jpeg' | 'image/webp' | 'image/png';

export type DimensionPreset = 'auto' | 'passport' | 'signature' | 'hd-1200' | 'web-800';

export interface CompressionOptions {
  targetKb: number;
  format: OutputImageFormat;
  preset?: DimensionPreset;
}

export interface CompressionResult {
  kind: 'image' | 'pdf' | 'archive';
  blob: Blob;
  url: string;
  originalSize: number;
  compressedSize: number;
  savedPercent: number;
  width?: number;
  height?: number;
  originalWidth?: number;
  originalHeight?: number;
  qualityUsed?: number;
  imagesRecompressed?: number;
  targetMet: boolean;
  formatLabel: string;
  mimeType: string;
  fileName: string;
}

// Keep backward-compatible aliases
export type ImageCompressionOptions = CompressionOptions;
export type ImageCompressionResult = CompressionResult;

export function formatFileBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function loadImageFromBlob(blob: Blob, label: string): Promise<{ img: HTMLImageElement; revoke: () => void }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => resolve({ img, revoke: () => URL.revokeObjectURL(objectUrl) });
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Unable to decode image "${label}".`));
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

function buildOutputFilename(originalName: string, sizeBytes: number, ext: string): string {
  const base = originalName.replace(/\.[^.]+$/, '');
  const kbLabel = Math.max(1, Math.round(sizeBytes / 1024));
  return `${base}_${kbLabel}kb.${ext}`;
}

/**
 * Compresses large MB images down to exact target KB 100% client-side in RAM
 * using binary search over encoder quality and progressive adaptive downscaling.
 */
export async function compressImageToTargetKb(
  file: File,
  options: CompressionOptions
): Promise<CompressionResult> {
  const { img, revoke } = await loadImageFromBlob(file, file.name);

  try {
    const originalWidth = img.naturalWidth || img.width;
    const originalHeight = img.naturalHeight || img.height;
    const targetBytes = Math.max(1024, Math.floor(options.targetKb * 990));

    const baseDims = computeInitialDimensions(originalWidth, originalHeight, options.preset);
    let bestBlob: Blob | null = null;
    let bestQuality = 0.85;
    let bestWidth = baseDims.width;
    let bestHeight = baseDims.height;

    const scaleSteps =
      options.format === 'image/png'
        ? [1.0, 0.85, 0.72, 0.6, 0.48, 0.38, 0.28, 0.2, 0.14, 0.09]
        : [1.0, 0.82, 0.66, 0.52, 0.4, 0.3, 0.22, 0.15, 0.1];

    for (const scale of scaleSteps) {
      const w = Math.max(32, Math.round(baseDims.width * scale));
      const h = Math.max(32, Math.round(baseDims.height * scale));
      const canvas = renderToCanvas(img, w, h, options.format);

      if (options.format === 'image/png') {
        const blob = await canvasToBlob(canvas, 'image/png', 1);
        bestBlob = blob;
        bestQuality = 1;
        bestWidth = w;
        bestHeight = h;
        if (blob.size <= targetBytes) break;
        continue;
      }

      const minQualBlob = await canvasToBlob(canvas, options.format, 0.08);
      if (minQualBlob.size > targetBytes) {
        bestBlob = minQualBlob;
        bestQuality = 0.08;
        bestWidth = w;
        bestHeight = h;
        continue;
      }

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
    const savedPercent =
      file.size > 0
        ? Math.max(0, Math.round(((file.size - compressedSize) / file.size) * 100))
        : 0;
    const ext =
      options.format === 'image/webp' ? 'webp' : options.format === 'image/png' ? 'png' : 'jpg';

    return {
      kind: 'image',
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
      formatLabel: ext.toUpperCase(),
      mimeType: options.format,
      fileName: buildOutputFilename(file.name, compressedSize, ext)
    };
  } finally {
    revoke();
  }
}

async function recompressEmbeddedJpeg(
  jpegBytes: Uint8Array,
  scale: number,
  quality: number
): Promise<{ bytes: Uint8Array; width: number; height: number } | null> {
  const copy = new Uint8Array(jpegBytes.length);
  copy.set(jpegBytes);
  const blob = new Blob([copy.buffer], { type: 'image/jpeg' });
  const { img, revoke } = await loadImageFromBlob(blob, 'embedded-pdf-image');
  try {
    const origW = img.naturalWidth || img.width;
    const origH = img.naturalHeight || img.height;
    if (origW < 40 || origH < 40) return null;

    const newW = Math.max(40, Math.round(origW * scale));
    const newH = Math.max(40, Math.round(origH * scale));
    const canvas = renderToCanvas(img, newW, newH, 'image/jpeg');
    const compressedBlob = await canvasToBlob(canvas, 'image/jpeg', quality);
    const outBuffer = await compressedBlob.arrayBuffer();
    return {
      bytes: new Uint8Array(outBuffer),
      width: newW,
      height: newH
    };
  } catch {
    return null;
  } finally {
    revoke();
  }
}

/**
 * Compresses large MB PDFs in browser RAM by stripping metadata, packing object streams,
 * and progressively downscaling/recompressing safe embedded JPEG XObjects.
 */
export async function compressPdfToTargetKb(
  file: File,
  targetKb: number
): Promise<CompressionResult> {
  const sourceBytes = new Uint8Array(await file.arrayBuffer());
  const targetBytes = Math.max(10 * 1024, Math.floor(targetKb * 1024));

  // Progressive passes from gentle to aggressive depending on targetKb
  const ratioNeeded = file.size > 0 ? targetBytes / file.size : 1;
  const passes =
    ratioNeeded < 0.25
      ? [
          { scale: 0.65, quality: 0.55 },
          { scale: 0.42, quality: 0.36 },
          { scale: 0.28, quality: 0.24 }
        ]
      : ratioNeeded < 0.6
      ? [
          { scale: 0.8, quality: 0.65 },
          { scale: 0.55, quality: 0.42 }
        ]
      : [{ scale: 0.9, quality: 0.72 }];

  let bestBytes: Uint8Array = sourceBytes;
  let totalImagesRecompressed = 0;

  for (const pass of passes) {
    const doc = await PDFDocument.load(sourceBytes, { ignoreEncryption: true });
    doc.setTitle('');
    doc.setAuthor('');
    doc.setSubject('');
    doc.setKeywords([]);
    doc.setProducer('vayun.xyz');
    doc.setCreator('vayun.xyz');

    let passRecompressed = 0;
    const indirectObjects = doc.context.enumerateIndirectObjects();

    for (const [ref, obj] of indirectObjects) {
      if (!(obj instanceof PDFRawStream)) continue;
      const dict = obj.dict;
      const subtype = dict.lookupMaybe(PDFName.of('Subtype'), PDFName);
      if (subtype !== PDFName.of('Image')) continue;

      const filter = dict.lookupMaybe(PDFName.of('Filter'), PDFName);
      if (filter !== PDFName.of('DCTDecode')) continue;

      // Skip masked or CMYK/Indexed images to guarantee visual color integrity
      if (dict.has(PDFName.of('SMask')) || dict.has(PDFName.of('Mask')) || dict.has(PDFName.of('Decode'))) {
        continue;
      }
      const cs = dict.lookupMaybe(PDFName.of('ColorSpace'), PDFName);
      if (cs && cs !== PDFName.of('DeviceRGB') && cs !== PDFName.of('DeviceGray')) {
        continue;
      }

      const rawBytes = obj.getContents();
      if (rawBytes.length < 15 * 1024) continue;

      const recompressed = await recompressEmbeddedJpeg(rawBytes, pass.scale, pass.quality);
      if (recompressed && recompressed.bytes.length < rawBytes.length * 0.9) {
        const clonedDict = dict.clone(doc.context);
        clonedDict.set(PDFName.of('Width'), PDFNumber.of(recompressed.width));
        clonedDict.set(PDFName.of('Height'), PDFNumber.of(recompressed.height));
        clonedDict.set(PDFName.of('Length'), PDFNumber.of(recompressed.bytes.length));
        clonedDict.set(PDFName.of('ColorSpace'), PDFName.of('DeviceRGB'));
        clonedDict.set(PDFName.of('BitsPerComponent'), PDFNumber.of(8));
        doc.context.assign(ref, PDFRawStream.of(clonedDict, recompressed.bytes));
        passRecompressed++;
      }
    }

    const packedBytes = await doc.save({
      useObjectStreams: true,
      addDefaultPage: false,
      updateFieldAppearances: false,
      objectsPerTick: 100
    });

    if (packedBytes.length < bestBytes.length) {
      bestBytes = packedBytes;
      totalImagesRecompressed = passRecompressed;
    }

    if (bestBytes.length <= targetBytes || passRecompressed === 0) {
      break;
    }
  }

  const outCopy = new Uint8Array(bestBytes.length);
  outCopy.set(bestBytes);
  const outBlob = new Blob([outCopy.buffer], { type: 'application/pdf' });
  const savedPercent =
    file.size > 0
      ? Math.max(0, Math.round(((file.size - outBlob.size) / file.size) * 100))
      : 0;

  return {
    kind: 'pdf',
    blob: outBlob,
    url: URL.createObjectURL(outBlob),
    originalSize: file.size,
    compressedSize: outBlob.size,
    savedPercent,
    imagesRecompressed: totalImagesRecompressed,
    targetMet: outBlob.size <= targetBytes,
    formatLabel: 'PDF',
    mimeType: 'application/pdf',
    fileName: buildOutputFilename(file.name, outBlob.size, 'pdf')
  };
}

/**
 * Compresses text/JSON/CSV/log or generic large MB files using JSON minification
 * or browser-native gzip CompressionStream in RAM.
 */
export async function compressGenericFileToLowSize(file: File): Promise<CompressionResult> {
  const lower = file.name.toLowerCase();

  // If JSON file, try lossless minification first and pick smallest between minified and .gz
  if (lower.endsWith('.json')) {
    try {
      const text = await file.text();
      const minified = JSON.stringify(JSON.parse(text));
      const minBlob = new Blob([minified], { type: 'application/json' });
      if (minBlob.size < file.size && minBlob.size <= 150 * 1024) {
        const savedPercent = Math.max(0, Math.round(((file.size - minBlob.size) / file.size) * 100));
        return {
          kind: 'archive',
          blob: minBlob,
          url: URL.createObjectURL(minBlob),
          originalSize: file.size,
          compressedSize: minBlob.size,
          savedPercent,
          targetMet: true,
          formatLabel: 'MIN.JSON',
          mimeType: 'application/json',
          fileName: buildOutputFilename(file.name, minBlob.size, 'min.json')
        };
      }
    } catch {
      // Fall through to gzip compression
    }
  }

  if (typeof CompressionStream !== 'undefined') {
    const gzStream = file.stream().pipeThrough(new CompressionStream('gzip'));
    const gzBlob = await new Response(gzStream, { headers: { 'Content-Type': 'application/gzip' } }).blob();
    const savedPercent =
      file.size > 0 ? Math.max(0, Math.round(((file.size - gzBlob.size) / file.size) * 100)) : 0;

    return {
      kind: 'archive',
      blob: gzBlob,
      url: URL.createObjectURL(gzBlob),
      originalSize: file.size,
      compressedSize: gzBlob.size,
      savedPercent,
      targetMet: true,
      formatLabel: 'GZIP',
      mimeType: 'application/gzip',
      fileName: `${file.name}.gz`
    };
  }

  throw new Error('This file type requires CompressionStream support in your browser.');
}

/**
 * Universal dispatcher: converts & compresses MB Images, PDFs, or Data/Document files down to low KB.
 */
export async function compressAnyFileToTargetKb(
  file: File,
  options: CompressionOptions
): Promise<CompressionResult> {
  const lower = file.name.toLowerCase();
  if (file.type.startsWith('image/') || /\.(jpe?g|png|webp|bmp|gif|avif|svg)$/i.test(lower)) {
    return compressImageToTargetKb(file, options);
  }
  if (file.type === 'application/pdf' || lower.endsWith('.pdf')) {
    return compressPdfToTargetKb(file, options.targetKb);
  }
  return compressGenericFileToLowSize(file);
}

// =========================================================================
// Lightweight zero-dependency ZIP archive creator for batch downloads in RAM
// =========================================================================
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export async function createBatchZipBlob(items: { fileName: string; blob: Blob }[]): Promise<Blob> {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const item of items) {
    const data = new Uint8Array(await item.blob.arrayBuffer());
    const nameBytes = encoder.encode(item.fileName);
    const crc = crc32(data);

    // Local file header (30 bytes + filename)
    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0, true);
    lv.setUint16(8, 0, true); // store (already compressed payloads)
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    local.set(nameBytes, 30);

    localParts.push(local, data);

    // Central directory header (46 bytes + filename)
    const central = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    central.set(nameBytes, 46);

    centralParts.push(central);
    offset += local.length + data.length;
  }

  let centralSize = 0;
  for (const c of centralParts) centralSize += c.length;

  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, items.length, true);
  ev.setUint16(10, items.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalLen = offset + centralSize + 22;
  const archive = new Uint8Array(totalLen);
  let pos = 0;
  for (const part of localParts) {
    archive.set(part, pos);
    pos += part.length;
  }
  for (const c of centralParts) {
    archive.set(c, pos);
    pos += c.length;
  }
  archive.set(end, pos);

  return new Blob([archive.buffer], { type: 'application/zip' });
}
