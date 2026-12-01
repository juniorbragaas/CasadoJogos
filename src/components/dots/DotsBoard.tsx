import { useMemo, useState } from 'react';
import { Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import {
  DOTS_PLAYER_COLORS,
  DOTS_SPECIAL_VALUES,
  DOTS_THEMES,
  DotsEdgeKey,
  DotsGameState,
  DotsSettings,
} from '../../types/dotsTypes';
import {
  isCellDirectlyReclaimable,
  makeDotsEdgeKey,
  parseDotsEdgeKey,
} from '../../utils/dotsEngine';
import type { DotsTransientFx } from '../../hooks/useDotsGame';
import { DotsAvatarIcon, DotsMysterySvg, DotsSpecialSvg } from './DotsIcons';

interface DotsBoardProps {
  state: DotsGameState;
  settings: DotsSettings;
  fx: DotsTransientFx;
  onDrawEdge: (edgeKey: DotsEdgeKey) => void;
  onReclaimSquare: (row: number, col: number) => void;
}

export function DotsBoard({
  state,
  settings,
  fx,
  onDrawEdge,
  onReclaimSquare,
}: DotsBoardProps) {
  const [hoveredEdge, setHoveredEdge] = useState<DotsEdgeKey | null>(null);
  const [zoomScale, setZoomScale] = useState(1);

  const theme = DOTS_THEMES[settings.themeId];
  const { rows, cols } = state.board;
  const cellRows = rows - 1;
  const cellCols = cols - 1;

  // Base cell spacing in SVG user units — scales gracefully for 10x10 up to 25x25
  const cellSize = useMemo(() => {
    const maxDim = Math.max(rows, cols);
    if (maxDim <= 10) return 56;
    if (maxDim <= 12) return 50;
    if (maxDim <= 15) return 44;
    if (maxDim <= 20) return 38;
    return 34;
  }, [rows, cols]);

  const pad = Math.round(cellSize * 0.52);
  const svgWidth = cellCols * cellSize + pad * 2;
  const svgHeight = cellRows * cellSize + pad * 2;
  const dotRadius = Math.max(3.6, Math.min(6, cellSize * 0.11));
  const strokeWidth = Math.max(4, Math.min(7, cellSize * 0.13));
  const hitThickness = Math.max(16, Math.min(24, cellSize * 0.42));

  const activeColor = DOTS_PLAYER_COLORS[state.currentTurn];
  const canInteract = state.status === 'playing';

  const lastCapturedSet = useMemo(() => {
    const set = new Set<string>();
    for (const c of state.lastCapturedCells) {
      set.add(`${c.row}:${c.col}`);
    }
    return set;
  }, [state.lastCapturedCells]);

  const undoneFlashSet = useMemo(() => {
    const set = new Set<string>();
    for (const u of fx.undoneCells) {
      set.add(`${u.row}:${u.col}`);
    }
    return set;
  }, [fx.undoneCells]);

  // Compute responsive display width so 10x10 fits comfortably in viewport while larger grids can zoom/scroll cleanly
  const baseDisplayPx = Math.min(680, Math.max(320, svgWidth * 1.05));
  const targetWidthPx = Math.round(baseDisplayPx * zoomScale);

  const adjustZoom = (delta: number) => {
    setZoomScale((prev) =>
      Math.max(0.75, Math.min(1.85, Number((prev + delta).toFixed(2))))
    );
  };

  return (
    <div className="flex flex-col items-center w-full h-full min-h-0">
      {/* Compact zoom toolbar for large boards / small screens */}
      <div className="w-full max-w-3xl flex items-center justify-between gap-2 mb-2 px-1">
        <div
          className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] sm:text-xs font-medium"
          style={{ color: theme.textSecondary }}
        >
          <span className="inline-flex items-center gap-1">
            <DotsSpecialSvg kind="star" size={14} /> +10
          </span>
          <span className="inline-flex items-center gap-1">
            <DotsSpecialSvg kind="diamond" size={14} /> +20
          </span>
          <span className="inline-flex items-center gap-1">
            <DotsSpecialSvg kind="trophy" size={14} /> +30
          </span>
          <span className="inline-flex items-center gap-1">
            <DotsMysterySvg size={14} /> Surpresa
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => adjustZoom(-0.15)}
            aria-label="Diminuir zoom do tabuleiro"
            className="w-7 h-7 rounded-lg border flex items-center justify-center transition-colors cursor-pointer"
            style={{
              backgroundColor: theme.surfaceBg,
              borderColor: theme.surfaceBorder,
              color: theme.textPrimary,
            }}
          >
            <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setZoomScale(1)}
            aria-label="Ajustar zoom do tabuleiro"
            className="px-2 h-7 rounded-lg border text-[11px] font-mono font-semibold tabular-nums flex items-center gap-1 transition-colors cursor-pointer"
            style={{
              backgroundColor: theme.surfaceBg,
              borderColor: theme.surfaceBorder,
              color: theme.textPrimary,
            }}
          >
            <Maximize2 className="w-3 h-3" aria-hidden="true" />
            {Math.round(zoomScale * 100)}%
          </button>
          <button
            type="button"
            onClick={() => adjustZoom(0.15)}
            aria-label="Aumentar zoom do tabuleiro"
            className="w-7 h-7 rounded-lg border flex items-center justify-center transition-colors cursor-pointer"
            style={{
              backgroundColor: theme.surfaceBg,
              borderColor: theme.surfaceBorder,
              color: theme.textPrimary,
            }}
          >
            <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Scrollable board viewport preserving proportions on desktop, tablet & mobile */}
      <div
        className="w-full flex-1 min-h-0 overflow-auto rounded-2xl border shadow-sm flex items-start justify-center p-2 sm:p-4"
        style={{
          backgroundColor: theme.boardBg,
          borderColor: theme.boardFrame,
        }}
      >
        <div
          className="relative shrink-0 my-auto"
          style={{
            width: `${targetWidthPx}px`,
            maxWidth: zoomScale <= 1 ? '100%' : 'none',
          }}
        >
          <svg
            data-testid="dots-board-svg"
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full h-auto block select-none touch-manipulation"
            role="img"
            aria-label={`Tabuleiro Dots de ${rows} por ${cols} pontos`}
          >
            {/* 1. Subtle guide grid */}
            <g pointerEvents="none">
              {Array.from({ length: rows }).map((_, r) => (
                <line
                  key={`gh-${r}`}
                  x1={pad}
                  y1={pad + r * cellSize}
                  x2={pad + cellCols * cellSize}
                  y2={pad + r * cellSize}
                  stroke={theme.guideLineColor}
                  strokeWidth={1.2}
                  strokeDasharray="3 5"
                />
              ))}
              {Array.from({ length: cols }).map((_, c) => (
                <line
                  key={`gv-${c}`}
                  x1={pad + c * cellSize}
                  y1={pad}
                  x2={pad + c * cellSize}
                  y2={pad + cellRows * cellSize}
                  stroke={theme.guideLineColor}
                  strokeWidth={1.2}
                  strokeDasharray="3 5"
                />
              ))}
            </g>

            {/* 2. Squares: Conquered fills, Special Figures, Mysteries & Direct Reconquest Targets */}
            <g>
              {state.cells.map((rowArr) =>
                rowArr.map((cell) => {
                  const x = pad + cell.col * cellSize;
                  const y = pad + cell.row * cellSize;
                  const inset = Math.max(3, cellSize * 0.08);
                  const innerSize = cellSize - inset * 2;
                  const isNewlyCaptured = lastCapturedSet.has(
                    `${cell.row}:${cell.col}`
                  );
                  const isUndoneFlash = undoneFlashSet.has(
                    `${cell.row}:${cell.col}`
                  );
                  const reclaimable =
                    canInteract &&
                    isCellDirectlyReclaimable(state, cell.row, cell.col);

                  if (cell.owner !== null) {
                    const ownerProfile = state.players[cell.owner];
                    const pColors = DOTS_PLAYER_COLORS[cell.owner];
                    const iconSize = Math.max(14, Math.round(cellSize * 0.44));
                    return (
                      <g
                        key={`cell-${cell.row}-${cell.col}`}
                        data-testid={`dots-cell-${cell.row}-${cell.col}`}
                        data-owner={cell.owner}
                      >
                        <rect
                          x={x + inset}
                          y={y + inset}
                          width={innerSize}
                          height={innerSize}
                          rx={Math.max(4, cellSize * 0.12)}
                          fill={pColors.soft}
                          stroke={pColors.border}
                          strokeWidth={1.8}
                          style={
                            settings.animationsEnabled && isNewlyCaptured
                              ? {
                                  transformBox: 'fill-box',
                                  transformOrigin: 'center',
                                  animation:
                                    'dotsCellPop 320ms cubic-bezier(0.16, 1, 0.3, 1)',
                                }
                              : undefined
                          }
                        />
                        <foreignObject
                          x={x + (cellSize - iconSize) / 2}
                          y={y + (cellSize - iconSize) / 2}
                          width={iconSize}
                          height={iconSize}
                          pointerEvents="none"
                        >
                          <div className="w-full h-full flex items-center justify-center">
                            <DotsAvatarIcon
                              avatar={ownerProfile.avatar}
                              color={pColors.solid}
                              size={iconSize}
                            />
                          </div>
                        </foreignObject>
                      </g>
                    );
                  }

                  const tokenSize = Math.max(16, Math.round(cellSize * 0.52));

                  return (
                    <g
                      key={`cell-${cell.row}-${cell.col}`}
                      data-testid={`dots-cell-${cell.row}-${cell.col}`}
                      data-owner="none"
                    >
                      {/* Undone square flash animation */}
                      {isUndoneFlash && (
                        <rect
                          x={x + inset}
                          y={y + inset}
                          width={innerSize}
                          height={innerSize}
                          rx={6}
                          fill="rgba(239, 68, 68, 0.28)"
                          stroke="#EF4444"
                          strokeWidth={2.2}
                        />
                      )}

                      {/* Direct Reconquest target when Prêmio 2 undid a square whose 4 edges remain */}
                      {reclaimable && (
                        <g
                          role="button"
                          tabIndex={0}
                          aria-label={`Reconquistar quadrado linha ${cell.row + 1} coluna ${cell.col + 1}`}
                          onClick={() => onReclaimSquare(cell.row, cell.col)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onReclaimSquare(cell.row, cell.col);
                            }
                          }}
                          className="cursor-pointer"
                        >
                          <rect
                            x={x + inset}
                            y={y + inset}
                            width={innerSize}
                            height={innerSize}
                            rx={6}
                            fill={activeColor.soft}
                            stroke={activeColor.solid}
                            strokeWidth={2}
                            strokeDasharray="4 3"
                          />
                          <text
                            x={x + cellSize / 2}
                            y={y + cellSize / 2 + 4}
                            textAnchor="middle"
                            fill={activeColor.solid}
                            fontSize={Math.max(9, Math.round(cellSize * 0.22))}
                            fontWeight="800"
                            pointerEvents="none"
                          >
                            +1
                          </text>
                        </g>
                      )}

                      {/* Unconsumed Special Figure (Star +10, Diamond +20, Trophy +30) */}
                      {cell.specialFigure && !cell.specialFigureConsumed && (
                        <g
                          pointerEvents="none"
                          style={
                            settings.animationsEnabled
                              ? {
                                  transformBox: 'fill-box',
                                  transformOrigin: 'center',
                                  animation:
                                    'dotsTokenGlow 2.4s ease-in-out infinite',
                                }
                              : undefined
                          }
                        >
                          <foreignObject
                            x={x + (cellSize - tokenSize) / 2}
                            y={y + (cellSize - tokenSize) / 2 - 3}
                            width={tokenSize}
                            height={tokenSize}
                          >
                            <div className="w-full h-full flex items-center justify-center">
                              <DotsSpecialSvg
                                kind={cell.specialFigure}
                                size={tokenSize}
                              />
                            </div>
                          </foreignObject>
                          {cellSize >= 38 && (
                            <text
                              x={x + cellSize / 2}
                              y={y + cellSize - 4}
                              textAnchor="middle"
                              fill={theme.isDark ? '#FDE68A' : '#92400E'}
                              fontSize={Math.max(8, Math.round(cellSize * 0.19))}
                              fontWeight="800"
                            >
                              +{DOTS_SPECIAL_VALUES[cell.specialFigure]}
                            </text>
                          )}
                        </g>
                      )}

                      {/* Hidden Mystery (?) Box */}
                      {cell.hasMystery && !cell.mysteryTriggered && (
                        <g
                          pointerEvents="none"
                          style={
                            settings.animationsEnabled
                              ? {
                                  transformBox: 'fill-box',
                                  transformOrigin: 'center',
                                  animation:
                                    'dotsMysteryPulse 2.6s ease-in-out infinite',
                                }
                              : undefined
                          }
                        >
                          <foreignObject
                            x={x + (cellSize - tokenSize) / 2}
                            y={y + (cellSize - tokenSize) / 2}
                            width={tokenSize}
                            height={tokenSize}
                          >
                            <div className="w-full h-full flex items-center justify-center">
                              <DotsMysterySvg size={tokenSize} />
                            </div>
                          </foreignObject>
                        </g>
                      )}
                    </g>
                  );
                })
              )}
            </g>

            {/* 3. Removed-Edge Flash FX (Prêmio 4) */}
            {fx.removedEdges.map((item) => {
              const parsed = parseDotsEdgeKey(item.edgeKey);
              if (!parsed) return null;
              const x1 = pad + parsed.col * cellSize;
              const y1 = pad + parsed.row * cellSize;
              const x2 =
                parsed.orientation === 'h' ? x1 + cellSize : x1;
              const y2 =
                parsed.orientation === 'v' ? y1 + cellSize : y1;
              return (
                <line
                  key={item.id}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="#A855F7"
                  strokeWidth={strokeWidth + 3}
                  strokeLinecap="round"
                  strokeDasharray="6 4"
                  opacity={0.9}
                  pointerEvents="none"
                />
              );
            })}

            {/* 4. Interactive & Drawn Horizontal Edges */}
            <g>
              {Array.from({ length: rows }).map((_, r) =>
                Array.from({ length: cellCols }).map((__, c) => {
                  const key = makeDotsEdgeKey('h', r, c);
                  const owner = state.edges[key];
                  const isHovered = !owner && hoveredEdge === key && canInteract;
                  const isLast = state.lastEdgeKey === key;
                  const x1 = pad + c * cellSize;
                  const y1 = pad + r * cellSize;
                  const x2 = x1 + cellSize;

                  return (
                    <g key={key}>
                      {owner ? (
                        <line
                          x1={x1}
                          y1={y1}
                          x2={x2}
                          y2={y1}
                          stroke={DOTS_PLAYER_COLORS[owner].solid}
                          strokeWidth={isLast ? strokeWidth + 1.4 : strokeWidth}
                          strokeLinecap="round"
                          style={
                            settings.animationsEnabled && isLast
                              ? {
                                  animation:
                                    'dotsEdgeDraw 220ms cubic-bezier(0.16, 1, 0.3, 1)',
                                }
                              : undefined
                          }
                        />
                      ) : (
                        <>
                          {isHovered && (
                            <line
                              x1={x1 + dotRadius}
                              y1={y1}
                              x2={x2 - dotRadius}
                              y2={y1}
                              stroke={activeColor.hover}
                              strokeWidth={strokeWidth}
                              strokeLinecap="round"
                              pointerEvents="none"
                            />
                          )}
                          <rect
                            data-testid={`dots-edge-${key}`}
                            x={x1 + dotRadius * 0.7}
                            y={y1 - hitThickness / 2}
                            width={Math.max(8, cellSize - dotRadius * 1.4)}
                            height={hitThickness}
                            fill="transparent"
                            role="button"
                            tabIndex={canInteract ? 0 : -1}
                            aria-label={`Traço horizontal linha ${r + 1}, coluna ${c + 1}`}
                            className={canInteract ? 'cursor-pointer' : 'cursor-default'}
                            onMouseEnter={() => setHoveredEdge(key)}
                            onMouseLeave={() =>
                              setHoveredEdge((prev) => (prev === key ? null : prev))
                            }
                            onClick={() => {
                              setHoveredEdge(null);
                              onDrawEdge(key);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                onDrawEdge(key);
                              }
                            }}
                          />
                        </>
                      )}
                    </g>
                  );
                })
              )}
            </g>

            {/* 5. Interactive & Drawn Vertical Edges */}
            <g>
              {Array.from({ length: cellRows }).map((_, r) =>
                Array.from({ length: cols }).map((__, c) => {
                  const key = makeDotsEdgeKey('v', r, c);
                  const owner = state.edges[key];
                  const isHovered = !owner && hoveredEdge === key && canInteract;
                  const isLast = state.lastEdgeKey === key;
                  const x1 = pad + c * cellSize;
                  const y1 = pad + r * cellSize;
                  const y2 = y1 + cellSize;

                  return (
                    <g key={key}>
                      {owner ? (
                        <line
                          x1={x1}
                          y1={y1}
                          x2={x1}
                          y2={y2}
                          stroke={DOTS_PLAYER_COLORS[owner].solid}
                          strokeWidth={isLast ? strokeWidth + 1.4 : strokeWidth}
                          strokeLinecap="round"
                          style={
                            settings.animationsEnabled && isLast
                              ? {
                                  animation:
                                    'dotsEdgeDraw 220ms cubic-bezier(0.16, 1, 0.3, 1)',
                                }
                              : undefined
                          }
                        />
                      ) : (
                        <>
                          {isHovered && (
                            <line
                              x1={x1}
                              y1={y1 + dotRadius}
                              x2={x1}
                              y2={y2 - dotRadius}
                              stroke={activeColor.hover}
                              strokeWidth={strokeWidth}
                              strokeLinecap="round"
                              pointerEvents="none"
                            />
                          )}
                          <rect
                            data-testid={`dots-edge-${key}`}
                            x={x1 - hitThickness / 2}
                            y={y1 + dotRadius * 0.7}
                            width={hitThickness}
                            height={Math.max(8, cellSize - dotRadius * 1.4)}
                            fill="transparent"
                            role="button"
                            tabIndex={canInteract ? 0 : -1}
                            aria-label={`Traço vertical linha ${r + 1}, coluna ${c + 1}`}
                            className={canInteract ? 'cursor-pointer' : 'cursor-default'}
                            onMouseEnter={() => setHoveredEdge(key)}
                            onMouseLeave={() =>
                              setHoveredEdge((prev) => (prev === key ? null : prev))
                            }
                            onClick={() => {
                              setHoveredEdge(null);
                              onDrawEdge(key);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                onDrawEdge(key);
                              }
                            }}
                          />
                        </>
                      )}
                    </g>
                  );
                })
              )}
            </g>

            {/* 6. Crisp Board Dots */}
            <g pointerEvents="none">
              {Array.from({ length: rows }).map((_, r) =>
                Array.from({ length: cols }).map((__, c) => (
                  <circle
                    key={`dot-${r}-${c}`}
                    cx={pad + c * cellSize}
                    cy={pad + r * cellSize}
                    r={dotRadius}
                    fill={theme.dotColor}
                  />
                ))
              )}
            </g>
          </svg>

          {/* 7. Floating Score / Bonus / Penalty Popups (Non-blocking pointer-events-none) */}
          {settings.animationsEnabled && fx.popups.length > 0 && (
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              {fx.popups.map((pop) => {
                const leftPct =
                  ((pad + (pop.col + 0.5) * cellSize) / svgWidth) * 100;
                const topPct =
                  ((pad + (pop.row + 0.5) * cellSize) / svgHeight) * 100;
                const colorClass =
                  pop.tone === 'gold'
                    ? 'bg-amber-400 text-amber-950 border-amber-600'
                    : pop.tone === 'negative'
                      ? 'bg-rose-600 text-white border-rose-800'
                      : pop.tone === 'purple'
                        ? 'bg-violet-600 text-white border-violet-800'
                        : pop.tone === 'blue'
                          ? 'bg-blue-600 text-white border-blue-800'
                          : 'bg-red-600 text-white border-red-800';

                return (
                  <div
                    key={pop.id}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg border shadow-md font-display text-xs sm:text-sm font-black whitespace-nowrap ${colorClass}`}
                    style={{
                      left: `${Math.max(12, Math.min(88, leftPct))}%`,
                      top: `${Math.max(10, Math.min(90, topPct))}%`,
                      animation: 'dotsPopupFloat 1.2s cubic-bezier(0.16, 1, 0.3, 1) forwards',
                    }}
                  >
                    {pop.text}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Keyframe animations scoped for smooth compositor transforms */}
      <style>{`
        @keyframes dotsCellPop {
          0% { transform: scale(0.55); opacity: 0.25; }
          70% { transform: scale(1.06); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes dotsEdgeDraw {
          0% { opacity: 0.35; stroke-width: 11; }
          100% { opacity: 1; }
        }
        @keyframes dotsTokenGlow {
          0%, 100% { transform: scale(1); opacity: 0.94; }
          50% { transform: scale(1.08); opacity: 1; }
        }
        @keyframes dotsMysteryPulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.07); }
        }
        @keyframes dotsPopupFloat {
          0% { transform: translate(-50%, -40%) scale(0.8); opacity: 0; }
          18% { transform: translate(-50%, -70%) scale(1.08); opacity: 1; }
          80% { transform: translate(-50%, -135%) scale(1); opacity: 1; }
          100% { transform: translate(-50%, -170%) scale(0.95); opacity: 0; }
        }
      `}</style>
    </div>
  );
}
