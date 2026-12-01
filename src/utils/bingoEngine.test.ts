import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BINGO_CARD_PER_COLUMN,
  BINGO_CARD_TOTAL_NUMBERS,
  BINGO_MAX,
  BINGO_MIN,
  BINGO_SPIN_DURATION_MS,
  BINGO_TOTAL,
  buildBingoCardColumns,
  buildBingoCardHorizontalRows,
  canGenerateBingoCard,
  computeBingoRouletteTickSchedule,
  countBingoCardHits,
  createBingoCardHistoryRecord,
  drawNextBingoNumber,
  evaluateBingoCardRows,
  filterBingoCardHistory,
  findHorizontalBingoWinners,
  formatBingoNumber,
  generateRandomBingoCardNumbers,
  getBingoCardColumnCounts,
  getBingoDecadeColumns,
  getBingoNumberRowPosition,
  getDecadeIndexForNumber,
  getDecadeLabelForNumber,
  getNextBingoGameNumber,
  getRemainingBingoNumbers,
  INITIAL_BINGO_GAME_NUMBER,
  isBingoCardComplete,
  normalizeBingoCardHistory,
  normalizeBingoGameNumber,
  toggleBingoCardNumber,
} from './bingoEngine';

test('getBingoDecadeColumns creates 10 decade columns covering 1 to 99 exactly once', () => {
  const cols = getBingoDecadeColumns();
  assert.equal(cols.length, 10);

  // Column 0 is 01-09 (9 numbers)
  assert.equal(cols[0].label, '01–09');
  assert.equal(cols[0].numbers.length, 9);
  assert.deepEqual(cols[0].numbers, [1, 2, 3, 4, 5, 6, 7, 8, 9]);

  // Column 1 is 10-19 (10 numbers)
  assert.equal(cols[1].label, '10–19');
  assert.equal(cols[1].numbers.length, 10);
  assert.deepEqual(cols[1].numbers, [10, 11, 12, 13, 14, 15, 16, 17, 18, 19]);

  // Column 9 is 90-99 (10 numbers)
  assert.equal(cols[9].label, '90–99');
  assert.equal(cols[9].numbers.length, 10);
  assert.equal(cols[9].numbers[0], 90);
  assert.equal(cols[9].numbers[9], 99);

  // Flattened set has exactly 99 unique numbers from 1..99
  const all = cols.flatMap((c) => c.numbers);
  assert.equal(all.length, BINGO_TOTAL);
  assert.equal(new Set(all).size, BINGO_TOTAL);
  assert.equal(Math.min(...all), BINGO_MIN);
  assert.equal(Math.max(...all), BINGO_MAX);
});

test('decade lookup helpers map boundaries accurately', () => {
  assert.equal(getDecadeIndexForNumber(1), 0);
  assert.equal(getDecadeIndexForNumber(9), 0);
  assert.equal(getDecadeIndexForNumber(10), 1);
  assert.equal(getDecadeIndexForNumber(19), 1);
  assert.equal(getDecadeIndexForNumber(50), 5);
  assert.equal(getDecadeIndexForNumber(99), 9);

  assert.equal(getDecadeLabelForNumber(7), '01–09');
  assert.equal(getDecadeLabelForNumber(14), '10–19');
  assert.equal(getDecadeLabelForNumber(99), '90–99');
  assert.equal(formatBingoNumber(5), '05');
  assert.equal(formatBingoNumber(42), '42');
});

test('drawNextBingoNumber draws all 99 unique balls without duplicates and then returns null', () => {
  const drawn: number[] = [];
  let seed = 17;
  const deterministicRng = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x80000000;
  };

  for (let i = 0; i < BINGO_TOTAL; i++) {
    const next = drawNextBingoNumber(drawn, deterministicRng);
    assert.ok(next !== null, `Draw ${i + 1} should not be null`);
    assert.ok(next >= BINGO_MIN && next <= BINGO_MAX);
    assert.ok(!drawn.includes(next), `Duplicate number drawn: ${next}`);
    drawn.push(next);
    assert.equal(getRemainingBingoNumbers(drawn).length, BINGO_TOTAL - (i + 1));
  }

  assert.equal(drawn.length, BINGO_TOTAL);
  assert.equal(new Set(drawn).size, BINGO_TOTAL);
  assert.equal(drawNextBingoNumber(drawn, deterministicRng), null);
});

