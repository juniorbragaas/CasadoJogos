import {
  BoardLetterItem,
  BoardObstacleItem,
  GridPoint,
  PhraseToken,
  SnakeDifficulty,
  SnakeDirection,
  SnakeMatchRecord,
  SnakePhraseItem,
  SnakeSettings,
} from '../types/snakeEduTypes';
import {
  SNAKE_MAX_ERRORS,
  SNAKE_OBSTACLE_KINDS,
  SNAKE_VIVID_LETTER_COLORS,
} from './snakeEduCatalog';

export const SCORE_CORRECT_LETTER = 10;
export const SCORE_WRONG_LETTER = -5;
export const SCORE_OBSTACLE_PENALTY = -10;
export const SCORE_PHRASE_BONUS = 50;

const LETTER_REGEX = /\p{L}/u;

/**
 * Cleans and validates an educational phrase before saving.
 */
export function validatePhraseInput(rawText: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const cleaned = rawText
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase();

  if (!cleaned) {
    return {
      valid: false,
      normalized: '',
      error: 'Digite uma frase educativa antes de salvar.',
    };
  }

  const letters = Array.from(cleaned).filter((ch) => LETTER_REGEX.test(ch));
  if (letters.length < 3) {
    return {
      valid: false,
      normalized: cleaned,
      error: 'A frase precisa ter pelo menos 3 letras válidas.',
    };
  }

  if (letters.length > 48) {
    return {
      valid: false,
      normalized: cleaned,
      error: 'Use frases com no máximo 48 letras para facilitar a leitura das crianças.',
    };
  }

  return { valid: true, normalized: cleaned };
}

/**
 * Splits a phrase into visual tokens (words & spaces).
 * Spaces and punctuation are preserved for display but NEVER collected by the snake.
 */
export function parsePhraseTokens(phraseText: string): {
  tokens: PhraseToken[];
  collectibleChars: string[];
} {
  const normalized = phraseText.replace(/\s+/g, ' ').trim().toUpperCase();
  const tokens: PhraseToken[] = [];
  const collectibleChars: string[] = [];

  for (const ch of Array.from(normalized)) {
    if (ch === ' ') {
      tokens.push({
        char: ' ',
        isSpace: true,
        collectibleIndex: -1,
        vividColor: 'transparent',
      });
    } else if (LETTER_REGEX.test(ch)) {
      const idx = collectibleChars.length;
      collectibleChars.push(ch);
      tokens.push({
        char: ch,
        isSpace: false,
        collectibleIndex: idx,
        vividColor:
          SNAKE_VIVID_LETTER_COLORS[idx % SNAKE_VIVID_LETTER_COLORS.length],
      });
    }
  }

  return { tokens, collectibleChars };
}

/**
 * Picks a random active phrase that has NOT yet been used in this session.
 * Returns null when all active phrases have been completed!
 */
export function pickNextUnusedPhrase(
  phrases: SnakePhraseItem[],
  usedIds: Set<string> | string[],
  rng: () => number = Math.random
): SnakePhraseItem | null {
  const used = usedIds instanceof Set ? usedIds : new Set(usedIds);
  const candidates = phrases.filter((p) => p.active && !used.has(p.id));
  if (candidates.length === 0) return null;
  const idx = Math.floor(rng() * candidates.length);
  return candidates[Math.min(candidates.length - 1, Math.max(0, idx))];
}

/**
 * Returns true if turning from currentDir to nextDir is a direct 180-degree reversal.
 */
export function isOppositeDirection(
  currentDir: SnakeDirection,
  nextDir: SnakeDirection
): boolean {
  return (
    (currentDir === 'UP' && nextDir === 'DOWN') ||
    (currentDir === 'DOWN' && nextDir === 'UP') ||
    (currentDir === 'LEFT' && nextDir === 'RIGHT') ||
    (currentDir === 'RIGHT' && nextDir === 'LEFT')
  );
}

export function directionVector(dir: SnakeDirection): GridPoint {
  switch (dir) {
    case 'UP':
      return { x: 0, y: -1 };
    case 'DOWN':
      return { x: 0, y: 1 };
    case 'LEFT':
      return { x: -1, y: 0 };
    case 'RIGHT':
      return { x: 1, y: 0 };
  }
}

