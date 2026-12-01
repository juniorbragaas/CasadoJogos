import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { JigsawRepository, validateAndDecodeImageDataUrl } from './jigsawDb.ts';

// Minimal valid 1x1 PNG buffer (real PNG magic bytes)
const TINY_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=';

function createTestRepo(): { repo: JigsawRepository; tempDir: string } {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jigsaw-test-'));
  const repo = new JigsawRepository({
    dbPath: path.join(tempDir, 'test.sqlite'),
    uploadsDir: path.join(tempDir, 'uploads'),
  });
  return { repo, tempDir };
}

test('validateAndDecodeImageDataUrl accepts valid PNG and rejects fake/SVG payloads', () => {
  const decoded = validateAndDecodeImageDataUrl(TINY_PNG_DATA_URL);
  assert.equal(decoded.ext, 'png');
  assert.ok(decoded.buffer.length > 12);

  assert.throws(
    () => validateAndDecodeImageDataUrl('data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='),
    /não suportado/i
  );

  // Fake PNG header with text payload must fail magic-byte validation
  const fakePng = 'data:image/png;base64,' + Buffer.from('not-a-real-png-file').toString('base64');
  assert.throws(() => validateAndDecodeImageDataUrl(fakePng), /não corresponde/i);
});

test('JigsawRepository seeds 6 demo images, supports full CRUD, status toggle, and safe upload path confinement', () => {
  const { repo, tempDir } = createTestRepo();
  try {
    const seeded = repo.listImages({ onlyActive: true });
    assert.equal(seeded.length, 6);

    // Create uploaded image
    const created = repo.createImage({
      nome: 'Castelo Encantado',
      tema: 'Monumentos',
      imageDataUrl: TINY_PNG_DATA_URL,
      thumbnailDataUrl: TINY_PNG_DATA_URL,
    });
    assert.equal(created.nome, 'Castelo Encantado');
    assert.equal(created.tema, 'Monumentos');
    assert.equal(created.status, 'ativo');
    assert.ok(created.caminhoImagem.startsWith('/api/jigsaw/uploads/'));

    // Resolve safe upload path and verify path traversal is rejected
    const filename = created.caminhoImagem.replace('/api/jigsaw/uploads/', '');
    assert.ok(repo.resolveSafeUploadPath(filename));
    assert.equal(repo.resolveSafeUploadPath('../test.sqlite'), null);
    assert.equal(repo.resolveSafeUploadPath('../../etc/passwd'), null);

    // Edit & deactivate
    const updated = repo.updateImage(created.id, {
      nome: 'Castelo Real',
      tema: 'Paisagens',
      status: 'inativo',
    });
    assert.equal(updated.nome, 'Castelo Real');
    assert.equal(updated.tema, 'Paisagens');
    assert.equal(updated.status, 'inativo');
    assert.equal(repo.listImages({ onlyActive: true }).length, 6);
    assert.equal(repo.listImages().length, 7);

    // Reactivate then delete
    repo.toggleImageStatus(created.id, 'ativo');
    assert.equal(repo.listImages({ onlyActive: true }).length, 7);

    repo.deleteImage(created.id);
    assert.equal(repo.listImages().length, 6);
    assert.equal(repo.resolveSafeUploadPath(filename), null);
  } finally {
    repo.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('JigsawRepository handles 50x50 (2500 pieces) creation, piece placement, completion, and ranking filters/ordering', () => {
  const { repo, tempDir } = createTestRepo();
  try {
    const p1 = repo.findOrCreatePlayerByName('Marina');
    const p2 = repo.findOrCreatePlayerByName('Carlos');
    const images = repo.listImages({ onlyActive: true });

    // Stress test 50x50 = 2500 pieces creation
    const hugeMatch = repo.createMatch({
      jogadorId: p1.id,
      imagemId: images[0].id,
      linhas: 50,
      colunas: 50,
    });
    assert.equal(hugeMatch.totalPecas, 2500);
    assert.equal(hugeMatch.pecas.length, 2500);
    assert.equal(hugeMatch.dificuldade, 'Difícil');

    // Complete a 4x4 match for p1 in 85s and for p2 in 42s -> p2 must rank #1
    const m1 = repo.createMatch({
      jogadorId: p1.id,
      imagemId: images[0].id,
      linhas: 4,
      colunas: 4,
    });
    const m2 = repo.createMatch({
      jogadorId: p2.id,
      imagemId: images[0].id,
      linhas: 4,
      colunas: 4,
    });

    // Incomplete match must NOT appear in ranking
    assert.equal(repo.getRanking().length, 0);

    // Pause and resume check
    const paused = repo.updateMatchProgress(m1.id, { tempoSegundos: 30, status: 'pausada' });
    assert.equal(paused.status, 'pausada');
    assert.equal(paused.tempoSegundos, 30);

    // Place all 16 pieces for m1 (85s)
    let lastResult1: ReturnType<JigsawRepository['recordPiecePlacement']> | null = null;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        lastResult1 = repo.recordPiecePlacement(m1.id, r, c, 85);
      }
    }
    assert.equal(lastResult1?.completed, true);
    assert.equal(lastResult1?.rankingPosition, 1);

    // Duplicate placement on completed match rejected
    assert.throws(() => repo.recordPiecePlacement(m1.id, 0, 0, 90), /concluída/i);

    // Place all 16 pieces for m2 (42s) -> faster, must jump to #1
    let lastResult2: ReturnType<JigsawRepository['recordPiecePlacement']> | null = null;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        lastResult2 = repo.recordPiecePlacement(m2.id, r, c, 42);
      }
    }
    assert.equal(lastResult2?.completed, true);
    assert.equal(lastResult2?.rankingPosition, 1);

    const ranking = repo.getRanking();
    assert.equal(ranking.length, 2);
    assert.equal(ranking[0].jogadorNome, 'Carlos');
    assert.equal(ranking[0].tempoSegundos, 42);
    assert.equal(ranking[0].posicao, 1);
    assert.equal(ranking[1].jogadorNome, 'Marina');
    assert.equal(ranking[1].tempoSegundos, 85);
    assert.equal(ranking[1].posicao, 2);

    // Filter checks
    assert.equal(repo.getRanking({ playerName: 'marina' }).length, 1);
    assert.equal(repo.getRanking({ totalPieces: 16 }).length, 2);
    assert.equal(repo.getRanking({ totalPieces: 2500 }).length, 0);
    assert.equal(repo.getRanking({ difficulty: 'Fácil' }).length, 2);
    assert.equal(repo.getRanking({ theme: images[0].tema }).length, 2);
    assert.equal(repo.getRanking({ imageId: images[0].id }).length, 2);
  } finally {
    repo.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
