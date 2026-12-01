import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyDotsEdgeMove,
  applyDotsReclaimSquareMove,
  buildRankingRecordsFromMatch,
  clampDotsDimension,
  computeSpecialDistribution,
  createDotsGameState,
  filterDotsRanking,
  getCellEdgeKeys,
  getRemovableDrawnEdgeKeys,
  isCellDirectlyReclaimable,
  makeDotsEdgeKey,
  mergeDotsRankingRecords,
} from './dotsEngine';

function makeSeededRandom(seed = 42): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

test('board creation enforces minimum 10x10 points and distributes non-overlapping special elements', () => {
  assert.equal(clampDotsDimension(4), 10);
  assert.equal(clampDotsDimension(10), 10);
  assert.equal(clampDotsDimension(20), 20);

  const state = createDotsGameState({
    player1Name: 'Ana',
    player1Avatar: 'coroa',
    player2Name: 'Bruno',
    player2Avatar: 'dragao',
    rows: 7, // should clamp to 10
    cols: 12,
    startingPlayer: 1,
    randomFn: makeSeededRandom(101),
  });

  assert.equal(state.board.rows, 10);
  assert.equal(state.board.cols, 12);
  assert.equal(state.totalSquares, 9 * 11);

  const dist = computeSpecialDistribution(state.board);
  let stars = 0;
  let diamonds = 0;
  let trophies = 0;
  let mysteries = 0;

  for (const row of state.cells) {
    for (const cell of row) {
      // Never both a special figure and a mystery box on the same square
      assert.equal(Boolean(cell.specialFigure && cell.hasMystery), false);
      if (cell.specialFigure === 'star') stars++;
      if (cell.specialFigure === 'diamond') diamonds++;
      if (cell.specialFigure === 'trophy') trophies++;
      if (cell.hasMystery) mysteries++;
    }
  }

  assert.equal(stars, dist.stars);
  assert.equal(diamonds, dist.diamonds);
  assert.equal(trophies, dist.trophies);
  assert.equal(mysteries, dist.mysteries);
});

test('drawing edges rejects duplicates/out-of-bounds, alternates turns, and supports simultaneous 2-square capture', () => {
  const base = createDotsGameState({
    player1Name: 'Azul',
    player1Avatar: 'raio',
    player2Name: 'Vermelho',
    player2Avatar: 'foguete',
    rows: 10,
    cols: 10,
    startingPlayer: 1,
    distributionOverride: { stars: 0, diamonds: 0, trophies: 0, mysteries: 0 },
  });

  // Put a Star (+10) on (0,0) and a Diamond (+20) on (0,1)
  base.cells[0][0].specialFigure = 'star';
  base.cells[0][1].specialFigure = 'diamond';

  // Reject out of bounds
  const bad = applyDotsEdgeMove(base, makeDotsEdgeKey('h', 99, 0));
  assert.equal(bad.valid, false);

  // Draw 6 outer edges surrounding (0,0) and (0,1), leaving shared center edge v:0:1 open
  const outerEdges = [
    makeDotsEdgeKey('h', 0, 0),
    makeDotsEdgeKey('h', 1, 0),
    makeDotsEdgeKey('v', 0, 0),
    makeDotsEdgeKey('h', 0, 1),
    makeDotsEdgeKey('h', 1, 1),
    makeDotsEdgeKey('v', 0, 2),
  ];

  let cur = base;
  for (let i = 0; i < outerEdges.length; i++) {
    const prevTurn = cur.currentTurn;
    const res = applyDotsEdgeMove(cur, outerEdges[i]);
    assert.equal(res.valid, true);
    assert.equal(res.capturedCells.length, 0);
    assert.equal(res.turnKept, false);
    assert.notEqual(res.state.currentTurn, prevTurn);
    cur = res.state;
  }

  // Reject duplicate edge
  const dup = applyDotsEdgeMove(cur, outerEdges[0]);
  assert.equal(dup.valid, false);

  // After 6 alternating non-capturing moves, it's Player 1's turn again!
  assert.equal(cur.currentTurn, 1);

  // Draw shared edge v:0:1 -> captures BOTH (0,0) and (0,1) simultaneously!
  const doubleCap = applyDotsEdgeMove(cur, makeDotsEdgeKey('v', 0, 1));
  assert.equal(doubleCap.valid, true);
  assert.equal(doubleCap.capturedCells.length, 2);
  assert.equal(doubleCap.turnKept, true);
  assert.equal(doubleCap.state.currentTurn, 1);
  // Points: (1 + 10 star) + (1 + 20 diamond) = 32
  assert.equal(doubleCap.state.players[1].score, 32);
  assert.equal(doubleCap.state.players[1].squaresCount, 2);
  assert.equal(doubleCap.state.cells[0][0].owner, 1);
  assert.equal(doubleCap.state.cells[0][1].owner, 1);
  assert.equal(doubleCap.state.cells[0][0].specialFigureConsumed, true);
  assert.equal(doubleCap.state.cells[0][1].specialFigureConsumed, true);
});

