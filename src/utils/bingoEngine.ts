export const BINGO_MIN = 1;
export const BINGO_MAX = 99;
export const BINGO_TOTAL = 99;

export interface BingoDecadeColumn {
  decadeIndex: number; // 0..9
  label: string; // '01–09', '10–19', ..., '90–99'
  min: number;
  max: number;
  numbers: number[];
}

export interface BingoBallTheme {
  bg: string;
  ring: string;
  text: string;
  labelBg: string;
}

const DECADE_THEMES: readonly BingoBallTheme[] = [
  { bg: '#0F5132', ring: '#A7F3D0', text: '#FFFFFF', labelBg: '#ECFDF5' }, // 01-09 Emerald
  { bg: '#1D4ED8', ring: '#BFDBFE', text: '#FFFFFF', labelBg: '#EFF6FF' }, // 10-19 Royal Blue
  { bg: '#B91C1C', ring: '#FECACA', text: '#FFFFFF', labelBg: '#FEF2F2' }, // 20-29 Crimson
  { bg: '#B45309', ring: '#FDE68A', text: '#FFFFFF', labelBg: '#FFFBEB' }, // 30-39 Amber
  { bg: '#6D28D9', ring: '#DDD6FE', text: '#FFFFFF', labelBg: '#F5F3FF' }, // 40-49 Violet
  { bg: '#0F766E', ring: '#99F6E4', text: '#FFFFFF', labelBg: '#F0FDFA' }, // 50-59 Teal
  { bg: '#BE123C', ring: '#FECDD3', text: '#FFFFFF', labelBg: '#FFF1F2' }, // 60-69 Rose
  { bg: '#3730A3', ring: '#C7D2FE', text: '#FFFFFF', labelBg: '#EEF2FF' }, // 70-79 Indigo
  { bg: '#C2410C', ring: '#FED7AA', text: '#FFFFFF', labelBg: '#FFF7ED' }, // 80-89 Burnt Orange
  { bg: '#1E293B', ring: '#CBD5E1', text: '#FFFFFF', labelBg: '#F1F5F9' }, // 90-99 Slate
] as const;

export function formatBingoNumber(num: number): string {
  return String(num).padStart(2, '0');
}

/**
 * Builds the 10 decade columns for a 1–99 Bingo board:
 * Col 0: 01–09 (9 numbers)
 * Col 1: 10–19 (10 numbers)
 * ...
 * Col 9: 90–99 (10 numbers)
 */
export function getBingoDecadeColumns(): BingoDecadeColumn[] {
  const columns: BingoDecadeColumn[] = [];
  for (let decade = 0; decade <= 9; decade++) {
    const min = decade === 0 ? 1 : decade * 10;
    const max = decade * 10 + 9;
    const numbers: number[] = [];
    for (let n = min; n <= max; n++) {
      numbers.push(n);
    }
    columns.push({
      decadeIndex: decade,
      label: `${formatBingoNumber(min)}–${formatBingoNumber(max)}`,
      min,
      max,
      numbers,
    });
  }
  return columns;
}

export function getDecadeIndexForNumber(num: number): number {
  const clamped = Math.max(BINGO_MIN, Math.min(BINGO_MAX, Math.floor(num)));
  return Math.floor(clamped / 10);
}

export function getDecadeLabelForNumber(num: number): string {
  const decade = getDecadeIndexForNumber(num);
  const min = decade === 0 ? 1 : decade * 10;
  const max = decade * 10 + 9;
  return `${formatBingoNumber(min)}–${formatBingoNumber(max)}`;
}

export function getBingoBallTheme(num: number): BingoBallTheme {
  return DECADE_THEMES[getDecadeIndexForNumber(num)];
}

export function getRemainingBingoNumbers(
  drawnNumbers: readonly number[]
): number[] {
  const drawnSet = new Set(drawnNumbers);
  const remaining: number[] = [];
  for (let n = BINGO_MIN; n <= BINGO_MAX; n++) {
    if (!drawnSet.has(n)) {
      remaining.push(n);
    }
  }
  return remaining;
}

function defaultCryptoRandom(): number {
  if (
    typeof globalThis !== 'undefined' &&
    globalThis.crypto &&
    typeof globalThis.crypto.getRandomValues === 'function'
  ) {
    const buf = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buf);
    return buf[0] / 4294967296;
  }
  return Math.random();
}

