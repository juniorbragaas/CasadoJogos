import test from 'node:test';
import assert from 'node:assert/strict';
import { KnightCardsRepository } from './knightCardsDb.ts';

const SAMPLE_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

test('KnightCardsRepository persists custom card names and images in SQLite', () => {
  const repo = new KnightCardsRepository(':memory:');
  try {
    const initial = repo.getDeckSnapshot();
    assert.deepEqual(initial.cards, {});
    assert.equal(initial.backImageUrl, null);

    // Save custom name and image for card 1
    const saved1 = repo.upsertCard(1, {
      name: 'Dragão Solar',
      imageUrl: SAMPLE_PNG_DATA_URL,
    });
    assert.equal(saved1.cardNumber, 1);
    assert.equal(saved1.name, 'Dragão Solar');
    assert.equal(saved1.imageUrl, SAMPLE_PNG_DATA_URL);

    // Partial update: change name only, keep existing image
    const updated1 = repo.upsertCard(1, { name: 'Fênix Dourada' });
    assert.equal(updated1.name, 'Fênix Dourada');
    assert.equal(updated1.imageUrl, SAMPLE_PNG_DATA_URL);

    // Save card 100 with custom name only (no image)
    const saved100 = repo.upsertCard(100, { name: 'Guardião Astral' });
    assert.equal(saved100.name, 'Guardião Astral');
    assert.equal(saved100.imageUrl, null);

    const snapshot = repo.getDeckSnapshot();
    assert.equal(Object.keys(snapshot.cards).length, 2);
    assert.equal(snapshot.cards[1].name, 'Fênix Dourada');
    assert.equal(snapshot.cards[1].imageUrl, SAMPLE_PNG_DATA_URL);
    assert.equal(snapshot.cards[100].name, 'Guardião Astral');

    // Custom back image
    const back = repo.setDeckBackImage(SAMPLE_PNG_DATA_URL);
    assert.equal(back, SAMPLE_PNG_DATA_URL);
    assert.equal(repo.getDeckSnapshot().backImageUrl, SAMPLE_PNG_DATA_URL);

    // Reset card 1 and back image
    repo.resetCard(1);
    repo.setDeckBackImage(null);
    const afterReset = repo.getDeckSnapshot();
    assert.equal(afterReset.cards[1], undefined);
    assert.equal(afterReset.cards[100].name, 'Guardião Astral');
    assert.equal(afterReset.backImageUrl, null);
  } finally {
    repo.close();
  }
});

test('KnightCardsRepository blocks invalid card numbers, empty names, and unsafe image URLs', () => {
  const repo = new KnightCardsRepository(':memory:');
  try {
    assert.throws(() => repo.upsertCard(0, { name: 'Inválida' }));
    assert.throws(() => repo.upsertCard(101, { name: 'Inválida' }));
    assert.throws(() => repo.upsertCard(1.5, { name: 'Inválida' }));
    assert.throws(() => repo.upsertCard(5, { name: '   ' }));

    // Block SVG XSS, javascript:, and external URLs
    assert.throws(() =>
      repo.upsertCard(2, {
        name: 'Teste',
        imageUrl: 'data:image/svg+xml;base64,PHN2Zz48c2NyaXB0Lz48L3N2Zz4=',
      })
    );
    assert.throws(() =>
      repo.upsertCard(2, {
        name: 'Teste',
        imageUrl: 'javascript:alert(1)',
      })
    );
    assert.throws(() =>
      repo.upsertCard(2, {
        name: 'Teste',
        imageUrl: 'https://example.com/evil.png',
      })
    );

    // Block oversized payload (> 2.8M chars)
    const oversized = `data:image/png;base64,${'A'.repeat(2_900_000)}`;
    assert.throws(() =>
      repo.upsertCard(3, { name: 'Grande', imageUrl: oversized })
    );
  } finally {
    repo.close();
  }
});

test('KnightCardsRepository persists custom player names and avatars with Viking/Romano defaults', () => {
  const repo = new KnightCardsRepository(':memory:');
  try {
    const initial = repo.getDeckSnapshot();
    assert.equal(initial.players.p1.name, 'Cavaleiro Viking');
    assert.equal(initial.players.p1.avatarUrl, null);
    assert.equal(initial.players.p2.name, 'Cavaleiro Romano');
    assert.equal(initial.players.p2.avatarUrl, null);

    // Save custom name and uploaded PNG for p1
    const savedP1 = repo.upsertPlayer('p1', {
      name: 'Ragnar',
      avatarUrl: SAMPLE_PNG_DATA_URL,
    });
    assert.equal(savedP1.name, 'Ragnar');
    assert.equal(savedP1.avatarUrl, SAMPLE_PNG_DATA_URL);

    // Switch p2 to preset token
    const savedP2 = repo.upsertPlayer('p2', {
      name: 'Maximus',
      avatarUrl: 'preset:roman',
    });
    assert.equal(savedP2.name, 'Maximus');
    assert.equal(savedP2.avatarUrl, 'preset:roman');

    const snapshot = repo.getDeckSnapshot();
    assert.equal(snapshot.players.p1.name, 'Ragnar');
    assert.equal(snapshot.players.p1.avatarUrl, SAMPLE_PNG_DATA_URL);
    assert.equal(snapshot.players.p2.name, 'Maximus');
    assert.equal(snapshot.players.p2.avatarUrl, 'preset:roman');

    // Reset p1 back to default Viking
    repo.resetPlayer('p1');
    const afterReset = repo.getDeckSnapshot();
    assert.equal(afterReset.players.p1.name, 'Cavaleiro Viking');
    assert.equal(afterReset.players.p1.avatarUrl, null);
    assert.equal(afterReset.players.p2.name, 'Maximus');

    // Security checks on player profile input
    assert.throws(() =>
      repo.upsertPlayer('p3' as 'p1', { name: 'Invasor' })
    );
    assert.throws(() => repo.upsertPlayer('p1', { name: '   ' }));
    assert.throws(() =>
      repo.upsertPlayer('p1', {
        name: 'Teste',
        avatarUrl: 'data:image/svg+xml;base64,PHN2Zz48c2NyaXB0Lz48L3N2Zz4=',
      })
    );
    assert.throws(() =>
      repo.upsertPlayer('p2', {
        name: 'Teste',
        avatarUrl: 'https://evil.example/avatar.png',
      })
    );
    assert.throws(() =>
      repo.upsertPlayer('p2', {
        name: 'Teste',
        avatarUrl: 'javascript:alert(1)',
      })
    );
  } finally {
    repo.close();
  }
});