test('computeBingoRouletteTickSchedule generates monotonically decelerating ticks until ball reveal', () => {
  const schedule = computeBingoRouletteTickSchedule(BINGO_SPIN_DURATION_MS);

  assert.ok(schedule.length >= 16, `Expected >= 16 ticks, got ${schedule.length}`);
  assert.equal(schedule[0].timeMs, 0);

  const lastTick = schedule[schedule.length - 1];
  assert.ok(lastTick.timeMs < BINGO_SPIN_DURATION_MS);
  assert.ok(
    lastTick.timeMs >= BINGO_SPIN_DURATION_MS * 0.82,
    `Expected ticks to span until near reveal, ended at ${lastTick.timeMs}ms`
  );

  let prevGap = 0;
  for (let i = 1; i < schedule.length; i++) {
    const gap = schedule[i].timeMs - schedule[i - 1].timeMs;
    assert.ok(gap > 0, 'Tick timestamps must strictly increase');
    assert.ok(
      gap >= prevGap - 1,
      `Intervals should decelerate monotonically (${prevGap}ms -> ${gap}ms)`
    );
    prevGap = gap;
  }

  const firstGap = schedule[1].timeMs - schedule[0].timeMs;
  const finalGap =
    schedule[schedule.length - 1].timeMs - schedule[schedule.length - 2].timeMs;
  assert.ok(firstGap <= 45, `Expected fast start gap <= 45ms, got ${firstGap}ms`);
  assert.ok(
    finalGap >= firstGap * 3,
    `Expected strong deceleration (first=${firstGap}ms, final=${finalGap}ms)`
  );
});

test('toggleBingoCardNumber enforces max 5 numbers per decade column and toggles cleanly', () => {
  let selected: number[] = [];
  for (const n of [1, 2, 3, 4, 5]) {
    selected = toggleBingoCardNumber(selected, n);
  }
  assert.deepEqual(selected, [1, 2, 3, 4, 5]);
  assert.equal(getBingoCardColumnCounts(selected)[0], BINGO_CARD_PER_COLUMN);

  // Attempting to add a 6th number in column 01-09 must be blocked
  const afterSixth = toggleBingoCardNumber(selected, 6);
  assert.deepEqual(afterSixth, [1, 2, 3, 4, 5]);

  // Adding a number in column 10-19 still works
  const withSecondCol = toggleBingoCardNumber(afterSixth, 15);
  assert.deepEqual(withSecondCol, [1, 2, 3, 4, 5, 15]);

  // Clicking an already selected number removes it, allowing a replacement in column 01-09
  // Preserves exact user selection order (9 appended at the end, NOT sorted ascending)
  const deselected = toggleBingoCardNumber(withSecondCol, 3);
  assert.deepEqual(deselected, [1, 2, 4, 5, 15]);
  const replaced = toggleBingoCardNumber(deselected, 9);
  assert.deepEqual(replaced, [1, 2, 4, 5, 15, 9]);
});

test('isBingoCardComplete and buildBingoCardColumns preserve exact user selection order for horizontal rows', () => {
  const columns = getBingoDecadeColumns();
  let selected: number[] = [];

  // Choose numbers in reverse (descending) order within each column to prove non-ascending order is preserved!
  for (const col of columns) {
    const rev = [...col.numbers].reverse().slice(0, BINGO_CARD_PER_COLUMN);
    for (const num of rev) {
      assert.equal(isBingoCardComplete(selected), false);
      selected = toggleBingoCardNumber(selected, num);
    }
  }

  assert.equal(selected.length, BINGO_CARD_TOTAL_NUMBERS);
  assert.equal(isBingoCardComplete(selected), true);

  const built = buildBingoCardColumns(selected);
  assert.equal(built.length, 10);
  // Column 0 was chosen as [9, 8, 7, 6, 5] -> must stay [9, 8, 7, 6, 5], NOT [5, 6, 7, 8, 9]!
  assert.deepEqual(built[0].numbers, [9, 8, 7, 6, 5]);
  assert.deepEqual(built[1].numbers, [19, 18, 17, 16, 15]);

  // Horizontal Row 1 must contain the 1st chosen number from each of the 10 columns
  const rows = buildBingoCardHorizontalRows(selected);
  assert.equal(rows.length, 5);
  assert.deepEqual(rows[0].numbers, [9, 19, 29, 39, 49, 59, 69, 79, 89, 99]);
  assert.deepEqual(rows[4].numbers, [5, 15, 25, 35, 45, 55, 65, 75, 85, 95]);

  assert.equal(getBingoNumberRowPosition(selected, 9), 1);
  assert.equal(getBingoNumberRowPosition(selected, 5), 5);
  assert.equal(getBingoNumberRowPosition(selected, 1), null);

  // Removing 1 number makes the card incomplete again
  const incomplete = toggleBingoCardNumber(selected, selected[0]);
  assert.equal(isBingoCardComplete(incomplete), false);
});