export const BINGO_SPIN_DURATION_MS = 1800;

export interface BingoRouletteTick {
  timeMs: number;
  progress: number; // 0 (fast start) -> 1 (slow finish right before ball drop)
}

/**
 * Computes decelerating timestamps (in ms) for a realistic physical roulette spin
 * from rapid initial clicks (~38ms apart) down to suspenseful final clicks (~190ms apart)
 * right before the chosen ball is revealed.
 */
export function computeBingoRouletteTickSchedule(
  durationMs: number = BINGO_SPIN_DURATION_MS
): BingoRouletteTick[] {
  if (durationMs <= 120) {
    return [{ timeMs: 0, progress: 1 }];
  }

  const ticks: BingoRouletteTick[] = [];
  const cutoffMs = Math.max(80, durationMs - 85);
  let t = 0;

  while (t <= cutoffMs) {
    const progress = Math.min(1, t / cutoffMs);
    ticks.push({ timeMs: Math.round(t), progress });
    // Cubic ease-in interval growth mirrors a decelerating roulette wheel (ease-out speed)
    const intervalMs = 38 + Math.pow(progress, 2.35) * 165;
    t += intervalMs;
  }

  return ticks;
}

/**
 * Draws one unique random number from the remaining 1..99 pool.
 * Returns null if all 99 numbers have already been drawn.
 */
export function drawNextBingoNumber(
  drawnNumbers: readonly number[],
  randomFn: () => number = defaultCryptoRandom
): number | null {
  const remaining = getRemainingBingoNumbers(drawnNumbers);
  if (remaining.length === 0) return null;
  const raw = randomFn();
  const normalized = Number.isFinite(raw)
    ? Math.max(0, Math.min(0.999999999, raw))
    : 0;
  const index = Math.floor(normalized * remaining.length);
  return remaining[index];
}

export const BINGO_CARD_COLUMNS_COUNT = 10;
export const BINGO_CARD_PER_COLUMN = 5;
export const BINGO_CARD_TOTAL_NUMBERS =
  BINGO_CARD_COLUMNS_COUNT * BINGO_CARD_PER_COLUMN;

export interface BingoCardColumnSelection {
  decadeIndex: number;
  label: string;
  numbers: number[];
}

/**
 * Counts how many valid selected numbers belong to each of the 10 decade columns (0..9).
 */
export function getBingoCardColumnCounts(
  selectedNumbers: readonly number[]
): number[] {
  const counts = Array.from({ length: BINGO_CARD_COLUMNS_COUNT }, () => 0);
  const seen = new Set<number>();
  for (const num of selectedNumbers) {
    if (
      !Number.isInteger(num) ||
      num < BINGO_MIN ||
      num > BINGO_MAX ||
      seen.has(num)
    ) {
      continue;
    }
    seen.add(num);
    counts[getDecadeIndexForNumber(num)] += 1;
  }
  return counts;
}

/**
 * Toggles a number (1..99) in the custom Bingo card selection while strictly enforcing
 * at most 5 numbers per decade column and PRESERVING the exact user selection order
 * so horizontal rows (Linha 1..5) reflect the user's chosen order rather than ascending sort.
 */
export function toggleBingoCardNumber(
  selectedNumbers: readonly number[],
  num: number
): number[] {
  if (!Number.isInteger(num) || num < BINGO_MIN || num > BINGO_MAX) {
    return [...selectedNumbers];
  }

  const seen = new Set<number>();
  const uniqueValid: number[] = [];
  for (const n of selectedNumbers) {
    if (
      Number.isInteger(n) &&
      n >= BINGO_MIN &&
      n <= BINGO_MAX &&
      !seen.has(n)
    ) {
      seen.add(n);
      uniqueValid.push(n);
    }
  }

  if (seen.has(num)) {
    return uniqueValid.filter((n) => n !== num);
  }

  const decadeIndex = getDecadeIndexForNumber(num);
  const currentInColumn = uniqueValid.filter(
    (n) => getDecadeIndexForNumber(n) === decadeIndex
  ).length;

  if (currentInColumn >= BINGO_CARD_PER_COLUMN) {
    return uniqueValid;
  }

  return [...uniqueValid, num];
}

/**
 * Returns true if and only if all 10 decade columns have exactly 5 unique numbers selected (50 total).
 */