test('Prêmio 1 (bonus50) and Prêmio 5 (penalty50 clamped at 0) work accurately', () => {
  const base = createDotsGameState({
    player1Name: 'P1',
    player1Avatar: 'coroa',
    player2Name: 'P2',
    player2Avatar: 'escudo',
    rows: 10,
    cols: 10,
    startingPlayer: 1,
    distributionOverride: { stars: 0, diamonds: 0, trophies: 0, mysteries: 0 },
  });

  base.cells[0][0].hasMystery = true;
  const [top, bottom, left, right] = getCellEdgeKeys(0, 0);
  let cur = base;
  cur = applyDotsEdgeMove(cur, top).state; // P1
  cur = applyDotsEdgeMove(cur, bottom).state; // P2
  cur = applyDotsEdgeMove(cur, left).state; // P1 -> P2 turn

  // Test penalty50 when score is only 1 (should clamp to 0, never negative!)
  const penRes = applyDotsEdgeMove(cur, right, {
    forcedSurpriseEffect: 'penalty50',
  });
  assert.equal(penRes.valid, true);
  assert.equal(penRes.actingPlayer, 2);
  assert.equal(penRes.state.players[2].score, 0);
  assert.equal(penRes.surpriseOutcomes[0].appliedEffect, 'penalty50');

  // Test bonus50 on fresh copy
  const bonusRes = applyDotsEdgeMove(cur, right, {
    forcedSurpriseEffect: 'bonus50',
  });
  assert.equal(bonusRes.valid, true);
  assert.equal(bonusRes.state.players[2].score, 51); // 1 square + 50 bonus
  assert.equal(bonusRes.surpriseOutcomes[0].appliedEffect, 'bonus50');
});

