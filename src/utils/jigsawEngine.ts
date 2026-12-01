export const JIGSAW_THEMES = [
  'Animais',
  'Natureza',
  'Paisagens',
  'Cidades',
  'Carros',
  'Personagens',
  'Esportes',
  'Monumentos',
  'Objetos',
  'Outros',
] as const;

export type JigsawTheme = (typeof JIGSAW_THEMES)[number];

export type JigsawDifficulty = 'Fácil' | 'Médio' | 'Difícil' | 'Personalizado';

export const JIGSAW_MIN_DIM = 4;
export const JIGSAW_MAX_DIM = 50;

export interface JigsawPresetConfig {
  id: string;
  rows: number;
  cols: number;
  totalPieces: number;
  label: string;
  difficulty: JigsawDifficulty;
}

export const JIGSAW_PRESETS: JigsawPresetConfig[] = [
  { id: '4x4', rows: 4, cols: 4, totalPieces: 16, label: '4 × 4', difficulty: 'Fácil' },
  { id: '5x5', rows: 5, cols: 5, totalPieces: 25, label: '5 × 5', difficulty: 'Fácil' },
  { id: '6x6', rows: 6, cols: 6, totalPieces: 36, label: '6 × 6', difficulty: 'Fácil' },
  { id: '8x8', rows: 8, cols: 8, totalPieces: 64, label: '8 × 8', difficulty: 'Médio' },
  { id: '10x10', rows: 10, cols: 10, totalPieces: 100, label: '10 × 10', difficulty: 'Médio' },
  { id: '15x15', rows: 15, cols: 15, totalPieces: 225, label: '15 × 15', difficulty: 'Difícil' },
  { id: '20x20', rows: 20, cols: 20, totalPieces: 400, label: '20 × 20', difficulty: 'Difícil' },
  { id: '30x30', rows: 30, cols: 30, totalPieces: 900, label: '30 × 30', difficulty: 'Difícil' },
  { id: '40x40', rows: 40, cols: 40, totalPieces: 1600, label: '40 × 40', difficulty: 'Difícil' },
  { id: '50x50', rows: 50, cols: 50, totalPieces: 2500, label: '50 × 50', difficulty: 'Difícil' },
];

export interface JigsawQuickDifficulty {
  id: JigsawDifficulty;
  label: string;
  subtitle: string;
  rows: number;
  cols: number;
}

export const JIGSAW_QUICK_DIFFICULTIES: JigsawQuickDifficulty[] = [
  { id: 'Fácil', label: 'Fácil', subtitle: '4 × 4 (16 peças)', rows: 4, cols: 4 },
  { id: 'Médio', label: 'Médio', subtitle: '8 × 8 (64 peças)', rows: 8, cols: 8 },
  { id: 'Difícil', label: 'Difícil', subtitle: '15 × 15 (225 peças)', rows: 15, cols: 15 },
  { id: 'Personalizado', label: 'Personalizado', subtitle: '4 a 50 linhas e colunas', rows: 6, cols: 8 },
];

export interface DemoJigsawImageSeed {
  nome: string;
  tema: JigsawTheme;
  caminhoImagem: string;
  caminhoMiniatura: string;
}

export const DEFAULT_JIGSAW_DEMO_IMAGES: DemoJigsawImageSeed[] = [
  {
    nome: 'Tucano e Arara na Floresta',
    tema: 'Animais',
    caminhoImagem: '/src/assets/images/puzzle_toucan_forest_1795817193512.jpg',
    caminhoMiniatura: '/src/assets/images/puzzle_toucan_forest_1795817193512.jpg',
  },
  {
    nome: 'Lago Alpino ao Amanhecer',
    tema: 'Paisagens',
    caminhoImagem: '/src/assets/images/puzzle_alpine_lake_1795817194602.jpg',
    caminhoMiniatura: '/src/assets/images/puzzle_alpine_lake_1795817194602.jpg',
  },
  {
    nome: 'Casas Coloridas no Canal',
    tema: 'Cidades',
    caminhoImagem: '/src/assets/images/puzzle_european_canal_1795817196014.jpg',
    caminhoMiniatura: '/src/assets/images/puzzle_european_canal_1795817196014.jpg',
  },
  {
    nome: 'Esportivo Clássico na Costa',
    tema: 'Carros',
    caminhoImagem: '/src/assets/images/puzzle_vintage_sportscar_1795817198097.jpg',
    caminhoMiniatura: '/src/assets/images/puzzle_vintage_sportscar_1795817198097.jpg',
  },
  {
    nome: 'Farol e Fortaleza ao Pôr do Sol',
    tema: 'Monumentos',
    caminhoImagem: '/src/assets/images/puzzle_coastal_monument_1795817197835.jpg',
    caminhoMiniatura: '/src/assets/images/puzzle_coastal_monument_1795817197835.jpg',
  },
  {
    nome: 'Balões no Vale dos Cânions',
    tema: 'Natureza',
    caminhoImagem: '/src/assets/images/puzzle_hot_air_balloons_1795817197455.jpg',
    caminhoMiniatura: '/src/assets/images/puzzle_hot_air_balloons_1795817197455.jpg',
  },
];

