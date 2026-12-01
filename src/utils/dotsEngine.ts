import {
  DOTS_MAX_DIMENSION,
  DOTS_MIN_DIMENSION,
  DOTS_PLAYER_COLORS,
  DOTS_SPECIAL_LABELS,
  DOTS_SPECIAL_VALUES,
  DotsAvatarId,
  DotsBoardConfig,
  DotsCellState,
  DotsEdgeKey,
  DotsEdgeOrientation,
  DotsGameState,
  DotsMovePopupEvent,
  DotsMoveResult,
  DotsPlayerId,
  DotsRankingFilter,
  DotsRankingRecord,
  DotsSpecialDistributionConfig,
  DotsSpecialFigureKind,
  DotsSurpriseEffectId,
  DotsSurpriseOutcome,
} from '../types/dotsTypes';

export const DOTS_ALL_SURPRISE_EFFECTS: readonly DotsSurpriseEffectId[] = [
  'bonus50',
  'undoOpponent',
  'extraTwoMoves',
  'removeEdge',
  'penalty50',
];

export function clampDotsDimension(value: number): number {
  if (!Number.isFinite(value)) return DOTS_MIN_DIMENSION;
  return Math.max(
    DOTS_MIN_DIMENSION,
    Math.min(DOTS_MAX_DIMENSION, Math.floor(value))
  );
}

export function normalizeDotsBoardConfig(
  rows: number,
  cols: number
): DotsBoardConfig {
  return {
    rows: clampDotsDimension(rows),
    cols: clampDotsDimension(cols),
  };
}

export function formatDotsBoardSize(board: DotsBoardConfig): string {
  return `${board.rows}×${board.cols}`;
}

export function getDotsTotalSquares(board: DotsBoardConfig): number {
  return (board.rows - 1) * (board.cols - 1);
}

export function makeDotsEdgeKey(
  orientation: DotsEdgeOrientation,
  row: number,
  col: number
): DotsEdgeKey {
  return `${orientation}:${row}:${col}`;
}

export function parseDotsEdgeKey(
  key: DotsEdgeKey
): { orientation: DotsEdgeOrientation; row: number; col: number } | null {
  const parts = key.split(':');
  if (parts.length !== 3) return null;
  const orientation = parts[0];
  if (orientation !== 'h' && orientation !== 'v') return null;
  const row = Number(parts[1]);
  const col = Number(parts[2]);
  if (!Number.isInteger(row) || !Number.isInteger(col)) return null;
  return { orientation, row, col };
}

export function isValidDotsEdgeKey(
  board: DotsBoardConfig,
  key: DotsEdgeKey
): boolean {
  const parsed = parseDotsEdgeKey(key);
  if (!parsed) return false;
  const { orientation, row, col } = parsed;
  if (orientation === 'h') {
    return row >= 0 && row < board.rows && col >= 0 && col < board.cols - 1;
  }
  return row >= 0 && row < board.rows - 1 && col >= 0 && col < board.cols;
}

export function getCellEdgeKeys(row: number, col: number): [
  DotsEdgeKey,
  DotsEdgeKey,
  DotsEdgeKey,
  DotsEdgeKey,
] {
  return [
    makeDotsEdgeKey('h', row, col), // top
    makeDotsEdgeKey('h', row + 1, col), // bottom
    makeDotsEdgeKey('v', row, col), // left
    makeDotsEdgeKey('v', row, col + 1), // right
  ];
}

export function getAdjacentCellsForEdge(
  board: DotsBoardConfig,
  key: DotsEdgeKey
): { row: number; col: number }[] {
  const parsed = parseDotsEdgeKey(key);
  if (!parsed) return [];
  const { orientation, row, col } = parsed;
  const cellRows = board.rows - 1;
  const cellCols = board.cols - 1;
  const cells: { row: number; col: number }[] = [];

  if (orientation === 'h') {
    if (row > 0 && row - 1 < cellRows && col >= 0 && col < cellCols) {
      cells.push({ row: row - 1, col });
    }
    if (row >= 0 && row < cellRows && col >= 0 && col < cellCols) {
      cells.push({ row, col });
    }
  } else {
    if (col > 0 && col - 1 < cellCols && row >= 0 && row < cellRows) {
      cells.push({ row, col: col - 1 });
    }
    if (col >= 0 && col < cellCols && row >= 0 && row < cellRows) {
      cells.push({ row, col });
    }
  }
  return cells;
}

