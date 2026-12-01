import { ArrowLeft, Images, Play, SlidersHorizontal } from 'lucide-react';
import {
  clampGridDimension,
  computeDifficultyLabel,
  formatPieceCount,
  JIGSAW_MAX_DIM,
  JIGSAW_MIN_DIM,
  JIGSAW_PRESETS,
  JIGSAW_QUICK_DIFFICULTIES,
  JigsawDifficulty,
  JigsawImage,
} from '../../utils/jigsawEngine';

interface JigsawConfigPanelProps {
  selectedImage: JigsawImage | null;
  playerName: string;
  rows: number;
  cols: number;
  starting: boolean;
  error: string | null;
  onChangeRows: (rows: number) => void;
  onChangeCols: (cols: number) => void;
  onSelectPreset: (rows: number, cols: number) => void;
  onOpenGallery: () => void;
  onBack: () => void;
  onStartMatch: () => void;
}

export function JigsawConfigPanel({
  selectedImage,
  playerName,
  rows,
  cols,
  starting,
  error,
  onChangeRows,
  onChangeCols,
  onSelectPreset,
  onOpenGallery,
  onBack,
  onStartMatch,
}: JigsawConfigPanelProps) {
  const totalPieces = rows * cols;
  const activeDifficulty: JigsawDifficulty = computeDifficultyLabel(rows, cols);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-950 mb-1 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Voltar ao início</span>
          </button>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-950">
            Configurar Partida
          </h2>
          <p className="text-sm text-slate-600">
            Jogador: <strong className="text-slate-900">{playerName}</strong> · Escolha o
            tamanho do quebra-cabeça de 4 × 4 até 50 × 50.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Selected image preview */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-4 space-y-4">
          {selectedImage ? (
            <>
              <div className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-slate-100 relative">
                <img
                  src={selectedImage.caminhoMiniatura || selectedImage.caminhoImagem}
                  alt={selectedImage.nome}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-display text-lg font-bold text-slate-950 truncate">
                    {selectedImage.nome}
                  </h3>
                  <p className="text-xs font-medium text-slate-500 mt-0.5">
                    Tema: {selectedImage.tema}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenGallery}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Images className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Trocar imagem</span>
                </button>
              </div>
            </>
          ) : (
            <div className="py-12 text-center space-y-3">
              <p className="text-sm text-slate-600">Nenhuma imagem selecionada.</p>
              <button
                type="button"
                onClick={onOpenGallery}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
              >
                Escolher na Galeria
              </button>
            </div>
          )}

          {/* Live Summary Bar */}
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>Grade escolhida</span>
              <span className="font-mono font-bold text-slate-900 tabular-nums">
                {rows} × {cols}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>Dificuldade</span>
              <span className="font-semibold text-indigo-700">{activeDifficulty}</span>
            </div>
            <div className="pt-2 border-t border-slate-200 flex items-baseline justify-between">
              <span className="text-sm font-semibold text-slate-700">Total de peças</span>
              <span
                data-testid="jigsaw-config-total-pieces"
                className="font-display text-2xl font-extrabold text-indigo-600 tabular-nums"
              >
                {formatPieceCount(totalPieces)} peças
              </span>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="button"
            data-start="true"
            data-testid="jigsaw-start-match-btn"
            disabled={!selectedImage || starting}
            onClick={onStartMatch}
            className="w-full py-3.5 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-display text-base font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current" aria-hidden="true" />
            <span>{starting ? 'Preparando peças...' : 'INICIAR PARTIDA'}</span>
          </button>
        </div>

        {/* Right: Quick difficulties, 10 presets, custom sliders */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 space-y-6">
          {/* Quick Difficulty Buttons */}
          <div className="space-y-2.5">
            <h3 className="font-display text-sm font-bold text-slate-900">
              Dificuldade rápida
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {JIGSAW_QUICK_DIFFICULTIES.map((opt) => {
                const isSelected = activeDifficulty === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSelectPreset(opt.rows, opt.cols)}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-950'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <span className="block font-display text-sm font-bold">
                      {opt.label}
                    </span>
                    <span className="block text-[11px] text-slate-500 mt-0.5">
                      {opt.subtitle}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 10 Table Presets (4x4 up to 50x50) */}
          <div className="space-y-2.5">
            <h3 className="font-display text-sm font-bold text-slate-900">
              Configurações prontas (16 até 2.500 peças)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {JIGSAW_PRESETS.map((preset) => {
                const isSelected = rows === preset.rows && cols === preset.cols;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    data-testid={`jigsaw-preset-${preset.id}`}
                    onClick={() => onSelectPreset(preset.rows, preset.cols)}
                    className={`px-3 py-2.5 rounded-xl border text-center transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                        : 'border-slate-200 bg-slate-50 hover:bg-white hover:border-indigo-300 text-slate-800'
                    }`}
                  >
                    <span className="block font-display text-sm font-bold tabular-nums">
                      {preset.label}
                    </span>
                    <span
                      className={`block text-[11px] font-mono tabular-nums mt-0.5 ${
                        isSelected ? 'text-indigo-100' : 'text-slate-500'
                      }`}
                    >
                      {formatPieceCount(preset.totalPieces)} peças
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Independent Rows & Columns */}
          <div className="pt-4 border-t border-slate-100 space-y-4">
            <div className="flex items-center gap-2 text-sm font-display font-bold text-slate-900">
              <SlidersHorizontal className="w-4 h-4 text-indigo-600" aria-hidden="true" />
              <span>Linhas e colunas personalizadas (4 a 50)</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="jigsaw-rows-input"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Linhas
                  </label>
                  <input
                    id="jigsaw-rows-input"
                    type="number"
                    min={JIGSAW_MIN_DIM}
                    max={JIGSAW_MAX_DIM}
                    value={rows}
                    onChange={(e) =>
                      onChangeRows(clampGridDimension(Number(e.target.value)))
                    }
                    className="w-20 h-9 px-2.5 rounded-lg border border-slate-300 text-sm font-mono font-bold text-slate-900 text-center tabular-nums"
                  />
                </div>
                <input
                  type="range"
                  aria-label="Ajustar número de linhas"
                  min={JIGSAW_MIN_DIM}
                  max={JIGSAW_MAX_DIM}
                  value={rows}
                  onChange={(e) => onChangeRows(Number(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="jigsaw-cols-input"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Colunas
                  </label>
                  <input
                    id="jigsaw-cols-input"
                    type="number"
                    min={JIGSAW_MIN_DIM}
                    max={JIGSAW_MAX_DIM}
                    value={cols}
                    onChange={(e) =>
                      onChangeCols(clampGridDimension(Number(e.target.value)))
                    }
                    className="w-20 h-9 px-2.5 rounded-lg border border-slate-300 text-sm font-mono font-bold text-slate-900 text-center tabular-nums"
                  />
                </div>
                <input
                  type="range"
                  aria-label="Ajustar número de colunas"
                  min={JIGSAW_MIN_DIM}
                  max={JIGSAW_MAX_DIM}
                  value={cols}
                  onChange={(e) => onChangeCols(Number(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
