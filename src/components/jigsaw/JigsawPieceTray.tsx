import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import {
  getPieceEdges,
  JigsawEdgeMap,
  JigsawPieceState,
  traceJigsawPiecePath,
} from '../../utils/jigsawEngine';

interface JigsawPieceCardProps {
  image: HTMLImageElement | null;
  piece: JigsawPieceState;
  rows: number;
  cols: number;
  edgeMap: JigsawEdgeMap;
  selected: boolean;
  onSelect: (pieceId: string) => void;
}

const PIECE_CANVAS_SIZE = 92;

function JigsawPieceCard({
  image,
  piece,
  rows,
  cols,
  edgeMap,
  selected,
  onSelect,
}: JigsawPieceCardProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !image || image.naturalWidth === 0 || image.naturalHeight === 0) {
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = PIECE_CANVAS_SIZE;
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, size, size);

    const srcCellW = image.naturalWidth / cols;
    const srcCellH = image.naturalHeight / rows;
    const cellAspect = srcCellW / srcCellH;

    // Reserve margin (~26% on each side) so outward jigsaw tabs are never clipped
    const innerMax = size * 0.62;
    let drawW = innerMax;
    let drawH = drawW / cellAspect;
    if (drawH > innerMax) {
      drawH = innerMax;
      drawW = drawH * cellAspect;
    }

    const x = (size - drawW) / 2;
    const y = (size - drawH) / 2;
    const edges = getPieceEdges(edgeMap, piece.row, piece.col);

    // 1. Soft tactile drop shadow behind the jigsaw silhouette
    ctx.save();
    ctx.shadowColor = selected
      ? 'rgba(79, 70, 229, 0.36)'
      : 'rgba(15, 23, 42, 0.25)';
    ctx.shadowBlur = selected ? 10 : 6;
    ctx.shadowOffsetY = 2;
    ctx.beginPath();
    traceJigsawPiecePath(ctx, x, y, drawW, drawH, edges);
    ctx.fillStyle = '#E2E8F0';
    ctx.fill();
    ctx.restore();

    // 2. Clip to exact interlocking jigsaw silhouette and draw exact crop of original colored image
    ctx.save();
    ctx.beginPath();
    traceJigsawPiecePath(ctx, x, y, drawW, drawH, edges);
    ctx.clip();

    // Compute scale from source image cell to piece draw cell so protruding tabs pull real neighbor pixels!
    const scaleX = drawW / srcCellW;
    const scaleY = drawH / srcCellH;
    const imgDrawX = x - piece.col * drawW;
    const imgDrawY = y - piece.row * drawH;
    const imgDrawW = image.naturalWidth * scaleX;
    const imgDrawH = image.naturalHeight * scaleY;

    ctx.drawImage(image, imgDrawX, imgDrawY, imgDrawW, imgDrawH);

    // Inner specular highlight for 3D puzzle cardboard thickness
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();

    // 3. Crisp jigsaw outline border
    ctx.save();
    ctx.beginPath();
    traceJigsawPiecePath(ctx, x, y, drawW, drawH, edges);
    ctx.strokeStyle = selected ? '#4F46E5' : 'rgba(15, 23, 42, 0.42)';
    ctx.lineWidth = selected ? 2.2 : 1.25;
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }, [image, piece.row, piece.col, rows, cols, edgeMap, selected]);

  return (
    <button
      type="button"
      onClick={() => onSelect(piece.pieceId)}
      data-testid={`jigsaw-piece-${piece.pieceId}`}
      data-piece-id={piece.pieceId}
      aria-pressed={selected}
      aria-label={`Selecionar peça do quebra-cabeça ${piece.shuffledPosition + 1}`}
      className={`shrink-0 w-[98px] h-[98px] sm:w-[104px] sm:h-[104px] rounded-xl flex items-center justify-center transition-transform duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
        selected
          ? 'bg-indigo-50 ring-2 ring-indigo-600 -translate-y-1 shadow-md'
          : 'bg-slate-50 hover:bg-white border border-slate-200 hover:border-indigo-300 hover:-translate-y-0.5'
      }`}
    >
      <canvas
        ref={canvasRef}
        style={{ width: PIECE_CANVAS_SIZE, height: PIECE_CANVAS_SIZE }}
        className="pointer-events-none block"
      />
    </button>
  );
}

interface JigsawPieceTrayProps {
  image: HTMLImageElement | null;
  pieces: JigsawPieceState[];
  rows: number;
  cols: number;
  edgeMap: JigsawEdgeMap;
  selectedPieceId: string | null;
  onSelectPiece: (pieceId: string) => void;
}

const PAGE_SIZE = 32;