test('Prêmio 2 (undoOpponent) removes opponent square + special points, keeps 4 edges, allows reconquest without double counting, and falls back to +50 when opponent has 0 squares', () => {
  const base = createDotsGameState({
    player1Name: 'P1',
    player1Avatar: 'coroa',
    player2Name: 'P2',
    player2Avatar: 'escudo',
    rows: 10,
    cols: 10,
    startingPlayer: 1,
    distributionOverride: { stars: 0, diamonds: 0, trophies: 0, mysteries: 0 },
  });

  // Fallback check: opponent (P2) has 0 squares -> undoOpponent converts to +50 bonus
  base.cells[0][0].hasMystery = true;
  const [t0, b0, l0, r0] = getCellEdgeKeys(0, 0);
  let sFallback = base;
  sFallback = applyDotsEdgeMove(sFallback, t0).state; // P1
  sFallback = applyDotsEdgeMove(sFallback, b0).state; // P2
  sFallback = applyDotsEdgeMove(sFallback, l0).state; // P1
  // P2 closes (0,0) while P1 has 0 squares -> converts to +50
  const fallbackRes = applyDotsEdgeMove(sFallback, r0, {
    forcedSurpriseEffect: 'undoOpponent',
  });
  assert.equal(fallbackRes.surpriseOutcomes[0].convertedToBonus, true);
  assert.equal(fallbackRes.surpriseOutcomes[0].appliedEffect, 'bonus50');
  assert.equal(fallbackRes.state.players[2].score, 51);

  // Now real undo test: P1 conquers (0,0) with a Trophy (+30 => 31 pts), then P2 conquers (0,2) with mystery undoOpponent
  const s2 = createDotsGameState({
    player1Name: 'P1',
    player1Avatar: 'coroa',
    player2Name: 'P2',
    player2Avatar: 'escudo',
    rows: 10,
    cols: 10,
    startingPlayer: 1,
    distributionOverride: { stars: 0, diamonds: 0, trophies: 0, mysteries: 0 },
  });
  s2.cells[0][0].specialFigure = 'trophy';
  s2.cells[0][2].hasMystery = true;

  const edges0 = getCellEdgeKeys(0, 0);
  const edges2 = getCellEdgeKeys(0, 2);

  let cur = s2;
  // Pre-fill 3 edges of (0,0) so P1 captures (0,0)
  cur = applyDotsEdgeMove(cur, edges0[0]).state; // P1
  cur = applyDotsEdgeMove(cur, edges0[1]).state; // P2
  cur = applyDotsEdgeMove(cur, edges0[2]).state; // P1 -> turn P2
  cur = applyDotsEdgeMove(cur, edges2[0]).state; // P2 -> turn P1
  cur = applyDotsEdgeMove(cur, edges0[3]).state; // P1 CAPTURES (0,0) +31 pts! Keeps turn!
  assert.equal(cur.players[1].score, 31);
  assert.equal(cur.players[1].squaresCount, 1);
  assert.equal(cur.currentTurn, 1);

  cur = applyDotsEdgeMove(cur, edges2[1]).state; // P1 -> turn P2
  cur = applyDotsEdgeMove(cur, edges2[2]).state; // P2 -> turn P1
  cur = applyDotsEdgeMove(cur, makeDotsEdgeKey('h', 5, 5)).state; // P1 -> turn P2

  // P2 closes (0,2) with undoOpponent!
  const undoRes = applyDotsEdgeMove(cur, edges2[3], {
    forcedSurpriseEffect: 'undoOpponent',
  });
  assert.equal(undoRes.valid, true);
  assert.equal(undoRes.surpriseOutcomes[0].appliedEffect, 'undoOpponent');
  // P1 lost the square AND all 31 points (1 + 30 trophy)!
  assert.equal(undoRes.state.players[1].score, 0);
  assert.equal(undoRes.state.players[1].squaresCount, 0);
  assert.equal(undoRes.state.cells[0][0].owner, null);
  assert.equal(undoRes.state.cells[0][0].wasUndone, true);
  // All 4 edges of (0,0) MUST still remain on the board!
  for (const ek of edges0) {
    assert.ok(undoRes.state.edges[ek], `Edge ${ek} must remain on board`);
  }
  // P2 keeps turn
  assert.equal(undoRes.state.currentTurn, 2);
  // (0,0) is directly reclaimable!
  assert.equal(isCellDirectlyReclaimable(undoRes.state, 0, 0), true);

  // P2 reconquers (0,0) -> awards ONLY +1 point (Trophy is NOT double-counted!)
  const reclaimRes = applyDotsReclaimSquareMove(undoRes.state, 0, 0);
  assert.equal(reclaimRes.valid, true);
  assert.equal(reclaimRes.state.cells[0][0].owner, 2);
  assert.equal(reclaimRes.state.players[2].score, 2); // 1 from (0,2) + 1 from (0,0)
  assert.equal(reclaimRes.state.players[2].squaresCount, 2);
});

test('Prêmio 3 (extraTwoMoves) grants 2 extra non-capturing moves before returning to normal alternation', () => {
  const base = createDotsGameState({
    player1Name: 'P1',
    player1Avatar: 'coroa',
    player2Name: 'P2',
    player2Avatar: 'escudo',
    rows: 10,
    cols: 10,
    startingPlayer: 1,
    distributionOverride: { stars: 0, diamonds: 0, trophies: 0, mysteries: 0 },
  });
  base.cells[0][0].hasMystery = true;
  const [t0, b0, l0, r0] = getCellEdgeKeys(0, 0);

  let cur = base;
  cur = applyDotsEdgeMove(cur, t0).state; // P1
  cur = applyDotsEdgeMove(cur, b0).state; // P2
  cur = applyDotsEdgeMove(cur, l0).state; // P1 -> P2 turn

  const res = applyDotsEdgeMove(cur, r0, {
    forcedSurpriseEffect: 'extraTwoMoves',
  });
  cur = res.state;
  assert.equal(cur.currentTurn, 2);
  assert.equal(cur.extraMovesRemaining, 2);
  // Extra moves do not add automatic points beyond the +1 square
  assert.equal(cur.players[2].score, 1);

  // Non-capturing move 1 -> spends 1st extra move, stays P2
  cur = applyDotsEdgeMove(cur, makeDotsEdgeKey('h', 4, 0)).state;
  assert.equal(cur.currentTurn, 2);
  assert.equal(cur.extraMovesRemaining, 1);

  // Non-capturing move 2 -> spends 2nd extra move, stays P2 for normal turn
  cur = applyDotsEdgeMove(cur, makeDotsEdgeKey('h', 4, 1)).state;
  assert.equal(cur.currentTurn, 2);
  assert.equal(cur.extraMovesRemaining, 0);

  // Non-capturing move 3 -> normal alternation returns -> now P1's turn!
  cur = applyDotsEdgeMove(cur, makeDotsEdgeKey('h', 4, 2)).state;
  assert.equal(cur.currentTurn, 1);
  assert.equal(cur.extraMovesRemaining, 0);
});