export function isCellFullyEnclosed(
  edges: Record<DotsEdgeKey, DotsPlayerId>,
  row: number,
  col: number
): boolean {
  const [top, bottom, left, right] = getCellEdgeKeys(row, col);
  return Boolean(edges[top] && edges[bottom] && edges[left] && edges[right]);
}

/**
 * Checks whether an unowned square already has all 4 edges drawn (e.g. after Prêmio 2 undid it),
 * making it directly clickable for reconquest so the board can never deadlock.
 */
export function isCellDirectlyReclaimable(
  state: DotsGameState,
  row: number,
  col: number
): boolean {
  const cell = state.cells[row]?.[col];
  if (!cell || cell.owner !== null) return false;
  return isCellFullyEnclosed(state.edges, row, col);
}

/**
 * Computes proportional counts of special figures and mystery boxes based on board size.
 */
export function computeSpecialDistribution(
  board: DotsBoardConfig
): DotsSpecialDistributionConfig {
  const totalSquares = getDotsTotalSquares(board);
  // Keep total special tiles around ~18-22% of board squares for balanced excitement
  const stars = Math.max(4, Math.min(28, Math.round(totalSquares * 0.075)));
  const diamonds = Math.max(3, Math.min(20, Math.round(totalSquares * 0.048)));
  const trophies = Math.max(2, Math.min(14, Math.round(totalSquares * 0.028)));
  const mysteries = Math.max(4, Math.min(24, Math.round(totalSquares * 0.055)));

  // Safety cap so special tiles never exceed 35% of the board
  const maxAllowed = Math.floor(totalSquares * 0.35);
  const sum = stars + diamonds + trophies + mysteries;
  if (sum <= maxAllowed) {
    return { stars, diamonds, trophies, mysteries };
  }
  const ratio = maxAllowed / sum;
  return {
    stars: Math.max(2, Math.floor(stars * ratio)),
    diamonds: Math.max(2, Math.floor(diamonds * ratio)),
    trophies: Math.max(1, Math.floor(trophies * ratio)),
    mysteries: Math.max(2, Math.floor(mysteries * ratio)),
  };
}