test('generateRandomBingoCardNumbers builds a valid 50-number card with 5 unique numbers per column', () => {
  let seed = 1337;
  const rng = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x80000000;
  };
  const generated = generateRandomBingoCardNumbers(rng);
  assert.equal(generated.length, BINGO_CARD_TOTAL_NUMBERS);
  assert.equal(new Set(generated).size, BINGO_CARD_TOTAL_NUMBERS);
  assert.equal(isBingoCardComplete(generated), true);

  const cols = buildBingoCardColumns(generated);
  // At least one column should be in non-ascending order (not force-sorted)
  const hasNonAscendingColumn = cols.some((col) =>
    col.numbers.some((n, idx) => idx > 0 && n < col.numbers[idx - 1])
  );
  assert.equal(hasNonAscendingColumn, true);
});

test('findHorizontalBingoWinners detects winner strictly when all 10 numbers of a horizontal row are drawn', () => {
  const columns = getBingoDecadeColumns();
  // Card 1: Row 1 is [9, 19, 29, ..., 99], Row 2 is [8, 18, 28, ..., 98], ...
  const card1Nums: number[] = [];
  for (const col of columns) {
    card1Nums.push(...[...col.numbers].reverse().slice(0, BINGO_CARD_PER_COLUMN));
  }
  const card1 = createBingoCardHistoryRecord({
    gameNumber: 1,
    numbers: card1Nums,
    fileName: 'c1.pdf',
    label: 'Ana Beatriz',
    existingHistory: [],
    id: 'c1',
  });

  // Card 2 in Jogo #2 (must NOT win during Jogo #1)
  const cardOtherGame = createBingoCardHistoryRecord({
    gameNumber: 2,
    numbers: card1Nums,
    fileName: 'c2.pdf',
    label: 'Outro Jogo',
    existingHistory: [card1],
    id: 'c2',
  });

  // 10 numbers drawn across DIFFERENT rows (not a complete horizontal row) -> NO winner
  const scatteredTen = [9, 18, 27, 36, 45, 59, 68, 77, 86, 95];
  assert.equal(
    findHorizontalBingoWinners([card1, cardOtherGame], 1, scatteredTen).length,
    0
  );

  // 9 numbers of Row 2 -> NO winner yet
  const row2Nine = [8, 18, 28, 38, 48, 58, 68, 78, 88];
  assert.equal(
    findHorizontalBingoWinners([card1, cardOtherGame], 1, row2Nine).length,
    0
  );

  // 10th number of Row 2 (98) completes Row 2 -> Card 1 WINS!
  const row2Complete = [...row2Nine, 98];
  const evals = evaluateBingoCardRows(card1.numbers, row2Complete);
  assert.equal(evals[1].hits, 10);
  assert.equal(evals[1].isComplete, true);

  const winners = findHorizontalBingoWinners([card1, cardOtherGame], 1, row2Complete);
  assert.equal(winners.length, 1);
  assert.equal(winners[0].cardId, 'c1');
  assert.equal(winners[0].cardSequence, 1);
  assert.equal(winners[0].label, 'Ana Beatriz');
  assert.equal(winners[0].winningRowNumber, 2);
  assert.equal(winners[0].winningBall, 98);
  assert.deepEqual(winners[0].winningNumbers, row2Complete);
});

