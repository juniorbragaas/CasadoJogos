import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Download, Home, Loader2, RotateCcw, Trophy } from 'lucide-react';
import {
  formatPieceCount,
  formatPuzzleDuration,
  JigsawDifficulty,
  JigsawEdgeMap,
} from '../../utils/jigsawEngine';
import {
  computeExportDimensions,
  exportHighResPuzzlePng,
  PuzzleExportColorMode,
  renderPuzzleImageToCanvas,
} from '../../utils/jigsawExport';

interface JigsawVictoryModalProps {
  isOpen: boolean;
  image: HTMLImageElement | null;
  imageUrl: string;
  imageName: string;
  imageTheme: string;
  edgeMap: JigsawEdgeMap;
  elapsedSeconds: number;
  rows: number;
  cols: number;
  difficulty: JigsawDifficulty;
  rankingPosition: number | null;
  onPlayAgain: () => void;
  onBackToMenu: () => void;
}

export function JigsawVictoryModal({
  isOpen,
  image,
  imageUrl,
  imageName,
  imageTheme,
  edgeMap,
  elapsedSeconds,
  rows,
  cols,
  difficulty,
  rankingPosition,
  onPlayAgain,
  onBackToMenu,
}: JigsawVictoryModalProps) {
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [previewMode, setPreviewMode] = useState<PuzzleExportColorMode>('color');
  const [exportingMode, setExportingMode] = useState<PuzzleExportColorMode | null>(null);
  const [lastDownloaded, setLastDownloaded] = useState<{
    mode: PuzzleExportColorMode;
    width: number;
    height: number;
  } | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  // Reset preview & feedback cleanly whenever modal opens for a newly finished match
  useEffect(() => {
    if (isOpen) {
      setPreviewMode('color');
      setExportingMode(null);
      setLastDownloaded(null);
      setExportError(null);
    }
  }, [isOpen, edgeMap.seed]);

  const exportDims = useMemo(() => {
    if (image && image.naturalWidth > 0 && image.naturalHeight > 0) {
      return computeExportDimensions(image.naturalWidth, image.naturalHeight);
    }
    return { width: 2400, height: 1800 };
  }, [image]);

  // Render live jigsaw-cut preview canvas inside the modal
  useEffect(() => {
    if (!isOpen) return;
    const canvas = previewCanvasRef.current;
    if (!canvas || !image || image.naturalWidth === 0 || image.naturalHeight === 0) {
      return;
    }

    const previewLongEdge = 920;
    const scale = previewLongEdge / Math.max(image.naturalWidth, image.naturalHeight);
    const previewW = Math.max(1, Math.round(image.naturalWidth * scale));
    const previewH = Math.max(1, Math.round(image.naturalHeight * scale));

    try {
      renderPuzzleImageToCanvas(
        canvas,
        image,
        edgeMap,
        previewMode,
        previewW,
        previewH
      );
    } catch {
      // Fallback handled by underlying <img> if canvas context fails
    }
  }, [isOpen, image, edgeMap, previewMode]);

  if (!isOpen) return null;

  const totalPieces = rows * cols;
  const hasLoadedImage = Boolean(
    image && image.naturalWidth > 0 && image.naturalHeight > 0
  );

  const handleDownload = async (mode: PuzzleExportColorMode) => {
    if (exportingMode) return;
    setPreviewMode(mode);
    setExportingMode(mode);
    setExportError(null);
    try {
      const result = await exportHighResPuzzlePng({
        image,
        imageUrl,
        imageName,
        edgeMap,
        mode,
      });
      setLastDownloaded({
        mode,
        width: result.width,
        height: result.height,
      });
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : 'Não foi possível gerar o arquivo para download.'
      );
    } finally {
      setExportingMode(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/65"
      role="dialog"
      aria-modal="true"
      aria-labelledby="jigsaw-victory-title"
      data-testid="jigsaw-victory-modal"
    >
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-xl w-full max-h-[92vh] overflow-y-auto p-5 sm:p-6 space-y-4">
        <div className="text-center space-y-1">
          <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center">
            <Trophy className="w-5 h-5" aria-hidden="true" />
          </div>
          <h3
            id="jigsaw-victory-title"
            className="font-display text-2xl font-extrabold text-slate-950"
          >
            Quebra-Cabeça Concluído!
          </h3>
          <p className="text-sm text-slate-600">
            <strong className="text-slate-900">{imageName}</strong> · {imageTheme}
          </p>
        </div>

        {/* Completed Image with Authentic Interlocking Jigsaw Cuts */}
        <div className="flex justify-center">
          <div className="relative inline-block max-w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shadow-sm">
            {hasLoadedImage ? (
              <canvas
                ref={previewCanvasRef}
                data-testid="jigsaw-victory-preview-canvas"
                aria-label={`Prévia do quebra-cabeça concluído (${previewMode === 'bw' ? 'Preto e Branco' : 'Colorido'})`}
                className="max-w-full max-h-[260px] w-auto h-auto block"
              />
            ) : (
              <div className="aspect-[4/3] w-full max-w-[460px]">
                <img
                  src={imageUrl}
                  alt={imageName}
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-cover ${previewMode === 'bw' ? 'grayscale' : ''}`}
                />
              </div>
            )}

            {/* Compact Preview Mode Switcher */}
            <div
              className="absolute top-2 right-2 inline-flex rounded-lg bg-slate-950/75 p-0.5 backdrop-blur-xs"
              role="group"
              aria-label="Alternar prévia da imagem em quebra-cabeça"
            >
              <button
                type="button"
                onClick={() => setPreviewMode('color')}
                aria-pressed={previewMode === 'color'}
                data-testid="jigsaw-preview-color-btn"
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                  previewMode === 'color'
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                Colorido
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('bw')}
                aria-pressed={previewMode === 'bw'}
                data-testid="jigsaw-preview-bw-btn"
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                  previewMode === 'bw'
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                Preto e Branco
              </button>
            </div>
          </div>
        </div>

        {/* High-Resolution Puzzle Download Card */}
        <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/50 p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="font-display text-xs sm:text-sm font-bold text-slate-900">
              Download em formato quebra-cabeça (HD)
            </span>
            <span className="font-mono text-[11px] font-semibold text-indigo-700 tabular-nums">
              {exportDims.width} × {exportDims.height} px · PNG
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleDownload('color')}
              disabled={exportingMode !== null}
              data-testid="jigsaw-download-color-btn"
              className="py-2.5 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-display text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {exportingMode === 'color' ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
              ) : lastDownloaded?.mode === 'color' ? (
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>
                {exportingMode === 'color' ? 'Gerando HD...' : 'Baixar Colorido'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleDownload('bw')}
              disabled={exportingMode !== null}
              data-testid="jigsaw-download-bw-btn"
              className="py-2.5 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-display text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {exportingMode === 'bw' ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
              ) : lastDownloaded?.mode === 'bw' ? (
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>
                {exportingMode === 'bw'
                  ? 'Gerando HD...'
                  : 'Baixar Preto e Branco'}
              </span>
            </button>
          </div>

          {lastDownloaded && !exportError && (
            <p
              role="status"
              data-testid="jigsaw-download-status"
              className="text-[11px] font-semibold text-emerald-800 text-center"
            >
              Download iniciado ({lastDownloaded.mode === 'bw' ? 'Preto e Branco' : 'Colorido'} ·{' '}
              {lastDownloaded.width} × {lastDownloaded.height} px).
            </p>
          )}
          {exportError && (
            <p role="alert" className="text-[11px] font-semibold text-red-700 text-center">
              {exportError}
            </p>
          )}
        </div>

        {/* Mastery Stats */}
        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5">
            <span className="block text-[11px] font-semibold text-slate-500">
              Tempo total
            </span>
            <span
              data-testid="jigsaw-victory-time"
              className="block font-mono text-base sm:text-lg font-extrabold text-indigo-700 tabular-nums mt-0.5"
            >
              {formatPuzzleDuration(elapsedSeconds)}
            </span>
          </div>
          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5">
            <span className="block text-[11px] font-semibold text-slate-500">
              Peças ({rows}×{cols})
            </span>
            <span className="block font-mono text-base sm:text-lg font-extrabold text-slate-900 tabular-nums mt-0.5">
              {formatPieceCount(totalPieces)}
            </span>
          </div>
          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5">
            <span className="block text-[11px] font-semibold text-slate-500">
              Dificuldade
            </span>
            <span className="block font-display text-sm sm:text-base font-extrabold text-emerald-700 mt-1">
              {difficulty}
            </span>
          </div>
        </div>

        {rankingPosition !== null && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-2 text-center text-sm font-semibold text-amber-900">
            Posição no ranking desta categoria:{' '}
            <span className="font-mono font-extrabold tabular-nums">
              {rankingPosition}º
            </span>{' '}
            <span className="font-bold">lugar</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-0.5">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-display text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>JOGAR NOVAMENTE</span>
          </button>
          <button
            type="button"
            onClick={onBackToMenu}
            className="py-3 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 font-display text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            <span>VOLTAR AO MENU</span>
          </button>
        </div>
      </div>
    </div>
  );
}
