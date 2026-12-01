import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createMarineRescueState,
  fireMarineShot,
  formatMarinePlayTime,
  getBossBallCount,
  getBossMaxHp,
  getBossRedBallRadius,
  getCrosshairRadius,
  getLevelDifficulty,
  getLevelForScore,
  MARINE_BOSS_BASE_BALLS,
  MARINE_BOSS_BASE_HP,
  MARINE_BOSS_MAX_ZOOM,
  MARINE_GOAL_SCORE,
  MARINE_INITIAL_LIVES,
  MARINE_MAX_BUBBLES,
  MARINE_REDUCED_SHOTS,
  selectBossInfo,
  sortMarineRankingEntries,
  spawnMarineBubble,
  stepMarineRescueState,
} from './marineRescueEngine.ts';

function makeSeededRandom(seed = 12345): () => number {
  let s = seed >>> 0;
  return () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

test('1 & 3. Never allows more than 8 simultaneous bubbles and spawns all 3 sizes', () => {
  const rng = makeSeededRandom(42);
  const state = createMarineRescueState({
    arenaWidth: 900,
    arenaHeight: 600,
    characterId: 'mergulhador',
    weaponId: 'water',
  });

  const seenSizes = new Set<string>();
  for (let i = 0; i < 30; i++) {
    const spawned = spawnMarineBubble(state, rng);
    if (spawned) seenSizes.add(spawned.size);
    assert.ok(
      state.bubbles.length <= MARINE_MAX_BUBBLES,
      `Expected <= 8 bubbles, got ${state.bubbles.length}`
    );
  }
  assert.equal(state.bubbles.length, 8);
  // Trying to spawn a 9th bubble must return null
  assert.equal(spawnMarineBubble(state, rng), null);

  // Across a larger sample with resets, all 3 sizes must appear
  for (let round = 0; round < 5; round++) {
    state.bubbles = [];
    for (let i = 0; i < 8; i++) {
      const b = spawnMarineBubble(state, rng);
      if (b) seenSizes.add(b.size);
    }
  }
  assert.ok(seenSizes.has('small'));
  assert.ok(seenSizes.has('medium'));
  assert.ok(seenSizes.has('large'));
});

test('2. Bubbles rise continuously upward toward the sea surface with natural sway', () => {
  const rng = makeSeededRandom(9);
  const state = createMarineRescueState({
    arenaWidth: 800,
    arenaHeight: 600,
    characterId: 'golfinho',
    weaponId: 'arrow',
  });
  const bubble = spawnMarineBubble(state, rng, {
    kind: 'animal',
    size: 'medium',
    x: 400,
    y: 480,
  });
  assert.ok(bubble);
  const initialY = bubble.y;

  stepMarineRescueState(state, 0.05, rng);
  const afterStep1 = state.bubbles[0].y;
  stepMarineRescueState(state, 0.05, rng);
  const afterStep2 = state.bubbles[0].y;

  assert.ok(afterStep1 < initialY);
  assert.ok(afterStep2 < afterStep1);
});

test('4, 5 & 12. Animal bubbles cause immediate 1-life defeat at surface, while surprise (?) bubbles do NOT', () => {
  const rng = makeSeededRandom(77);
  const state = createMarineRescueState({
    arenaWidth: 800,
    arenaHeight: 600,
    characterId: 'tartaruga',
    weaponId: 'water',
  });
  assert.equal(state.lives, MARINE_INITIAL_LIVES);

  // Place a surprise (?) bubble right at the surface
  spawnMarineBubble(state, rng, {
    kind: 'surprise',
    size: 'medium',
    x: 220,
    y: state.surfaceY + 34,
  });
  const surpriseStep = stepMarineRescueState(state, 0.1, rng);
  assert.equal(surpriseStep.lostNow, false);
  assert.equal(surpriseStep.surpriseExpiredAtSurface, true);
  assert.equal(state.status, 'playing');
  assert.equal(state.lives, 1);

  // Now place an animal bubble right at the surface
  spawnMarineBubble(state, rng, {
    kind: 'animal',
    size: 'medium',
    species: 'tartaruga',
    x: 420,
    y: state.surfaceY + 34,
  });
  const animalStep = stepMarineRescueState(state, 0.1, rng);
  assert.equal(animalStep.lostNow, true);
  assert.equal(state.status, 'lost');
  assert.equal(state.lives, 0);
  assert.equal(state.animalsLost, 1);
  assert.equal(state.banner?.text, 'ANIMAL NÃO RESGATADO!');

  // Subsequent shots must be blocked after defeat
  const blockedShot = fireMarineShot(state, 420, 300, rng);
  assert.equal(blockedShot.fired, false);
});

test('6, 7 & 8. Surprise positive enlarges crosshair; negative reduces crosshair for EXACTLY 2 shots then returns to normal', () => {
  const rng = makeSeededRandom(101);
  const state = createMarineRescueState({
    arenaWidth: 800,
    arenaHeight: 600,
    characterId: 'polvo',
    weaponId: 'arrow',
  });
  const normalRadius = getCrosshairRadius(state.baseCrosshairRadius, 'normal');

  // Positive surprise
  const posBubble = spawnMarineBubble(state, rng, {
    kind: 'surprise',
    size: 'medium',
    x: 300,
    y: 300,
  });
  assert.ok(posBubble);
  const posShot = fireMarineShot(state, 300, 300, rng, 'enlarge');
  assert.equal(posShot.hit, true);
  assert.equal(posShot.pointsAwarded, 100);
  assert.equal(posShot.surpriseOutcome, 'enlarge');
  assert.equal(state.crosshairEffect, 'enlarged');
  assert.ok(
    getCrosshairRadius(state.baseCrosshairRadius, state.crosshairEffect) >
      normalRadius
  );
  assert.equal(state.banner?.text, 'MIRA AMPLIADA!');

  // Negative surprise
  const negBubble = spawnMarineBubble(state, rng, {
    kind: 'surprise',
    size: 'large',
    x: 500,
    y: 320,
  });
  assert.ok(negBubble);
  const negShot = fireMarineShot(state, 500, 320, rng, 'reduce');
  assert.equal(negShot.surpriseOutcome, 'reduce');
  assert.equal(state.crosshairEffect, 'reduced');
  assert.equal(state.effectShotsRemaining, MARINE_REDUCED_SHOTS);
  assert.ok(
    getCrosshairRadius(state.baseCrosshairRadius, state.crosshairEffect) <
      normalRadius
  );
  assert.equal(state.banner?.text, 'MIRA REDUZIDA!');

  // Shot 1 under penalty -> still reduced with 1 shot remaining
  fireMarineShot(state, 100, 100, rng);
  assert.equal(state.crosshairEffect, 'reduced');
  assert.equal(state.effectShotsRemaining, 1);

  // Shot 2 under penalty -> returns automatically to normal
  fireMarineShot(state, 120, 120, rng);
  assert.equal(state.crosshairEffect, 'normal');
  assert.equal(state.effectShotsRemaining, 0);
  assert.equal(
    getCrosshairRadius(state.baseCrosshairRadius, state.crosshairEffect),
    normalRadius
  );
});

test('9, 10, 11 & 13. Scoring by size, single-bubble hit per shot, speed ramp every 1,000 pts, 10,000-pt victory, and clean restart', () => {
  const rng = makeSeededRandom(333);
  const state = createMarineRescueState({
    arenaWidth: 900,
    arenaHeight: 620,
    characterId: 'tubarao',
    weaponId: 'water',
  });

  // Two overlapping bubbles at exact same spot: 1 shot must hit ONLY 1 bubble
  spawnMarineBubble(state, rng, {
    kind: 'animal',
    size: 'small',
    species: 'peixe',
    x: 400,
    y: 350,
  });
  spawnMarineBubble(state, rng, {
    kind: 'animal',
    size: 'large',
    species: 'golfinho',
    x: 400,
    y: 350,
  });
  const firstHit = fireMarineShot(state, 400, 350, rng);
  assert.equal(firstHit.hit, true);
  assert.equal(firstHit.pointsAwarded, 50);
  assert.equal(state.bubbles.length, 1);

  const secondHit = fireMarineShot(state, 400, 350, rng);
  assert.equal(secondHit.hit, true);
  assert.equal(secondHit.pointsAwarded, 200);
  assert.equal(state.bubbles.length, 0);

  spawnMarineBubble(state, rng, {
    kind: 'animal',
    size: 'medium',
    species: 'polvo',
    x: 450,
    y: 350,
  });
  const thirdHit = fireMarineShot(state, 450, 350, rng);
  assert.equal(thirdHit.pointsAwarded, 100);
  assert.equal(state.score, 350);
  assert.equal(state.animalsRescued, 3);

  // Level progression & monotonic speed ramp every 1,000 pts
  assert.equal(getLevelForScore(0), 1);
  assert.equal(getLevelForScore(999), 1);
  assert.equal(getLevelForScore(1000), 2);
  assert.equal(getLevelForScore(9000), 10);
  assert.equal(getLevelForScore(10000), 10);

  for (let lv = 1; lv < 10; lv++) {
    const cur = getLevelDifficulty(lv);
    const next = getLevelDifficulty(lv + 1);
    assert.ok(next.baseRiseSpeedPxPerSec > cur.baseRiseSpeedPxPerSec);
    assert.ok(next.spawnIntervalSec < cur.spawnIntervalSec);
  }

  // Push score to 9,850 and pop a large bubble (+200) -> 10,050 >= 10,000 -> Victory!
  state.score = 9_850;
  state.level = getLevelForScore(state.score);
  spawnMarineBubble(state, rng, {
    kind: 'animal',
    size: 'large',
    species: 'tartaruga',
    x: 350,
    y: 340,
  });
  const winShot = fireMarineShot(state, 350, 340, rng);
  assert.equal(winShot.wonNow, true);
  assert.equal(state.status, 'won');
  assert.ok(state.score >= MARINE_GOAL_SCORE);
  assert.equal(state.bubbles.length, 0);
  assert.ok(state.freedAnimals.length > 0);
  // No new bubbles can spawn after victory
  assert.equal(spawnMarineBubble(state, rng), null);

  // Full clean restart
  const fresh = createMarineRescueState({
    arenaWidth: 900,
    arenaHeight: 620,
    characterId: 'caranguejo',
    weaponId: 'arrow',
  });
  assert.equal(fresh.status, 'playing');
  assert.equal(fresh.score, 0);
  assert.equal(fresh.level, 1);
  assert.equal(fresh.lives, 1);
  assert.equal(fresh.bubbles.length, 0);
  assert.equal(fresh.crosshairEffect, 'normal');
});

test('formatMarinePlayTime formats MM:SS cleanly and sortMarineRankingEntries prioritizes highest score then fastest time', () => {
  assert.equal(formatMarinePlayTime(0), '00:00');
  assert.equal(formatMarinePlayTime(9.9), '00:09');
  assert.equal(formatMarinePlayTime(65), '01:05');
  assert.equal(formatMarinePlayTime(600), '10:00');
  assert.equal(formatMarinePlayTime(-4), '00:00');

  const sorted = sortMarineRankingEntries([
    {
      id: 1,
      playerName: 'Slow Winner',
      characterId: 'mergulhador',
      weaponId: 'water',
      score: 10000,
      durationSec: 180,
      levelReached: 10,
      animalsRescued: 80,
      bubblesPopped: 90,
      outcome: 'won',
      createdAt: '2026-11-27T10:00:00.000Z',
    },
    {
      id: 2,
      playerName: 'Fast Winner',
      characterId: 'polvo',
      weaponId: 'arrow',
      score: 10000,
      durationSec: 120,
      levelReached: 10,
      animalsRescued: 78,
      bubblesPopped: 88,
      outcome: 'won',
      createdAt: '2026-11-27T10:05:00.000Z',
    },
    {
      id: 3,
      playerName: 'Runner Up',
      characterId: 'tubarao',
      weaponId: 'water',
      score: 6500,
      durationSec: 95,
      levelReached: 7,
      animalsRescued: 52,
      bubblesPopped: 60,
      outcome: 'lost',
      createdAt: '2026-11-27T10:10:00.000Z',
    },
  ]);

  assert.deepEqual(
    sorted.map((item) => item.playerName),
    ['Fast Winner', 'Slow Winner', 'Runner Up']
  );
});

test('14. Boss #1 triggers at 1,000 pts as Polvo with 5 HP, keeps generating red balls while alive, and is defeated after 5 direct hits + clearing active balls', () => {
  const rng = makeSeededRandom(515);
  const state = createMarineRescueState({
    arenaWidth: 900,
    arenaHeight: 620,
    characterId: 'mergulhador',
    weaponId: 'water',
    initialScore: 900,
  });

  // Spawn two bubbles: one we will pop to hit 1,000 pts, and one that must freeze during the boss fight
  spawnMarineBubble(state, rng, {
    kind: 'animal',
    size: 'medium', // +100 -> 1,000 pts!
    species: 'peixe',
    x: 360,
    y: 350,
  });
  const frozenBubble = spawnMarineBubble(state, rng, {
    kind: 'animal',
    size: 'large',
    species: 'tartaruga',
    x: 620,
    y: 420,
  });
  assert.ok(frozenBubble);
  const frozenYAtStart = frozenBubble.y;

  const triggerShot = fireMarineShot(state, 360, 350, rng);
  assert.equal(triggerShot.hit, true);
  assert.equal(state.score, 1000);
  assert.ok(triggerShot.bossTriggered);
  assert.ok(state.boss);
  assert.equal(state.boss.bossNumber, 1);
  assert.equal(state.boss.species, 'polvo');
  assert.equal(state.boss.maxHp, MARINE_BOSS_BASE_HP);
  assert.equal(state.boss.maxHp, 5);
  assert.equal(state.boss.hp, 5);
  assert.equal(state.boss.totalBalls, MARINE_BOSS_BASE_BALLS);

  // While boss is active: no new bubbles can spawn AND existing bubble must NOT rise
  assert.equal(spawnMarineBubble(state, rng), null);
  for (let i = 0; i < 40; i++) {
    stepMarineRescueState(state, 0.05, rng);
  }
  assert.equal(state.bubbles.length, 1);
  assert.equal(state.bubbles[0].y, frozenYAtStart);

  // While boss is NOT eliminated (hp > 0), destroying even 6 red balls (> 4) does NOT end the fight —
  // the boss continuously keeps generating red balls!
  let ballsDestroyedWhileAlive = 0;
  for (let tick = 0; tick < 500 && ballsDestroyedWhileAlive < 6; tick++) {
    stepMarineRescueState(state, 0.05, rng);
    if (state.boss && state.boss.redBalls.length > 0) {
      const target = state.boss.redBalls[0];
      assert.ok(
        target.zoomPosition >= 1 && target.zoomPosition <= MARINE_BOSS_MAX_ZOOM
      );
      const res = fireMarineShot(state, target.x, target.y, rng);
      assert.equal(res.hit, true);
      assert.ok(res.hitBossBall);
      assert.equal(res.bossDefeatedNow, false);
      ballsDestroyedWhileAlive += 1;
    }
  }
  assert.equal(ballsDestroyedWhileAlive, 6);
  assert.ok(state.boss !== null);
  assert.equal(state.boss.hp, 5);

  // Now shoot the boss directly 5 times (while also clearing any red balls that appear in front of it)
  let directHits = 0;
  let bossDefeatedFlag = false;
  for (let tick = 0; tick < 400 && state.boss !== null; tick++) {
    stepMarineRescueState(state, 0.05, rng);
    if (!state.boss) break;

    // Clear any approaching red ball first so it never reaches zoom 10 or blocks the boss
    if (state.boss.redBalls.length > 0) {
      const ball = state.boss.redBalls[0];
      const ballRes = fireMarineShot(state, ball.x, ball.y, rng);
      if (ballRes.bossDefeatedNow) {
        bossDefeatedFlag = true;
      }
      continue;
    }

    // Shoot boss body directly once hitCooldown expires
    if (
      state.boss.phase === 'fighting' &&
      state.boss.hp > 0 &&
      state.boss.hitCooldown <= 0
    ) {
      const bodyRes = fireMarineShot(state, state.boss.x, state.boss.y, rng);
      assert.equal(bodyRes.hit, true);
      assert.equal(bodyRes.hitBossBody, true);
      directHits += 1;
      if (bodyRes.bossDefeatedNow) {
        bossDefeatedFlag = true;
      }
    }
  }

  assert.equal(directHits, 5);
  assert.equal(bossDefeatedFlag, true);
  assert.equal(state.boss, null);
  assert.equal(state.bossesDefeated, 1);
  assert.equal(state.status, 'playing');

  // After boss exits, normal bubble rising & spawning must resume
  const yBeforeResume = state.bubbles[0].y;
  stepMarineRescueState(state, 0.1, rng);
  assert.ok(state.bubbles[0].y < yBeforeResume);
});

test('15. Boss required direct hits increase by +1 per boss level (5, 6, 7...) and subsequent bosses are chosen randomly from marine animals', () => {
  assert.equal(getBossMaxHp(1), 5);
  assert.equal(getBossMaxHp(2), 6);
  assert.equal(getBossMaxHp(3), 7);
  assert.equal(getBossMaxHp(5), 9);
  assert.equal(getBossMaxHp(9), 13);

  assert.equal(getBossBallCount(1), 4);
  assert.equal(getBossBallCount(2), 5);
  assert.equal(getBossBallCount(3), 6);
  assert.equal(getBossBallCount(5), 8);
  assert.equal(getBossBallCount(9), 12);

  // Boss 1 is always Octopus ('polvo')
  const rng = makeSeededRandom(909);
  assert.equal(selectBossInfo(1, null, rng).species, 'polvo');

  // Bosses 2..15 pick varied marine animals and avoid immediate repeat
  const seenSpecies = new Set<string>();
  let prev = selectBossInfo(1, null, rng).species;
  for (let b = 2; b <= 15; b++) {
    const next = selectBossInfo(b, prev, rng);
    assert.notEqual(next.species, prev);
    seenSpecies.add(next.species);
    prev = next.species;
  }
  assert.ok(seenSpecies.size >= 4);

  // Verify zoom radius strictly increases from position 0 to position 10
  let prevR = 0;
  for (let z = 0; z <= MARINE_BOSS_MAX_ZOOM; z++) {
    const r = getBossRedBallRadius(z, 960);
    assert.ok(r > prevR);
    prevR = r;
  }
});

test('16. Red ball reaching max zoom position 10 immediately ends the game', () => {
  const rng = makeSeededRandom(2026);
  const state = createMarineRescueState({
    arenaWidth: 900,
    arenaHeight: 620,
    characterId: 'polvo',
    weaponId: 'arrow',
    initialScore: 1900, // Next boss is Boss #2 (at 2,000 pts -> 5 red balls)
  });

  spawnMarineBubble(state, rng, {
    kind: 'animal',
    size: 'medium', // +100 -> 2,000 pts
    species: 'golfinho',
    x: 420,
    y: 350,
  });
  const shot = fireMarineShot(state, 420, 350, rng);
  assert.ok(shot.bossTriggered);
  assert.equal(state.boss?.bossNumber, 2);
  assert.equal(state.boss?.totalBalls, 5);

  // Advance simulation without shooting any red ball until one hits zoom position 10
  let lostEvent = false;
  let defeatReason = null;
  for (let tick = 0; tick < 260; tick++) {
    const step = stepMarineRescueState(state, 0.05, rng);
    if (step.lostNow) {
      lostEvent = true;
      defeatReason = step.defeatReason;
      break;
    }
  }

  assert.equal(lostEvent, true);
  assert.equal(defeatReason, 'boss-ball');
  assert.equal(state.status, 'lost');
  assert.equal(state.lives, 0);
  assert.equal(state.defeatReason, 'boss-ball');
  assert.ok(state.impactedBossBall);
  assert.equal(state.impactedBossBall?.zoomPosition, MARINE_BOSS_MAX_ZOOM);
});
