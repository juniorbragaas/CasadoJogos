import test from 'node:test';
import assert from 'node:assert/strict';
import { LetterRescueRepository } from './letterRescueDb.ts';

test('LetterRescueRepository seeds 4 default themes (40 words) and supports full player, theme, word, match, and ranking persistence', () => {
  const repo = new LetterRescueRepository(':memory:');
  try {
    const themes = repo.listThemes();
    assert.equal(themes.length, 4);
    assert.deepEqual(
      themes.map((t) => t.name),
      ['ANIMAIS', 'CORES', 'FRUTAS', 'OBJETOS']
    );

    const words = repo.listWords();
    assert.equal(words.length, 40);
    assert.ok(words.some((w) => w.word === 'MAÇÃ'));
    assert.ok(words.some((w) => w.word === 'RELÓGIO'));
    assert.ok(words.some((w) => w.word === 'LEÃO'));

    // Create, update, and verify player
    const alice = repo.createPlayer({
      name: 'Alice',
      nickname: 'Ali',
      avatarId: 'coelho',
    });
    assert.equal(alice.name, 'Alice');
    assert.equal(alice.avatarId, 'coelho');

    const updatedAlice = repo.updatePlayer(alice.id, {
      name: 'Alice Silva',
      nickname: 'Super Ali',
      avatarId: 'panda',
    });
    assert.equal(updatedAlice.name, 'Alice Silva');
    assert.equal(updatedAlice.avatarId, 'panda');

    // Record winning match & verify cumulative stats + best time
    const winRes = repo.recordMatch({
      playerId: alice.id,
      themeName: 'FRUTAS',
      word: 'ABACAXI',
      equipmentId: 'garra',
      avatarId: 'panda',
      outcome: 'won',
      score: 1500,
      elapsedSec: 17.5,
      lettersRescued: 7,
      wordLength: 7,
      errors: 1,
      lostLetters: 0,
    });
    assert.equal(winRes.player.totalScore, 1500);
    assert.equal(winRes.player.matchesPlayed, 1);
    assert.equal(winRes.player.wordsCompleted, 1);
    assert.equal(winRes.player.bestTimeSec, 17.5);

    // Record faster winning match -> bestTimeSec updates cleanly
    const fasterRes = repo.recordMatch({
      playerId: alice.id,
      themeName: 'OBJETOS',
      word: 'CARRO',
      equipmentId: 'lanca',
      avatarId: 'panda',
      outcome: 'won',
      score: 1300,
      elapsedSec: 12.2,
      lettersRescued: 5,
      wordLength: 5,
      errors: 0,
      lostLetters: 1,
    });
    assert.equal(fasterRes.player.totalScore, 2800);
    assert.equal(fasterRes.player.wordsCompleted, 2);
    assert.equal(fasterRes.player.bestTimeSec, 12.2);

    const history = repo.getPlayerHistory(alice.id);
    assert.equal(history.length, 2);
    assert.equal(history[0].word, 'CARRO');

    // Custom theme & word CRUD + validation rejection of spaces
    const customTheme = repo.createTheme('ESPAÇO', 'star');
    assert.equal(customTheme.name, 'ESPAÇO');
    const customWord = repo.createWord(customTheme.id, 'foguete');
    assert.equal(customWord.word, 'FOGUETE');
    assert.throws(() => repo.createWord(customTheme.id, 'estrela cadente'));

    const editedWord = repo.updateWord(customWord.id, 'planeta');
    assert.equal(editedWord.word, 'PLANETA');
    repo.deleteWord(editedWord.id);
    repo.deleteTheme(customTheme.id);

    // Delete player removes cleanly
    repo.deletePlayer(alice.id);
    assert.equal(repo.getPlayer(alice.id), null);
  } finally {
    repo.close();
  }
});