function shuffleInPlace<T>(arr: T[], randomFn: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(randomFn() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Distributes special figures (star, diamond, trophy) and mystery (?) tiles
 * across the board without overlap and with anti-clustering spacing.
 */
function pickWellSpacedCoords(
  cellRows: number,
  cellCols: number,
  count: number,
  randomFn: () => number
): { row: number; col: number }[] {
  const allCoords: { row: number; col: number }[] = [];
  for (let r = 0; r < cellRows; r++) {
    for (let c = 0; c < cellCols; c++) {
      allCoords.push({ row: r, col: c });
    }
  }
  shuffleInPlace(allCoords, randomFn);

  const chosen: { row: number; col: number }[] = [];
  const usedKey = new Set<string>();

  // Pass 1: prefer Manhattan distance >= 2 from any already-placed special tile to avoid clumping
  for (const coord of allCoords) {
    if (chosen.length >= count) break;
    const tooClose = chosen.some(
      (p) => Math.abs(p.row - coord.row) + Math.abs(p.col - coord.col) < 2
    );
    if (!tooClose) {
      chosen.push(coord);
      usedKey.add(`${coord.row}:${coord.col}`);
    }
  }

  // Pass 2: if board density requires filling remaining slots, take remaining unused coords
  if (chosen.length < count) {
    for (const coord of allCoords) {
      if (chosen.length >= count) break;
      const key = `${coord.row}:${coord.col}`;
      if (!usedKey.has(key)) {
        chosen.push(coord);
        usedKey.add(key);
      }
    }
  }

  return chosen;
}

export interface CreateDotsGameParams {
  player1Name: string;
  player1Avatar: DotsAvatarId;
  player2Name: string;
  player2Avatar: DotsAvatarId;
  rows: number;
  cols: number;
  startingPlayer: DotsPlayerId;
  distributionOverride?: Partial<DotsSpecialDistributionConfig>;
  randomFn?: () => number;
  matchId?: string;
}

export function createDotsGameState(params: CreateDotsGameParams): DotsGameState {
  const randomFn = params.randomFn ?? Math.random;
  const board = normalizeDotsBoardConfig(params.rows, params.cols);
  const cellRows = board.rows - 1;
  const cellCols = board.cols - 1;
  const totalSquares = cellRows * cellCols;

  const baseDist = computeSpecialDistribution(board);
  const dist: DotsSpecialDistributionConfig = {
    stars: params.distributionOverride?.stars ?? baseDist.stars,
    diamonds: params.distributionOverride?.diamonds ?? baseDist.diamonds,
    trophies: params.distributionOverride?.trophies ?? baseDist.trophies,
    mysteries: params.distributionOverride?.mysteries ?? baseDist.mysteries,
  };

  const cells: DotsCellState[][] = Array.from({ length: cellRows }, (_, row) =>
    Array.from({ length: cellCols }, (_, col) => ({
      row,
      col,
      owner: null,
      specialFigure: null,
      specialFigureConsumed: false,
      hasMystery: false,
      mysteryTriggered: false,
      awardedPoints: 0,
      wasUndone: false,
    }))
  );

  const totalSpecial = dist.stars + dist.diamonds + dist.trophies + dist.mysteries;
  const coords = pickWellSpacedCoords(
    cellRows,
    cellCols,
    Math.min(totalSquares, totalSpecial),
    randomFn
  );

  // Assign trophies, diamonds, stars, then mysteries across well-spaced shuffled coordinates
  let cursor = 0;
  const assignNext = (
    count: number,
    apply: (cell: DotsCellState) => void
  ) => {
    for (let i = 0; i < count && cursor < coords.length; i++, cursor++) {
      const { row, col } = coords[cursor];
      apply(cells[row][col]);
    }
  };

  assignNext(dist.trophies, (cell) => {
    cell.specialFigure = 'trophy';
  });
  assignNext(dist.diamonds, (cell) => {
    cell.specialFigure = 'diamond';
  });
  assignNext(dist.stars, (cell) => {
    cell.specialFigure = 'star';
  });
  assignNext(dist.mysteries, (cell) => {
    cell.hasMystery = true;
  });

  const p1Name = params.player1Name.trim().slice(0, 24) || 'Jogador 1';
  const p2Name = params.player2Name.trim().slice(0, 24) || 'Jogador 2';
  const now = new Date().toISOString();
  const matchId =
    params.matchId ??
    `dots-${Date.now()}-${Math.floor(randomFn() * 100000)}`;

  return {
    matchId,
    board,
    status: 'playing',
    players: {
      1: {
        id: 1,
        name: p1Name,
        avatar: params.player1Avatar,
        color: DOTS_PLAYER_COLORS[1].solid,
        colorSoft: DOTS_PLAYER_COLORS[1].soft,
        colorBorder: DOTS_PLAYER_COLORS[1].border,
        score: 0,
        squaresCount: 0,
      },
      2: {
        id: 2,
        name: p2Name,
        avatar: params.player2Avatar,
        color: DOTS_PLAYER_COLORS[2].solid,
        colorSoft: DOTS_PLAYER_COLORS[2].soft,
        colorBorder: DOTS_PLAYER_COLORS[2].border,
        score: 0,
        squaresCount: 0,
      },
    },
    startingPlayer: params.startingPlayer,
    currentTurn: params.startingPlayer,
    extraMovesRemaining: 0,
    edges: {},
    cells,
    totalSquares,
    capturedSquares: 0,
    moveCount: 0,
    lastEdgeKey: null,
    lastCapturedCells: [],
    winner: null,
    createdAt: now,
    updatedAt: now,
    rankingSaved: false,
  };
}

export function getOpponentId(playerId: DotsPlayerId): DotsPlayerId {
  return playerId === 1 ? 2 : 1;
}

/**
 * Returns all drawn edge keys that are NOT part of any currently conquered square.
 * Used by Prêmio 4 (Retirar um Traço) to strictly protect conquered squares.
 */
export function getRemovableDrawnEdgeKeys(state: DotsGameState): DotsEdgeKey[] {
  const removable: DotsEdgeKey[] = [];
  for (const rawKey of Object.keys(state.edges) as DotsEdgeKey[]) {
    if (!state.edges[rawKey]) continue;
    const adj = getAdjacentCellsForEdge(state.board, rawKey);
    const touchesConquered = adj.some(
      ({ row, col }) => state.cells[row]?.[col]?.owner !== null
    );
    if (!touchesConquered) {
      removable.push(rawKey);
    }
  }
  return removable;
}

function cloneGameState(state: DotsGameState): DotsGameState {
  return {
    ...state,
    board: { ...state.board },
    players: {
      1: { ...state.players[1] },
      2: { ...state.players[2] },
    },
    edges: { ...state.edges },
    cells: state.cells.map((row) => row.map((cell) => ({ ...cell }))),
    lastCapturedCells: state.lastCapturedCells.map((c) => ({ ...c })),
  };
}

function rollSurpriseEffect(
  randomFn: () => number,
  forcedEffect?: DotsSurpriseEffectId
): DotsSurpriseEffectId {
  if (forcedEffect) return forcedEffect;
  const idx = Math.floor(randomFn() * DOTS_ALL_SURPRISE_EFFECTS.length);
  return DOTS_ALL_SURPRISE_EFFECTS[
    Math.min(DOTS_ALL_SURPRISE_EFFECTS.length - 1, Math.max(0, idx))
  ];
}

function resolveMysteryPower(
  next: DotsGameState,
  actingPlayer: DotsPlayerId,
  cell: DotsCellState,
  randomFn: () => number,
  forcedEffect?: DotsSurpriseEffectId
): {
  outcome: DotsSurpriseOutcome;
  popups: DotsMovePopupEvent[];
  removedEdgeKey?: DotsEdgeKey;
  undoneCell?: { row: number; col: number };
} {
  const rolledEffect = rollSurpriseEffect(randomFn, forcedEffect);
  const opponentId = getOpponentId(actingPlayer);
  const popups: DotsMovePopupEvent[] = [];
  const eventPrefix = `m-${next.moveCount}-${cell.row}-${cell.col}`;

  if (rolledEffect === 'bonus50') {
    next.players[actingPlayer].score += 50;
    const outcome: DotsSurpriseOutcome = {
      row: cell.row,
      col: cell.col,
      rolledEffect,
      appliedEffect: 'bonus50',
      convertedToBonus: false,
      title: 'BÔNUS DE 50 PONTOS!',
      description: `${next.players[actingPlayer].name} ganhou +50 pontos extras!`,
      pointsDelta: 50,
    };
    popups.push({
      id: `${eventPrefix}-b50`,
      row: cell.row,
      col: cell.col,
      text: '+50 PONTOS!',
      subtext: 'Prêmio Surpresa',
      tone: 'gold',
      kind: 'mystery',
    });
    return { outcome, popups };
  }

  if (rolledEffect === 'undoOpponent') {
    const opponentCells: DotsCellState[] = [];
    for (const rowArr of next.cells) {
      for (const c of rowArr) {
        if (c.owner === opponentId) {
          opponentCells.push(c);
        }
      }
    }

    if (opponentCells.length === 0) {
      // Rule: If opponent has no conquered squares, convert into +50 bonus
      next.players[actingPlayer].score += 50;
      const outcome: DotsSurpriseOutcome = {
        row: cell.row,
        col: cell.col,
        rolledEffect,
        appliedEffect: 'bonus50',
        convertedToBonus: true,
        title: 'BÔNUS CONVERTIDO (+50 PTS)!',
        description: `${next.players[opponentId].name} não tinha quadrados: convertido em +50 pontos!`,
        pointsDelta: 50,
      };
      popups.push({
        id: `${eventPrefix}-conv50`,
        row: cell.row,
        col: cell.col,
        text: '+50 PONTOS!',
        subtext: 'Convertido (sem alvo)',
        tone: 'gold',
        kind: 'mystery',
      });
      return { outcome, popups };
    }

    const pickIdx = Math.floor(randomFn() * opponentCells.length);
    const target = opponentCells[Math.min(opponentCells.length - 1, pickIdx)];
    const pointsToRemove = Math.max(1, target.awardedPoints);

    // Undo conquest, keep all 4 edges, return square to available (reconquerable)
    target.owner = null;
    target.awardedPoints = 0;
    target.wasUndone = true;

    next.players[opponentId].squaresCount = Math.max(
      0,
      next.players[opponentId].squaresCount - 1
    );
    next.players[opponentId].score = Math.max(
      0,
      next.players[opponentId].score - pointsToRemove
    );
    next.capturedSquares = Math.max(0, next.capturedSquares - 1);

    const outcome: DotsSurpriseOutcome = {
      row: cell.row,
      col: cell.col,
      rolledEffect,
      appliedEffect: 'undoOpponent',
      convertedToBonus: false,
      title: 'QUADRADO DO ADVERSÁRIO DESFEITO!',
      description: `${next.players[opponentId].name} perdeu 1 quadrado (-${pointsToRemove} pts). Os 4 traços permanecem no tabuleiro!`,
      pointsDelta: -pointsToRemove,
      affectedCell: {
        row: target.row,
        col: target.col,
        previousOwner: opponentId,
        pointsRemoved: pointsToRemove,
      },
    };
    popups.push({
      id: `${eventPrefix}-undo-src`,
      row: cell.row,
      col: cell.col,
      text: 'PODER: DESFAZER!',
      tone: 'purple',
      kind: 'undo',
    });
    popups.push({
      id: `${eventPrefix}-undo-dst`,
      row: target.row,
      col: target.col,
      text: `-${pointsToRemove} PTS`,
      subtext: 'Quadrado desfeito',
      tone: 'negative',
      kind: 'undo',
    });
    return {
      outcome,
      popups,
      undoneCell: { row: target.row, col: target.col },
    };
  }

  if (rolledEffect === 'extraTwoMoves') {
    next.extraMovesRemaining += 2;
    const outcome: DotsSurpriseOutcome = {
      row: cell.row,
      col: cell.col,
      rolledEffect,
      appliedEffect: 'extraTwoMoves',
      convertedToBonus: false,
      title: 'DUAS JOGADAS EXTRAS!',
      description: `${next.players[actingPlayer].name} ganhou +2 jogadas adicionais!`,
      pointsDelta: 0,
    };
    popups.push({
      id: `${eventPrefix}-ext2`,
      row: cell.row,
      col: cell.col,
      text: '+2 JOGADAS EXTRAS!',
      tone: 'purple',
      kind: 'mystery',
    });
    return { outcome, popups };
  }

  if (rolledEffect === 'removeEdge') {
    const removable = getRemovableDrawnEdgeKeys(next);
    if (removable.length === 0) {
      // Graceful fallback when every drawn edge currently protects a conquered square
      next.players[actingPlayer].score += 50;
      const outcome: DotsSurpriseOutcome = {
        row: cell.row,
        col: cell.col,
        rolledEffect,
        appliedEffect: 'bonus50',
        convertedToBonus: true,
        title: 'BÔNUS CONVERTIDO (+50 PTS)!',
        description:
          'Todos os traços estão protegidos por quadrados conquistados: convertido em +50 pontos!',
        pointsDelta: 50,
      };
      popups.push({
        id: `${eventPrefix}-rem-conv`,
        row: cell.row,
        col: cell.col,
        text: '+50 PONTOS!',
        subtext: 'Sem traço livre',
        tone: 'gold',
        kind: 'mystery',
      });
      return { outcome, popups };
    }

    const pickIdx = Math.floor(randomFn() * removable.length);
    const edgeToRemove = removable[Math.min(removable.length - 1, pickIdx)];
    delete next.edges[edgeToRemove];

    const outcome: DotsSurpriseOutcome = {
      row: cell.row,
      col: cell.col,
      rolledEffect,
      appliedEffect: 'removeEdge',
      convertedToBonus: false,
      title: 'TRAÇO REMOVIDO!',
      description:
        'Um traço livre foi removido aleatoriamente e voltou a ficar disponível.',
      pointsDelta: 0,
      removedEdgeKey: edgeToRemove,
    };
    popups.push({
      id: `${eventPrefix}-rem`,
      row: cell.row,
      col: cell.col,
      text: 'TRAÇO REMOVIDO!',
      tone: 'purple',
      kind: 'removeEdge',
    });
    return {
      outcome,
      popups,
      removedEdgeKey: edgeToRemove,
    };
  }

  // Prêmio 5 – Penalidade de 50 pontos (never below 0)
  const beforeScore = next.players[actingPlayer].score;
  const afterScore = Math.max(0, beforeScore - 50);
  const actualLoss = beforeScore - afterScore;
  next.players[actingPlayer].score = afterScore;

  const outcome: DotsSurpriseOutcome = {
    row: cell.row,
    col: cell.col,
    rolledEffect: 'penalty50',
    appliedEffect: 'penalty50',
    convertedToBonus: false,
    title: 'PENALIDADE DE 50 PONTOS!',
    description:
      actualLoss < 50
        ? `${next.players[actingPlayer].name} perdeu ${actualLoss} pts (pontuação mínima: 0).`
        : `${next.players[actingPlayer].name} perdeu 50 pontos!`,
    pointsDelta: -actualLoss,
  };
  popups.push({
    id: `${eventPrefix}-pen50`,
    row: cell.row,
    col: cell.col,
    text: '-50 PONTOS!',
    subtext: 'Armadilha Surpresa',
    tone: 'negative',
    kind: 'penalty',
  });
  return { outcome, popups };
}

function finalizeTurnAndCheckVictory(
  next: DotsGameState,
  actingPlayer: DotsPlayerId,
  capturedCount: number
): { turnKept: boolean; finishedNow: boolean } {
  // Check if all squares are now conquered
  if (next.capturedSquares >= next.totalSquares) {
    next.status = 'finished';
    next.extraMovesRemaining = 0;
    const s1 = next.players[1].score;
    const s2 = next.players[2].score;
    next.winner = s1 > s2 ? 1 : s2 > s1 ? 2 : 'draw';
    return { turnKept: false, finishedNow: true };
  }

  if (capturedCount > 0) {
    // Completing at least one square grants a continuation turn
    next.currentTurn = actingPlayer;
    return { turnKept: true, finishedNow: false };
  }

  // No square completed: check banked extra moves from Prêmio 3
  if (next.extraMovesRemaining > 0) {
    next.extraMovesRemaining -= 1;
    next.currentTurn = actingPlayer;
    return { turnKept: true, finishedNow: false };
  }

  // Normal alternation to opponent
  next.currentTurn = getOpponentId(actingPlayer);
  return { turnKept: false, finishedNow: false };
}

export interface DotsMoveOptions {
  randomFn?: () => number;
  forcedSurpriseEffect?: DotsSurpriseEffectId;
}

/**
 * Draws an edge for the current player, resolves single or simultaneous multi-square
 * captures, special figures (+10/+20/+30), mystery (?) powers, extra turns, and victory.
 */
export function applyDotsEdgeMove(
  state: DotsGameState,
  edgeKey: DotsEdgeKey,
  options: DotsMoveOptions = {}
): DotsMoveResult {
  const actingPlayer = state.currentTurn;
  if (state.status !== 'playing') {
    return {
      valid: false,
      reason: 'A partida não está em andamento.',
      state,
      actingPlayer,
      capturedCells: [],
      surpriseOutcomes: [],
      popups: [],
      removedEdgeKeys: [],
      undoneCells: [],
      turnKept: false,
      finishedNow: false,
    };
  }

  if (!isValidDotsEdgeKey(state.board, edgeKey)) {
    return {
      valid: false,
      reason: 'Traço fora dos limites do tabuleiro.',
      state,
      actingPlayer,
      capturedCells: [],
      surpriseOutcomes: [],
      popups: [],
      removedEdgeKeys: [],
      undoneCells: [],
      turnKept: false,
      finishedNow: false,
    };
  }

  if (state.edges[edgeKey]) {
    return {
      valid: false,
      reason: 'Este traço já foi utilizado.',
      state,
      actingPlayer,
      capturedCells: [],
      surpriseOutcomes: [],
      popups: [],
      removedEdgeKeys: [],
      undoneCells: [],
      turnKept: false,
      finishedNow: false,
    };
  }

  const randomFn = options.randomFn ?? Math.random;
  const next = cloneGameState(state);
  next.moveCount += 1;
  next.updatedAt = new Date().toISOString();
  next.edges[edgeKey] = actingPlayer;
  next.lastEdgeKey = edgeKey;
  next.lastCapturedCells = [];

  const adjacentCoords = getAdjacentCellsForEdge(next.board, edgeKey);
  const capturedCells: DotsMoveResult['capturedCells'] = [];
  const surpriseOutcomes: DotsSurpriseOutcome[] = [];
  const popups: DotsMovePopupEvent[] = [];
  const removedEdgeKeys: DotsEdgeKey[] = [];
  const undoneCells: { row: number; col: number }[] = [];

  for (const { row, col } of adjacentCoords) {
    const cell = next.cells[row][col];
    if (cell.owner !== null) continue;
    if (!isCellFullyEnclosed(next.edges, row, col)) continue;

    // Conquer square
    cell.owner = actingPlayer;
    cell.wasUndone = false;

    const basePoints = 1;
    let specialPoints = 0;
    let claimedFigure: DotsSpecialFigureKind | null = null;

    if (cell.specialFigure && !cell.specialFigureConsumed) {
      claimedFigure = cell.specialFigure;
      specialPoints = DOTS_SPECIAL_VALUES[claimedFigure];
      cell.specialFigureConsumed = true;
    }

    const totalCellPoints = basePoints + specialPoints;
    cell.awardedPoints = totalCellPoints;

    next.players[actingPlayer].score += totalCellPoints;
    next.players[actingPlayer].squaresCount += 1;
    next.capturedSquares += 1;
    next.lastCapturedCells.push({ row, col });

    if (claimedFigure) {
      popups.push({
        id: `sp-${next.moveCount}-${row}-${col}`,
        row,
        col,
        text: `+${specialPoints} PONTOS!`,
        subtext: DOTS_SPECIAL_LABELS[claimedFigure],
        tone: 'gold',
        kind: 'special',
      });
    } else {
      popups.push({
        id: `sq-${next.moveCount}-${row}-${col}`,
        row,
        col,
        text: '+1',
        tone: actingPlayer === 1 ? 'blue' : 'red',
        kind: 'square',
      });
    }

    let mysteryOutcome: DotsSurpriseOutcome | null = null;
    if (cell.hasMystery && !cell.mysteryTriggered) {
      cell.mysteryTriggered = true;
      const resolved = resolveMysteryPower(
        next,
        actingPlayer,
        cell,
        randomFn,
        options.forcedSurpriseEffect
      );
      mysteryOutcome = resolved.outcome;
      surpriseOutcomes.push(resolved.outcome);
      popups.push(...resolved.popups);
      if (resolved.removedEdgeKey) {
        removedEdgeKeys.push(resolved.removedEdgeKey);
      }
      if (resolved.undoneCell) {
        undoneCells.push(resolved.undoneCell);
      }
    }

    capturedCells.push({
      row,
      col,
      basePoints,
      specialFigure: claimedFigure,
      specialPoints,
      mysteryOutcome,
    });
  }

  const { turnKept, finishedNow } = finalizeTurnAndCheckVictory(
    next,
    actingPlayer,
    capturedCells.length
  );

  return {
    valid: true,
    state: next,
    actingPlayer,
    edgeKey,
    capturedCells,
    surpriseOutcomes,
    popups,
    removedEdgeKeys,
    undoneCells,
    turnKept,
    finishedNow,
  };
}

/**
 * Allows a player to directly reconquer an available square whose 4 edges are
 * already drawn on the board (created when Prêmio 2 undid an opponent's square).
 * Consumed special figures / mysteries are NEVER awarded a second time.
 */
export function applyDotsReclaimSquareMove(
  state: DotsGameState,
  row: number,
  col: number
): DotsMoveResult {
  const actingPlayer = state.currentTurn;
  if (state.status !== 'playing') {
    return {
      valid: false,
      reason: 'A partida não está em andamento.',
      state,
      actingPlayer,
      capturedCells: [],
      surpriseOutcomes: [],
      popups: [],
      removedEdgeKeys: [],
      undoneCells: [],
      turnKept: false,
      finishedNow: false,
    };
  }

  if (!isCellDirectlyReclaimable(state, row, col)) {
    return {
      valid: false,
      reason: 'Este quadrado não está disponível para reconquista direta.',
      state,
      actingPlayer,
      capturedCells: [],
      surpriseOutcomes: [],
      popups: [],
      removedEdgeKeys: [],
      undoneCells: [],
      turnKept: false,
      finishedNow: false,
    };
  }

  const next = cloneGameState(state);
  next.moveCount += 1;
  next.updatedAt = new Date().toISOString();
  next.lastEdgeKey = null;

  const cell = next.cells[row][col];
  cell.owner = actingPlayer;
  cell.wasUndone = false;
  cell.awardedPoints = 1; // Special figure / mystery already consumed on original capture

  next.players[actingPlayer].score += 1;
  next.players[actingPlayer].squaresCount += 1;
  next.capturedSquares += 1;
  next.lastCapturedCells = [{ row, col }];

  const popups: DotsMovePopupEvent[] = [
    {
      id: `reclaim-${next.moveCount}-${row}-${col}`,
      row,
      col,
      text: '+1 RECONQUISTA!',
      tone: actingPlayer === 1 ? 'blue' : 'red',
      kind: 'square',
    },
  ];

  const { turnKept, finishedNow } = finalizeTurnAndCheckVictory(
    next,
    actingPlayer,
    1
  );

  return {
    valid: true,
    state: next,
    actingPlayer,
    reclaimedCell: { row, col },
    capturedCells: [
      {
        row,
        col,
        basePoints: 1,
        specialFigure: null,
        specialPoints: 0,
        mysteryOutcome: null,
      },
    ],
    surpriseOutcomes: [],
    popups,
    removedEdgeKeys: [],
    undoneCells: [],
    turnKept,
    finishedNow,
  };
}

/**
 * Builds the 2 ranking records (one per player) for a finished match.
 */
export function buildRankingRecordsFromMatch(
  state: DotsGameState
): DotsRankingRecord[] {
  if (state.status !== 'finished') return [];
  const p1 = state.players[1];
  const p2 = state.players[2];
  const boardSizeLabel = formatDotsBoardSize(state.board);
  const playedAt = state.updatedAt || new Date().toISOString();

  const p1Result: DotsRankingRecord['result'] =
    state.winner === 'draw'
      ? 'empate'
      : state.winner === 1
        ? 'campeao'
        : 'vice-campeao';
  const p2Result: DotsRankingRecord['result'] =
    state.winner === 'draw'
      ? 'empate'
      : state.winner === 2
        ? 'campeao'
        : 'vice-campeao';

  return [
    {
      id: `${state.matchId}-p1`,
      matchId: state.matchId,
      playerId: 1,
      playerName: p1.name,
      avatar: p1.avatar,
      score: p1.score,
      squaresCount: p1.squaresCount,
      boardSizeLabel,
      rows: state.board.rows,
      cols: state.board.cols,
      playedAt,
      result: p1Result,
      opponentName: p2.name,
      opponentScore: p2.score,
    },
    {
      id: `${state.matchId}-p2`,
      matchId: state.matchId,
      playerId: 2,
      playerName: p2.name,
      avatar: p2.avatar,
      score: p2.score,
      squaresCount: p2.squaresCount,
      boardSizeLabel,
      rows: state.board.rows,
      cols: state.board.cols,
      playedAt,
      result: p2Result,
      opponentName: p1.name,
      opponentScore: p1.score,
    },
  ];
}

/**
 * Merges new ranking records while preventing duplicate entries for the same matchId + playerId.
 */
export function mergeDotsRankingRecords(
  existing: readonly DotsRankingRecord[],
  incoming: readonly DotsRankingRecord[]
): DotsRankingRecord[] {
  const byKey = new Map<string, DotsRankingRecord>();
  for (const rec of existing) {
    byKey.set(`${rec.matchId}:${rec.playerId}`, rec);
  }
  for (const rec of incoming) {
    const key = `${rec.matchId}:${rec.playerId}`;
    if (!byKey.has(key)) {
      byKey.set(key, rec);
    }
  }
  return Array.from(byKey.values()).sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.squaresCount !== a.squaresCount) return b.squaresCount - a.squaresCount;
    return b.playedAt.localeCompare(a.playedAt);
  });
}

export function filterDotsRanking(
  records: readonly DotsRankingRecord[],
  filter: DotsRankingFilter,
  boardSizeFilter?: string
): DotsRankingRecord[] {
  let list = [...records];
  if (filter === 'champions') {
    list = list.filter((r) => r.result === 'campeao');
    return list.sort((a, b) => b.score - a.score || b.squaresCount - a.squaresCount);
  }
  if (filter === 'boardSize') {
    if (boardSizeFilter && boardSizeFilter !== 'all') {
      list = list.filter((r) => r.boardSizeLabel === boardSizeFilter);
    }
    return list.sort((a, b) => b.score - a.score || b.squaresCount - a.squaresCount);
  }
  if (filter === 'recent') {
    return list.sort((a, b) => b.playedAt.localeCompare(a.playedAt));
  }
  return list.sort((a, b) => b.score - a.score || b.squaresCount - a.squaresCount);
}