export function oppositeDirection(dir: SnakeDirection): SnakeDirection {
  switch (dir) {
    case 'UP':
      return 'DOWN';
    case 'DOWN':
      return 'UP';
    case 'LEFT':
      return 'RIGHT';
    case 'RIGHT':
      return 'LEFT';
  }
}

/**
 * Strictly evaluates sequential letter collection & scoring rules.
 * Score never drops below 0. Exceeding MAX_ERRORS (10) triggers Game Over.
 */
export function evaluateLetterCollection(params: {
  expectedChar: string;
  eatenChar: string;
  currentScore: number;
  currentErrors: number;
  maxErrors?: number;
}): {
  isCorrect: boolean;
  scoreDelta: number;
  nextScore: number;
  nextErrors: number;
  isGameOver: boolean;
} {
  const maxErrors = params.maxErrors ?? SNAKE_MAX_ERRORS;
  const isCorrect =
    params.expectedChar.toUpperCase() === params.eatenChar.toUpperCase();

  if (isCorrect) {
    return {
      isCorrect: true,
      scoreDelta: SCORE_CORRECT_LETTER,
      nextScore: params.currentScore + SCORE_CORRECT_LETTER,
      nextErrors: params.currentErrors,
      isGameOver: false,
    };
  }

  const nextErrors = params.currentErrors + 1;
  return {
    isCorrect: false,
    scoreDelta: SCORE_WRONG_LETTER,
    nextScore: Math.max(0, params.currentScore + SCORE_WRONG_LETTER),
    nextErrors,
    isGameOver: nextErrors > maxErrors,
  };
}

export function applyPhraseCompletionBonus(currentScore: number): number {
  return currentScore + SCORE_PHRASE_BONUS;
}

/**
 * Computes progressive snake movement speed (cells per second) as phrase progresses.
 */
export function computeSnakeSpeedCellsPerSec(
  settings: Pick<SnakeSettings, 'initialSpeed' | 'maxSpeed'>,
  progressRatio: number
): number {
  const clamped = Math.max(0, Math.min(1, progressRatio));
  const minS = Math.max(1.0, settings.initialSpeed);
  const maxS = Math.max(minS, settings.maxSpeed);
  return Number((minS + (maxS - minS) * clamped).toFixed(2));
}

/**
 * Resolves obstacle or wall bump safely:
 * - Deducts obstacle penalty (-10, floored at 0)
 * - Reverses or redirects trajectory away from the obstacle onto a safe open cell
 *   so the snake never passes through the obstacle or locks up.
 */
export function resolveObstacleCollision(params: {
  head: GridPoint;
  currentDir: SnakeDirection;
  body: GridPoint[];
  obstacles: GridPoint[];
  gridCols: number;
  gridRows: number;
  currentScore: number;
}): {
  nextDir: SnakeDirection;
  nextScore: number;
  scoreDelta: number;
  reversedBody: GridPoint[];
} {
  const { head, currentDir, body, obstacles, gridCols, gridRows, currentScore } =
    params;

  const obstacleSet = new Set(obstacles.map((o) => `${o.x},${o.y}`));
  const isInside = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < gridCols && y < gridRows;

  // Prefer reversing direction (or perpendicular turns if opposite is blocked)
  const opp = oppositeDirection(currentDir);
  const perpendiculars: SnakeDirection[] =
    currentDir === 'LEFT' || currentDir === 'RIGHT'
      ? ['UP', 'DOWN']
      : ['LEFT', 'RIGHT'];

  const candidateOrder: SnakeDirection[] = [opp, ...perpendiculars];

  // Check if a clean perpendicular turn is immediately open (keeps head leading smoothly)
  const bodySet = new Set(body.slice(1).map((b) => `${b.x},${b.y}`));
  const openPerp = perpendiculars.find((d) => {
    const v = directionVector(d);
    const nx = head.x + v.x;
    const ny = head.y + v.y;
    const key = `${nx},${ny}`;
    return isInside(nx, ny) && !obstacleSet.has(key) && !bodySet.has(key);
  });

  // Check if reversing body tail-to-head lets the snake cleanly invert its direction!
  const reversed = [...body].reverse();
  const newHeadIfReversed = reversed[0] ?? head;
  let reverseDir = opp;
  if (reversed.length >= 2) {
    const dx = reversed[0].x - reversed[1].x;
    const dy = reversed[0].y - reversed[1].y;
    if (dx === 1) reverseDir = 'RIGHT';
    else if (dx === -1) reverseDir = 'LEFT';
    else if (dy === 1) reverseDir = 'DOWN';
    else if (dy === -1) reverseDir = 'UP';
  }
  const revVec = directionVector(reverseDir);
  const revNextX = newHeadIfReversed.x + revVec.x;
  const revNextY = newHeadIfReversed.y + revVec.y;
  const canReverseCleanly =
    isInside(revNextX, revNextY) &&
    !obstacleSet.has(`${revNextX},${revNextY}`);

  const nextScore = Math.max(0, currentScore + SCORE_OBSTACLE_PENALTY);

  // Per brief §7: "Fazer a cobrinha inverter automaticamente sua direção para evitar atravessar o obstáculo"
  if (canReverseCleanly) {
    return {
      nextDir: reverseDir,
      nextScore,
      scoreDelta: SCORE_OBSTACLE_PENALTY,
      reversedBody: reversed,
    };
  }

  if (openPerp) {
    return {
      nextDir: openPerp,
      nextScore,
      scoreDelta: SCORE_OBSTACLE_PENALTY,
      reversedBody: body,
    };
  }

  // Final safety fallback: pick any in-bounds non-obstacle direction
  const fallbackDir =
    candidateOrder.find((d) => {
      const v = directionVector(d);
      const nx = head.x + v.x;
      const ny = head.y + v.y;
      return isInside(nx, ny) && !obstacleSet.has(`${nx},${ny}`);
    }) ?? opp;

  return {
    nextDir: fallbackDir,
    nextScore,
    scoreDelta: SCORE_OBSTACLE_PENALTY,
    reversedBody: body,
  };
}

