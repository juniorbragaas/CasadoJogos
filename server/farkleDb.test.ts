import test from 'node:test';
import assert from 'node:assert/strict';
import { FarkleRepository, sanitizeImageDataUrl } from './farkleDb.ts';
import {
  applyDiceRoll,
  createNewMatchState,
} from '../src/utils/farkleEngine.ts';

const TINY_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

test('FarkleRepository seeds defaults, supports full player CRUD + reorder, and persists custom cards', () => {
  const repo = new FarkleRepository(':memory:');
  try {
    const initialPlayers = repo.listPlayers();
    assert.equal(initialPlayers.length, 2);

    const added = repo.createPlayer({
      name: 'Carla',
      nickname: 'Rainha',
      color: '#1D4ED8',
      avatarUrl: TINY_PNG_DATA_URL,
    });
    assert.equal(added.name, 'Carla');
    assert.equal(added.avatarUrl, TINY_PNG_DATA_URL);

    const updated = repo.updatePlayer(added.id, { name: 'Carla Silva' });
    assert.equal(updated.name, 'Carla Silva');

    const reordered = repo.reorderPlayers([
      added.id,
      initialPlayers[0].id,
      initialPlayers[1].id,
    ]);
    assert.equal(reordered[0].id, added.id);
    assert.equal(reordered[0].orderIndex, 0);

    // Custom card upsert & clear
    const card3 = repo.upsertCard(3, {
      name: 'Dragão Dourado',
      description: 'Vale 3 pontos por dado',
      imageUrl: TINY_PNG_DATA_URL,
    });
    assert.equal(card3.faceValue, 3);
    assert.equal(card3.name, 'Dragão Dourado');
    assert.equal(card3.imageUrl, TINY_PNG_DATA_URL);

    const resetCard3 = repo.clearCardImage(3);
    assert.equal(resetCard3.imageUrl, null);

    // Reject unsafe SVG/javascript image URLs
    assert.throws(
      () => sanitizeImageDataUrl('data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='),
      /permitidas/
    );
    assert.throws(
      () => sanitizeImageDataUrl('javascript:alert(1)'),
      /permitidas/
    );

    repo.deletePlayer(added.id);
    assert.equal(repo.listPlayers().length, 2);
  } finally {
    repo.close();
  }
});

test('FarkleRepository persists finished matches in history and credits lifetime player stats once', () => {
  const repo = new FarkleRepository(':memory:');
  try {
    const players = repo.listPlayers();
    let match = createNewMatchState({
      id: 'match-sql-1',
      players,
      roundLimit: 1,
    });
    repo.saveMatch(match, false);

    // Player 1 scores 18 pts automatically (three 6s) and auto-ends turn
    match = applyDiceRoll(match, [6, 6, 6, 1, 2, 3]).nextState;

    // Player 2 scores 8 pts automatically (two 4s) -> match auto-finishes!
    match = applyDiceRoll(match, [4, 4, 1, 2, 3, 5]).nextState;
    assert.equal(match.status, 'finished');

    repo.saveMatch(match, true);
    // Calling saveMatch again must NOT double-credit player stats
    repo.saveMatch(match, true);

    const history = repo.listMatchHistory();
    assert.equal(history.length, 1);
    assert.equal(history[0].id, 'match-sql-1');
    assert.equal(history[0].topScore, 18);
    assert.deepEqual(history[0].winnerNames, ['Ana']);

    const refreshedPlayers = repo.listPlayers();
    assert.equal(refreshedPlayers[0].totalScore, 18);
    assert.equal(refreshedPlayers[0].roundsPlayed, 1);
    assert.equal(refreshedPlayers[1].totalScore, 8);
    assert.equal(refreshedPlayers[1].roundsPlayed, 1);
  } finally {
    repo.close();
  }
});
