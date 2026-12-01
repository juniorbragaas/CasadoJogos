import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWordBellyColorPlan,
  chooseFallingLetterChar,
  computePlayerAccuracy,
  createMatchRuleState,
  DISTRACTOR_BELLY_PALETTE,
  evaluateGroundHit,
  evaluateLetterCapture,
  formatCountdownClock,
  generateDynamicMatchProfile,
  getMatchScoreBreakdown,
  getNextExpectedLetter,
  LETTER_RESCUE_AVATARS,
  LETTER_RESCUE_DURATION_SEC,
  LetterRescuePlayer,
  LetterRescueWord,
  normalizeLetterChar,
  pickNextSessionWord,
  pickRandomAnimalHeadId,
  sanitizeRescueWord,
  sortLetterRescueRanking,
  stepMatchTimer,
} from './letterRescueEngine';

function makeSeededRng(seed = 42): () => number {
  let s = seed >>> 0;
  return () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

test('1. Enforces strict sequential capture on words with repeated letters (ABACAXI and BANANA)', () => {
  const abacaxi = createMatchRuleState('ABACAXI');
  assert.equal(getNextExpectedLetter(abacaxi), 'A');

  // Cannot skip ahead to B, C, X, or I before position 0 ('A')
  const skipB = evaluateLetterCapture(abacaxi, 'B', 2);
  assert.equal(skipB.accepted, false);
  assert.equal(abacaxi.capturedIndex, 0);
  assert.equal(abacaxi.wrongCaptures, 1);
  assert.equal(abacaxi.score, 0); // Never negative!

  // Position 0: A
  assert.equal(evaluateLetterCapture(abacaxi, 'A', 3).accepted, true);
  assert.equal(abacaxi.capturedIndex, 1);
  assert.equal(getNextExpectedLetter(abacaxi), 'B');

  // Capturing another A while B is expected must fail (cannot jump to index 2!)
  const earlySecondA = evaluateLetterCapture(abacaxi, 'A', 4);
  assert.equal(earlySecondA.accepted, false);
  assert.equal(abacaxi.capturedIndex, 1);
  assert.equal(abacaxi.score, 50); // 100 - 50

  // Complete remaining sequence: B -> A -> C -> A -> X -> I
  for (const ch of ['B', 'A', 'C', 'A', 'X']) {
    const res = evaluateLetterCapture(abacaxi, ch, 12);
    assert.equal(res.accepted, true);
    assert.equal(res.completedWord, false);
  }
  assert.equal(getNextExpectedLetter(abacaxi), 'I');

  // Final letter captured under 20s -> +100 +500 completion +300 speed bonus
  const win = evaluateLetterCapture(abacaxi, 'I', 15);
  assert.equal(win.accepted, true);
  assert.equal(win.completedWord, true);
  assert.equal(win.completionBonus, 500);
  assert.equal(win.speedBonus, 300);
  assert.equal(abacaxi.status, 'won');
  // 7*100 - 50 (one wrong after first A) + 500 + 300 = 1450
  assert.equal(abacaxi.score, 1450);

  // BANANA (3 A's and 2 N's)
  const banana = createMatchRuleState('BANANA');
  for (const [idx, ch] of ['B', 'A', 'N', 'A', 'N', 'A'].entries()) {
    assert.equal(getNextExpectedLetter(banana), ch);
    const res = evaluateLetterCapture(banana, ch, 25);
    assert.equal(res.accepted, true);
    assert.equal(res.completedWord, idx === 5);
  }
  assert.equal(banana.status, 'won');
  // 25s falls in 20..30s speed tier (+200)
  assert.equal(banana.speedBonus, 200);
  assert.equal(banana.score, 600 + 500 + 200);
});

test('2. Handles Portuguese accented words consistently (MAÇÃ, LEÃO, RELÓGIO, LÁPIS)', () => {
  assert.equal(normalizeLetterChar('Á'), 'A');
  assert.equal(normalizeLetterChar('Ã'), 'A');
  assert.equal(normalizeLetterChar('Ç'), 'C');
  assert.equal(normalizeLetterChar('Ó'), 'O');
  assert.equal(normalizeLetterChar('É'), 'E');

  const maca = createMatchRuleState('MAÇÃ');
  assert.deepEqual(maca.displayChars, ['M', 'A', 'Ç', 'Ã']);
  assert.deepEqual(maca.expectedChars, ['M', 'A', 'C', 'A']);

  // Capturing plain A-Z letters rescues accented slots while display stays MAÇÃ
  assert.equal(evaluateLetterCapture(maca, 'M', 32).accepted, true);
  assert.equal(evaluateLetterCapture(maca, 'A', 33).accepted, true);
  assert.equal(evaluateLetterCapture(maca, 'C', 34).accepted, true);
  const final = evaluateLetterCapture(maca, 'A', 35);
  assert.equal(final.accepted, true);
  assert.equal(final.completedWord, true);
  assert.equal(final.speedBonus, 100); // 30..40s tier
  assert.equal(maca.wordDisplay, 'MAÇÃ');

  // Single-word validation rejects phrases, spaces, and digits
  assert.equal(sanitizeRescueWord('relógio').valid, true);
  assert.equal(sanitizeRescueWord('relógio').word, 'RELÓGIO');
  assert.equal(sanitizeRescueWord('gato preto').valid, false);
  assert.equal(sanitizeRescueWord('carro123').valid, false);
  assert.equal(sanitizeRescueWord('A').valid, false);
});

test('3. Ground collision penalizes expected letters (-100) more than distractors (-20) and never goes negative', () => {
  const state = createMatchRuleState('CARRO');
  assert.equal(evaluateLetterCapture(state, 'C', 4).accepted, true); // 100 pts, next is A
  assert.equal(evaluateLetterCapture(state, 'A', 6).accepted, true); // 200 pts, next is R

  // Distractor 'Z' hits ground -> -20
  const dropWrong = evaluateGroundHit(state, 'Z');
  assert.equal(dropWrong.wasExpectedLetter, false);
  assert.equal(dropWrong.pointsDelta, -20);
  assert.equal(state.score, 180);
  assert.equal(state.lostLetters, 1);

  // Expected letter 'R' hits ground -> -100
  const dropExpected = evaluateGroundHit(state, 'R');
  assert.equal(dropExpected.wasExpectedLetter, true);
  assert.equal(dropExpected.pointsDelta, -100);
  assert.equal(state.score, 80);
  assert.equal(state.lostLetters, 2);
  assert.equal(state.status, 'playing'); // Mission continues

  // Another expected drop clamps cleanly to 0
  evaluateGroundHit(state, 'R');
  assert.equal(state.score, 0);

  const breakdown = getMatchScoreBreakdown(state);
  assert.equal(breakdown.baseCapturePoints, 200);
  assert.equal(breakdown.lostCorrectPenalties, 200);
  assert.equal(breakdown.lostWrongPenalties, 20);
  assert.equal(breakdown.finalScore, 0);
});

test('4. 40-second countdown ends match immediately at zero', () => {
  const state = createMatchRuleState('GATO');
  assert.equal(state.remainingSec, LETTER_RESCUE_DURATION_SEC);
  assert.equal(formatCountdownClock(40), '00:40');
  assert.equal(formatCountdownClock(9.2), '00:10');
  assert.equal(formatCountdownClock(0), '00:00');

  // Tick 39.95 seconds
  for (let i = 0; i < 799; i++) {
    const res = stepMatchTimer(state, 0.05);
    assert.equal(res.timedOutNow, false);
  }
  assert.equal(state.status, 'playing');

  // Final tick hits 0 -> immediate defeat
  const end = stepMatchTimer(state, 0.05);
  assert.equal(end.timedOutNow, true);
  assert.equal(state.status, 'lost');
  assert.equal(state.remainingSec, 0);

  // Captures after timeout are ignored
  const lateCapture = evaluateLetterCapture(state, 'G', 40);
  assert.equal(lateCapture.accepted, false);
});

test('5. Session word draw never repeats words in the theme until all words are exhausted', () => {
  const rng = makeSeededRng(777);
  const words: LetterRescueWord[] = [
    { id: 1, themeId: 1, word: 'GATO', createdAt: '' },
    { id: 2, themeId: 1, word: 'LEÃO', createdAt: '' },
    { id: 3, themeId: 1, word: 'TIGRE', createdAt: '' },
    { id: 4, themeId: 1, word: 'ZEBRA', createdAt: '' },
  ];
  const used = new Set<number>();
  const drawnIds: number[] = [];

  for (let i = 0; i < 4; i++) {
    const pick = pickNextSessionWord(words, used, rng);
    assert.ok(pick);
    assert.equal(pick.resetUsedPool, false);
    assert.equal(used.has(pick.word.id), false);
    used.add(pick.word.id);
    drawnIds.push(pick.word.id);
  }
  assert.equal(new Set(drawnIds).size, 4);

  // 5th draw cycles cleanly
  const cycled = pickNextSessionWord(words, used, rng);
  assert.ok(cycled);
  assert.equal(cycled.resetUsedPool, true);
});

test('6. Dynamic difficulty profile varies weather/speed without levels, and ranking sorts all 4 modes accurately', () => {
  const rng = makeSeededRng(99);
  const profiles = Array.from({ length: 12 }, () =>
    generateDynamicMatchProfile(rng)
  );
  const weathers = new Set(profiles.map((p) => p.weatherLabel));
  assert.ok(weathers.size >= 2);
  for (const p of profiles) {
    assert.ok(p.fallSpeedMax > p.fallSpeedMin);
    assert.ok(p.maxConcurrentLetters >= 7 && p.maxConcurrentLetters <= 11);
    assert.ok(p.cloudCount >= 3);
  }

  // Falling letter spawner includes both expected letter and distractors
  const state = createMatchRuleState('BANANA');
  const sample = Array.from({ length: 40 }, () =>
    chooseFallingLetterChar(state, [], 0.4, rng)
  );
  assert.ok(sample.includes('B'));
  assert.ok(sample.some((ch) => ch !== 'B'));

  const players: LetterRescuePlayer[] = [
    {
      id: 1,
      name: 'Ana',
      nickname: 'Aninha',
      avatarId: 'leao',
      totalScore: 2400,
      matchesPlayed: 4,
      wordsCompleted: 3,
      totalCorrect: 18,
      totalErrors: 2, // 90%
      bestTimeSec: 18.4,
      createdAt: '',
    },
    {
      id: 2,
      name: 'Bruno',
      nickname: 'Bru',
      avatarId: 'raposa',
      totalScore: 3200,
      matchesPlayed: 5,
      wordsCompleted: 4,
      totalCorrect: 20,
      totalErrors: 20, // 50%
      bestTimeSec: 14.1,
      createdAt: '',
    },
    {
      id: 3,
      name: 'Clara',
      nickname: 'Cla',
      avatarId: 'panda',
      totalScore: 1800,
      matchesPlayed: 2,
      wordsCompleted: 2,
      totalCorrect: 12,
      totalErrors: 0, // 100%
      bestTimeSec: 22.0,
      createdAt: '',
    },
  ];

  assert.equal(computePlayerAccuracy(players[0]), 90);
  assert.equal(computePlayerAccuracy(players[2]), 100);
  assert.deepEqual(
    sortLetterRescueRanking(players, 'score').map((p) => p.name),
    ['Bruno', 'Ana', 'Clara']
  );
  assert.deepEqual(
    sortLetterRescueRanking(players, 'words').map((p) => p.name),
    ['Bruno', 'Ana', 'Clara']
  );
  assert.deepEqual(
    sortLetterRescueRanking(players, 'bestTime').map((p) => p.name),
    ['Bruno', 'Ana', 'Clara']
  );
  assert.deepEqual(
    sortLetterRescueRanking(players, 'accuracy').map((p) => p.name),
    ['Clara', 'Ana', 'Bruno']
  );
});

test('7. Word belly color plan matches rescued characters 1:1, handles accents/repeats, and picks valid random animal heads', () => {
  const plan = buildWordBellyColorPlan('MAÇÃ');
  assert.equal(plan.slotColors.length, 4);

  // Repeated A/Ã share exact same belly color and match falling 'A'
  assert.equal(plan.slotColors[1].fill, plan.slotColors[3].fill);
  assert.equal(plan.getBellyColorForChar('M').fill, plan.slotColors[0].fill);
  assert.equal(plan.getBellyColorForChar('A').fill, plan.slotColors[1].fill);
  assert.equal(plan.getBellyColorForChar('C').fill, plan.slotColors[2].fill);
  assert.equal(plan.getBellyColorForChar('Ç').fill, plan.slotColors[2].fill);
  assert.equal(plan.getBellyColorForChar('Ã').fill, plan.slotColors[3].fill);

  // Distinct letters in the chosen word get distinct belly colors
  const distinctFills = new Set([
    plan.slotColors[0].fill,
    plan.slotColors[1].fill,
    plan.slotColors[2].fill,
  ]);
  assert.equal(distinctFills.size, 3);

  // Distractor letters (not in MAÇÃ) receive neutral distractor belly colors
  const distractorFills = new Set(DISTRACTOR_BELLY_PALETTE.map((c) => c.fill));
  assert.equal(distractorFills.has(plan.getBellyColorForChar('Z').fill), true);
  assert.equal(distractorFills.has(plan.getBellyColorForChar('K').fill), true);

  // Random animal heads always return one of the 12 valid avatars
  const validIds = new Set(LETTER_RESCUE_AVATARS.map((a) => a.id));
  const rng = makeSeededRng(1234);
  const seen = new Set<string>();
  for (let i = 0; i < 60; i++) {
    const id = pickRandomAnimalHeadId(rng);
    assert.equal(validIds.has(id), true);
    seen.add(id);
  }
  assert.ok(seen.size >= 8);
});
