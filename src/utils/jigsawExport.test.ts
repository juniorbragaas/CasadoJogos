import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPuzzleExportFilename,
  computeExportDimensions,
  computeExportStrokeMetrics,
} from './jigsawExport';
import { createJigsawEdgeMap, traceAllJigsawSeams } from './jigsawEngine';

test('computeExportDimensions upscales smaller images to 2400px long edge preserving aspect ratio', () => {
  const landscape = computeExportDimensions(1200, 900);
  assert.equal(landscape.width, 2400);
  assert.equal(landscape.height, 1800);

  const portrait = computeExportDimensions(800, 1200);
  assert.equal(portrait.width, 1600);
  assert.equal(portrait.height, 2400);

  // Preserves higher native resolution up to 3200px cap
  const highRes = computeExportDimensions(3000, 2000);
  assert.equal(highRes.width, 3000);
  assert.equal(highRes.height, 2000);

  // Caps ultra-large inputs cleanly at 3200px
  const huge = computeExportDimensions(6400, 3200);
  assert.equal(huge.width, 3200);
  assert.equal(huge.height, 1600);

  // Invalid dimensions fall back safely
  const fallback = computeExportDimensions(0, -10);
  assert.equal(fallback.width, 2400);
  assert.equal(fallback.height, 1800);
});

test('buildPuzzleExportFilename strips accents, special chars, and distinguishes color vs B&W', () => {
  assert.equal(
    buildPuzzleExportFilename('Balões no Vale dos Cânions', 4, 4, 'color'),
    'baloes-no-vale-dos-canions-4x4-quebra-cabeca-colorido.png'
  );

  assert.equal(
    buildPuzzleExportFilename('Balões no Vale dos Cânions', 50, 50, 'bw'),
    'baloes-no-vale-dos-canions-50x50-quebra-cabeca-preto-e-branco.png'
  );

  // Malicious or empty names are safely sanitized
  const sanitized = buildPuzzleExportFilename('../../../<script>alert(1)</script>', 8, 8, 'color');
  assert.ok(!sanitized.includes('/'));
  assert.ok(!sanitized.includes('..'));
  assert.ok(!sanitized.includes('<'));
  assert.ok(sanitized.endsWith('-8x8-quebra-cabeca-colorido.png'));

  assert.equal(
    buildPuzzleExportFilename('   !!!   ', 6, 8, 'bw'),
    'quebra-cabeca-6x8-quebra-cabeca-preto-e-branco.png'
  );
});

test('computeExportStrokeMetrics scales cleanly from 4x4 to 50x50 grids', () => {
  const coarse = computeExportStrokeMetrics(2400, 1800, 4, 4);
  const fine = computeExportStrokeMetrics(2400, 1800, 50, 50);

  assert.ok(coarse.grooveWidth > fine.grooveWidth);
  assert.ok(fine.grooveWidth >= 1.15);
  assert.ok(coarse.grooveWidth <= 4.2);
  assert.ok(fine.bevelOffset >= 0.6);
  assert.ok(coarse.borderWidth >= 2);
});

test('traceAllJigsawSeams traces every unique internal horizontal and vertical seam exactly once', () => {
  const edgeMap = createJigsawEdgeMap(4, 5, 42);
  let moveCount = 0;
  let bezierCount = 0;

  const mockCtx = {
    moveTo() {
      moveCount += 1;
    },
    lineTo() {},
    bezierCurveTo() {
      bezierCount += 1;
    },
  } as unknown as CanvasRenderingContext2D;

  traceAllJigsawSeams(mockCtx, 0, 0, 1000, 800, edgeMap);

  // Horizontal internal seams: (4 - 1) * 5 = 15
  // Vertical internal seams: 4 * (5 - 1) = 16
  // Total unique internal seams = 31, each traced with 4 cubic Béziers = 124
  assert.equal(moveCount, 31);
  assert.equal(bezierCount, 31 * 4);
});