export function isBingoCardComplete(selectedNumbers: readonly number[]): boolean {
  const counts = getBingoCardColumnCounts(selectedNumbers);
  return counts.every((count) => count === BINGO_CARD_PER_COLUMN);
}

/**
 * Groups selected numbers into the 10 decade columns, PRESERVING the exact order
 * in which the user selected each number (so index 0 = Linha 1, ..., index 4 = Linha 5).
 */
export function buildBingoCardColumns(
  selectedNumbers: readonly number[]
): BingoCardColumnSelection[] {
  const baseColumns = getBingoDecadeColumns();
  const buckets: number[][] = Array.from(
    { length: BINGO_CARD_COLUMNS_COUNT },
    () => []
  );
  const seen = new Set<number>();

  for (const n of selectedNumbers) {
    if (
      !Number.isInteger(n) ||
      n < BINGO_MIN ||
      n > BINGO_MAX ||
      seen.has(n)
    ) {
      continue;
    }
    const decadeIndex = getDecadeIndexForNumber(n);
    if (buckets[decadeIndex].length >= BINGO_CARD_PER_COLUMN) {
      continue;
    }
    seen.add(n);
    buckets[decadeIndex].push(n);
  }

  return baseColumns.map((col) => ({
    decadeIndex: col.decadeIndex,
    label: col.label,
    numbers: buckets[col.decadeIndex],
  }));
}

export interface BingoCardHorizontalRow {
  rowIndex: number; // 0..4
  rowNumber: number; // 1..5
  numbers: Array<number | null>; // length 10 (one slot per decade column)
}

/**
 * Builds the 5 horizontal rows of a Bingo card in exact user selection order:
 * Row 1 receives the 1st selected number from each decade column, Row 2 receives the 2nd, etc.
 */
export function buildBingoCardHorizontalRows(
  selectedNumbers: readonly number[]
): BingoCardHorizontalRow[] {
  const columns = buildBingoCardColumns(selectedNumbers);
  return Array.from({ length: BINGO_CARD_PER_COLUMN }, (_, rowIndex) => ({
    rowIndex,
    rowNumber: rowIndex + 1,
    numbers: columns.map((col) => col.numbers[rowIndex] ?? null),
  }));
}

/**
 * Returns the 1-based horizontal row number (1..5) assigned to a selected number
 * based on the user's selection order within its decade column, or null if not selected.
 */
export function getBingoNumberRowPosition(
  selectedNumbers: readonly number[],
  num: number
): number | null {
  if (!Number.isInteger(num) || num < BINGO_MIN || num > BINGO_MAX) return null;
  const decade = getDecadeIndexForNumber(num);
  let pos = 0;
  const seen = new Set<number>();
  for (const n of selectedNumbers) {
    if (seen.has(n)) continue;
    seen.add(n);
    if (getDecadeIndexForNumber(n) === decade) {
      pos += 1;
      if (n === num) return pos;
    }
  }
  return null;
}

/**
 * Generates a complete random 50-number Bingo card (5 unique numbers per decade column)
 * with randomized non-ascending order across the 5 horizontal rows.
 */