/**
 * BFS flood-fill helper verifying all walkable tiles reachable from start.
 */
export function computeReachableCells(
  start: GridPoint,
  blockedKeys: Set<string>,
  gridCols: number,
  gridRows: number
): Set<string> {
  const visited = new Set<string>();
  const queue: GridPoint[] = [start];
  visited.add(`${start.x},${start.y}`);

  let headIdx = 0;
  while (headIdx < queue.length) {
    const cur = queue[headIdx++];
    const neighbors = [
      { x: cur.x + 1, y: cur.y },
      { x: cur.x - 1, y: cur.y },
      { x: cur.x, y: cur.y + 1 },
      { x: cur.x, y: cur.y - 1 },
    ];
    for (const n of neighbors) {
      if (n.x < 0 || n.y < 0 || n.x >= gridCols || n.y >= gridRows) continue;
      const key = `${n.x},${n.y}`;
      if (visited.has(key) || blockedKeys.has(key)) continue;
      visited.add(key);
      queue.push(n);
    }
  }
  return visited;
}

/**
 * Generates reachable obstacles + randomly scattered letter blocks for a phrase.
 * Guarantees:
 * - Clear spawn runway (>= 4 cells ahead of the snake)
 * - No obstacle permanently blocks any area or letter (BFS verified)
 * - Easy mode places letters with comfortable inner margin away from tight corners
 */
