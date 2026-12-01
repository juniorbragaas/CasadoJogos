import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampGridDimension,
  computeDifficultyLabel,
  createJigsawEdgeMap,
  createSeededRng,
  createShuffledPieces,
  findJigsawCellAtPoint,
  formatPuzzleDuration,
  getPieceEdges,
  JIGSAW_PRESETS,
  makePieceId,
  validatePiecePlacement,
} from './jigsawEngine';

test('clampGridDimension enforces 4..50 bounds', () => {
  assert.equal(clampGridDimension(1), 4);
  assert.equal(clampGridDimension(4), 4);
  assert.equal(clampGridDimension(25), 25);
  assert.equal(clampGridDimension(50), 50);
  assert.equal(clampGridDimension(80), 50);
  assert.equal(clampGridDimension(Number.NaN), 4);
});

test('presets cover 4x4 through 50x50 with exact piece counts', () => {
  const byId = new Map(JIGSAW_PRESETS.map((p) => [p.id, p]));
  assert.equal(byId.get('4x4')?.totalPieces, 16);
  assert.equal(byId.get('10x10')?.totalPieces, 100);
  assert.equal(byId.get('20x20')?.totalPieces, 400);
  assert.equal(byId.get('50x50')?.totalPieces, 2500);
  assert.equal(JIGSAW_PRESETS.length, 10);
});

test('computeDifficultyLabel assigns expected difficulty categories', () => {
  assert.equal(computeDifficultyLabel(4, 4), 'Fácil');
  assert.equal(computeDifficultyLabel(6, 6), 'Fácil');
  assert.equal(computeDifficultyLabel(8, 8), 'Médio');
  assert.equal(computeDifficultyLabel(10, 10), 'Médio');
  assert.equal(computeDifficultyLabel(15, 15), 'Difícil');
  assert.equal(computeDifficultyLabel(50, 50), 'Difícil');
  assert.equal(computeDifficultyLabel(6, 10), 'Personalizado');
  assert.equal(computeDifficultyLabel(7, 7), 'Personalizado');
});

test('createJigsawEdgeMap enforces flat outer borders and opposite interlocking seams for 4x4, 10x10, 20x20, and 50x50', () => {
  const sizes: Array<[number, number]> = [
    [4, 4],
    [10, 10],
    [20, 20],
    [50, 50],
    [7, 12],
  ];

  for (const [rows, cols] of sizes) {
    const map = createJigsawEdgeMap(rows, cols, 4242);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const edges = getPieceEdges(map, r, c);
        // Outer borders must always be flat (0)
        if (r === 0) assert.equal(edges.top, 0);
        if (r === rows - 1) assert.equal(edges.bottom, 0);
        if (c === 0) assert.equal(edges.left, 0);
        if (c === cols - 1) assert.equal(edges.right, 0);

        // Internal edges must be non-zero (+1 or -1) and opposite of neighbor
        if (c < cols - 1) {
          const rightNeighbor = getPieceEdges(map, r, c + 1);
          assert.notEqual(edges.right, 0);
          assert.equal(edges.right, -rightNeighbor.left);
        }
        if (r < rows - 1) {
          const bottomNeighbor = getPieceEdges(map, r + 1, c);
          assert.notEqual(edges.bottom, 0);
          assert.equal(edges.bottom, -bottomNeighbor.top);
        }
      }
    }
  }
});

test('createShuffledPieces creates exact unique piece counts up to 50x50 and never leaves identity order', () => {
  for (const [rows, cols] of [
    [4, 4],
    [10, 10],
    [20, 20],
    [50, 50],
  ] as const) {
    const rng = createSeededRng(rows * 100 + cols);
    const pieces = createShuffledPieces(rows, cols, rng);
    assert.equal(pieces.length, rows * cols);

    const uniqueIds = new Set(pieces.map((p) => p.pieceId));
    assert.equal(uniqueIds.size, rows * cols);

    let inSortedOrder = true;
    for (let i = 0; i < pieces.length; i++) {
      assert.equal(pieces[i].shuffledPosition, i);
      assert.equal(pieces[i].placed, false);
      if (pieces[i].row !== Math.floor(i / cols) || pieces[i].col !== i % cols) {
        inSortedOrder = false;
      }
    }
    assert.equal(inSortedOrder, false, `Pieces for ${rows}x${cols} must be shuffled`);
  }
});

test('validatePiecePlacement validates strictly by internal piece ID and blocks occupied slots', () => {
  const piece = {
    pieceId: makePieceId(2, 3),
    row: 2,
    col: 3,
    placed: false,
  };
  const placed = new Set<string>([makePieceId(0, 0)]);

  // Wrong position rejected
  assert.deepEqual(validatePiecePlacement(piece, 1, 3, placed), {
    ok: false,
    reason: 'wrong-position',
  });

  // Already occupied cell rejected
  assert.deepEqual(validatePiecePlacement(piece, 0, 0, placed), {
    ok: false,
    reason: 'already-occupied',
  });

  // Exact match accepted
  assert.deepEqual(validatePiecePlacement(piece, 2, 3, placed), {
    ok: true,
    reason: 'correct',
  });

  // Once placed, cannot be placed again
  placed.add(piece.pieceId);
  assert.deepEqual(validatePiecePlacement(piece, 2, 3, placed), {
    ok: false,
    reason: 'already-placed',
  });
});

test('findJigsawCellAtPoint resolves both cell centers and protruding jigsaw tabs accurately', () => {
  const map = createJigsawEdgeMap(4, 4, 12345);
  // Exact center of (1, 2)
  const center = findJigsawCellAtPoint((2 + 0.5) / 4, (1 + 0.5) / 4, map);
  assert.deepEqual(center, { row: 1, col: 2 });

  // Out of bounds returns null
  assert.equal(findJigsawCellAtPoint(-0.1, 0.5, map), null);
  assert.equal(findJigsawCellAtPoint(0.5, 1.1, map), null);

  // Check protruding tab ownership between (1, 1) and (1, 2)
  const leftPieceEdges = getPieceEdges(map, 1, 1);
  if (leftPieceEdges.right === 1) {
    // (1,1) protrudes rightward into (1,2) near u=0.08, v=0.5 inside cell (1,2)
    const tabHit = findJigsawCellAtPoint((2 + 0.08) / 4, (1 + 0.5) / 4, map);
    assert.deepEqual(tabHit, { row: 1, col: 1 });
  } else {
    // (1,2) protrudes leftward into (1,1) near u=0.92, v=0.5 inside cell (1,1)
    const tabHit = findJigsawCellAtPoint((1 + 0.92) / 4, (1 + 0.5) / 4, map);
    assert.deepEqual(tabHit, { row: 1, col: 2 });
  }
});

test('formatPuzzleDuration formats minutes/seconds and hours cleanly', () => {
  assert.equal(formatPuzzleDuration(0), '00:00');
  assert.equal(formatPuzzleDuration(9), '00:09');
  assert.equal(formatPuzzleDuration(125), '02:05');
  assert.equal(formatPuzzleDuration(3661), '01:01:01');
});
