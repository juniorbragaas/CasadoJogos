import { JigsawEdgeMap, traceAllJigsawSeams } from './jigsawEngine';

export type PuzzleExportColorMode = 'color' | 'bw';

export interface ExportDimensions {
  width: number;
  height: number;
}

export interface ExportStrokeMetrics {
  grooveWidth: number;
  bevelOffset: number;
  borderWidth: number;
}

export interface PuzzleExportResult {
  filename: string;
  width: number;
  height: number;
}

/**
 * Computes crisp high-resolution output dimensions preserving aspect ratio.
 * Ensures the longest edge is at least `targetLongEdge` (default 2400px) and
 * capped at `maxLongEdge` (default 3200px) so exports are print-sharp yet safe
 * across desktop and mobile browsers.
 */
export function computeExportDimensions(
  naturalWidth: number,
  naturalHeight: number,
  targetLongEdge = 2400,
  maxLongEdge = 3200
): ExportDimensions {
  if (
    !Number.isFinite(naturalWidth) ||
    !Number.isFinite(naturalHeight) ||
    naturalWidth <= 0 ||
    naturalHeight <= 0
  ) {
    return { width: 2400, height: 1800 };
  }

  const currentLong = Math.max(naturalWidth, naturalHeight);
  const desiredLong = Math.min(maxLongEdge, Math.max(targetLongEdge, currentLong));
  const scale = desiredLong / currentLong;

  return {
    width: Math.max(1, Math.round(naturalWidth * scale)),
    height: Math.max(1, Math.round(naturalHeight * scale)),
  };
}

/**
 * Computes proportional jigsaw die-cut groove and 3D bevel widths
 * that stay sharp across both 4×4 (large pieces) and 50×50 (2,500 fine pieces).
 */
export function computeExportStrokeMetrics(
  canvasWidth: number,
  canvasHeight: number,
  rows: number,
  cols: number
): ExportStrokeMetrics {
  const safeRows = Math.max(1, rows);
  const safeCols = Math.max(1, cols);
  const minCell = Math.min(canvasWidth / safeCols, canvasHeight / safeRows);
  const grooveWidth = Math.max(1.15, Math.min(4.2, minCell * 0.025));
  const bevelOffset = Math.max(0.6, Math.min(2.1, grooveWidth * 0.55));
  const borderWidth = Math.max(2, Math.min(6, grooveWidth * 1.4));

  return {
    grooveWidth,
    bevelOffset,
    borderWidth,
  };
}

/**
 * Generates a strictly sanitized, human-readable PNG filename for download.
 */
export function buildPuzzleExportFilename(
  imageName: string,
  rows: number,
  cols: number,
  mode: PuzzleExportColorMode
): string {
  const slug = imageName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);

  const safeSlug = slug || 'quebra-cabeca';
  const safeRows = Math.max(1, Math.round(rows));
  const safeCols = Math.max(1, Math.round(cols));
  const modeSuffix = mode === 'bw' ? 'preto-e-branco' : 'colorido';

  return `${safeSlug}-${safeRows}x${safeCols}-quebra-cabeca-${modeSuffix}.png`;
}

/**
 * Renders the completed image onto a target canvas with authentic interlocking
 * jigsaw puzzle seams, subtle 3D die-cut bevel lighting, and optional B&W conversion.
 */