test('Prêmio 4 (removeEdge) removes an unprotected edge and NEVER removes an edge of a conquered square', () => {
  const base = createDotsGameState({
    player1Name: 'P1',
    player1Avatar: 'coroa',
    player2Name: 'P2',
    player2Avatar: 'escudo',
    rows: 10,
    cols: 10,
    startingPlayer: 1,
    distributionOverride: { stars: 0, diamonds: 0, trophies: 0, mysteries: 0 },
  });
  base.cells[0][0].hasMystery = true;
  const [t0, b0, l0, r0] = getCellEdgeKeys(0, 0);
  const freeEdge = makeDotsEdgeKey('h', 8, 8);

  let cur = base;
  cur = applyDotsEdgeMove(cur, freeEdge).state; // P1 draws isolated free edge
  cur = applyDotsEdgeMove(cur, t0).state; // P2
  cur = applyDotsEdgeMove(cur, b0).state; // P1
  cur = applyDotsEdgeMove(cur, l0).state; // P2 -> P1 turn

  // P1 closes (0,0) with removeEdge -> ONLY freeEdge is unprotected!
  const remRes = applyDotsEdgeMove(cur, r0, {
    forcedSurpriseEffect: 'removeEdge',
  });
  assert.equal(remRes.valid, true);
  assert.equal(remRes.surpriseOutcomes[0].appliedEffect, 'removeEdge');
  assert.equal(remRes.surpriseOutcomes[0].removedEdgeKey, freeEdge);
  assert.equal(remRes.state.edges[freeEdge], undefined);

  // All 4 edges of conquered (0,0) are still protected and intact!
  for (const ek of [t0, b0, l0, r0]) {
    assert.ok(remRes.state.edges[ek]);
  }
  assert.equal(getRemovableDrawnEdgeKeys(remRes.state).length, 0);

  // Removed edge can now be drawn again!
  const redraw = applyDotsEdgeMove(remRes.state, freeEdge);
  assert.equal(redraw.valid, true);
});

test('victory condition triggers at 100% squares captured and ranking deduplication prevents duplicate match records', () => {
  const state = createDotsGameState({
    player1Name: 'Clara',
    player1Avatar: 'estrela',
    player2Name: 'Diego',
    player2Avatar: 'leao',
    rows: 10,
    cols: 10,
    startingPlayer: 1,
    distributionOverride: { stars: 0, diamonds: 0, trophies: 0, mysteries: 0 },
    matchId: 'match-unique-01',
  });

  // Fill every edge except the very last bottom-right edge h:9:8
  const lastEdge = makeDotsEdgeKey('h', 9, 8);
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      const k = makeDotsEdgeKey('h', r, c);
      if (k !== lastEdge) state.edges[k] = 1;
    }
  }
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 10; c++) {
      state.edges[makeDotsEdgeKey('v', r, c)] = 2;
    }
  }

  // Mark all 80 other squares as owned (45 for P1, 35 for P2)
  let count = 0;
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (r === 8 && c === 8) continue;
      const owner = count < 45 ? 1 : 2;
      state.cells[r][c].owner = owner;
      state.cells[r][c].awardedPoints = 1;
      state.players[owner].score += 1;
      state.players[owner].squaresCount += 1;
      count++;
    }
  }
  state.capturedSquares = 80;

  const finalRes = applyDotsEdgeMove(state, lastEdge);
  assert.equal(finalRes.valid, true);
  assert.equal(finalRes.finishedNow, true);
  assert.equal(finalRes.state.status, 'finished');
  assert.equal(finalRes.state.capturedSquares, 81);
  assert.equal(finalRes.state.winner, 1);
  assert.equal(finalRes.state.players[1].score, 46);
  assert.equal(finalRes.state.players[2].score, 35);

  const recs = buildRankingRecordsFromMatch(finalRes.state);
  assert.equal(recs.length, 2);
  assert.equal(recs[0].result, 'campeao');
  assert.equal(recs[1].result, 'vice-campeao');

  // Merging twice MUST NOT create duplicates
  const mergedOnce = mergeDotsRankingRecords([], recs);
  const mergedTwice = mergeDotsRankingRecords(mergedOnce, recs);
  assert.equal(mergedTwice.length, 2);

  // Filters work cleanly
  assert.equal(filterDotsRanking(mergedTwice, 'champions').length, 1);
  assert.equal(filterDotsRanking(mergedTwice, 'boardSize', '10×10').length, 2);
  assert.equal(filterDotsRanking(mergedTwice, 'boardSize', '12×12').length, 0);
});