export interface JigsawPlayer {
  id: number;
  nome: string;
  dataCadastro: string;
}

export interface JigsawImage {
  id: number;
  nome: string;
  tema: JigsawTheme;
  caminhoImagem: string;
  caminhoMiniatura: string;
  status: 'ativo' | 'inativo';
  dataCadastro: string;
}

export interface JigsawPieceState {
  pieceId: string;
  row: number;
  col: number;
  shuffledPosition: number;
  placed: boolean;
}

export type JigsawMatchStatus =
  | 'em_andamento'
  | 'pausada'
  | 'concluida'
  | 'abandonada';

export interface JigsawMatchSummary {
  id: number;
  jogadorId: number;
  jogadorNome: string;
  imagemId: number;
  imagemNome: string;
  imagemTema: JigsawTheme;
  caminhoImagem: string;
  caminhoMiniatura: string;
  linhas: number;
  colunas: number;
  totalPecas: number;
  dificuldade: JigsawDifficulty;
  seed: number;
  tempoSegundos: number;
  pecasEncaixadas: number;
  dataInicio: string;
  dataConclusao: string | null;
  status: JigsawMatchStatus;
}

export interface JigsawMatchDetail extends JigsawMatchSummary {
  pecas: JigsawPieceState[];
}

export interface JigsawRankingEntry {
  posicao: number;
  partidaId: number;
  jogadorId: number;
  jogadorNome: string;
  imagemId: number;
  imagemNome: string;
  tema: JigsawTheme;
  linhas: number;
  colunas: number;
  totalPecas: number;
  dificuldade: JigsawDifficulty;
  tempoSegundos: number;
  dataConclusao: string;
}

export type JigsawEdgeSign = -1 | 0 | 1;

export interface JigsawPieceEdges {
  top: JigsawEdgeSign;
  right: JigsawEdgeSign;
  bottom: JigsawEdgeSign;
  left: JigsawEdgeSign;
}

export interface JigsawEdgeMap {
  rows: number;
  cols: number;
  seed: number;
  /**
   * horizontal[r][c] is the seam between row r-1 (above) and row r (below).
   * Stored as Int8Array of length (rows + 1) * cols.
   * Value is +1 when the piece ABOVE protrudes downward into row r, -1 when row r protrudes upward.
   * For r = 0 and r = rows, value is always 0 (straight border).
   */
  horizontal: Int8Array;
  /**
   * vertical[r][c] is the seam between col c-1 (left) and col c (right).
   * Stored as Int8Array of length rows * (cols + 1).
   * Value is +1 when the piece LEFT protrudes rightward into col c, -1 when col c protrudes leftward.
   * For c = 0 and c = cols, value is always 0 (straight border).
   */
  vertical: Int8Array;
}

export function clampGridDimension(value: number): number {
  if (!Number.isFinite(value)) return JIGSAW_MIN_DIM;
  return Math.max(JIGSAW_MIN_DIM, Math.min(JIGSAW_MAX_DIM, Math.round(value)));
}

export function makePieceId(row: number, col: number): string {
  return `r${row}_c${col}`;
}

export function computeDifficultyLabel(rows: number, cols: number): JigsawDifficulty {
  const r = clampGridDimension(rows);
  const c = clampGridDimension(cols);
  if (r !== c) return 'Personalizado';
  if (r === 4 || r === 5 || r === 6) return 'Fácil';
  if (r === 8 || r === 10) return 'Médio';
  if (r === 15 || r === 20 || r === 30 || r === 40 || r === 50) return 'Difícil';
  return 'Personalizado';
}