export function generateBoardLayout(params: {
  phraseText: string;
  obstacleCount: number;
  difficulty: SnakeDifficulty;
  gridCols: number;
  gridRows: number;
  snakeStartCells: GridPoint[];
  rng?: () => number;
}): {
  obstacles: BoardObstacleItem[];
  letters: BoardLetterItem[];
} {
  const {
    phraseText,
    obstacleCount,
    difficulty,
    gridCols,
    gridRows,
    snakeStartCells,
  } = params;
  const rng = params.rng ?? Math.random;

  const { collectibleChars } = parsePhraseTokens(phraseText);
  const head = snakeStartCells[0] ?? {
    x: Math.floor(gridCols / 2),
    y: Math.floor(gridRows / 2),
  };

  // Reserve snake start cells + generous open runway ahead (going RIGHT) + buffer around head
  const reserved = new Set<string>();
  for (const seg of snakeStartCells) {
    reserved.add(`${seg.x},${seg.y}`);
  }
  for (let dx = -1; dx <= 5; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      const rx = head.x + dx;
      const ry = head.y + dy;
      if (rx >= 0 && ry >= 0 && rx < gridCols && ry < gridRows) {
        reserved.add(`${rx},${ry}`);
      }
    }
  }

  // Place obstacles randomly while ensuring BFS keeps >92% of board connected (no trapped pockets)
  const obstacles: BoardObstacleItem[] = [];
  const blockedKeys = new Set<string>();
  const targetObstacles = Math.max(
    0,
    Math.min(obstacleCount, Math.floor((gridCols * gridRows) * 0.1))
  );

  let attempts = 0;
  while (obstacles.length < targetObstacles && attempts < 400) {
    attempts += 1;
    // Keep outer border open so the snake always has a smooth escape lane
    const x = 1 + Math.floor(rng() * Math.max(1, gridCols - 2));
    const y = 1 + Math.floor(rng() * Math.max(1, gridRows - 2));
    const key = `${x},${y}`;
    if (reserved.has(key) || blockedKeys.has(key)) continue;

    // Avoid clustering obstacles orthogonally right next to each other
    const hasAdjacentObs =
      blockedKeys.has(`${x + 1},${y}`) ||
      blockedKeys.has(`${x - 1},${y}`) ||
      blockedKeys.has(`${x},${y + 1}`) ||
      blockedKeys.has(`${x},${y - 1}`);
    if (hasAdjacentObs && attempts < 280) continue;

    blockedKeys.add(key);
    const reachable = computeReachableCells(head, blockedKeys, gridCols, gridRows);
    const expectedWalkable = gridCols * gridRows - blockedKeys.size;
    if (reachable.size < expectedWalkable) {
      // Would isolate a cell -> revert
      blockedKeys.delete(key);
      continue;
    }

    const kind =
      SNAKE_OBSTACLE_KINDS[
        Math.floor(rng() * SNAKE_OBSTACLE_KINDS.length) %
          SNAKE_OBSTACLE_KINDS.length
      ];
    obstacles.push({
      id: `obs-${obstacles.length}-${x}-${y}`,
      kind,
      x,
      y,
    });
  }

  // Compute all reachable open cells for letter placement
  const reachableCells = computeReachableCells(head, blockedKeys, gridCols, gridRows);
  const availableCells: GridPoint[] = [];
  const easyMargin = difficulty === 'facil' ? 1 : 0;

  for (let y = easyMargin; y < gridRows - easyMargin; y++) {
    for (let x = easyMargin; x < gridCols - easyMargin; x++) {
      const key = `${x},${y}`;
      if (blockedKeys.has(key)) continue;
      if (snakeStartCells.some((s) => s.x === x && s.y === y)) continue;
      if (x === head.x + 1 && y === head.y) continue; // Don't spawn right in mouth on frame 1
      if (!reachableCells.has(key)) continue;
      availableCells.push({ x, y });
    }
  }

  // Fallback to entire board if phrase is very long on small grid
  if (availableCells.length < collectibleChars.length) {
    for (let y = 0; y < gridRows; y++) {
      for (let x = 0; x < gridCols; x++) {
        const key = `${x},${y}`;
        if (blockedKeys.has(key)) continue;
        if (snakeStartCells.some((s) => s.x === x && s.y === y)) continue;
        if (!availableCells.some((c) => c.x === x && c.y === y)) {
          availableCells.push({ x, y });
        }
      }
    }
  }

  // Fisher-Yates shuffle available cells
  for (let i = availableCells.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = availableCells[i];
    availableCells[i] = availableCells[j];
    availableCells[j] = tmp;
  }

  const letters: BoardLetterItem[] = collectibleChars.map((ch, idx) => {
    const spot = availableCells[idx] ?? { x: (idx * 2) % gridCols, y: 1 };
    return {
      id: `ltr-${idx}-${ch}`,
      char: ch,
      sequenceIndex: idx,
      x: spot.x,
      y: spot.y,
      collected: false,
      tileColor:
        SNAKE_VIVID_LETTER_COLORS[idx % SNAKE_VIVID_LETTER_COLORS.length],
    };
  });

  return { obstacles, letters };
}

export function sortSnakeRanking(
  records: SnakeMatchRecord[]
): SnakeMatchRecord[] {
  return [...records].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.phrasesCompleted !== a.phrasesCompleted) {
      return b.phrasesCompleted - a.phrasesCompleted;
    }
    return a.errors - b.errors;
  });
}

export function formatDurationClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