export function renderPuzzleImageToCanvas(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  edgeMap: JigsawEdgeMap,
  mode: PuzzleExportColorMode,
  targetWidth: number,
  targetHeight: number
): void {
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d', { willReadFrequently: mode === 'bw' });
  if (!ctx) {
    throw new Error('Contexto gráfico indisponível para gerar a imagem.');
  }

  ctx.save();
  ctx.clearRect(0, 0, targetWidth, targetHeight);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // 1. Draw base photograph at target resolution
  ctx.drawImage(image, 0, 0, targetWidth, targetHeight);

  // 2. Deterministic perceptual luminance grayscale pass for Black & White mode
  if (mode === 'bw') {
    const imgData = ctx.getImageData(0, 0, targetWidth, targetHeight);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      const lum = Math.round(
        0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]
      );
      data[i] = lum;
      data[i + 1] = lum;
      data[i + 2] = lum;
    }
    ctx.putImageData(imgData, 0, 0);
  }

  // 3. Build single unified Path2D of every interlocking internal seam (no double-stroking)
  const seamPath = new Path2D();
  traceAllJigsawSeams(seamPath, 0, 0, targetWidth, targetHeight, edgeMap);

  const { grooveWidth, bevelOffset, borderWidth } = computeExportStrokeMetrics(
    targetWidth,
    targetHeight,
    edgeMap.rows,
    edgeMap.cols
  );

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 4. Subtle 3D cardboard bevel highlight (bottom-right rim catching top-left light)
  ctx.save();
  ctx.translate(bevelOffset, bevelOffset);
  ctx.strokeStyle =
    mode === 'bw' ? 'rgba(255, 255, 255, 0.56)' : 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = Math.max(0.9, grooveWidth * 0.85);
  ctx.stroke(seamPath);
  ctx.restore();

  // 5. Soft shadow offset on opposite rim for tactile recessed cut depth
  ctx.save();
  ctx.translate(-bevelOffset * 0.45, -bevelOffset * 0.45);
  ctx.strokeStyle =
    mode === 'bw' ? 'rgba(0, 0, 0, 0.24)' : 'rgba(15, 23, 42, 0.24)';
  ctx.lineWidth = Math.max(0.9, grooveWidth * 0.9);
  ctx.stroke(seamPath);
  ctx.restore();

  // 6. Primary crisp die-cut groove directly along every interlocking piece seam
  ctx.strokeStyle =
    mode === 'bw' ? 'rgba(16, 16, 16, 0.76)' : 'rgba(15, 23, 42, 0.64)';
  ctx.lineWidth = grooveWidth;
  ctx.stroke(seamPath);

  // 7. Clean outer puzzle frame border
  ctx.strokeStyle =
    mode === 'bw' ? 'rgba(16, 16, 16, 0.8)' : 'rgba(15, 23, 42, 0.65)';
  ctx.lineWidth = borderWidth;
  ctx.strokeRect(
    borderWidth / 2,
    borderWidth / 2,
    targetWidth - borderWidth,
    targetHeight - borderWidth
  );

  ctx.restore();
}

function loadImageElement(imageUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error('Não foi possível carregar a imagem para exportação.'));
    img.src = imageUrl;
  });
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
          return;
        }
        reject(new Error('Falha ao codificar imagem PNG em alta resolução.'));
      },
      'image/png',
      1.0
    );
  });
}

/**
 * Generates and downloads a high-resolution PNG of the completed puzzle
 * with interlocking jigsaw cuts in either Color or Black & White mode.
 */
export async function exportHighResPuzzlePng(params: {
  image: HTMLImageElement | null;
  imageUrl: string;
  imageName: string;
  edgeMap: JigsawEdgeMap;
  mode: PuzzleExportColorMode;
}): Promise<PuzzleExportResult> {
  const { image, imageUrl, imageName, edgeMap, mode } = params;

  const sourceImage =
    image && image.naturalWidth > 0 && image.naturalHeight > 0
      ? image
      : await loadImageElement(imageUrl);

  const { width, height } = computeExportDimensions(
    sourceImage.naturalWidth,
    sourceImage.naturalHeight
  );

  const canvas = document.createElement('canvas');
  renderPuzzleImageToCanvas(canvas, sourceImage, edgeMap, mode, width, height);

  const filename = buildPuzzleExportFilename(
    imageName,
    edgeMap.rows,
    edgeMap.cols,
    mode
  );

  const blob = await canvasToPngBlob(canvas);
  const objectUrl = URL.createObjectURL(blob);

  try {
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    link.rel = 'noopener';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } finally {
    window.setTimeout(() => {
      URL.revokeObjectURL(objectUrl);
    }, 1500);
  }

  return { filename, width, height };
}
