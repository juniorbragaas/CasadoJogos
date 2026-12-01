import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Hand,
  Maximize2,
  MousePointerClick,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  findJigsawCellAtPoint,
  getPieceEdges,
  JigsawEdgeMap,
  makePieceId,
  traceJigsawPiecePath,
} from '../../utils/jigsawEngine';

interface JigsawBoardCanvasProps {
  image: HTMLImageElement | null;
  rows: number;
  cols: number;
  edgeMap: JigsawEdgeMap;
  placedIds: ReadonlySet<string>;
  selectedPieceId: string | null;
  confirmMode: boolean;
  onToggleConfirmMode: () => void;
  paused: boolean;
  lastSnapCell: { row: number; col: number; nonce: number } | null;
  lastErrorCell: { row: number; col: number; nonce: number } | null;
  onCellAttempt: (row: number, col: number) => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 6;

export function JigsawBoardCanvas({
  image,
  rows,
  cols,
  edgeMap,
  placedIds,
  selectedPieceId,
  confirmMode,
  onToggleConfirmMode,
  paused,
  lastSnapCell,
  lastErrorCell,
  onCellAttempt,
}: JigsawBoardCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Offscreen cached layers for silky 60fps even at 50x50 (2,500 pieces)
  const grayBaseCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const colorSourceCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const placedLayerCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderedPlacedSetRef = useRef<Set<string>>(new Set());

  const [viewportSize, setViewportSize] = useState<{ w: number; h: number }>({
    w: 720,
    h: 480,
  });
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [panMode, setPanMode] = useState(false);
  const [hoverCell, setHoverCell] = useState<{ row: number; col: number } | null>(null);
  const [aimedCell, setAimedCell] = useState<{ row: number; col: number } | null>(null);
  const [flashEffect, setFlashEffect] = useState<{
    kind: 'snap' | 'error';
    row: number;
    col: number;
    expiresAt: number;
  } | null>(null);

  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
    moved: boolean;
  } | null>(null);

  // Reset aimed cell when selection changes
  useEffect(() => {
    setAimedCell(null);
  }, [selectedPieceId]);

