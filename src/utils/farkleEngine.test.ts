import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyDiceRoll,
  applyFinishMatch,
  calculateCombinationPoints,
  canStartMatch,
  createNewMatchState,
  detectAvailableCombinations,
  FARKLE_DICE_COUNT,
  FARKLE_ROLL_DURATION_MS,
  FarkleDieState,
  FarkleFaceValue,
  FarklePlayerProfile,
  getFarkleRankingSummary,
  isSixOnesPenalty,
  isStraightOneToSix,
  validateDiceSelection,
} from './farkleEngine';

function makePlayers(count = 2): FarklePlayerProfile[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: `p-${idx + 1}`,
    name: `Jogador ${idx + 1}`,
    nickname: idx === 0 ? 'J1' : '',
    avatarUrl: null,
    color: idx % 2 === 0 ? '#0D6E52' : '#B45309',
    orderIndex: idx,
    totalScore: 0,
    roundsPlayed: 0,
    createdAt: '2026-11-27T08:00:00.000Z',
  }));
}

function makeDice(values: readonly FarkleFaceValue[], lockedIndices: number[] = []): FarkleDieState[] {
  const lockedSet = new Set(lockedIndices);
  return values.map((value, index) => ({
    index,
    value,
    locked: lockedSet.has(index),
    scoredInRoll: lockedSet.has(index) ? 1 : null,
  }));
}

test('Farkle constants and scoring formula match exact spec (face * count for 2..6 equal dice)', () => {
  assert.equal(FARKLE_DICE_COUNT, 6);
  assert.equal(FARKLE_ROLL_DURATION_MS, 8000);

  for (let face = 1 as FarkleFaceValue; face <= 6; face = (face + 1) as FarkleFaceValue) {
    assert.equal(calculateCombinationPoints(face, 1), 0);
    for (let count = 2; count <= 6; count++) {
      assert.equal(calculateCombinationPoints(face, count), face * count);
    }
  }

  assert.equal(calculateCombinationPoints(2, 2), 4);
  assert.equal(calculateCombinationPoints(3, 3), 9);
  assert.equal(calculateCombinationPoints(4, 4), 16);
  assert.equal(calculateCombinationPoints(5, 5), 25);
  assert.equal(calculateCombinationPoints(6, 6), 36);
});

test('detectAvailableCombinations and special predicates identify all combination patterns across 6 dice', () => {
  // 1. Straight 1-6 (any order) -> special score-swap rule, zero standard combinations
  const straightDice = makeDice([6, 2, 4, 1, 5, 3]);
  assert.equal(isStraightOneToSix(straightDice), true);
  assert.deepEqual(detectAvailableCombinations(straightDice), []);

  // 2. One pair: two 2s -> 4 pts
  const onePair = detectAvailableCombinations(makeDice([2, 2, 1, 3, 4, 5]));
  assert.equal(onePair.length, 1);
  assert.equal(onePair[0].faceValue, 2);
  assert.equal(onePair[0].count, 2);
  assert.equal(onePair[0].points, 4);

  // 3. Three pairs: two 2s, two 4s, two 6s
  const threePairs = detectAvailableCombinations(makeDice([2, 6, 4, 2, 6, 4]));
  assert.equal(threePairs.length, 3);
  assert.deepEqual(
    threePairs.map((c) => ({ f: c.faceValue, c: c.count, p: c.points })),
    [
      { f: 6, c: 2, p: 12 },
      { f: 4, c: 2, p: 8 },
      { f: 2, c: 2, p: 4 },
    ]
  );

  // 4. Full house: three 5s (15 pts) + two 3s (6 pts) + one 1 (ignored)
  const fullHouse = detectAvailableCombinations(makeDice([5, 3, 5, 1, 3, 5]));
  assert.equal(fullHouse.length, 2);
  assert.equal(fullHouse[0].points, 15);
  assert.equal(fullHouse[1].points, 6);

  // 5. Six 6s -> 36 pts
  const sixSixes = detectAvailableCombinations(makeDice([6, 6, 6, 6, 6, 6]));
  assert.equal(sixSixes.length, 1);
  assert.equal(sixSixes[0].points, 36);

  // 6. Six 1s -> special total-wipe penalty, zero combinations
  const sixOnesDice = makeDice([1, 1, 1, 1, 1, 1]);
  assert.equal(isSixOnesPenalty(sixOnesDice), true);
  assert.equal(isStraightOneToSix(sixOnesDice), false);
  assert.deepEqual(detectAvailableCombinations(sixOnesDice), []);
});

test('validateDiceSelection prevents duplicate dice, locked dice, and single isolated dice', () => {
  const dice = makeDice([3, 3, 3, 5, 5, 2], [0]);
  assert.equal(validateDiceSelection(dice, [0, 1]).valid, false);
  assert.equal(validateDiceSelection(dice, [1, 1]).valid, false);
  assert.equal(validateDiceSelection(dice, [1, 2, 5]).valid, false);
  assert.equal(validateDiceSelection(dice, [3]).valid, false);

  const validMulti = validateDiceSelection(dice, [1, 2, 3, 4]);
  assert.equal(validMulti.valid, true);
  assert.equal(validMulti.totalPoints, 16);
  assert.equal(validMulti.combinations.length, 2);
});