export function generateRandomBingoCardNumbers(
  randomFn: () => number = defaultCryptoRandom
): number[] {
  const columns = getBingoDecadeColumns();
  const pickedPerColumn: number[][] = columns.map((col) => {
    const pool = [...col.numbers];
    for (let i = pool.length - 1; i > 0; i--) {
      const raw = randomFn();
      const norm = Number.isFinite(raw)
        ? Math.max(0, Math.min(0.999999999, raw))
        : 0;
      const j = Math.floor(norm * (i + 1));
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    return pool.slice(0, BINGO_CARD_PER_COLUMN);
  });

  // Interleave row-by-row (Row 1 across all 10 columns, then Row 2, ..., Row 5)
  const ordered: number[] = [];
  for (let row = 0; row < BINGO_CARD_PER_COLUMN; row++) {
    for (let col = 0; col < BINGO_CARD_COLUMNS_COUNT; col++) {
      ordered.push(pickedPerColumn[col][row]);
    }
  }
  return ordered;
}

export const INITIAL_BINGO_GAME_NUMBER = 1;

export function normalizeBingoGameNumber(value: unknown): number {
  if (typeof value === 'number' && Number.isInteger(value) && value >= 1) {
    return value;
  }
  return INITIAL_BINGO_GAME_NUMBER;
}

export function getNextBingoGameNumber(currentGameNumber: number): number {
  return normalizeBingoGameNumber(currentGameNumber) + 1;
}

/**
 * Cards may ONLY be generated before the upcoming game starts drawing (0 drawn balls
 * and roulette idle). Once the first ball starts spinning or is drawn, card generation
 * remains locked until the game ends and a new game begins.
 */
export function canGenerateBingoCard(
  drawnCount: number,
  isSpinning: boolean
): boolean {
  return drawnCount === 0 && !isSpinning;
}

export interface BingoGeneratedCardRecord {
  id: string;
  cardSequence: number;
  gameNumber: number;
  label: string;
  numbers: number[];
  fileName: string;
  createdAt: string;
}

export type BingoCardHistoryScope = 'all' | 'current';

/**
 * Creates a validated, immutable Bingo card history entry for a completed 50-number card.
 * Preserves the exact selection order of numbers so horizontal rows stay faithful.
 * Throws if the card does not have exactly 5 numbers in all 10 decade columns.
 */
export function createBingoCardHistoryRecord(params: {
  gameNumber: number;
  numbers: readonly number[];
  fileName: string;
  label?: string;
  existingHistory: readonly BingoGeneratedCardRecord[];
  createdAt?: string;
  id?: string;
}): BingoGeneratedCardRecord {
  const safeGameNumber = normalizeBingoGameNumber(params.gameNumber);
  const seen = new Set<number>();
  const uniqueOrdered: number[] = [];
  for (const n of params.numbers) {
    if (
      Number.isInteger(n) &&
      n >= BINGO_MIN &&
      n <= BINGO_MAX &&
      !seen.has(n)
    ) {
      seen.add(n);
      uniqueOrdered.push(n);
    }
  }

  if (!isBingoCardComplete(uniqueOrdered)) {
    throw new Error(
      'Cartão de Bingo incompleto: selecione 5 números em cada uma das 10 colunas.'
    );
  }

  let maxSeqForGame = 0;
  for (const item of params.existingHistory) {
    if (
      item.gameNumber === safeGameNumber &&
      Number.isInteger(item.cardSequence) &&
      item.cardSequence > maxSeqForGame
    ) {
      maxSeqForGame = item.cardSequence;
    }
  }

  const cleanLabel = (params.label ?? '').trim().slice(0, 40);
  const cleanFileName = params.fileName.trim() || `cartao-bingo-jogo-${safeGameNumber}.pdf`;
  const createdAt = params.createdAt ?? new Date().toISOString();
  const id =
    params.id ??
    `bingo-card-${safeGameNumber}-${maxSeqForGame + 1}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

  return {
    id,
    cardSequence: maxSeqForGame + 1,
    gameNumber: safeGameNumber,
    label: cleanLabel,
    numbers: uniqueOrdered,
    fileName: cleanFileName,
    createdAt,
  };
}

/**
 * Safely validates and normalizes persisted Bingo card history entries from storage,
 * preserving each card's exact horizontal row selection order.
 */
export function normalizeBingoCardHistory(raw: unknown): BingoGeneratedCardRecord[] {
  if (!Array.isArray(raw)) return [];
  const valid: BingoGeneratedCardRecord[] = [];
  const seenIds = new Set<string>();

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const candidate = item as Partial<BingoGeneratedCardRecord>;
    if (typeof candidate.id !== 'string' || !candidate.id.trim()) continue;
    if (seenIds.has(candidate.id)) continue;
    if (!Array.isArray(candidate.numbers)) continue;

    const seenNums = new Set<number>();
    const cleanNumbers: number[] = [];
    for (const n of candidate.numbers) {
      if (
        typeof n === 'number' &&
        Number.isInteger(n) &&
        n >= BINGO_MIN &&
        n <= BINGO_MAX &&
        !seenNums.has(n)
      ) {
        seenNums.add(n);
        cleanNumbers.push(n);
      }
    }

    if (!isBingoCardComplete(cleanNumbers)) continue;

    seenIds.add(candidate.id);
    const gameNumber = normalizeBingoGameNumber(candidate.gameNumber);
    const cardSequence =
      typeof candidate.cardSequence === 'number' &&
      Number.isInteger(candidate.cardSequence) &&
      candidate.cardSequence >= 1
        ? candidate.cardSequence
        : valid.length + 1;

    valid.push({
      id: candidate.id,
      cardSequence,
      gameNumber,
      label: typeof candidate.label === 'string' ? candidate.label.trim().slice(0, 40) : '',
      numbers: cleanNumbers,
      fileName:
        typeof candidate.fileName === 'string' && candidate.fileName.trim()
          ? candidate.fileName.trim()
          : `cartao-bingo-jogo-${gameNumber}.pdf`,
      createdAt:
        typeof candidate.createdAt === 'string' && candidate.createdAt.trim()
          ? candidate.createdAt
          : new Date().toISOString(),
    });
  }

  return valid;
}

/**
 * Counts how many numbers on a generated Bingo card have already been drawn.
 */
export function countBingoCardHits(
  cardNumbers: readonly number[],
  drawnNumbers: readonly number[]
): number {
  if (cardNumbers.length === 0 || drawnNumbers.length === 0) return 0;
  const drawnSet = new Set(drawnNumbers);
  let hits = 0;
  for (const n of cardNumbers) {
    if (drawnSet.has(n)) hits += 1;
  }
  return hits;
}

export interface BingoCardRowEvaluation {
  rowIndex: number; // 0..4
  rowNumber: number; // 1..5
  numbers: number[]; // 10 numbers across the 10 decade columns
  hits: number; // 0..10
  isComplete: boolean; // true when all 10 horizontal numbers are drawn
}

/**
 * Evaluates all 5 horizontal rows (10 numbers each) of a Bingo card against drawn numbers.
 */
export function evaluateBingoCardRows(
  cardNumbers: readonly number[],
  drawnNumbers: readonly number[]
): BingoCardRowEvaluation[] {
  const rows = buildBingoCardHorizontalRows(cardNumbers);
  const drawnSet = new Set(drawnNumbers);

  return rows.map((row) => {
    const nums = row.numbers.filter((n): n is number => n !== null);
    let hits = 0;
    for (const n of nums) {
      if (drawnSet.has(n)) hits += 1;
    }
    return {
      rowIndex: row.rowIndex,
      rowNumber: row.rowNumber,
      numbers: nums,
      hits,
      isComplete:
        nums.length === BINGO_CARD_COLUMNS_COUNT &&
        hits === BINGO_CARD_COLUMNS_COUNT,
    };
  });
}

export interface BingoCardAutoWinnerMatch {
  cardId: string;
  cardSequence: number;
  gameNumber: number;
  label: string;
  winningRowNumber: number; // 1..5
  winningNumbers: number[];
  winningBall: number | null;
  totalBallsDrawn: number;
}

/**
 * Finds generated cards for the active game that have completed at least one
 * full 10-number horizontal row (Rule: first card to complete 10 horizontal numbers wins).
 */
export function findHorizontalBingoWinners(
  cards: readonly BingoGeneratedCardRecord[],
  gameNumber: number,
  drawnNumbers: readonly number[]
): BingoCardAutoWinnerMatch[] {
  if (drawnNumbers.length < BINGO_CARD_COLUMNS_COUNT) return [];

  const safeGame = normalizeBingoGameNumber(gameNumber);
  const lastBall =
    drawnNumbers.length > 0 ? drawnNumbers[drawnNumbers.length - 1] : null;

  const gameCards = cards
    .filter((card) => card.gameNumber === safeGame)
    .sort((a, b) => a.cardSequence - b.cardSequence);

  const winners: BingoCardAutoWinnerMatch[] = [];

  for (const card of gameCards) {
    const rowEvals = evaluateBingoCardRows(card.numbers, drawnNumbers);
    const winningRow = rowEvals.find((r) => r.isComplete);
    if (winningRow) {
      winners.push({
        cardId: card.id,
        cardSequence: card.cardSequence,
        gameNumber: card.gameNumber,
        label: card.label,
        winningRowNumber: winningRow.rowNumber,
        winningNumbers: winningRow.numbers,
        winningBall: lastBall,
        totalBallsDrawn: drawnNumbers.length,
      });
    }
  }

  return winners;
}

/**
 * Filters generated Bingo card history by all games or current game number.
 */
export function filterBingoCardHistory(
  history: readonly BingoGeneratedCardRecord[],
  scope: BingoCardHistoryScope,
  currentGameNumber: number
): BingoGeneratedCardRecord[] {
  if (scope === 'all') return [...history];
  const safeGame = normalizeBingoGameNumber(currentGameNumber);
  return history.filter((card) => card.gameNumber === safeGame);
}