  // Reset zoom/pan when dimensions or image change
  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setPanMode(false);
    setAimedCell(null);
    setHoverCell(null);
  }, [image, rows, cols, edgeMap.seed]);

  // Flash feedback for snap / error
  useEffect(() => {
    if (!lastSnapCell) return;
    setFlashEffect({
      kind: 'snap',
      row: lastSnapCell.row,
      col: lastSnapCell.col,
      expiresAt: performance.now() + 520,
    });
    const timer = window.setTimeout(() => setFlashEffect(null), 540);
    return () => window.clearTimeout(timer);
  }, [lastSnapCell]);

  useEffect(() => {
    if (!lastErrorCell) return;
    setFlashEffect({
      kind: 'error',
      row: lastErrorCell.row,
      col: lastErrorCell.col,
      expiresAt: performance.now() + 420,
    });
    const timer = window.setTimeout(() => setFlashEffect(null), 440);
    return () => window.clearTimeout(timer);
  }, [lastErrorCell]);

  // Track responsive container size via ResizeObserver
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 10 && rect.height > 10) {
        setViewportSize({
          w: Math.floor(rect.width),
          h: Math.floor(rect.height),
        });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Build offscreen color canvas + grayscale reference board with interlocking jigsaw seam outlines
  useEffect(() => {
    if (!image || image.naturalWidth === 0 || image.naturalHeight === 0) return;

    // High-resolution board backing (max 1500px wide so even 50x50 tabs stay crisp when zoomed 6x)
    const maxDim = Math.max(rows, cols) >= 30 ? 1500 : 1200;
    const aspect = image.naturalWidth / image.naturalHeight;
    let bw = maxDim;
    let bh = Math.round(maxDim / aspect);
    if (bh > maxDim) {
      bh = maxDim;
      bw = Math.round(maxDim * aspect);
    }

    // 1. Color source offscreen canvas
    const colorCanvas = document.createElement('canvas');
    colorCanvas.width = bw;
    colorCanvas.height = bh;
    const colorCtx = colorCanvas.getContext('2d');
    if (!colorCtx) return;
    colorCtx.drawImage(image, 0, 0, bw, bh);
    colorSourceCanvasRef.current = colorCanvas;

    // 2. Grayscale reference canvas + interlocking jigsaw cut lines
    const grayCanvas = document.createElement('canvas');
    grayCanvas.width = bw;
    grayCanvas.height = bh;
    const grayCtx = grayCanvas.getContext('2d');
    if (!grayCtx) return;

    // True grayscale conversion (works reliably in every browser including headless Chromium)
    grayCtx.drawImage(colorCanvas, 0, 0);
    const imgData = grayCtx.getImageData(0, 0, bw, bh);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      const lum = Math.round(
        0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
      );
      // Slightly lighten B&W reference so dark outlines & colored placed pieces pop beautifully
      const lifted = Math.min(255, Math.round(lum * 0.86 + 32));
      data[i] = lifted;
      data[i + 1] = lifted;
      data[i + 2] = lifted;
    }
    grayCtx.putImageData(imgData, 0, 0);

    // Draw interlocking jigsaw piece contours directly over the B&W reference board!
    const cellW = bw / cols;
    const cellH = bh / rows;
    const strokeW = Math.max(0.75, Math.min(2.2, Math.min(cellW, cellH) * 0.032));

    // Crisp dual-stroke jigsaw seams (subtle white highlight + dark slate groove)
    grayCtx.save();
    grayCtx.lineJoin = 'round';
    grayCtx.lineCap = 'round';

    const buildGridPath = () => {
      grayCtx.beginPath();
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const edges = getPieceEdges(edgeMap, r, c);
          traceJigsawPiecePath(
            grayCtx,
            c * cellW,
            r * cellH,
            cellW,
            cellH,
            edges
          );
        }
      }
    };

    buildGridPath();
    grayCtx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
    grayCtx.lineWidth = strokeW * 1.9;
    grayCtx.stroke();

    grayCtx.strokeStyle = 'rgba(15, 23, 42, 0.62)';
    grayCtx.lineWidth = strokeW;
    grayCtx.stroke();
    grayCtx.restore();

    grayBaseCanvasRef.current = grayCanvas;

    // 3. Reset placed colored layer
    const placedCanvas = document.createElement('canvas');
    placedCanvas.width = bw;
    placedCanvas.height = bh;
    placedLayerCanvasRef.current = placedCanvas;
    renderedPlacedSetRef.current = new Set();
  }, [image, rows, cols, edgeMap]);

  // Incrementally paint newly placed colored jigsaw pieces onto placedLayerCanvasRef
  const syncPlacedLayer = useCallback(() => {
    const placedCanvas = placedLayerCanvasRef.current;
    const colorCanvas = colorSourceCanvasRef.current;
    if (!placedCanvas || !colorCanvas) return;

    const ctx = placedCanvas.getContext('2d');
    if (!ctx) return;

    const bw = placedCanvas.width;
    const bh = placedCanvas.height;
    const cellW = bw / cols;
    const cellH = bh / rows;
    const rendered = renderedPlacedSetRef.current;

    // If reset happened (placedIds shrank), clear and redraw all placed pieces
    if (placedIds.size < rendered.size) {
      ctx.clearRect(0, 0, bw, bh);
      rendered.clear();
    }

    const strokeW = Math.max(0.65, Math.min(1.8, Math.min(cellW, cellH) * 0.025));

    placedIds.forEach((pieceId) => {
      if (rendered.has(pieceId)) return;
      const match = /^r(\d+)_c(\d+)$/.exec(pieceId);
      if (!match) return;
      const r = Number(match[1]);
      const c = Number(match[2]);
      const edges = getPieceEdges(edgeMap, r, c);

      ctx.save();
      ctx.beginPath();
      traceJigsawPiecePath(ctx, c * cellW, r * cellH, cellW, cellH, edges);
      ctx.clip();
      ctx.drawImage(colorCanvas, 0, 0);

      // Subtle glossy bevel edge inside the colored piece so jigsaw shape stays tactile
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = strokeW * 1.4;
      ctx.stroke();
      ctx.restore();

      // Thin interlocking seam around placed piece
      ctx.save();
      ctx.beginPath();
      traceJigsawPiecePath(ctx, c * cellW, r * cellH, cellW, cellH, edges);
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.lineWidth = strokeW * 0.85;
      ctx.stroke();
      ctx.restore();

      rendered.add(pieceId);
    });
  }, [cols, rows, edgeMap, placedIds]);

  // Compute fitted board rectangle in CSS pixels inside viewportSize
  const computeBoardTransform = useCallback(() => {
    const grayCanvas = grayBaseCanvasRef.current;
    const pad = 12;
    const availW = Math.max(60, viewportSize.w - pad * 2);
    const availH = Math.max(60, viewportSize.h - pad * 2);
    const aspect = grayCanvas
      ? grayCanvas.width / grayCanvas.height
      : image && image.naturalHeight > 0
        ? image.naturalWidth / image.naturalHeight
        : 4 / 3;

    let baseW = availW;
    let baseH = baseW / aspect;
    if (baseH > availH) {
      baseH = availH;
      baseW = baseH * aspect;
    }

    const drawW = baseW * zoom;
    const drawH = baseH * zoom;

    const maxPanX = Math.max(0, (drawW - availW) / 2 + 24);
    const maxPanY = Math.max(0, (drawH - availH) / 2 + 24);
    const clampedPanX = Math.max(-maxPanX, Math.min(maxPanX, pan.x));
    const clampedPanY = Math.max(-maxPanY, Math.min(maxPanY, pan.y));

    const offsetX = (viewportSize.w - drawW) / 2 + clampedPanX;
    const offsetY = (viewportSize.h - drawH) / 2 + clampedPanY;

    return { drawW, drawH, offsetX, offsetY, maxPanX, maxPanY };
  }, [viewportSize, zoom, pan, image]);

  // Main render pass
  const renderBoard = useCallback(() => {
    const canvas = canvasRef.current;
    const grayCanvas = grayBaseCanvasRef.current;
    const placedCanvas = placedLayerCanvasRef.current;
    if (!canvas || !grayCanvas || !placedCanvas) return;

    syncPlacedLayer();

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.max(1, Math.round(viewportSize.w * dpr));
    const targetH = Math.max(1, Math.round(viewportSize.h * dpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, viewportSize.w, viewportSize.h);

    const { drawW, drawH, offsetX, offsetY } = computeBoardTransform();

    // Soft elevated puzzle board mat shadow
    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.16)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(offsetX - 4, offsetY - 4, drawW + 8, drawH + 8);
    ctx.restore();

    // 1. Grayscale B&W reference with interlocking jigsaw outlines
    ctx.drawImage(grayCanvas, offsetX, offsetY, drawW, drawH);

    // 2. Placed colored jigsaw pieces
    ctx.drawImage(placedCanvas, offsetX, offsetY, drawW, drawH);

    // Outer frame border
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(offsetX, offsetY, drawW, drawH);

    const cellW = drawW / cols;
    const cellH = drawH / rows;

    // 3. Hover jigsaw silhouette highlight (when a piece is selected & cell is empty)
    if (!paused && hoverCell && !panMode) {
      const hoverId = makePieceId(hoverCell.row, hoverCell.col);
      const isOccupied = placedIds.has(hoverId);
      const edges = getPieceEdges(edgeMap, hoverCell.row, hoverCell.col);
      ctx.save();
      ctx.beginPath();
      traceJigsawPiecePath(
        ctx,
        offsetX + hoverCell.col * cellW,
        offsetY + hoverCell.row * cellH,
        cellW,
        cellH,
        edges
      );
      if (selectedPieceId && !isOccupied) {
        ctx.fillStyle = 'rgba(79, 70, 229, 0.24)';
        ctx.fill();
        ctx.strokeStyle = '#4F46E5';
        ctx.lineWidth = Math.max(2, Math.min(3.5, cellW * 0.08));
        ctx.stroke();
      } else if (!isOccupied) {
        ctx.fillStyle = 'rgba(14, 165, 233, 0.14)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(2, 132, 199, 0.75)';
        ctx.lineWidth = 1.75;
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4. Aimed cell highlight (Confirm Mode)
    if (!paused && aimedCell && confirmMode) {
      const edges = getPieceEdges(edgeMap, aimedCell.row, aimedCell.col);
      ctx.save();
      ctx.beginPath();
      traceJigsawPiecePath(
        ctx,
        offsetX + aimedCell.col * cellW,
        offsetY + aimedCell.row * cellH,
        cellW,
        cellH,
        edges
      );
      ctx.fillStyle = 'rgba(245, 158, 11, 0.28)';
      ctx.fill();
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = Math.max(2.5, Math.min(4, cellW * 0.09));
      ctx.stroke();
      ctx.restore();
    }

    // 5. Snap / error flash contour
    if (flashEffect) {
      const edges = getPieceEdges(edgeMap, flashEffect.row, flashEffect.col);
      ctx.save();
      ctx.beginPath();
      traceJigsawPiecePath(
        ctx,
        offsetX + flashEffect.col * cellW,
        offsetY + flashEffect.row * cellH,
        cellW,
        cellH,
        edges
      );
      if (flashEffect.kind === 'snap') {
        ctx.fillStyle = 'rgba(16, 185, 129, 0.26)';
        ctx.fill();
        ctx.strokeStyle = '#10B981';
        ctx.lineWidth = 3;
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
        ctx.fill();
        ctx.strokeStyle = '#DC2626';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
  }, [
    viewportSize,
    computeBoardTransform,
    syncPlacedLayer,
    cols,
    rows,
    paused,
    hoverCell,
    panMode,
    placedIds,
    edgeMap,
    selectedPieceId,
    aimedCell,
    confirmMode,
    flashEffect,
  ]);

  useEffect(() => {
    renderBoard();
  }, [renderBoard, image]);

  const mapClientPointToCell = useCallback(
    (clientX: number, clientY: number): { row: number; col: number } | null => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const { drawW, drawH, offsetX, offsetY } = computeBoardTransform();
      const normX = (x - offsetX) / drawW;
      const normY = (y - offsetY) / drawH;
      return findJigsawCellAtPoint(normX, normY, edgeMap);
    },
    [computeBoardTransform, edgeMap]
  );

  const handleZoomChange = useCallback((delta: number) => {
    setZoom((prev) => {
      const next = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round((prev + delta) * 10) / 10));
      if (next <= 1) {
        setPan({ x: 0, y: 0 });
        setPanMode(false);
      }
      return next;
    });
  }, []);

  const handleResetZoom = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setPanMode(false);
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const step = e.deltaY < 0 ? 0.45 : -0.45;
    handleZoomChange(step);
  }, [handleZoomChange]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (paused) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      dragRef.current = {
        active: true,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        origPanX: pan.x,
        origPanY: pan.y,
        moved: false,
      };
    },
    [paused, pan]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (paused) return;
      const drag = dragRef.current;
      if (drag && drag.active && drag.pointerId === e.pointerId) {
        const dx = e.clientX - drag.startX;
        const dy = e.clientY - drag.startY;
        if (zoom > 1 && (panMode || Math.hypot(dx, dy) > 8)) {
          drag.moved = true;
          const { maxPanX, maxPanY } = computeBoardTransform();
          setPan({
            x: Math.max(-maxPanX, Math.min(maxPanX, drag.origPanX + dx)),
            y: Math.max(-maxPanY, Math.min(maxPanY, drag.origPanY + dy)),
          });
          return;
        }
      }
      const cell = mapClientPointToCell(e.clientX, e.clientY);
      setHoverCell((prev) =>
        prev?.row === cell?.row && prev?.col === cell?.col ? prev : cell
      );
    },
    [paused, zoom, panMode, computeBoardTransform, mapClientPointToCell]
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const drag = dragRef.current;
      dragRef.current = null;
      if (paused) return;
      if (drag?.moved || panMode) return;

      const cell = mapClientPointToCell(e.clientX, e.clientY);
      if (!cell) return;

      if (confirmMode) {
        setAimedCell(cell);
      } else {
        onCellAttempt(cell.row, cell.col);
      }
    },
    [paused, panMode, mapClientPointToCell, confirmMode, onCellAttempt]
  );

  const handleConfirmAimed = useCallback(() => {
    if (!aimedCell || paused) return;
    onCellAttempt(aimedCell.row, aimedCell.col);
    setAimedCell(null);
  }, [aimedCell, paused, onCellAttempt]);

  const showLargeHint = rows * cols >= 400 && zoom === 1;

  return (
    <div className="relative flex-1 min-h-[260px] flex flex-col bg-slate-100/90 border border-slate-200 rounded-2xl overflow-hidden">
      {/* Compact Board Controls Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-white border-b border-slate-200 text-xs shrink-0">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleZoomChange(-0.5)}
            disabled={zoom <= MIN_ZOOM}
            aria-label="Diminuir zoom do quadro"
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer transition-colors"
          >
            <ZoomOut className="w-4 h-4" aria-hidden="true" />
          </button>
          <span
            data-testid="jigsaw-zoom-level"
            className="min-w-[3.2rem] text-center font-mono font-semibold text-slate-800 tabular-nums"
          >
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => handleZoomChange(0.5)}
            disabled={zoom >= MAX_ZOOM}
            aria-label="Ampliar zoom do quadro"
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer transition-colors"
          >
            <ZoomIn className="w-4 h-4" aria-hidden="true" />
          </button>
          {zoom > 1 && (
            <>
              <button
                type="button"
                onClick={() => setPanMode((p) => !p)}
                aria-pressed={panMode}
                className={`h-8 px-2.5 inline-flex items-center gap-1.5 rounded-lg border font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  panMode
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Hand className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{panMode ? 'Movendo' : 'Mover'}</span>
              </button>
              <button
                type="button"
                onClick={handleResetZoom}
                aria-label="Centralizar quadro"
                className="h-8 px-2.5 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 font-semibold whitespace-nowrap cursor-pointer transition-colors"
              >
                <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Ajustar</span>
              </button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          {showLargeHint && (
            <span className="hidden md:inline text-xs font-medium text-indigo-700">
              Use o zoom para encaixar com precisão
            </span>
          )}
          <button
            type="button"
            onClick={onToggleConfirmMode}
            aria-pressed={confirmMode}
            className={`h-8 px-2.5 inline-flex items-center gap-1.5 rounded-lg border font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              confirmMode
                ? 'border-amber-500 bg-amber-50 text-amber-900'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            <MousePointerClick className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{confirmMode ? 'Confirmar: Ativo' : 'Modo Confirmar'}</span>
          </button>

          {confirmMode && aimedCell && selectedPieceId && (
            <button
              type="button"
              onClick={handleConfirmAimed}
              data-testid="jigsaw-confirm-place-btn"
              className="h-8 px-3 inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs whitespace-nowrap cursor-pointer transition-colors"
            >
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Confirmar Encaixe</span>
            </button>
          )}
        </div>
      </div>

      {/* Interactive Canvas Viewport */}
      <div
        ref={containerRef}
        className="relative flex-1 min-h-0 w-full overflow-hidden select-none"
      >
        <canvas
          ref={canvasRef}
          data-testid="jigsaw-board-canvas"
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={() => setHoverCell(null)}
          className={`w-full h-full block touch-none ${
            panMode
              ? 'cursor-grab active:cursor-grabbing'
              : selectedPieceId
                ? 'cursor-crosshair'
                : 'cursor-pointer'
          }`}
        />

        {!image && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-100 text-sm font-medium text-slate-600">
            Carregando imagem do quebra-cabeça...
          </div>
        )}
      </div>
    </div>
  );
}
