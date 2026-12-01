import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPizzaSliceRing,
  computeCardShuffleFrame,
  computeLotteryGlobeFrame,
  computePizzaWheelFrame,
  computeRocketLaunchFrame,
  computeSlotMachineFrame,
  computeSpinningTopFrame,
  computeTvBoardFrame,
  getRouletteModelById,
  interpolateCardRoll,
  isValidRouletteModelId,
  PIZZA_SLICE_COUNT,
  ROULETTE_MODELS,
} from './rouletteModels';

test('ROULETTE_MODELS exposes all 8 unique draw models with complete labels', () => {
  assert.equal(ROULETTE_MODELS.length, 8);
  const ids = new Set(ROULETTE_MODELS.map((m) => m.id));
  assert.equal(ids.size, 8);

  const required = [
    'classica',
    'peao',
    'cartas',
    'pizza',
    'foguete',
    'globo',
    'caca-niquel',
    'painel-tv',
  ];
  for (const id of required) {
    assert.ok(isValidRouletteModelId(id), `Expected model ${id} to be valid`);
    const model = getRouletteModelById(id);
    assert.equal(model.id, id);
    assert.ok(model.name.length > 0);
    assert.ok(model.shortLabel.length > 0);
    assert.ok(model.actionLabel.includes('8s'));
    assert.ok(model.hubLabel.length > 0);
  }

  // Fallback to classica for unknown IDs
  assert.equal(getRouletteModelById('inexistente').id, 'classica');
  assert.equal(getRouletteModelById(undefined).id, 'classica');
});

test('interpolateCardRoll stays in 1..60 and lands strictly on target at t=1', () => {
  for (const target of [1, 17, 30, 31, 45, 60]) {
    for (let step = 0; step <= 20; step++) {
      const t = step / 20;
      const val = interpolateCardRoll(target, t, 60);
      assert.ok(val >= 1 && val <= 60, `Out of range: ${val}`);
    }
    assert.equal(interpolateCardRoll(target, 1, 60), target);
  }
});

test('all 7 animated model engines land strictly on drawnPair [a, b] at t=1', () => {
  const samplePairs: Array<[number, number]> = [
    [1, 60],
    [14, 42],
    [29, 31],
    [5, 55],
  ];

  for (const pair of samplePairs) {
    const topEnd = computeSpinningTopFrame(pair, 1);
    assert.deepEqual(topEnd.displayPair, pair);
    assert.equal(topEnd.lockedFirst, true);
    assert.equal(topEnd.lockedSecond, true);
    assert.equal(topEnd.wobbleDeg, 0);

    const cardsEnd = computeCardShuffleFrame(pair, 1);
    assert.deepEqual(cardsEnd.displayPair, pair);
    assert.equal(cardsEnd.revealed, true);
    const winningCards = cardsEnd.cards.filter((c) => c.isWinner);
    assert.equal(winningCards.length, 2);
    assert.deepEqual(
      winningCards.map((c) => c.faceValue),
      pair
    );
    assert.ok(winningCards.every((c) => c.flipped));

    const pizzaEnd = computePizzaWheelFrame(pair, 1);
    assert.deepEqual(pizzaEnd.displayPair, pair);
    assert.equal(pizzaEnd.sliceNumbersOuter.length, PIZZA_SLICE_COUNT);
    assert.equal(pizzaEnd.sliceNumbersOuter[0], pair[0]);
    assert.equal(pizzaEnd.sliceNumbersInner[0], pair[1]);
    assert.equal(pizzaEnd.outerWheelDeg % 360, 0);
    assert.equal(Math.abs(pizzaEnd.innerWheelDeg % 360), 0);
    assert.equal(pizzaEnd.flapperTiltDeg, 0);

    const rocketEnd = computeRocketLaunchFrame(pair, 1);
    assert.deepEqual(rocketEnd.displayPair, pair);
    assert.equal(rocketEnd.rocket1Y, 1);
    assert.equal(rocketEnd.rocket2Y, 1);
    assert.equal(rocketEnd.dockedFirst, true);
    assert.equal(rocketEnd.dockedSecond, true);

    const globeEnd = computeLotteryGlobeFrame(pair, 1);
    assert.deepEqual(globeEnd.displayPair, pair);
    assert.equal(globeEnd.releasedFirst, true);
    assert.equal(globeEnd.releasedSecond, true);

    const slotEnd = computeSlotMachineFrame(pair, 1);
    assert.deepEqual(slotEnd.displayPair, pair);
    assert.equal(slotEnd.reel1.current, pair[0]);
    assert.equal(slotEnd.reel2.current, pair[1]);
    assert.equal(slotEnd.reel1.locked, true);
    assert.equal(slotEnd.reel2.locked, true);

    const boardEnd = computeTvBoardFrame(pair, 1);
    assert.deepEqual(boardEnd.displayPair, pair);
    assert.equal(boardEnd.activeCell1, pair[0]);
    assert.equal(boardEnd.activeCell2, pair[1]);
    assert.equal(boardEnd.lockedFirst, true);
    assert.equal(boardEnd.lockedSecond, true);
  }
});

test('pizza slice ring always starts with target and contains valid 1..60 numbers', () => {
  const ring = buildPizzaSliceRing(27);
  assert.equal(ring.length, PIZZA_SLICE_COUNT);
  assert.equal(ring[0], 27);
  for (const num of ring) {
    assert.ok(num >= 1 && num <= 60);
  }
});

test('mid-spin staggered locks fire before t=1 on sequential models', () => {
  const pair: [number, number] = [12, 48];
  const slotMid = computeSlotMachineFrame(pair, 0.78);
  assert.equal(slotMid.reel1.locked, true);
  assert.equal(slotMid.reel1.current, 12);
  assert.equal(slotMid.reel2.locked, false);

  const rocketMid = computeRocketLaunchFrame(pair, 0.88);
  assert.equal(rocketMid.dockedFirst, true);
  assert.equal(rocketMid.displayPair[0], 12);
  assert.equal(rocketMid.dockedSecond, false);

  const boardMid = computeTvBoardFrame(pair, 0.82);
  assert.equal(boardMid.lockedFirst, true);
  assert.equal(boardMid.activeCell1, 12);
  assert.equal(boardMid.lockedSecond, false);
});
