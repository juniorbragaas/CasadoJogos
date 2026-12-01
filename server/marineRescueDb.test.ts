import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MarineRescueRepository,
  sanitizeMarinePlayerName,
} from './marineRescueDb.ts';

test('sanitizeMarinePlayerName trims, clamps to 28 chars, and rejects empty names', () => {
  assert.equal(sanitizeMarinePlayerName('  Marina  '), 'Marina');
  assert.equal(
    sanitizeMarinePlayerName('A'.repeat(40)).length,
    28
  );
  assert.throws(() => sanitizeMarinePlayerName('   '), /Informe o nome/);
  assert.throws(() => sanitizeMarinePlayerName(null), /inválido/);
});

test('MarineRescueRepository persists entries and sorts by score DESC then faster play time ASC', () => {
  const repo = new MarineRescueRepository(':memory:');
  try {
    assert.deepEqual(repo.listRanking(), []);

    // Player A: 10,000 pts in 145 seconds
    const a = repo.recordMatch({
      playerName: 'Carlos',
      characterId: 'tubarao',
      weaponId: 'water',
      score: 10000,
      durationSec: 145,
      levelReached: 10,
      animalsRescued: 85,
      bubblesPopped: 94,
      outcome: 'won',
    });
    assert.equal(a.rank, 1);

    // Player B: 10,000 pts in 118 seconds (faster -> should rank #1 ahead of Carlos!)
    const b = repo.recordMatch({
      playerName: 'Marina',
      characterId: 'polvo',
      weaponId: 'arrow',
      score: 10000,
      durationSec: 118,
      levelReached: 10,
      animalsRescued: 82,
      bubblesPopped: 90,
      outcome: 'won',
    });
    assert.equal(b.rank, 1);

    // Player C: 4,200 pts in 60 seconds -> should rank #3
    const c = repo.recordMatch({
      playerName: 'Lucas',
      characterId: 'golfinho',
      weaponId: 'water',
      score: 4200,
      durationSec: 60,
      levelReached: 5,
      animalsRescued: 38,
      bubblesPopped: 42,
      outcome: 'lost',
    });
    assert.equal(c.rank, 3);

    const ranking = repo.listRanking(10);
    assert.equal(ranking.length, 3);
    assert.deepEqual(
      ranking.map((r) => ({ name: r.playerName, score: r.score, time: r.durationSec })),
      [
        { name: 'Marina', score: 10000, time: 118 },
        { name: 'Carlos', score: 10000, time: 145 },
        { name: 'Lucas', score: 4200, time: 60 },
      ]
    );

    repo.clearRanking();
    assert.equal(repo.listRanking().length, 0);
  } finally {
    repo.close();
  }
});