/** Deterministic PRNG (Mulberry32) for reproducible jigsaw piece edges & tests */
export function createSeededRng(seed: number): () => number {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates an interlocking jigsaw edge map for a rows x cols grid.
 * Adjacent pieces are guaranteed to have exact opposite edge signs (+1 vs -1),
 * while all outer puzzle borders are flat (0).
 */
export function createJigsawEdgeMap(
  rows: number,
  cols: number,
  seed: number
): JigsawEdgeMap {
  const safeRows = clampGridDimension(rows);
  const safeCols = clampGridDimension(cols);
  const rng = createSeededRng(seed);

  const horizontal = new Int8Array((safeRows + 1) * safeCols);
  const vertical = new Int8Array(safeRows * (safeCols + 1));

  for (let r = 1; r < safeRows; r++) {
    for (let c = 0; c < safeCols; c++) {
      horizontal[r * safeCols + c] = rng() >= 0.5 ? 1 : -1;
    }
  }

  for (let r = 0; r < safeRows; r++) {
    for (let c = 1; c < safeCols; c++) {
      vertical[r * (safeCols + 1) + c] = rng() >= 0.5 ? 1 : -1;
    }
  }

  return {
    rows: safeRows,
    cols: safeCols,
    seed,
    horizontal,
    vertical,
  };
}

/**
 * Returns the 4 edge orientations for a single piece (row, col),
 * oriented from the piece's own perspective:
 *   +1 = tab protruding OUTWARD from this piece
 *   -1 = blank indented INWARD into this piece
 *    0 = flat outer puzzle border
 */
export function getPieceEdges(
  edgeMap: JigsawEdgeMap,
  row: number,
  col: number
): JigsawPieceEdges {
  const { cols, horizontal, vertical } = edgeMap;
  const topSeam = horizontal[row * cols + col];
  const bottomSeam = horizontal[(row + 1) * cols + col];
  const leftSeam = vertical[row * (cols + 1) + col];
  const rightSeam = vertical[row * (cols + 1) + (col + 1)];

  return {
    top: (topSeam === 0 ? 0 : (-topSeam as JigsawEdgeSign)),
    right: rightSeam as JigsawEdgeSign,
    bottom: bottomSeam as JigsawEdgeSign,
    left: (leftSeam === 0 ? 0 : (-leftSeam as JigsawEdgeSign)),
  };
}

/**
 * Creates all rows*cols pieces in a freshly shuffled Fisher-Yates order.
 * Guarantees pieces never remain in identity order (0, 1, 2, ...).
 */
export function createShuffledPieces(
  rows: number,
  cols: number,
  rng: () => number = Math.random
): JigsawPieceState[] {
  const safeRows = clampGridDimension(rows);
  const safeCols = clampGridDimension(cols);
  const total = safeRows * safeCols;

  const list: Array<{ row: number; col: number }> = new Array(total);
  let idx = 0;
  for (let r = 0; r < safeRows; r++) {
    for (let c = 0; c < safeCols; c++) {
      list[idx++] = { row: r, col: c };
    }
  }

  // Fisher-Yates shuffle
  for (let i = total - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = list[i];
    list[i] = list[j];
    list[j] = tmp;
  }

  // Ensure the result is never identical to original sorted order
  let isIdentity = true;
  for (let i = 0; i < total; i++) {
    const expectedRow = Math.floor(i / safeCols);
    const expectedCol = i % safeCols;
    if (list[i].row !== expectedRow || list[i].col !== expectedCol) {
      isIdentity = false;
      break;
    }
  }
  if (isIdentity && total > 1) {
    const tmp = list[0];
    list[0] = list[total - 1];
    list[total - 1] = tmp;
  }

  return list.map((item, position) => ({
    pieceId: makePieceId(item.row, item.col),
    row: item.row,
    col: item.col,
    shuffledPosition: position,
    placed: false,
  }));
}

export interface PlacementValidationResult {
  ok: boolean;
  reason: 'correct' | 'already-occupied' | 'wrong-position' | 'already-placed';
}

/**
 * Strictly validates a piece placement by internal piece ID (row, col),
 * blocking occupied cells and already-placed pieces.
 */
export function validatePiecePlacement(
  piece: Pick<JigsawPieceState, 'pieceId' | 'row' | 'col' | 'placed'>,
  targetRow: number,
  targetCol: number,
  placedIds: ReadonlySet<string>
): PlacementValidationResult {
  if (piece.placed || placedIds.has(piece.pieceId)) {
    return { ok: false, reason: 'already-placed' };
  }

  const targetId = makePieceId(targetRow, targetCol);
  if (placedIds.has(targetId)) {
    return { ok: false, reason: 'already-occupied' };
  }

  if (piece.pieceId === targetId && piece.row === targetRow && piece.col === targetCol) {
    return { ok: true, reason: 'correct' };
  }

  return { ok: false, reason: 'wrong-position' };
}

export function formatPuzzleDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

export function formatPieceCount(count: number): string {
  return count.toLocaleString('pt-BR');
}

/**
 * Traces a single edge of a classic interlocking jigsaw puzzle piece from (x1, y1) to (x2, y2).
 * `sign`:
 *   0  -> straight line (outer border)
 *  +1  -> outward tab (protruding to the left-normal of the directed segment when tracing clockwise)
 *  -1  -> inward blank
 *
 * Notice: Because the curve is symmetric around t = 0.5, tracing (A -> B) with +1
 * produces the EXACT same geometric curve as tracing (B -> A) with -1!
 * That guarantees zero gaps and zero overlaps between neighboring jigsaw pieces.
 */
function traceJigsawEdgeSegment(
  ctx: CanvasRenderingContext2D | Path2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  sign: JigsawEdgeSign,
  tabRatio: number
): void {
  if (sign === 0) {
    ctx.lineTo(x2, y2);
    return;
  }

  const dx = x2 - x1;
  const dy = y2 - y1;
  // For clockwise perimeter tracing in canvas coordinates (Y downward):
  // Top edge goes left->right (+1, 0), outward normal is UP (0, -1) => (dy, -dx).
  const nx = dy * sign * tabRatio;
  const ny = -dx * sign * tabRatio;

  const p = (t: number, n: number): [number, number] => [
    x1 + dx * t + nx * n,
    y1 + dy * t + ny * n,
  ];

  // Symmetric 4-segment cubic Bézier classic jigsaw knob curve
  const [c1x, c1y] = p(0.22, 0.0);
  const [c2x, c2y] = p(0.36, -0.14);
  const [p1x, p1y] = p(0.37, 0.14);
  ctx.bezierCurveTo(c1x, c1y, c2x, c2y, p1x, p1y);

  const [c3x, c3y] = p(0.38, 0.44);
  const [c4x, c4y] = p(0.27, 1.02);
  const [p2x, p2y] = p(0.5, 1.02);
  ctx.bezierCurveTo(c3x, c3y, c4x, c4y, p2x, p2y);

  const [c5x, c5y] = p(0.73, 1.02);
  const [c6x, c6y] = p(0.62, 0.44);
  const [p3x, p3y] = p(0.63, 0.14);
  ctx.bezierCurveTo(c5x, c5y, c6x, c6y, p3x, p3y);

  const [c7x, c7y] = p(0.64, -0.14);
  const [c8x, c8y] = p(0.78, 0.0);
  ctx.bezierCurveTo(c7x, c7y, c8x, c8y, x2, y2);
}

/**
 * Traces the complete closed jigsaw piece silhouette for cell rect (x, y, w, h).
 * Works with both CanvasRenderingContext2D and Path2D.
 */
export function traceJigsawPiecePath(
  ctx: CanvasRenderingContext2D | Path2D,
  x: number,
  y: number,
  w: number,
  h: number,
  edges: JigsawPieceEdges,
  tabRatio = 0.23
): void {
  ctx.moveTo(x, y);
  // Top: left -> right
  traceJigsawEdgeSegment(ctx, x, y, x + w, y, edges.top, tabRatio);
  // Right: top -> bottom
  traceJigsawEdgeSegment(ctx, x + w, y, x + w, y + h, edges.right, tabRatio);
  // Bottom: right -> left
  traceJigsawEdgeSegment(ctx, x + w, y + h, x, y + h, edges.bottom, tabRatio);
  // Left: bottom -> top
  traceJigsawEdgeSegment(ctx, x, y + h, x, y, edges.left, tabRatio);
  ctx.closePath();
}

/**
 * Traces every unique internal interlocking jigsaw seam exactly once (no double-stroking)
 * across a rectangle (originX, originY, width, height).
 */
export function traceAllJigsawSeams(
  ctx: CanvasRenderingContext2D | Path2D,
  originX: number,
  originY: number,
  width: number,
  height: number,
  edgeMap: JigsawEdgeMap,
  tabRatio = 0.23
): void {
  const { rows, cols, horizontal, vertical } = edgeMap;
  const cellW = width / cols;
  const cellH = height / rows;

  // Internal horizontal seams (between row r-1 and row r), traced left -> right
  for (let r = 1; r < rows; r++) {
    const y = originY + r * cellH;
    for (let c = 0; c < cols; c++) {
      const seam = horizontal[r * cols + c] as JigsawEdgeSign;
      const x1 = originX + c * cellW;
      const x2 = x1 + cellW;
      ctx.moveTo(x1, y);
      // Tracing left->right reverses normal relative to top piece's right->left bottom edge
      traceJigsawEdgeSegment(
        ctx,
        x1,
        y,
        x2,
        y,
        (seam === 0 ? 0 : (-seam as JigsawEdgeSign)),
        tabRatio
      );
    }
  }

  // Internal vertical seams (between col c-1 and col c), traced top -> bottom
  for (let r = 0; r < rows; r++) {
    const y1 = originY + r * cellH;
    const y2 = y1 + cellH;
    for (let c = 1; c < cols; c++) {
      const seam = vertical[r * (cols + 1) + c] as JigsawEdgeSign;
      const x = originX + c * cellW;
      ctx.moveTo(x, y1);
      traceJigsawEdgeSegment(ctx, x, y1, x, y2, seam, tabRatio);
    }
  }
}

/**
 * Evaluates whether normalized point (u, v) in cell-local coordinates [0..1]
 * falls inside a protruding tab of a neighboring cell, so hit testing follows
 * the real interlocking jigsaw silhouette rather than plain squares.
 */
function isInsideProtrudingTab(u: number, v: number, tabRatio: number): boolean {
  // Protruding tab sits centered along u in [0.35..0.65], extending into v in [0..tabRatio]
  const cx = 0.5;
  const cy = tabRatio * 0.56;
  const rx = 0.155;
  const ry = tabRatio * 0.54;
  const dx = (u - cx) / rx;
  const dy = (v - cy) / ry;
  return dx * dx + dy * dy <= 1.0;
}

/**
 * Maps a normalized board coordinate (normX, normY in [0, 1]) to the exact
 * interlocking jigsaw piece (row, col) that covers that point.
 */
export function findJigsawCellAtPoint(
  normX: number,
  normY: number,
  edgeMap: JigsawEdgeMap,
  tabRatio = 0.23
): { row: number; col: number } | null {
  if (normX < 0 || normX > 1 || normY < 0 || normY > 1) return null;

  const { rows, cols } = edgeMap;
  const fx = normX * cols;
  const fy = normY * rows;
  const baseCol = Math.min(cols - 1, Math.max(0, Math.floor(fx)));
  const baseRow = Math.min(rows - 1, Math.max(0, Math.floor(fy)));

  const localU = fx - baseCol; // [0..1)
  const localV = fy - baseRow; // [0..1)
  const edges = getPieceEdges(edgeMap, baseRow, baseCol);

  // If this cell has an INWARD blank (-1) on one of its edges and the point falls
  // inside that blank's circular knob region, the point actually belongs to the neighbor!
  if (edges.top === -1 && baseRow > 0 && isInsideProtrudingTab(localU, localV, tabRatio)) {
    return { row: baseRow - 1, col: baseCol };
  }
  if (
    edges.bottom === -1 &&
    baseRow < rows - 1 &&
    isInsideProtrudingTab(localU, 1 - localV, tabRatio)
  ) {
    return { row: baseRow + 1, col: baseCol };
  }
  if (edges.left === -1 && baseCol > 0 && isInsideProtrudingTab(localV, localU, tabRatio)) {
    return { row: baseRow, col: baseCol - 1 };
  }
  if (
    edges.right === -1 &&
    baseCol < cols - 1 &&
    isInsideProtrudingTab(localV, 1 - localU, tabRatio)
  ) {
    return { row: baseRow, col: baseCol + 1 };
  }

  return { row: baseRow, col: baseCol };
}
