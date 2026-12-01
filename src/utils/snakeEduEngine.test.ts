import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyPhraseCompletionBonus,
  computeReachableCells,
  computeSnakeSpeedCellsPerSec,
  evaluateLetterCollection,
  generateBoardLayout,
  isOppositeDirection,
  parsePhraseTokens,
  pickNextUnusedPhrase,
  resolveObstacleCollision,
  sortSnakeRanking,
  validatePhraseInput,
} from './snakeEduEngine';
import { DEFAULT_SNAKE_PHRASES } from './snakeEduCatalog';
import { SnakeMatchRecord } from '../types/snakeEduTypes';

test('parsePhraseTokens preserves word spaces visually while excluding spaces from collectible letters', () => {
  const parsed = parsePhraseTokens('LAVE AS MÃOS');
  assert.equal(parsed.collectibleChars.join(''), 'LAVEASMÃOS');
  assert.equal(parsed.tokens.filter((t) => t.isSpace).length, 2);
  assert.equal(parsed.tokens.filter((t) => !t.isSpace).length, 10);
});

test('validatePhraseInput rejects empty or too-short phrases and accepts accented Portuguese phrases', () => {
  assert.equal(validatePhraseInput('   ').valid, false);
  assert.equal(validatePhraseInput('12 34').valid, false);
  const ok = validatePhraseInput('  Cuide   das   árvores! ');
  assert.equal(ok.valid, true);
  assert.equal(ok.normalized, 'CUIDE DAS ÁRVORES!');
});

test('pickNextUnusedPhrase never repeats a phrase until all active phrases are exhausted', () => {
  const used = new Set<string>();
  const activeCount = DEFAULT_SNAKE_PHRASES.filter((p) => p.active).length;

  for (let i = 0; i < activeCount; i++) {
    const next = pickNextUnusedPhrase(DEFAULT_SNAKE_PHRASES, used);
    assert.ok(next, `Expected unused phrase at step ${i}`);
    assert.equal(used.has(next!.id), false);
    used.add(next!.id);
  }

  assert.equal(used.size, activeCount);
  assert.equal(pickNextUnusedPhrase(DEFAULT_SNAKE_PHRASES, used), null);
});

test('evaluateLetterCollection enforces strict sequence, non-negative score, and >10 errors Game Over', () => {
  const right = evaluateLetterCollection({
    expectedChar: 'L',
    eatenChar: 'L',
    currentScore: 0,
    currentErrors: 0,
  });
  assert.equal(right.isCorrect, true);
  assert.equal(right.nextScore, 10);
  assert.equal(right.nextErrors, 0);
  assert.equal(right.isGameOver, false);

  // Score floor at 0
  const wrongFromZero = evaluateLetterCollection({
    expectedChar: 'A',
    eatenChar: 'Z',
    currentScore: 2,
    currentErrors: 9,
  });
  assert.equal(wrongFromZero.isCorrect, false);
  assert.equal(wrongFromZero.nextScore, 0);
  assert.equal(wrongFromZero.nextErrors, 10);
  assert.equal(wrongFromZero.isGameOver, false); // 10th error allowed (max 10)

  // Exceeding 10 errors -> Game Over!
  const eleventhError = evaluateLetterCollection({
    expectedChar: 'A',
    eatenChar: 'X',
    currentScore: 40,
    currentErrors: 10,
  });
  assert.equal(eleventhError.nextErrors, 11);
  assert.equal(eleventhError.nextScore, 35);
  assert.equal(eleventhError.isGameOver, true);

  // Completion bonus
  assert.equal(applyPhraseCompletionBonus(35), 85);
});

test('isOppositeDirection blocks 180-degree self-reversal', () => {
  assert.equal(isOppositeDirection('RIGHT', 'LEFT'), true);
  assert.equal(isOppositeDirection('UP', 'DOWN'), true);
  assert.equal(isOppositeDirection('RIGHT', 'UP'), false);
  assert.equal(isOppositeDirection('LEFT', 'DOWN'), false);
});

test('resolveObstacleCollision deducts 10 points (non-negative) and safely reverses direction', () => {
  const res = resolveObstacleCollision({
    head: { x: 6, y: 5 },
    currentDir: 'RIGHT',
    body: [
      { x: 6, y: 5 },
      { x: 5, y: 5 },
      { x: 4, y: 5 },
    ],
    obstacles: [{ x: 7, y: 5 }],
    gridCols: 18,
    gridRows: 12,
    currentScore: 30,
  });
  assert.equal(res.nextScore, 20);
  assert.equal(res.scoreDelta, -10);
  assert.equal(res.nextDir, 'LEFT');
  assert.deepEqual(res.reversedBody[0], { x: 4, y: 5 });
});

test('generateBoardLayout guarantees every letter is reachable via BFS and never spawns on obstacles', () => {
  const snakeStart = [
    { x: 4, y: 6 },
    { x: 3, y: 6 },
    { x: 2, y: 6 },
  ];
  const layout = generateBoardLayout({
    phraseText: 'ATRAVESSE NA FAIXA DE PEDESTRES',
    obstacleCount: 12,
    difficulty: 'dificil',
    gridCols: 20,
    gridRows: 13,
    snakeStartCells: snakeStart,
  });

  const blocked = new Set(layout.obstacles.map((o) => `${o.x},${o.y}`));
  const reachable = computeReachableCells(snakeStart[0], blocked, 20, 13);

  assert.equal(layout.letters.length, 27);
  for (const letter of layout.letters) {
    const key = `${letter.x},${letter.y}`;
    assert.equal(blocked.has(key), false, 'Letter must not overlap obstacle');
    assert.equal(reachable.has(key), true, 'Letter must be reachable from snake start');
  }
});

test('computeSnakeSpeedCellsPerSec ramps smoothly and sortSnakeRanking orders by highest score', () => {
  assert.equal(
    computeSnakeSpeedCellsPerSec({ initialSpeed: 1.8, maxSpeed: 2.5 }, 0),
    1.8
  );
  assert.equal(
    computeSnakeSpeedCellsPerSec({ initialSpeed: 1.8, maxSpeed: 2.5 }, 0.5),
    2.15
  );
  assert.equal(
    computeSnakeSpeedCellsPerSec({ initialSpeed: 1.8, maxSpeed: 2.5 }, 1),
    2.5
  );

  const records: SnakeMatchRecord[] = [
    {
      id: '1',
      playedAt: '2026-01-01T10:00:00Z',
      playerName: 'Ana',
      avatarId: 'sol',
      characterId: 'classica',
      score: 120,
      phrasesCompleted: 1,
      correctLetters: 12,
      errors: 1,
      durationSeconds: 45,
      outcome: 'ended_by_player',
    },
    {
      id: '2',
      playedAt: '2026-01-02T10:00:00Z',
      playerName: 'Pedro',
      avatarId: 'foguete',
      characterId: 'esportista',
      score: 480,
      phrasesCompleted: 4,
      correctLetters: 48,
      errors: 0,
      durationSeconds: 180,
      outcome: 'all_completed',
    },
  ];
  const sorted = sortSnakeRanking(records);
  assert.equal(sorted[0].playerName, 'Pedro');
  assert.equal(sorted[1].playerName, 'Ana');
});