test('Bingo game number starts at 1, increments sequentially, and locks card generation during active game', () => {
  assert.equal(INITIAL_BINGO_GAME_NUMBER, 1);
  assert.equal(normalizeBingoGameNumber(undefined), 1);
  assert.equal(normalizeBingoGameNumber(0), 1);
  assert.equal(normalizeBingoGameNumber(-3), 1);
  assert.equal(normalizeBingoGameNumber(4), 4);

  assert.equal(getNextBingoGameNumber(1), 2);
  assert.equal(getNextBingoGameNumber(2), 3);

  // Allowed only before the game starts drawing
  assert.equal(canGenerateBingoCard(0, false), true);
  // Locked while first ball is spinning
  assert.equal(canGenerateBingoCard(0, true), false);
  // Locked throughout the entire active game until reset/new game
  assert.equal(canGenerateBingoCard(1, false), false);
  assert.equal(canGenerateBingoCard(50, false), false);
  assert.equal(canGenerateBingoCard(99, false), false);
});

test('createBingoCardHistoryRecord, normalizeBingoCardHistory, countBingoCardHits, and filterBingoCardHistory work accurately', () => {
  const columns = getBingoDecadeColumns();
  const valid50 = columns.flatMap((c) => c.numbers.slice(0, BINGO_CARD_PER_COLUMN));

  // Incomplete card throws
  assert.throws(() =>
    createBingoCardHistoryRecord({
      gameNumber: 1,
      numbers: valid50.slice(0, 49),
      fileName: 'cartao.pdf',
      existingHistory: [],
    })
  );

  // First card in Jogo #1 gets cardSequence 1
  const card1 = createBingoCardHistoryRecord({
    gameNumber: 1,
    numbers: valid50,
    fileName: 'cartao-bingo-jogo-1-2026-11-27.pdf',
    label: '  Maria Silva  ',
    existingHistory: [],
    createdAt: '2026-11-27T12:00:00.000Z',
    id: 'card-1',
  });
  assert.equal(card1.cardSequence, 1);
  assert.equal(card1.gameNumber, 1);
  assert.equal(card1.label, 'Maria Silva');
  assert.equal(card1.numbers.length, 50);

  // Second card in Jogo #1 gets cardSequence 2
  const card2 = createBingoCardHistoryRecord({
    gameNumber: 1,
    numbers: valid50,
    fileName: 'cartao-bingo-jogo-1-2026-11-27.pdf',
    existingHistory: [card1],
    createdAt: '2026-11-27T12:05:00.000Z',
    id: 'card-2',
  });
  assert.equal(card2.cardSequence, 2);

  // First card in Jogo #2 restarts cardSequence at 1
  const cardGame2 = createBingoCardHistoryRecord({
    gameNumber: 2,
    numbers: valid50,
    fileName: 'cartao-bingo-jogo-2-2026-11-27.pdf',
    existingHistory: [card2, card1],
    createdAt: '2026-11-27T12:10:00.000Z',
    id: 'card-3',
  });
  assert.equal(cardGame2.cardSequence, 1);
  assert.equal(cardGame2.gameNumber, 2);

  // Hit counting matches drawn numbers accurately
  assert.equal(countBingoCardHits(card1.numbers, []), 0);
  assert.equal(countBingoCardHits(card1.numbers, [1, 2, 10, 99]), 3);
  assert.equal(countBingoCardHits(card1.numbers, valid50), 50);

  // Filtering by scope works
  const allHistory = [cardGame2, card2, card1];
  assert.equal(filterBingoCardHistory(allHistory, 'all', 2).length, 3);
  assert.equal(filterBingoCardHistory(allHistory, 'current', 2).length, 1);
  assert.equal(filterBingoCardHistory(allHistory, 'current', 1).length, 2);

  // Normalization drops corrupt entries & duplicates while keeping valid cards
  const normalized = normalizeBingoCardHistory([
    card1,
    card1, // duplicate ID
    { id: 'bad', numbers: [1, 2, 3] }, // incomplete card
    null,
    cardGame2,
  ]);
  assert.equal(normalized.length, 2);
  assert.equal(normalized[0].id, 'card-1');
  assert.equal(normalized[1].id, 'card-3');
});