test('Auto-selection and auto-end-turn consolidate all combinations immediately without reshuffling dice', () => {
  const players = makePlayers(2);
  let match = createNewMatchState({ id: 'm-auto', players, roundLimit: 1 });

  // Jogador 1 rolls [4, 4, 4, 2, 2, 6] -> auto-selects three 4s (12) + two 2s (4) = 16 pts
  const r1 = applyDiceRoll(match, [4, 4, 4, 2, 2, 6]);
  assert.equal(r1.triggeredSixOnesPenalty, false);
  assert.equal(r1.triggeredStraightSwap, false);
  assert.equal(r1.pointsEarned, 16);
  assert.equal(r1.selectedCombinations.length, 2);

  match = r1.nextState;
  assert.equal(match.players[0].score, 16);
  assert.equal(match.players[0].roundsPlayed, 1);
  assert.equal(match.currentPlayerIndex, 1); // auto-passed to Jogador 2
  assert.equal(match.turnPhase, 'ready_to_roll');
  // Dice stay displayed as rolled without reshuffling!
  assert.deepEqual(match.dice.map((d) => d.value), [4, 4, 4, 2, 2, 6]);
  assert.deepEqual(match.lastAutoSelectedIndices, [0, 1, 2, 3, 4]);
  assert.equal(match.status, 'active');

  // Jogador 2 rolls [5, 5, 5, 5, 1, 3] -> auto-selects four 5s (20 pts) -> roundLimit 1 finishes match!
  const r2 = applyDiceRoll(match, [5, 5, 5, 5, 1, 3]);
  match = r2.nextState;
  assert.equal(match.status, 'finished');
  assert.equal(match.players[1].score, 20);
  assert.equal(match.players[1].roundsPlayed, 1);

  const summary = getFarkleRankingSummary(match.players);
  assert.equal(summary.isTie, false);
  assert.equal(summary.winners[0].id, 'p-2');
  assert.equal(summary.topScore, 20);
});

test('Six-ones penalty zeroes the active player TOTAL accumulated score and immediately passes turn', () => {
  const players = makePlayers(2);
  let match = createNewMatchState({ id: 'm-wipe', players, roundLimit: 5 });

  // Round 1: Jogador 1 scores 36 pts (six 6s), Jogador 2 scores 12 pts (two 6s)
  match = applyDiceRoll(match, [6, 6, 6, 6, 6, 6]).nextState;
  assert.equal(match.players[0].score, 36);
  match = applyDiceRoll(match, [6, 6, 1, 2, 3, 4]).nextState;
  assert.equal(match.players[1].score, 12);

  // Round 2: Jogador 1 rolls six 1s -> TOTAL score (36) is WIPED to 0! Jogador 2 stays 12!
  const wipeRoll = applyDiceRoll(match, [1, 1, 1, 1, 1, 1]);
  assert.equal(wipeRoll.triggeredSixOnesPenalty, true);
  assert.equal(wipeRoll.triggeredStraightSwap, false);
  assert.equal(wipeRoll.nextState.players[0].score, 0);
  assert.equal(wipeRoll.nextState.players[1].score, 12);
  assert.equal(wipeRoll.nextState.players[0].roundsPlayed, 2);
  assert.equal(wipeRoll.nextState.currentPlayerIndex, 1);
  assert.equal(wipeRoll.nextState.lastEventType, 'six_ones');
  assert.equal(wipeRoll.nextState.rollHistory[0].isSixOnesPenalty, true);
  assert.equal(wipeRoll.nextState.rollHistory[0].previousTotalScore, 36);
});

test('Straight 1,2,3,4,5,6 (in any order) swaps total scores between the two players', () => {
  const players = makePlayers(2);
  let match = createNewMatchState({ id: 'm-swap', players, roundLimit: 5 });

  // Round 1: Jogador 1 scores 10 pts (two 5s), Jogador 2 scores 36 pts (six 6s)
  match = applyDiceRoll(match, [5, 5, 1, 2, 3, 4]).nextState;
  match = applyDiceRoll(match, [6, 6, 6, 6, 6, 6]).nextState;
  assert.equal(match.players[0].score, 10);
  assert.equal(match.players[1].score, 36);

  // Round 2: Jogador 1 rolls [6, 2, 4, 1, 5, 3] (all 1..6) -> scores swap: Jogador 1 gets 36, Jogador 2 gets 10!
  const swapRoll = applyDiceRoll(match, [6, 2, 4, 1, 5, 3]);
  assert.equal(swapRoll.triggeredStraightSwap, true);
  assert.equal(swapRoll.triggeredSixOnesPenalty, false);
  assert.deepEqual(swapRoll.swappedPlayerNames, ['Jogador 1', 'Jogador 2']);

  match = swapRoll.nextState;
  assert.equal(match.players[0].score, 36);
  assert.equal(match.players[1].score, 10);
  assert.equal(match.players[0].roundsPlayed, 2);
  assert.equal(match.currentPlayerIndex, 1);
  assert.equal(match.lastEventType, 'straight_swap');
  assert.equal(match.rollHistory[0].isStraightSwap, true);
  assert.deepEqual(match.dice.map((d) => d.value), [6, 2, 4, 1, 5, 3]);
});

test('Minimum 2 players rule, tie detection, and free-play manual finish', () => {
  assert.equal(canStartMatch(makePlayers(1)).ok, false);
  assert.equal(canStartMatch(makePlayers(2)).ok, true);

  let match = createNewMatchState({
    id: 'm-free',
    players: makePlayers(2),
    roundLimit: null,
  });

  // Both players score 10 points automatically
  match = applyDiceRoll(match, [2, 2, 2, 2, 2, 3]).nextState;
  match = applyDiceRoll(match, [5, 5, 1, 2, 3, 4]).nextState;

  match = applyFinishMatch(match);
  assert.equal(match.status, 'finished');
  assert.equal(match.players[0].score, 10);
  assert.equal(match.players[1].score, 10);

  const summary = getFarkleRankingSummary(match.players);
  assert.equal(summary.isTie, true);
  assert.equal(summary.winners.length, 2);
  assert.equal(summary.topScore, 10);
});