export function JigsawPieceTray({
  image,
  pieces,
  rows,
  cols,
  edgeMap,
  selectedPieceId,
  onSelectPiece,
}: JigsawPieceTrayProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [page, setPage] = useState(0);

  const availablePieces = useMemo(
    () => pieces.filter((p) => !p.placed),
    [pieces]
  );

  const totalPages = Math.max(1, Math.ceil(availablePieces.length / PAGE_SIZE));

  // Keep page in valid bounds as pieces are placed
  useEffect(() => {
    setPage((prev) => Math.min(prev, totalPages - 1));
  }, [totalPages]);

  const visibleSlice = useMemo(() => {
    if (availablePieces.length <= PAGE_SIZE) return availablePieces;
    const start = page * PAGE_SIZE;
    return availablePieces.slice(start, start + PAGE_SIZE);
  }, [availablePieces, page]);

  const scrollStrip = (direction: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    const delta = Math.max(220, el.clientWidth * 0.7);
    if (direction === 'left') {
      if (el.scrollLeft <= 6 && page > 0) {
        setPage((p) => p - 1);
        window.setTimeout(() => {
          if (scrollRef.current) {
            scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
          }
        }, 20);
      } else {
        el.scrollBy({ left: -delta, behavior: 'smooth' });
      }
    } else {
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 8;
      if (atEnd && page < totalPages - 1) {
        setPage((p) => p + 1);
        window.setTimeout(() => {
          if (scrollRef.current) {
            scrollRef.current.scrollLeft = 0;
          }
        }, 20);
      } else {
        el.scrollBy({ left: delta, behavior: 'smooth' });
      }
    }
  };

  return (
    <section
      aria-label="Peças disponíveis"
      className="bg-white border border-slate-200 rounded-2xl p-2.5 sm:p-3 shrink-0 shadow-2xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 mb-2 px-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600">
          <span className="font-display font-bold text-slate-900 whitespace-nowrap">
            Peças disponíveis
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono font-semibold text-indigo-700 tabular-nums whitespace-nowrap">
            {availablePieces.length.toLocaleString('pt-BR')} restantes
          </span>
          {selectedPieceId && (
            <>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <span className="hidden sm:inline-flex items-center gap-1 text-emerald-700 font-semibold">
                <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                Clique na posição correspondente no quadro
              </span>
            </>
          )}
        </div>

        {totalPages > 1 && (
          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs shrink-0 ml-auto">
            <button
              type="button"
              onClick={() => {
                setPage((p) => Math.max(0, p - 1));
                if (scrollRef.current) scrollRef.current.scrollLeft = 0;
              }}
              disabled={page === 0}
              aria-label="Lote anterior de peças"
              className="px-2 py-1 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 font-semibold cursor-pointer"
            >
              Anterior
            </button>
            <span className="font-mono font-semibold text-slate-700 tabular-nums px-1">
              {page + 1}/{totalPages}
            </span>
            <button
              type="button"
              onClick={() => {
                setPage((p) => Math.min(totalPages - 1, p + 1));
                if (scrollRef.current) scrollRef.current.scrollLeft = 0;
              }}
              disabled={page >= totalPages - 1}
              aria-label="Próximo lote de peças"
              className="px-2 py-1 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 font-semibold cursor-pointer"
            >
              Próximo
            </button>
          </div>
        )}
      </div>

      <div className="relative flex items-center gap-2">
        <button
          type="button"
          onClick={() => scrollStrip('left')}
          aria-label="Rolar peças para esquerda"
          className="h-11 w-10 shrink-0 inline-flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 hover:text-slate-950 transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" aria-hidden="true" />
        </button>

        <div
          ref={scrollRef}
          data-testid="jigsaw-piece-tray"
          className="flex-1 flex flex-nowrap items-center gap-2.5 overflow-x-auto py-1.5 px-1 scroll-smooth"
        >
          {visibleSlice.length === 0 ? (
            <div className="w-full py-6 text-center text-sm font-semibold text-emerald-700">
              Todas as peças foram encaixadas!
            </div>
          ) : (
            visibleSlice.map((piece) => (
              <JigsawPieceCard
                key={piece.pieceId}
                image={image}
                piece={piece}
                rows={rows}
                cols={cols}
                edgeMap={edgeMap}
                selected={selectedPieceId === piece.pieceId}
                onSelect={onSelectPiece}
              />
            ))
          )}
        </div>

        <button
          type="button"
          onClick={() => scrollStrip('right')}
          aria-label="Rolar peças para direita"
          className="h-11 w-10 shrink-0 inline-flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 hover:text-slate-950 transition-colors cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
